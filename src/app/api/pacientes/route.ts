import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();

  const receitas = await prisma.receita.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      pacienteId: { not: null },
      ...(q
        ? {
            paciente: {
              nome: { contains: q, mode: 'insensitive' },
            },
          }
        : {}),
    },
    include: {
      paciente: true,
      comprador: { select: { nome: true } },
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
      dataNascimento: string | null;
      sexo: string;
      total: number;
      ultimoAtendimento: string | null;
      historico: Array<{
        id: string;
        data: string;
        notificacao: string;
        medicamento: string;
        lista: string;
        prescritor: string;
        comprador: string;
      }>;
    }
  >();

  for (const r of receitas) {
    if (!r.paciente) continue;
    const pac = r.paciente;
    const chave = pac.id;
    const dataStr = r.dataPrescricao.toISOString().split('T')[0];

    if (!agrupados.has(chave)) {
      agrupados.set(chave, {
        id: pac.id,
        nome: pac.nome,
        dataNascimento: pac.dataNascimento ? pac.dataNascimento.toISOString().split('T')[0] : null,
        sexo: pac.sexo === 'M' ? 'Masculino' : pac.sexo === 'F' ? 'Feminino' : '—',
        total: 0,
        ultimoAtendimento: dataStr,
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
        comprador: r.comprador.nome,
      });
    }
  }

  const lista = Array.from(agrupados.values()).sort((a, b) => a.nome.localeCompare(b.nome));
  return NextResponse.json({ pacientes: lista.slice(0, 100) });
}