// src/app/api/dashboard/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'NÃ£o autenticado.' }, { status: 401 });
  }

  const hoje = new Date();
  const trintaDiasAtras = new Date(hoje.getTime() - 30 * 24 * 60 * 60 * 1000);
  const noventaDiasFrente = new Date(hoje.getTime() + 90 * 24 * 60 * 60 * 1000);

  const [
    totalVendas30d,
    pendentesSngpc,
    ultimoEnvioSngpc,
    lotesAlerta,
    ultimasMovs,
    vendasPorListaRaw,
  ] = await Promise.all([
    prisma.movimentacao.count({
      where: {
        farmaciaId: sessao.farmaciaId,
        tipo: 'SAIDA_VENDA',
        estornada: false,
        dataMovimentacao: { gte: trintaDiasAtras },
      },
    }),
    prisma.movimentacao.count({
      where: {
        farmaciaId: sessao.farmaciaId,
        envioSngpcId: null,
        estornada: false,
        tipo: { in: ['ENTRADA_NFE', 'SAIDA_VENDA', 'PERDA_VENCIMENTO', 'PERDA_AVARIA'] },
      },
    }),
    prisma.envioSNGPC.findFirst({
      where: { farmaciaId: sessao.farmaciaId },
      orderBy: { dataFimPeriodo: 'desc' },
    }),
    prisma.loteEstoque.findMany({
      where: {
        farmaciaId: sessao.farmaciaId,
        saldoAtual: { gt: 0 },
        dataValidade: { lte: noventaDiasFrente },
      },
      include: { produto: true },
      orderBy: { dataValidade: 'asc' },
      take: 6,
    }),
    prisma.movimentacao.findMany({
      where: { farmaciaId: sessao.farmaciaId },
      include: {
        loteEstoque: { include: { produto: true } },
        usuario: { select: { nome: true, crfNumero: true } },
      },
      orderBy: { dataMovimentacao: 'desc' },
      take: 6,
    }),
    prisma.movimentacao.findMany({
      where: {
        farmaciaId: sessao.farmaciaId,
        tipo: 'SAIDA_VENDA',
        estornada: false,
        dataMovimentacao: { gte: trintaDiasAtras },
      },
      include: {
        loteEstoque: {
          include: { produto: { select: { listaControlada: true } } },
        },
      },
    }),
  ]);

  const contagemListas: Record<string, number> = {};
  for (const mov of vendasPorListaRaw) {
    const lista = mov.loteEstoque.produto.listaControlada;
    contagemListas[lista] = (contagemListas[lista] || 0) + Number(mov.quantidade);
  }

  const distribuicaoListas = Object.entries(contagemListas)
    .map(([lista, quantidade]) => ({ lista, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade);

  const msPorDia = 1000 * 60 * 60 * 24;

  return NextResponse.json({
    kpis: {
      totalVendas30d,
      pendentesSngpc,
      lotesEmAlerta: lotesAlerta.length,
      ultimoEnvioData: ultimoEnvioSngpc?.dataFimPeriodo.toISOString() || null,
    },
    distribuicaoListas,
    lotesAlerta: lotesAlerta.map((l) => ({
      id: l.id,
      produto: l.produto.nomeComercial,
      lista: l.produto.listaControlada,
      lote: l.numeroLote,
      validade: l.dataValidade.toISOString().split('T')[0],
      diasRestantes: Math.floor((l.dataValidade.getTime() - hoje.getTime()) / msPorDia),
      saldo: Number(l.saldoAtual),
    })),
    ultimasMovs: ultimasMovs.map((m) => ({
      id: m.id,
      data: m.dataMovimentacao.toISOString(),
      tipo: m.tipo,
      produto: m.loteEstoque.produto.nomeComercial,
      lote: m.loteEstoque.numeroLote,
      quantidade: Number(m.quantidade),
      operador: m.usuario.nome,
      estornada: m.estornada,
    })),
  });
}
