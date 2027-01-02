import { NextRequest, NextResponse } from 'next/server';
import { ListaControlada } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const nome = (searchParams.get('nome') || '').trim();
  const ean = (searchParams.get('ean') || '').replace(/\D/g, '');
  const ms = (searchParams.get('ms') || '').replace(/\D/g, '');
  const lista = (searchParams.get('lista') || '').trim().toUpperCase();

  const listaValida = Object.values(ListaControlada).includes(lista as ListaControlada)
    ? (lista as ListaControlada)
    : undefined;

  const produtos = await prisma.produto.findMany({
    where: {
      ativo: true,
      AND: [
        nome
          ? {
              OR: [
                { nomeComercial: { contains: nome, mode: 'insensitive' } },
                { principioAtivo: { contains: nome, mode: 'insensitive' } },
                { laboratorio: { contains: nome, mode: 'insensitive' } },
              ],
            }
          : {},
        ean ? { codigoBarrasEan: { contains: ean } } : {},
        ms ? { registroMs: { contains: ms } } : {},
        listaValida ? { listaControlada: listaValida } : {},
      ],
    },
    include: {
      estoques: {
        where: { farmaciaId: sessao.farmaciaId, saldoAtual: { gt: 0 } },
        select: { saldoAtual: true },
      },
    },
    orderBy: [{ listaControlada: 'asc' }, { nomeComercial: 'asc' }],
    take: 300,
  });

  return NextResponse.json({
    medicamentos: produtos.map((p) => ({
      id: p.id,
      nomeComercial: p.nomeComercial,
      principioAtivo: p.principioAtivo,
      apresentacao: p.apresentacao,
      laboratorio: p.laboratorio || '—',
      registroMs: p.registroMs || '—',
      codigoBarrasEan: p.codigoBarrasEan || '—',
      listaControlada: p.listaControlada,
      unidadePadrao: p.unidadePadrao,
      saldoLoja: p.estoques.reduce((acc, e) => acc + Number(e.saldoAtual), 0),
    })),
  });
}