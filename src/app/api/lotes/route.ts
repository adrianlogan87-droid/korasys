// src/app/api/lotes/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const lotes = await prisma.loteEstoque.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      saldoAtual: { gt: 0 },
    },
    include: { produto: true },
    orderBy: { dataValidade: 'asc' },
  });

  return NextResponse.json({
    usuario: {
      nome: sessao.nome,
      perfil: sessao.perfil,
      crf: sessao.crfNumero ? `${sessao.crfNumero}/${sessao.crfUf}` : null,
    },
    lotes: lotes.map((l) => ({
      id: l.id,
      nomeComercial: `${l.produto.nomeComercial} (${l.produto.apresentacao})`,
      principioAtivo: l.produto.principioAtivo,
      lista: l.produto.listaControlada,
      numeroLote: l.numeroLote,
      validade: l.dataValidade.toISOString().split('T')[0],
      saldo: Number(l.saldoAtual),
    })),
  });
}
