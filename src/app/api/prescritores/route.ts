import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const conselho = (searchParams.get('conselho') || '').trim().toUpperCase();

  const prescritores = await prisma.prescritor.findMany({
    where: {
      AND: [
        q ? { OR: [
          { nome: { contains: q, mode: 'insensitive' } },
          { numero: { contains: q, mode: 'insensitive' } },
          { uf: { contains: q, mode: 'insensitive' } },
        ] } : {},
        ['CRM', 'CRO', 'CRMV', 'RMS'].includes(conselho) ? { conselho: conselho as never } : {},
      ],
    },
    include: {
      receitas: {
        where: { farmaciaId: sessao.farmaciaId },
        orderBy: { dataPrescricao: 'desc' },
        take: 10,
        include: {
          comprador: { select: { nome: true } },
          movimentacoes: {
            take: 1,
            include: { loteEstoque: { include: { produto: { select: { nomeComercial: true, listaControlada: true } } } } },
          },
        },
      },
    },
    orderBy: { nome: 'asc' },
    take: 100,
  });

  return NextResponse.json({
    prescritores: prescritores.map((p) => ({
      id: p.id,
      nome: p.nome,
      conselho: p.conselho,
      numero: p.numero,
      uf: p.uf,
      total: p.receitas.length,
      ultima: p.receitas[0]?.dataPrescricao.toISOString().split('T')[0] || null,
      historico: p.receitas.map((r) => ({
        id: r.id,
        data: r.dataPrescricao.toISOString().split('T')[0],
        notificacao: r.numeroNotificacao || 'S/N',
        comprador: r.comprador.nome,
        medicamento: r.movimentacoes[0]?.loteEstoque.produto.nomeComercial || '-',
        lista: r.movimentacoes[0]?.loteEstoque.produto.listaControlada || '-',
      })),
    })),
  });
}
