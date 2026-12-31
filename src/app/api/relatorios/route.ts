// src/app/api/relatorios/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const { tipo, dataInicio, dataFim } = await req.json();

  const [farmacia, usuarioRt] = await Promise.all([
    prisma.farmacia.findUniqueOrThrow({ where: { id: sessao.farmaciaId } }),
    prisma.usuario.findFirst({
      where: { farmaciaId: sessao.farmaciaId, perfil: 'FARMACEUTICO_RT' },
    }),
  ]);

  const dadosFarmacia = {
    razao_social: farmacia.razaoSocial,
    cnpj: farmacia.cnpj,
    inscricao_estadual: farmacia.inscricaoEstadual || '',
    afe: farmacia.autorizacaoFuncionamento || '',
    endereco: farmacia.endereco,
    cidade_uf: `${farmacia.cidade}/${farmacia.uf}`,
    rt_nome: usuarioRt?.nome || sessao.nome,
    rt_crf: usuarioRt?.crfNumero ? `${usuarioRt.crfNumero}/${usuarioRt.crfUf}` : 'N/I',
  };

  const inicio = new Date(`${dataInicio}T00:00:00Z`);
  const fim = new Date(`${dataFim}T23:59:59Z`);

  if (tipo === 'BMPO') {
    const produtos = await prisma.produto.findMany({
      where: {
        estoques: { some: { farmaciaId: sessao.farmaciaId } },
      },
      include: {
        estoques: {
          where: { farmaciaId: sessao.farmaciaId },
          include: {
            movimentacoes: {
              where: { estornada: false },
              orderBy: { dataMovimentacao: 'asc' },
            },
          },
        },
      },
    });

    const itens = produtos.map((prod) => {
      let entradas = 0;
      let saidas_venda = 0;
      let perdas = 0;
      let estoque_final = 0;

      for (const lote of prod.estoques) {
        estoque_final += Number(lote.saldoAtual);
        for (const mov of lote.movimentacoes) {
          if (mov.dataMovimentacao >= inicio && mov.dataMovimentacao <= fim) {
            const qtd = Number(mov.quantidade);
            if (mov.tipo.startsWith('ENTRADA_')) entradas += qtd;
            else if (mov.tipo === 'SAIDA_VENDA' || mov.tipo === 'SAIDA_TRANSFERENCIA') saidas_venda += qtd;
            else if (mov.tipo.startsWith('PERDA_')) perdas += qtd;
          }
        }
      }

      const estoque_inicial = Math.max(0, estoque_final - entradas + saidas_venda + perdas);

      return {
        lista: prod.listaControlada,
        registro_ms: prod.registroMs || '-',
        nome_medicamento: `${prod.nomeComercial} ${prod.apresentacao}`,
        principio_ativo: prod.principioAtivo,
        estoque_inicial,
        entradas,
        saidas_venda,
        perdas,
        estoque_final,
      };
    });

    const pyRes = await fetch(${process.env.XML_SERVICE_URL || ${process.env.XML_SERVICE_URL || 'http://127.0.0.1:8000'}'}/api/relatorios/bmpo-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia: dadosFarmacia,
        titulo_periodo: `${dataInicio} a ${dataFim}`,
        itens,
      }),
    });

    const pdfBuffer = await pyRes.arrayBuffer();
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="BMPO_${dataInicio}_a_${dataFim}.pdf"`,
      },
    });
  }

  // RMNRA (Lista A) ou RMNRB2 (Lista B2)
  const listasFiltro = tipo === 'RMNRA' ? ['A1', 'A2', 'A3'] : ['B2'];
  const vendas = await prisma.movimentacao.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      tipo: 'SAIDA_VENDA',
      estornada: false,
      dataMovimentacao: { gte: inicio, lte: fim },
      loteEstoque: {
        produto: { listaControlada: { in: listasFiltro as never[] } },
      },
    },
    include: {
      loteEstoque: { include: { produto: true } },
      receita: { include: { prescritor: true, comprador: true } },
    },
    orderBy: { dataMovimentacao: 'asc' },
  });

  const itensRmnr = vendas.map((v) => ({
    data_dispensacao: v.dataMovimentacao.toISOString().split('T')[0],
    numero_notificacao: v.receita?.numeroNotificacao || 'N/I',
    data_prescricao: v.receita?.dataPrescricao.toISOString().split('T')[0] || '-',
    prescritor_conselho_uf: v.receita
      ? `${v.receita.prescritor.conselho} ${v.receita.prescritor.numero}/${v.receita.prescritor.uf}`
      : '-',
    medicamento: `${v.loteEstoque.produto.nomeComercial} ${v.loteEstoque.produto.apresentacao}`,
    quantidade: Number(v.quantidade),
    comprador_nome: v.receita?.comprador.nome || '-',
  }));

  const pyRes = await fetch(${process.env.XML_SERVICE_URL || ${process.env.XML_SERVICE_URL || 'http://127.0.0.1:8000'}'}/api/relatorios/rmnr-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmacia: dadosFarmacia,
      tipo_relacao: tipo === 'RMNRA' ? 'RMNRA (Lista A1/A2/A3)' : 'RMNRB2 (Lista B2)',
      mes_referencia: `${dataInicio} a ${dataFim}`,
      itens: itensRmnr,
    }),
  });

  const pdfBuffer = await pyRes.arrayBuffer();
  return new NextResponse(pdfBuffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${tipo}_${dataInicio}_a_${dataFim}.pdf"`,
    },
  });
}
