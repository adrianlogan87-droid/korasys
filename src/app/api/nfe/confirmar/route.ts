// src/app/api/nfe/confirmar/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';
import { InventoryLedgerService } from '@/domain/inventory-ledger';

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { chaveAcesso, cnpjEmitente, dataRecebimento, itens } = body;

    const itensParaEntrada = [];

    for (const item of itens) {
      if (!item.registro_ms) continue;

      const produto = await prisma.produto.findUnique({
        where: { registroMs: item.registro_ms },
      });

      if (!produto) {
        return NextResponse.json(
          {
            sucesso: false,
            erro: `Medicamento com Registro MS ${item.registro_ms} (${item.descricao}) não está cadastrado no catálogo sanitário.`,
          },
          { status: 422 }
        );
      }

      for (const lote of item.lotes) {
        itensParaEntrada.push({
          produtoId: produto.id,
          numeroLote: lote.numero_lote,
          dataFabricacao: lote.data_fabricacao ? new Date(lote.data_fabricacao) : null,
          dataValidade: new Date(lote.data_validade),
          quantidade: Number(lote.quantidade),
        });
      }
    }

    if (itensParaEntrada.length === 0) {
      return NextResponse.json(
        { sucesso: false, erro: 'Nenhum item controlado com tag <rastro> válido encontrado.' },
        { status: 400 }
      );
    }

    const ledger = new InventoryLedgerService(prisma);
    const movs = await ledger.registrarEntradaNfe({
      farmaciaId: sessao.farmaciaId,
      usuarioId: sessao.userId,
      chaveNfe: chaveAcesso,
      cnpjFornecedor: cnpjEmitente,
      dataRecebimento: new Date(dataRecebimento),
      itens: itensParaEntrada,
    });

    return NextResponse.json({ sucesso: true, totalLotesImportados: movs.length });
  } catch (error) {
    return NextResponse.json(
      { sucesso: false, erro: error instanceof Error ? error.message : 'Erro ao importar NF-e.' },
      { status: 500 }
    );
  }
}
