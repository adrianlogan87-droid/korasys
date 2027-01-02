import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const nome = (searchParams.get('nome') || '').trim();
  const cnpj = (searchParams.get('cnpj') || '').replace(/\D/g, '');

  const notas = await prisma.notaFiscalEntrada.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      AND: [
        nome ? { nomeFornecedor: { contains: nome, mode: 'insensitive' } } : {},
        cnpj ? { cnpjFornecedor: { contains: cnpj } } : {},
      ],
    },
    include: {
      itens: { select: { id: true } },
    },
    orderBy: { dataEntrada: 'desc' },
    take: 500,
  });

  const agrupados = new Map<
    string,
    {
      cnpj: string;
      nome: string;
      totalNotas: number;
      ultimaEntrada: string;
      historico: Array<{
        id: string;
        numeroNota: string;
        chaveAcesso: string;
        dataEntrada: string;
        qtdItens: number;
      }>;
    }
  >();

  for (const n of notas) {
    const dataIso = n.dataEntrada.toISOString();
    if (!agrupados.has(n.cnpjFornecedor)) {
      agrupados.set(n.cnpjFornecedor, {
        cnpj: n.cnpjFornecedor,
        nome: n.nomeFornecedor,
        totalNotas: 0,
        ultimaEntrada: dataIso,
        historico: [],
      });
    }

    const item = agrupados.get(n.cnpjFornecedor)!;
    item.totalNotas += 1;
    if (item.historico.length < 15) {
      item.historico.push({
        id: n.id,
        numeroNota: n.numeroNota,
        chaveAcesso: n.chaveAcesso,
        dataEntrada: dataIso,
        qtdItens: n.itens.length,
      });
    }
  }

  const lista = Array.from(agrupados.values()).sort((a, b) => a.nome.localeCompare(b.nome));
  return NextResponse.json({ fornecedores: lista });
}