// src/app/api/dispensacao/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { TipoReceituario, ConselhoProfissional } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';
import {
  InventoryLedgerService,
  SanitaryBlockError,
} from '@/domain/inventory-ledger';

const NOME_CAMPO_AMIGAVEL: Record<string, string> = {
  dataVenda: 'Data da Venda',
  'receita.tipoReceituario': 'Tipo de Receita',
  'receita.numeroNotificacao': 'Número de Controle / Notificação',
  'receita.codigoValidacaoSncr': 'Chave de Verificação SNCR',
  'receita.dataPrescricao': 'Data de Emissão',
  'receita.cid': 'CID',
  'receita.prescritorNome': 'Nome do Prescritor',
  'receita.prescritor.conselho': 'Conselho',
  'receita.prescritor.numero': 'Número do Conselho',
  'receita.prescritor.uf': 'UF do Conselho',
  'receita.comprador.nome': 'Comprador',
  'receita.comprador.numeroDocumento': 'RG/Órgão',
  'receita.comprador.cpf': 'CPF',
  'receita.compradorCep': 'CEP',
  'receita.compradorEndereco': 'Endereço / Logradouro',
  'receita.compradorCidade': 'Cidade',
  'receita.compradorUf': 'Estado (UF)',
  'receita.compradorTelefone': 'Telefone',
  'receita.paciente.nome': 'Nome do Paciente',
  'receita.paciente.dataNascimento': 'Data de Nascimento do Paciente',
  'receita.paciente.sexo': 'Sexo do Paciente',
  itens: 'Medicamento',
};

const dispensacaoSchema = z.object({
  dataVenda: z.string().transform((v) => new Date(v)),
  receita: z.object({
    tipoReceituario: z.nativeEnum(TipoReceituario, {
      message: 'selecione um medicamento válido para definir o tipo de receita',
    }),
    numeroNotificacao: z.string().optional().nullable(),
    codigoValidacaoSncr: z.string().optional().nullable(),
    dataPrescricao: z
      .string()
      .min(10, 'informe uma data de emissão válida')
      .transform((v) => new Date(v)),
    cid: z.string().optional().nullable(),
    usoProlongado: z.boolean().optional(),
    prescritorNome: z
      .string()
      .trim()
      .min(3, 'preencha com o mínimo de 3 caracteres'),
    prescritor: z.object({
      conselho: z.nativeEnum(ConselhoProfissional, {
        message: 'selecione um conselho válido (CRM, CRO, CRMV ou RMS)',
      }),
      numero: z.string().trim().min(1, 'preencha o número do conselho'),
      uf: z.string().trim().length(2, 'preencha a UF com 2 letras'),
    }),
    compradorTipoDoc: z.string().default('RG'),
    compradorOrgaoEmissor: z.string().optional(),
    compradorUfDoc: z.string().length(2).optional(),
    compradorEndereco: z.string().trim().optional(),
    compradorCep: z
      .string()
      .trim()
      .refine((v) => !v || v.replace(/\D/g, '').length === 8, 'preencha o CEP com 8 dígitos')
      .optional(),
    compradorCidade: z.string().trim().optional(),
    compradorUf: z
      .string()
      .trim()
      .refine((v) => !v || v.length === 2, 'preencha o Estado com 2 letras')
      .optional(),
    compradorTelefone: z
      .string()
      .trim()
      .refine(
        (v) => !v || [10, 11].includes(v.replace(/\D/g, '').length),
        'preencha com DDD + 8 dígitos (fixo) ou 9 dígitos (celular)'
      )
      .optional(),
    comprador: z.object({
      nome: z
        .string()
        .trim()
        .min(3, 'preencha com o mínimo de 3 caracteres'),
      cpf: z
        .string()
        .trim()
        .refine(
          (val) => !val || val.replace(/\D/g, '').length === 11,
          'preencha com 11 dígitos'
        )
        .optional()
        .nullable(),
      numeroDocumento: z
        .string()
        .trim()
        .min(9, 'preencha com 9 dígitos'),
    }),
    paciente: z
      .object({
        nome: z
          .string()
          .trim()
          .min(3, 'preencha com o mínimo de 3 caracteres')
          .optional()
          .nullable(),
        dataNascimento: z
          .string()
          .optional()
          .nullable()
          .transform((v) => (v ? new Date(v) : null)),
        sexo: z.enum(['M', 'F']).optional().nullable(),
      })
      .optional()
      .nullable(),
  }),
  itens: z
    .array(
      z.object({
        loteEstoqueId: z.string().uuid('selecione um lote válido'),
        quantidade: z.number().positive('informe uma quantidade maior que zero'),
        diasTratamentoPrescrito: z
          .number()
          .int()
          .positive('informe os dias de tratamento')
          .optional(),
        isInjetavel: z.boolean().optional(),
      })
    )
    .min(1, 'selecione pelo menos um medicamento'),
});

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = dispensacaoSchema.safeParse(body);

    if (!parsed.success) {
      const errosAmigaveis = parsed.error.issues.map((issue) => {
        const caminho = issue.path.join('.');
        const nomeCampo =
          NOME_CAMPO_AMIGAVEL[caminho] ||
          (caminho.startsWith('itens.') ? 'Medicamento / Quantidade' : 'Dados do Formulário');
        return `Campo ${nomeCampo}: ${issue.message}`;
      });

      return NextResponse.json(
        {
          sucesso: false,
          erros: Array.from(new Set(errosAmigaveis)),
        },
        { status: 400 }
      );
    }

    const ledger = new InventoryLedgerService(prisma);
    const resultado = await ledger.registrarDispensacaoVenda({
      farmaciaId: sessao.farmaciaId,
      usuarioId: sessao.userId,
      ...parsed.data,
    });

    return NextResponse.json(
      {
        sucesso: true,
        receitaId: resultado.receitaId,
        alertas: resultado.alertas,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof SanitaryBlockError) {
      return NextResponse.json(
        {
          sucesso: false,
          erros: error.erros,
          alertas: error.alertas,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(
      {
        sucesso: false,
        erros: [
          error instanceof Error
            ? error.message
            : 'Erro interno ao processar dispensação.',
        ],
      },
      { status: 500 }
    );
  }
}
