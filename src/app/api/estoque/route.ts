// src/app/api/estoque/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const hoje = new Date();
  const msPorDia = 1000 * 60 * 60 * 24;

  const [lotesDb, movimentacoesDb] = await Promise.all([
    prisma.loteEstoque.findMany({
      where: { farmaciaId: sessao.farmaciaId },
      include: { produto: true },
      orderBy: { dataValidade: 'asc' }, // FEFO rigoroso
    }),
    prisma.movimentacao.findMany({
      where: { farmaciaId: sessao.farmaciaId },
      include: {
        loteEstoque: { include: { produto: true } },
        usuario: { select: { nome: true, crfNumero: true, crfUf: true } },
        receita: { select: { numeroNotificacao: true, tipoReceituario: true } },
      },
      orderBy: { dataMovimentacao: 'desc' },
      take: 50,
    }),
  ]);

  const lotes = lotesDb.map((l) => {
    const diasParaVencer = Math.floor(
      (l.dataValidade.getTime() - hoje.getTime()) / msPorDia
    );

    let statusValidade: 'VENCIDO' | 'CRITICO_30' | 'ALERTA_90' | 'NORMAL' = 'NORMAL';
    if (diasParaVencer < 0) statusValidade = 'VENCIDO';
    else if (diasParaVencer <= 30) statusValidade = 'CRITICO_30';
    else if (diasParaVencer <= 90) statusValidade = 'ALERTA_90';

    return {
      id: l.id,
      nomeComercial: l.produto.nomeComercial,
      principioAtivo: l.produto.principioAtivo,
      apresentacao: l.produto.apresentacao,
      registroMs: l.produto.registroMs,
      lista: l.produto.listaControlada,
      numeroLote: l.numeroLote,
      validade: l.dataValidade.toISOString().split('T')[0],
      diasParaVencer,
      statusValidade,
      saldoAtual: Number(l.saldoAtual),
      unidade: l.unidadeMedida,
    };
  });

  const movimentacoes = movimentacoesDb.map((m) => ({
    id: m.id,
    data: m.dataMovimentacao.toISOString(),
    tipo: m.tipo,
    produto: m.loteEstoque.produto.nomeComercial,
    lista: m.loteEstoque.produto.listaControlada,
    lote: m.loteEstoque.numeroLote,
    quantidade: Number(m.quantidade),
    saldoAnterior: Number(m.saldoAnterior),
    saldoPosterior: Number(m.saldoPosterior),
    operador: m.usuario.crfNumero
      ? `${m.usuario.nome} (CRF ${m.usuario.crfNumero}/${m.usuario.crfUf})`
      : m.usuario.nome,
    observacao: m.observacao,
    estornada: m.estornada,
    motivoEstorno: m.motivoEstorno,
    enviadaSngpc: Boolean(m.envioSngpcId),
    receitaRef: m.receita?.numeroNotificacao || null,
  }));

  return NextResponse.json({
    perfilUsuario: sessao.perfil,
    lotes,
    movimentacoes,
  });
}
