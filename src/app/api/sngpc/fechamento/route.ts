// src/app/api/sngpc/fechamento/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

const MAPA_TIPO_RECEITA_XML: Record<string, string> = {
  RECEITA_CONTROLE_ESPECIAL: '1',
  NOTIFICACAO_B: '2',
  NOTIFICACAO_A: '3',
  NOTIFICACAO_ESPECIAL: '4',
  RECEITA_ANTIMICROBIANO: '5',
  RECEITA_DIGITAL_SNCR: '1',
};

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const pendentes = await prisma.movimentacao.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      envioSngpcId: null,
      estornada: false,
      tipo: { in: ['ENTRADA_NFE', 'SAIDA_VENDA', 'PERDA_VENCIMENTO', 'PERDA_AVARIA'] },
    },
    include: {
      loteEstoque: { include: { produto: true } },
      receita: { include: { prescritor: true, comprador: true } },
    },
    orderBy: { dataMovimentacao: 'asc' },
  });

  return NextResponse.json({ totalPendentes: pendentes.length, movimentacoes: pendentes });
}

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const { dataInicio, dataFim } = await req.json();

    const [farmacia, usuarioTransmissor] = await Promise.all([
      prisma.farmacia.findUniqueOrThrow({ where: { id: sessao.farmaciaId } }),
      prisma.usuario.findUniqueOrThrow({ where: { id: sessao.userId } }),
    ]);

    const movs = await prisma.movimentacao.findMany({
      where: {
        farmaciaId: sessao.farmaciaId,
        envioSngpcId: null,
        estornada: false,
        dataMovimentacao: {
          gte: new Date(`${dataInicio}T00:00:00Z`),
          lte: new Date(`${dataFim}T23:59:59Z`),
        },
      },
      include: {
        loteEstoque: { include: { produto: true } },
        receita: { include: { prescritor: true, comprador: true } },
      },
    });

    const entradas = movs
      .filter((m) => m.tipo === 'ENTRADA_NFE')
      .map((m) => ({
        numero_nota_fiscal: m.chaveNfeEntrada?.slice(25, 34) || '000001',
        tipo_operacao_nota: '1',
        cnpj_origem: m.cnpjDestinoOrigem || '00000000000100',
        data_recebimento: m.dataMovimentacao.toISOString().split('T')[0],
        registro_ms: m.loteEstoque.produto.registroMs || '',
        numero_lote: m.loteEstoque.numeroLote,
        quantidade: Number(m.quantidade),
      }));

    const saidas_venda = movs
      .filter((m) => m.tipo === 'SAIDA_VENDA' && m.receita)
      .map((m) => ({
        tipo_receituario: MAPA_TIPO_RECEITA_XML[m.receita!.tipoReceituario] || '1',
        numero_notificacao: m.receita!.numeroNotificacao,
        data_prescricao: m.receita!.dataPrescricao.toISOString().split('T')[0],
        prescritor_nome: m.receita!.prescritor.nome,
        prescritor_conselho: m.receita!.prescritor.conselho,
        prescritor_numero: m.receita!.prescritor.numero,
        prescritor_uf: m.receita!.prescritor.uf,
        comprador_nome: m.receita!.comprador.nome,
        comprador_tipo_doc: '1',
        comprador_num_doc: m.receita!.comprador.numeroDocumento,
        comprador_orgao_emissor: m.receita!.comprador.orgaoEmissor || 'SSP',
        comprador_uf_doc: m.receita!.comprador.ufDocumento || farmacia.uf,
        data_venda: m.dataMovimentacao.toISOString().split('T')[0],
        registro_ms: m.loteEstoque.produto.registroMs || '',
        numero_lote: m.loteEstoque.numeroLote,
        quantidade: Number(m.quantidade),
        uso_prolongado: m.receita!.usoProlongado,
      }));

    const xmlBaseUrl = process.env.XML_SERVICE_URL || 'http://127.0.0.1:8000';
    const pyRes = await fetch(xmlBaseUrl + '/api/sngpc/gerar-xml', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cnpj_emissor: farmacia.cnpj,
        cpf_transmissor: usuarioTransmissor.cpf,
        data_inicio: dataInicio,
        data_fim: dataFim,
        entradas,
        saidas_venda,
        perdas: [],
      }),
    });

    const xmlResult = await pyRes.json();
    if (!pyRes.ok || !xmlResult.valido_xsd) {
      return NextResponse.json(
        { sucesso: false, erros: xmlResult.erros_xsd || ['Falha ao validar XML SNGPC.'] },
        { status: 422 }
      );
    }

    const envio = await prisma.$transaction(async (tx) => {
      const criado = await tx.envioSNGPC.create({
        data: {
          farmaciaId: sessao.farmaciaId,
          usuarioEnvioId: sessao.userId,
          tipoArquivo: 'MOVIMENTACAO',
          dataInicioPeriodo: new Date(`${dataInicio}T00:00:00Z`),
          dataFimPeriodo: new Date(`${dataFim}T23:59:59Z`),
          status: 'PENDENTE_ENVIO',
          xmlGerado: xmlResult.xml_string,
          hashMd5Xml: xmlResult.hash_md5,
        },
      });

      if (movs.length > 0) {
        await tx.movimentacao.updateMany({
          where: { id: { in: movs.map((m) => m.id) } },
          data: { envioSngpcId: criado.id },
        });
      }

      return criado;
    });

    return NextResponse.json({
      sucesso: true,
      envioId: envio.id,
      hashMd5: xmlResult.hash_md5,
      xml: xmlResult.xml_string,
    });
  } catch (error) {
    return NextResponse.json(
      { sucesso: false, erros: [error instanceof Error ? error.message : 'Erro no fechamento SNGPC.'] },
      { status: 500 }
    );
  }
}
