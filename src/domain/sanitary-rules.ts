// src/domain/sanitary-rules.ts
import {
  ListaControlada,
  TipoReceituario,
  ConselhoProfissional,
} from '@prisma/client';

export interface RegraSanitariaInput {
  lista: ListaControlada;
  diasValidadeReceita: number;
  diasMaxTratamento: number;
  maxCaixasOuAmpolas: number | null;
  exigeNotificacao: boolean;
  tipoReceituarioPadrao: TipoReceituario;
  exigeCid: boolean;
  exigeDadosComprador: boolean;
  exigeDadosPaciente: boolean;
}

export interface DadosReceitaInput {
  tipoReceituario: TipoReceituario;
  numeroNotificacao?: string | null;
  dataPrescricao: Date;
  cid?: string | null;
  usoProlongado?: boolean;
  prescritor: {
    conselho: ConselhoProfissional;
    numero: string;
    uf: string;
  };
  paciente?: {
    nome?: string | null;
    dataNascimento?: Date | null;
    sexo?: string | null;
  } | null;
  comprador?: {
    nome?: string | null;
    cpf?: string | null;
    numeroDocumento?: string | null;
  } | null;
}

export interface ItemDispensacaoInput {
  nomeComercial: string;
  listaControlada: ListaControlada;
  quantidadeSolicitada: number;
  diasTratamentoPrescrito?: number;
  isInjetavel?: boolean;
  lote: {
    numeroLote: string;
    dataValidade: Date;
    saldoAtual: number;
  };
}

export interface ContextoFarmaciaInput {
  ufFarmacia: string;
  dataVenda: Date;
  notificacaoJaUtilizada?: boolean;
}

export interface ResultadoValidacaoSanitaria {
  valido: boolean;
  erros: string[];
  alertas: string[];
}

/**
 * Calcula a diferença em dias corridos ignorando horas/minutos (calendário sanitário).
 * Regra Anvisa: O dia seguinte à emissão da receita é contado como Dia 1.
 */
function calcularDiasCorridos(dataInicial: Date, dataFinal: Date): number {
  const inicioUtc = Date.UTC(
    dataInicial.getUTCFullYear(),
    dataInicial.getUTCMonth(),
    dataInicial.getUTCDate()
  );
  const fimUtc = Date.UTC(
    dataFinal.getUTCFullYear(),
    dataFinal.getUTCMonth(),
    dataFinal.getUTCDate()
  );
  const msPorDia = 1000 * 60 * 60 * 24;
  return Math.floor((fimUtc - inicioUtc) / msPorDia);
}

