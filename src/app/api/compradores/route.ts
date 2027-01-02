import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const digitos = q.replace(/\D/g, '');

  const receitas = await prisma.receita.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      ...(q
        ? {
            comprador: {
              OR: [
                { nome: { contains: q, mode: 'insensitive' } },
                { numeroDocumento: { contains: q, mode: 'insensitive' } },
                ...(digitos.length >= 2 ? [{ cpf: { contains: digitos } }] : []),
              ],
            },
          }
        : {}),
    },
    include: {
      comprador: true,
      paciente: true,
      prescritor: { select: { nome: true, conselho: true, numero: true, uf: true } },
      movimentacoes: {
        take: 1,
        include: {
          loteEstoque: {
            include: { produto: { select: { nomeComercial: true, listaControlada: true } } },
          },
        },
      },
    },
    orderBy: { dataPrescricao: 'desc' },
    take: 300,
  });

  const agrupados = new Map<
    string,
    {
      id: string;
      nome: string;
      documento: string;
      cpf: string | null;
      total: number;
      ultimaCompra: string | null;
      historico: Array<{
        id: string;
        data: string;
        notificacao: string;
        medicamento: string;
        lista: string;
        prescritor: string;
        paciente: string;
      }>;
    }
  >();

  for (const r of receitas) {
    const comp = r.comprador;
    const chave = comp.cpf || `${comp.nome.toLowerCase()}-${comp.numeroDocumento}`;
    const dataStr = r.dataPrescricao.toISOString().split('T')[0];

    if (!agrupados.has(chave)) {
      agrupados.set(chave, {
        id: comp.id,
        nome: comp.nome,
        documento: comp.numeroDocumento,
        cpf: comp.cpf || null,
        total: 0,
        ultimaCompra: dataStr,
        historico: [],
      });
    }

    const item = agrupados.get(chave)!;
    item.total += 1;
    if (item.historico.length < 10) {
      item.historico.push({
        id: r.id,
        data: dataStr,
        notificacao: r.numeroNotificacao || 'S/N',
        medicamento: r.movimentacoes[0]?.loteEstoque.produto.nomeComercial || '-',
        lista: r.movimentacoes[0]?.loteEstoque.produto.listaControlada || '-',
        prescritor: `${r.prescritor.conselho} ${r.prescritor.numero}/${r.prescritor.uf}`,
        paciente: r.paciente?.nome || comp.nome,
      });
    }
  }

  const lista = Array.from(agrupados.values()).sort((a, b) => a.nome.localeCompare(b.nome));
  return NextResponse.json({ compradores: lista.slice(0, 100) });
}