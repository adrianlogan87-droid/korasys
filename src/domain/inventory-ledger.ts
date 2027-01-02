// src/domain/inventory-ledger.ts
import {
  PrismaClient,
  Prisma,
  TipoMovimentacao,
  ListaControlada,
} from '@prisma/client';
import {
  validarDispensacaoSanitaria,
  DadosReceitaInput,
  ItemDispensacaoInput,
  RegraSanitariaInput,
} from './sanitary-rules';

export class SanitaryBlockError extends Error {
  public erros: string[];
  public alertas: string[];

  constructor(erros: string[], alertas: string[] = []) {
    super(`Bloqueio Sanitário: ${erros.join(' | ')}`);
    this.name = 'SanitaryBlockError';
    this.erros = erros;
    this.alertas = alertas;
  }
}

export class InventoryLedgerService {
  constructor(private prisma: PrismaClient) {}

  /**
   * 1. ENTRADA DE NOTA FISCAL (NF-e)
   * Cria ou incrementa o lote físico e registra a entrada imutável no ledger.
   */
  async registrarEntradaNfe(params: {
    farmaciaId: string;
    usuarioId: string;
    chaveNfe: string;
    cnpjFornecedor: string;
    dataRecebimento: Date;
    itens: Array<{
      produtoId: string;
      numeroLote: string;
      dataFabricacao?: Date | null;
      dataValidade: Date;
      quantidade: number;
    }>;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const movimentacoesCriadas = [];

      for (const item of params.itens) {
        if (item.quantidade <= 0) {
          throw new Error(`Quantidade inválida para o lote ${item.numeroLote}`);
        }

        const produto = await tx.produto.findUniqueOrThrow({
          where: { id: item.produtoId },
        });

        const loteExistente = await tx.loteEstoque.findUnique({
          where: {
            farmaciaId_produtoId_numeroLote_dataValidade: {
              farmaciaId: params.farmaciaId,
              produtoId: item.produtoId,
              numeroLote: item.numeroLote,
              dataValidade: item.dataValidade,
            },
          },
        });

        const saldoAnterior = loteExistente
          ? Number(loteExistente.saldoAtual)
          : 0;
        const saldoPosterior = saldoAnterior + item.quantidade;

        const loteAtualizado = loteExistente
          ? await tx.loteEstoque.update({
              where: { id: loteExistente.id },
              data: { saldoAtual: new Prisma.Decimal(saldoPosterior) },
            })
          : await tx.loteEstoque.create({
              data: {
                farmaciaId: params.farmaciaId,
                produtoId: item.produtoId,
                numeroLote: item.numeroLote,
                dataFabricacao: item.dataFabricacao ?? null,
                dataValidade: item.dataValidade,
                unidadeMedida: produto.unidadePadrao,
                saldoAtual: new Prisma.Decimal(saldoPosterior),
              },
            });

        const mov = await tx.movimentacao.create({
          data: {
            farmaciaId: params.farmaciaId,
            loteEstoqueId: loteAtualizado.id,
            tipo: TipoMovimentacao.ENTRADA_NFE,
            quantidade: new Prisma.Decimal(item.quantidade),
            saldoAnterior: new Prisma.Decimal(saldoAnterior),
            saldoPosterior: new Prisma.Decimal(saldoPosterior),
            dataMovimentacao: params.dataRecebimento,
            usuarioId: params.usuarioId,
            chaveNfeEntrada: params.chaveNfe,
            cnpjDestinoOrigem: params.cnpjFornecedor,
          },
        });

        movimentacoesCriadas.push(mov);
      }

      return movimentacoesCriadas;
    });
  }

  /**
   * 2. DISPENSAÇÃO / SAÍDA POR VENDA
   * Executa o motor de regras da Portaria 344/98 e RDC 471/2021 antes de baixar estoque.
   */
  async registrarDispensacaoVenda(params: {
    farmaciaId: string;
    usuarioId: string;
    dataVenda: Date;
    receita: DadosReceitaInput & {
      codigoValidacaoSncr?: string | null;
      imagemReceitaUrl?: string | null;
      prescritorNome: string;
      compradorTipoDoc: string;
      compradorOrgaoEmissor?: string;
      compradorUfDoc?: string;
      compradorEndereco?: string;
    compradorCep?: string;
    compradorCidade?: string;
    compradorUf?: string;
    compradorTelefone?: string;
    };
    itens: Array<{
      loteEstoqueId: string;
      quantidade: number;
      diasTratamentoPrescrito?: number;
      isInjetavel?: boolean;
    }>;
  }) {
    const [farmacia, regrasDb] = await Promise.all([
      this.prisma.farmacia.findUniqueOrThrow({ where: { id: params.farmaciaId } }),
      this.prisma.regraSanitariaLista.findMany(),
    ]);

    const regrasMap = new Map<ListaControlada, RegraSanitariaInput>();
    for (const r of regrasDb) {
      regrasMap.set(r.lista, r);
    }

    const lotesDb = await this.prisma.loteEstoque.findMany({
      where: {
        id: { in: params.itens.map((i) => i.loteEstoqueId) },
        farmaciaId: params.farmaciaId,
      },
      include: { produto: true },
    });

    if (lotesDb.length !== params.itens.length) {
      throw new Error('Um ou mais lotes informados não pertencem a esta farmácia.');
    }

    let notificacaoJaUtilizada = false;
    if (params.receita.numeroNotificacao) {
      const existente = await this.prisma.receita.findFirst({
        where: {
          farmaciaId: params.farmaciaId,
          numeroNotificacao: params.receita.numeroNotificacao,
        },
      });
      notificacaoJaUtilizada = Boolean(existente);
    }

    const itensValidacao: ItemDispensacaoInput[] = params.itens.map((item) => {
      const lote = lotesDb.find((l) => l.id === item.loteEstoqueId)!;
      return {
        nomeComercial: lote.produto.nomeComercial,
        listaControlada: lote.produto.listaControlada,
        quantidadeSolicitada: item.quantidade,
        diasTratamentoPrescrito: item.diasTratamentoPrescrito,
        isInjetavel: item.isInjetavel,
        lote: {
          numeroLote: lote.numeroLote,
          dataValidade: lote.dataValidade,
          saldoAtual: Number(lote.saldoAtual),
        },
      };
    });

    const validacao = validarDispensacaoSanitaria(
      params.receita,
      itensValidacao,
      regrasMap,
      {
        ufFarmacia: farmacia.uf,
        dataVenda: params.dataVenda,
        notificacaoJaUtilizada,
      }
    );

    if (!validacao.valido) {
      throw new SanitaryBlockError(validacao.erros, validacao.alertas);
    }

    return this.prisma.$transaction(async (tx) => {
      const prescritor = await tx.prescritor.upsert({
        where: {
          conselho_numero_uf: {
            conselho: params.receita.prescritor.conselho,
            numero: params.receita.prescritor.numero,
            uf: params.receita.prescritor.uf.toUpperCase(),
          },
        },
        update: { nome: params.receita.prescritorNome },
        create: {
          nome: params.receita.prescritorNome,
          conselho: params.receita.prescritor.conselho,
          numero: params.receita.prescritor.numero,
          uf: params.receita.prescritor.uf.toUpperCase(),
        },
      });

      const comprador = await tx.pessoa.create({
        data: {
          nome: params.receita.comprador!.nome!,
          cpf: params.receita.comprador?.cpf ?? null,
          tipoDocumento: params.receita.compradorTipoDoc,
          numeroDocumento: params.receita.comprador!.numeroDocumento!,
          orgaoEmissor: params.receita.compradorOrgaoEmissor ?? null,
          ufDocumento: params.receita.compradorUfDoc ?? null,
          endereco: params.receita.compradorEndereco ?? null,
        cep: params.receita.compradorCep ?? null,
        cidade: params.receita.compradorCidade ?? null,
        uf: params.receita.compradorUf ?? null,
        telefone: params.receita.compradorTelefone ?? null,
        },
      });

      let pacienteId: string | null = null;
      if (params.receita.paciente?.nome) {
        const paciente = await tx.pessoa.create({
          data: {
            nome: params.receita.paciente.nome,
            numeroDocumento: params.receita.comprador!.numeroDocumento!,
            dataNascimento: params.receita.paciente.dataNascimento ?? null,
            sexo: params.receita.paciente.sexo ?? null,
          },
        });
        pacienteId = paciente.id;
      }

      const receitaCriada = await tx.receita.create({
        data: {
          farmaciaId: params.farmaciaId,
          tipoReceituario: params.receita.tipoReceituario,
          numeroNotificacao: params.receita.numeroNotificacao ?? null,
          codigoValidacaoSncr: params.receita.codigoValidacaoSncr ?? null,
          baixaSncrRealizada: Boolean(params.receita.codigoValidacaoSncr),
          dataPrescricao: params.receita.dataPrescricao,
          cid: params.receita.cid ?? null,
          usoProlongado: Boolean(params.receita.usoProlongado),
          prescritorId: prescritor.id,
          compradorId: comprador.id,
          pacienteId,
          imagemReceitaUrl: params.receita.imagemReceitaUrl ?? null,
        },
      });

      for (const item of params.itens) {
        const loteAtual = await tx.loteEstoque.findUniqueOrThrow({
          where: { id: item.loteEstoqueId },
        });

        const saldoAnterior = Number(loteAtual.saldoAtual);
        if (item.quantidade > saldoAnterior) {
          throw new Error(`Concorrência de estoque no lote ${loteAtual.numeroLote}.`);
        }

        const saldoPosterior = saldoAnterior - item.quantidade;

        await tx.loteEstoque.update({
          where: { id: loteAtual.id },
          data: { saldoAtual: new Prisma.Decimal(saldoPosterior) },
        });

        await tx.movimentacao.create({
          data: {
            farmaciaId: params.farmaciaId,
            loteEstoqueId: loteAtual.id,
            tipo: TipoMovimentacao.SAIDA_VENDA,
            quantidade: new Prisma.Decimal(item.quantidade),
            saldoAnterior: new Prisma.Decimal(saldoAnterior),
            saldoPosterior: new Prisma.Decimal(saldoPosterior),
            dataMovimentacao: params.dataVenda,
            usuarioId: params.usuarioId,
            receitaId: receitaCriada.id,
          },
        });
      }

      return {
        receitaId: receitaCriada.id,
        alertas: validacao.alertas,
      };
    });
  }

  /**
   * 3. ESTORNO LÓGICO (Ledger Imutável - Zero Delete)
   */
  async estornarMovimentacao(params: {
    farmaciaId: string;
    movimentacaoId: string;
    usuarioId: string;
    motivoEstorno: string;
  }) {if (!params.motivoEstorno || params.motivoEstorno.trim().length < 5) {
throw new Error('Informe uma justificativa detalhada para o estorno sanitário.');
}
return this.prisma.$transaction(async (tx) => {
const movOriginal = await tx.movimentacao.findFirstOrThrow({
where: {
id: params.movimentacaoId,
farmaciaId: params.farmaciaId,
},
include: { loteEstoque: true },
});
if (movOriginal.estornada) {
throw new Error('Esta movimentação já foi estornada anteriormente.');
}
if (movOriginal.envioSngpcId) {
throw new Error(
'Movimentação já vinculada a um envio SNGPC. Realize ajuste de inventário conforme orientação da VISA.'
);
}
const isSaida = movOriginal.tipo.startsWith('SAIDA_') || movOriginal.tipo.startsWith('PERDA_');
const qtd = Number(movOriginal.quantidade);
const saldoAnterior = Number(movOriginal.loteEstoque.saldoAtual);
const saldoPosterior = isSaida ? saldoAnterior + qtd : saldoAnterior - qtd;
if (saldoPosterior < 0) {
throw new Error('Não é possível estornar esta entrada pois o saldo já foi consumido.');
}
await tx.movimentacao.update({
where: { id: movOriginal.id },
data: {
estornada: true,
motivoEstorno: params.motivoEstorno,
},
});
await tx.loteEstoque.update({
where: { id: movOriginal.loteEstoqueId },
data: { saldoAtual: new Prisma.Decimal(saldoPosterior) },
});
return tx.movimentacao.create({
data: {
farmaciaId: params.farmaciaId,
loteEstoqueId: movOriginal.loteEstoqueId,
tipo: TipoMovimentacao.AJUSTE_INVENTARIO,
quantidade: new Prisma.Decimal(qtd),
saldoAnterior: new Prisma.Decimal(saldoAnterior),
saldoPosterior: new Prisma.Decimal(saldoPosterior),
observacao: `ESTORNO DA MOVIMENTAÇÃO ${movOriginal.id}: ${params.motivoEstorno}`,
usuarioId: params.usuarioId,
},
});
});
}
}
