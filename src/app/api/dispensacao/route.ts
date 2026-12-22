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

const dispensacaoSchema = z.object({
  dataVenda: z.string().transform((v) => new Date(v)),
  receita: z.object({
    tipoReceituario: z.nativeEnum(TipoReceituario),
    numeroNotificacao: z.string().optional().nullable(),
    codigoValidacaoSncr: z.string().optional().nullable(),
    dataPrescricao: z.string().transform((v) => new Date(v)),
    cid: z.string().optional().nullable(),
    usoProlongado: z.boolean().optional(),
    prescritorNome: z.string().min(2),
    prescritor: z.object({
      conselho: z.nativeEnum(ConselhoProfissional),
      numero: z.string().min(1),
      uf: z.string().length(2),
    }),
    compradorTipoDoc: z.string().default('RG'),
    compradorOrgaoEmissor: z.string().optional(),
    compradorUfDoc: z.string().length(2).optional(),
    compradorEndereco: z.string().optional(),
    comprador: z.object({
      nome: z.string().min(2),
      cpf: z.string().optional().nullable(),
      numeroDocumento: z.string().min(3),
    }),
    paciente: z
      .object({
        nome: z.string().optional().nullable(),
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
        loteEstoqueId: z.string().uuid(),
        quantidade: z.number().positive(),
        diasTratamentoPrescrito: z.number().int().positive().optional(),
        isInjetavel: z.boolean().optional(),
      })
    )
    .min(1),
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
      return NextResponse.json(
        {
          sucesso: false,
          erros: parsed.error.issues.map(
            (i) => `${i.path.join('.')}: ${i.message}`
          ),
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
