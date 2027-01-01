// src/app/api/dispensacao/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ListaControlada,
  TipoReceituario,
  ConselhoProfissional,
  SexoPaciente,
} from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';
import { validarDispensacaoSanitaria } from '@/lib/sanitario/validador';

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
  'receita.comprador.numeroDocumento': 'RG / Órgão',
  'receita.comprador.cpf': 'CPF',
  'receita.paciente.nome': 'Nome do Paciente',
  'receita.paciente.dataNascimento': 'Data de Nascimento do Paciente',
  'receita.paciente.sexo': 'Sexo do Paciente',
  itens: 'Medicamentos',
};

const DispensacaoPayloadSchema = z.object({
  dataVenda: z.string().datetime(),
  receita: z.object({
    tipoReceituario: z.nativeEnum(TipoReceituario),
    numeroNotificacao: z.string().trim().nullable().optional(),
    codigoValidacaoSncr: z.string().trim().nullable().optional(),
    dataPrescricao: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'informe uma data válida'),
    cid: z.string().trim().nullable().optional(),
    prescritorNome: z
      .string()
      .trim()
      .min(3, 'preencha com o mínimo de 3 caracteres'),
    prescritor: z.object({
      conselho: z.nativeEnum(ConselhoProfissional),
      numero: z.string().trim().min(1, 'preencha o número do registro'),
      uf: z.string().trim().length(2, 'preencha a sigla do estado com 2 letras'),
    }),
    comprador: z.object({
      nome: z
        .string()
        .trim()
        .min(3, 'preencha com o mínimo de 3 caracteres'),
      numeroDocumento: z
        .string()
        .trim()
        .min(5, 'preencha o número do documento (mínimo de 5 caracteres)'),
      cpf: z
        .string()
        .trim()
        .refine(
          (val) => !val || val.replace(/\D/g, '').length === 11,
          'preencha com 11 dígitos'
        )
        .nullable()
        .optional(),
    }),
    paciente: z
      .object({
        nome: z
          .string()
          .trim()
          .min(3, 'preencha com o mínimo de 3 caracteres'),
        dataNascimento: z.string().nullable().optional(),
        sexo: z.nativeEnum(SexoPaciente).nullable().optional(),
      })
      .nullable()
      .optional(),
  }),
  itens: z
    .array(
      z.object({
        loteEstoqueId: z.string().uuid('selecione um lote válido'),
        quantidade: z.number().int().positive('informe uma quantidade maior que zero'),
        diasTratamentoPrescrito: z
          .number()
          .int()
          .positive('informe os dias de tratamento'),
      })
    )
    .min(1, 'selecione pelo menos um medicamento'),
});

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Sessão expirada. Faça login novamente.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = DispensacaoPayloadSchema.safeParse(body);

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

    const dados = parsed.data;
    const dataVenda = new Date(dados.dataVenda);
    const dataPrescricao = new Date(`${dados.receita.dataPrescricao}T12:00:00Z`);

    const resultado = await prisma.$transaction(async (tx) => {
      const farmacia = await tx.farmacia.findUniqueOrThrow({
        where: { id: sessao.farmaciaId },
      });

      const lotesIds = dados.itens.map((i) => i.loteEstoqueId);
      const lotesDb = await tx.loteEstoque.findMany({
        where: {
          id: { in: lotesIds },
          farmaciaId: sessao.farmaciaId,
        },
        include: { produto: true },
      });

      if (lotesDb.length !== lotesIds.length) {
        return {
          status: 404,
          payload: {
            sucesso: false,
            erros: ['Um ou mais lotes selecionados não pertencem ao estoque desta farmácia.'],
          },
        };
      }

      const lotesMap = new Map(lotesDb.map((l) => [l.id, l]));

      const medicamentosValidacao = dados.itens.map((item) => {
        const lote = lotesMap.get(item.loteEstoqueId)!;
        return {
          produtoId: lote.produto.id,
          nomeComercial: lote.produto.nomeComercial,
          listaControlada: lote.produto.listaControlada as ListaControlada,
          quantidadeDispensada: item.quantidade,
          diasTratamentoPrescrito: item.diasTratamentoPrescrito,
          lote: {
            id: lote.id,
            numeroLote: lote.numeroLote,
            dataValidade: lote.dataValidade,
            saldoAtual: Number(lote.saldoAtual),
          },
        };
      });

      let notificacaoJaUtilizada = false;
      if (dados.receita.numeroNotificacao) {
        const duplicada = await tx.receita.findFirst({
          where: {
            farmaciaId: sessao.farmaciaId,
            numeroNotificacao: dados.receita.numeroNotificacao,
            tipoReceituario: dados.receita.tipoReceituario,
          },
        });
        notificacaoJaUtilizada = Boolean(duplicada);
      }

      const verificacao = validarDispensacaoSanitaria({
        ufFarmacia: farmacia.uf,
        dataVenda,
        receita: {
          tipoReceituario: dados.receita.tipoReceituario,
          numeroNotificacao: dados.receita.numeroNotificacao,
          codigoValidacaoSncr: dados.receita.codigoValidacaoSncr,
          dataPrescricao,
          cid: dados.receita.cid,
          prescritor: dados.receita.prescritor,
          comprador: dados.receita.comprador,
          paciente: dados.receita.paciente
            ? {
                nome: dados.receita.paciente.nome,
                dataNascimento: dados.receita.paciente.dataNascimento
                  ? new Date(`${dados.receita.paciente.dataNascimento}T12:00:00Z`)
                  : null,
                sexo: dados.receita.paciente.sexo,
              }
            : null,
        },
        medicamentos: medicamentosValidacao,
        notificacaoJaUtilizada,
      });

      if (!verificacao.aprovado) {
        return {
          status: 422,
          payload: {
            sucesso: false,
            erros: verificacao.erros,
            alertas: verificacao.alertas,
          },
        };
      }

      const prescritor = await tx.prescritor.upsert({
        where: {
          conselho_numero_uf: {
            conselho: dados.receita.prescritor.conselho,
            numero: dados.receita.prescritor.numero,
            uf: dados.receita.prescritor.uf.toUpperCase(),
          },
        },
        update: { nome: dados.receita.prescritorNome },
        create: {
          nome: dados.receita.prescritorNome,
          conselho: dados.receita.prescritor.conselho,
          numero: dados.receita.prescritor.numero,
          uf: dados.receita.prescritor.uf.toUpperCase(),
        },
      });

      const cpfLimpo = dados.receita.comprador.cpf
        ? dados.receita.comprador.cpf.replace(/\D/g, '')
        : null;

      const comprador = await tx.comprador.create({
        data: {
          nome: dados.receita.comprador.nome,
          numeroDocumento: dados.receita.comprador.numeroDocumento,
          cpf: cpfLimpo,
        },
      });

      const receitaCriada = await tx.receita.create({
        data: {
          farmaciaId: sessao.farmaciaId,
          prescritorId: prescritor.id,
          compradorId: comprador.id,
          tipoReceituario: dados.receita.tipoReceituario,
          numeroNotificacao: dados.receita.numeroNotificacao || null,
          codigoValidacaoSncr: dados.receita.codigoValidacaoSncr || null,
          dataPrescricao,
          cid: dados.receita.cid || null,
          usoProlongado: dados.itens.some((i) => i.diasTratamentoPrescrito > 30),
          pacienteNome: dados.receita.paciente?.nome || null,
          pacienteDataNasc: dados.receita.paciente?.dataNascimento
            ? new Date(`${dados.receita.paciente.dataNascimento}T12:00:00Z`)
            : null,
          pacienteSexo: dados.receita.paciente?.sexo || null,
        },
      });

      for (const item of dados.itens) {
        const lote = lotesMap.get(item.loteEstoqueId)!;
        const saldoAnterior = Number(lote.saldoAtual);
        const saldoPosterior = saldoAnterior - item.quantidade;

        if (saldoPosterior < 0) {
          throw new Error(`Saldo insuficiente no lote ${lote.numeroLote} durante a transação.`);
        }

        await tx.loteEstoque.update({
          where: { id: lote.id },
          data: { saldoAtual: saldoPosterior },
        });

        await tx.movimentacao.create({
          data: {
            farmaciaId: sessao.farmaciaId,
            loteEstoqueId: lote.id,
            usuarioId: sessao.userId,
            receitaId: receitaCriada.id,
            tipo: 'SAIDA_VENDA',
            quantidade: item.quantidade,
            saldoAnterior,
            saldoPosterior,
            dataMovimentacao: dataVenda,
            observacao: `Dispensação Receita ID ${receitaCriada.id.slice(0, 8)}`,
          },
        });
      }

      return {
        status: 201,
        payload: {
          sucesso: true,
          receitaId: receitaCriada.id,
          alertas: verificacao.alertas,
        },
      };
    });

    return NextResponse.json(resultado.payload, { status: resultado.status });
  } catch (error) {
    return NextResponse.json(
      {
        sucesso: false,
        erros: [error instanceof Error ? error.message : 'Erro interno ao processar dispensação.'],
      },
      { status: 500 }
    );
  }
}