export function validarDispensacaoSanitaria(
  receita: DadosReceitaInput,
  itens: ItemDispensacaoInput[],
  regrasPorLista: Map<ListaControlada, RegraSanitariaInput>,
  contexto: ContextoFarmaciaInput
): ResultadoValidacaoSanitaria {
  const erros: string[] = [];
  const alertas: string[] = [];

  if (!itens || itens.length === 0) {
    erros.push('Nenhum medicamento informado para dispensação.');
    return { valido: false, erros, alertas };
  }

  // 1. Validação de Data Futura
  const diasDesdePrescricao = calcularDiasCorridos(
    receita.dataPrescricao,
    contexto.dataVenda
  );

  if (diasDesdePrescricao < 0) {
    erros.push('A data de prescrição não pode ser futura em relação à data da venda.');
  }

  // 2. Validação de Unicidade da Notificação
  if (contexto.notificacaoJaUtilizada) {
    erros.push(
      `A notificação de receita nº ${receita.numeroNotificacao} já foi utilizada em outra dispensação.`
    );
  }

  // 3. Regra da Lista C1: Máximo de 3 substâncias por receita
  const itensC1 = itens.filter((i) => i.listaControlada === ListaControlada.C1);
  if (itensC1.length > 3) {
    erros.push(
      'Receita de Controle Especial (Lista C1) permite no máximo 3 substâncias/medicamentos por prescrição.'
    );
  }

  // 4. Validação Item a Item contra sua respectiva Lista Controlada
  for (const item of itens) {
    const regra = regrasPorLista.get(item.listaControlada);
    if (!regra) {
      erros.push(
        `Regra sanitária não configurada no sistema para a lista ${item.listaControlada} (${item.nomeComercial}).`
      );
      continue;
    }

    // 4.1. Estoque e Lote Físico
    if (item.quantidadeSolicitada <= 0) {
      erros.push(`Quantidade inválida para ${item.nomeComercial}.`);
    }

    if (item.quantidadeSolicitada > item.lote.saldoAtual) {
      erros.push(
        `Estoque insuficiente para ${item.nomeComercial} (Lote ${item.lote.numeroLote}): solicitado ${item.quantidadeSolicitada}, disponível ${item.lote.saldoAtual}.`
      );
    }

    const diasParaVencerLote = calcularDiasCorridos(
      contexto.dataVenda,
      item.lote.dataValidade
    );
    if (diasParaVencerLote < 0) {
      erros.push(
        `Lote ${item.lote.numeroLote} de ${item.nomeComercial} está vencido.`
      );
    }

    // 4.2. Prazo de Validade da Receita
    if (diasDesdePrescricao > regra.diasValidadeReceita) {
      erros.push(
        `Receita vencida para ${item.nomeComercial} (Lista ${item.listaControlada}): emitida há ${diasDesdePrescricao} dias (prazo máximo: ${regra.diasValidadeReceita} dias).`
      );
    }

    // 4.3. Tipo de Receituário / Notificação
    const aceitaDigitalSncr =
      receita.tipoReceituario === TipoReceituario.RECEITA_DIGITAL_SNCR;

    if (!aceitaDigitalSncr && receita.tipoReceituario !== regra.tipoReceituarioPadrao) {
      erros.push(
        `Tipo de receituário incompatível para ${item.nomeComercial} (Lista ${item.listaControlada}): esperado ${regra.tipoReceituarioPadrao}, informado ${receita.tipoReceituario}.`
      );
    }

    if (regra.exigeNotificacao && (!receita.numeroNotificacao || receita.numeroNotificacao.trim() === '')) {
      erros.push(
        `Número da Notificação de Receita é obrigatório para ${item.nomeComercial} (Lista ${item.listaControlada}).`
      );
    }

    // 4.4. Abrangência Geográfica (UF do Prescritor vs UF da Farmácia)
    const ufPrescritor = receita.prescritor.uf.toUpperCase();
    const ufFarmacia = contexto.ufFarmacia.toUpperCase();

    if (ufPrescritor !== ufFarmacia) {
      if (
        item.listaControlada === ListaControlada.B1 ||
        item.listaControlada === ListaControlada.B2 ||
        item.listaControlada === ListaControlada.C2
      ) {
        erros.push(
          `Notificação de Receita da Lista ${item.listaControlada} emitida em ${ufPrescritor} não tem validade em ${ufFarmacia}.`
        );
      } else if (
        item.listaControlada === ListaControlada.A1 ||
        item.listaControlada === ListaControlada.A2 ||
        item.listaControlada === ListaControlada.A3
      ) {
        alertas.push(
          `Notificação A emitida em outra UF (${ufPrescritor}). Exige apresentação à Vigilância Sanitária local em até 72h.`
        );
      }
    }

    // 4.5. Limite de Dias de Tratamento e Quantidade de Ampolas
    const limiteDiasTratamento =
      item.listaControlada === ListaControlada.C1 && receita.usoProlongado
        ? 180
        : regra.diasMaxTratamento;

    if (
      item.diasTratamentoPrescrito &&
      item.diasTratamentoPrescrito > limiteDiasTratamento
    ) {
      erros.push(
        `Quantidade excede o limite de ${limiteDiasTratamento} dias de tratamento para ${item.nomeComercial} (Lista ${item.listaControlada}).`
      );
    }

    if (
      item.isInjetavel &&
      regra.maxCaixasOuAmpolas !== null &&
      item.quantidadeSolicitada > regra.maxCaixasOuAmpolas
    ) {
      erros.push(
        `Medicamento injetável da Lista ${item.listaControlada} limitado a ${regra.maxCaixasOuAmpolas} ampolas por prescrição.`
      );
    }

    // 4.6. Campos Obrigatórios (CID, Paciente, Comprador)
    if (regra.exigeCid && (!receita.cid || receita.cid.trim() === '')) {
      erros.push(
        `CID obrigatório para dispensação de ${item.nomeComercial} (Lista ${item.listaControlada}).`
      );
    }

    if (regra.exigeDadosComprador) {
      if (!receita.comprador?.nome || !receita.comprador?.numeroDocumento) {
        erros.push(
          `Dados completos do comprador (nome e documento) são obrigatórios para ${item.nomeComercial}.`
        );
      }
      if (item.listaControlada === ListaControlada.C5 && !receita.comprador?.cpf) {
        erros.push('CPF do comprador é obrigatório para substâncias anabolizantes (Lista C5).');
      }
    }

    if (regra.exigeDadosPaciente) {
      if (!receita.paciente?.nome) {
        erros.push(`Nome do paciente é obrigatório para ${item.nomeComercial} (Lista ${item.listaControlada}).`);
      }
      if (item.listaControlada === ListaControlada.AM) {
        if (!receita.paciente?.dataNascimento || !receita.paciente?.sexo) {
          erros.push(
            'Data de nascimento (idade) e sexo do paciente são obrigatórios para Antimicrobianos (RDC 471/2021).'
          );
        }
      }
    }
  }

  return {
    valido: erros.length === 0,
    erros,
    alertas,
  };
}
