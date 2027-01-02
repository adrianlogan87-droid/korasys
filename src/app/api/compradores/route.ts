import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const digitos = q.replace(/\D/g, '');

  const compradores = await prisma.comprador.findMany({
    where: {
      AND: [
        { receitas: { some: { farmaciaId: sessao.farmaciaId } } },
        q
          ? {
              OR: [
                { nome: { contains: q, mode: 'insensitive' } },
                { numeroDocumento: { contains: q, mode: 'insensitive' } },
                ...(digitos.length >= 2 ? [{ cpf: { contains: digitos } }] : []),
              ],
            }
          : {},
      ],
    },
    include: {
      receitas: {
        where: { farmaciaId: sessao.farmaciaId },
        orderBy: { dataPrescricao: 'desc' },
        take: 10,
        include: {
          prescritor: { select: { nome: true, conselho: true, numero: true, uf: true } },
          paciente: { select: { nome: true } },
          movimentacoes: {
            take: 1,
            include: {
              loteEstoque: {
                include: { produto: { select: { nomeComercial: true, listaControlada: true } } },
              },
            },
          },
        },
      },
    },
    orderBy: { nome: 'asc' },
    take: 100,
  });

  return NextResponse.json({
    compradores: compradores.map((c) => ({
      id: c.id,
      nome: c.nome,
      documento: c.numeroDocumento,
      cpf: c.cpf || null,
      total: c.receitas.length,
      ultimaCompra: c.receitas[0]?.dataPrescricao.toISOString().split('T')[0] || null,
      historico: c.receitas.map((r) => ({
        id: r.id,
        data: r.dataPrescricao.toISOString().split('T')[0],
        notificacao: r.numeroNotificacao || 'S/N',
        medicamento: r.movimentacoes[0]?.loteEstoque.produto.nomeComercial || '-',
        lista: r.movimentacoes[0]?.loteEstoque.produto.listaControlada || '-',
        prescritor: r.prescritor.conselho + ' ' + r.prescritor.numero + '/' + r.prescritor.uf,
        paciente: r.paciente?.nome || c.nome,
      })),
    })),
  });
}