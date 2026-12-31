// src/app/api/admin/produtos/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { ListaControlada, UnidadeMedida } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const produtos = await prisma.produto.findMany({
    orderBy: [{ listaControlada: 'asc' }, { nomeComercial: 'asc' }],
  });

  return NextResponse.json({ produtos });
}

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      nomeComercial,
      principioAtivo,
      apresentacao,
      registroMs,
      dcb,
      listaControlada,
      unidadePadrao,
      isInsumo,
    } = body;

    if (!nomeComercial || !principioAtivo || !apresentacao || !listaControlada) {
      return NextResponse.json(
        { erro: 'Preencha nome comercial, princípio ativo, apresentação e lista controlada.' },
        { status: 400 }
      );
    }

    const unidadeValida = Object.values(UnidadeMedida).includes(unidadePadrao)
      ? (unidadePadrao as UnidadeMedida)
      : UnidadeMedida.UN;

    const criado = await prisma.produto.create({
      data: {
        nomeComercial: nomeComercial.trim(),
        principioAtivo: principioAtivo.trim().toUpperCase(),
        apresentacao: apresentacao.trim(),
        registroMs: registroMs?.trim() || null,
        dcb: dcb?.trim() || null,
        listaControlada: listaControlada as ListaControlada,
        unidadePadrao: unidadeValida,
        isInsumo: Boolean(isInsumo),
      },
    });

    return NextResponse.json({ sucesso: true, produto: criado }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        erro:
          error instanceof Error && error.message.includes('Unique')
            ? 'Já existe um medicamento cadastrado com este Registro MS.'
            : 'Erro ao cadastrar medicamento.',
      },
      { status: 422 }
    );
  }
}
