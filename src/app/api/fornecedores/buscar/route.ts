import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const digitos = q.replace(/\D/g, '');

  if (q.length < 3 && digitos.length < 3) {
    return NextResponse.json({ fornecedores: [] });
  }

  const notas = await prisma.notaFiscalEntrada.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      OR: [
        ...(q.length >= 3 ? [{ nomeFornecedor: { contains: q, mode: 'insensitive' as const } }] : []),
        ...(digitos.length >= 3 ? [{ cnpjFornecedor: { contains: digitos } }] : []),
      ],
    },
    select: {
      cnpjFornecedor: true,
      nomeFornecedor: true,
    },
    orderBy: { dataEntrada: 'desc' },
    take: 40,
  });

  const mapa = new Map<string, { cnpj: string; nome: string }>();
  for (const n of notas) {
    if (!mapa.has(n.cnpjFornecedor)) {
      mapa.set(n.cnpjFornecedor, {
        cnpj: n.cnpjFornecedor,
        nome: n.nomeFornecedor,
      });
    }
  }

  return NextResponse.json({
    fornecedores: Array.from(mapa.values()).slice(0, 8),
  });
}