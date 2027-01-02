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
      itens: {
        include: {
          produto: {
            select: { nomeComercial: true, listaControlada: true, registroMs: true },
          },
        },
      },
    },
    orderBy: { dataEntrada: 'desc' },
    take: 100,
  });

  return NextResponse.json({
    notas: notas.map((n) => ({
      id: n.id,
      chaveAcesso: n.chaveAcesso,
      numeroNota: n.numeroNota,
      cnpjFornecedor: n.cnpjFornecedor,
      nomeFornecedor: n.nomeFornecedor,
      dataEntrada: n.dataEntrada.toISOString(),
      itens: n.itens.map((i) => ({
        id: i.id,
        medicamento: i.produto.nomeComercial,
        lista: i.produto.listaControlada,
        registroMs: i.produto.registroMs || '-',
        lote: i.numeroLote,
        validade: i.dataValidade.toISOString().split('T')[0],
        quantidade: Number(i.quantidade),
      })),
    })),
  });
}