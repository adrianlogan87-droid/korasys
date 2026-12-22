// prisma/seed.ts
import {
  PrismaClient,
  ListaControlada,
  TipoReceituario,
  PerfilUsuario,
  UnidadeMedida,
  TipoMovimentacao,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed do Kardexia...');

  const regrasSanitarias = [
    {
      lista: ListaControlada.A1,
      descricao: 'Entorpecentes - Notificação de Receita A (Amarela)',
      diasValidadeReceita: 30,
      diasMaxTratamento: 30,
      maxCaixasOuAmpolas: 5,
      exigeNotificacao: true,
      tipoReceituarioPadrao: TipoReceituario.NOTIFICACAO_A,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: false,
    },
    {
      lista: ListaControlada.A2,
      descricao: 'Entorpecentes Concentrações Especiais - Notificação A',
      diasValidadeReceita: 30,
      diasMaxTratamento: 30,
      maxCaixasOuAmpolas: 5,
      exigeNotificacao: true,
      tipoReceituarioPadrao: TipoReceituario.NOTIFICACAO_A,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: false,
    },
    {
      lista: ListaControlada.A3,
      descricao: 'Psicotrópicos - Notificação de Receita A (Amarela)',
      diasValidadeReceita: 30,
      diasMaxTratamento: 30,
      maxCaixasOuAmpolas: 5,
      exigeNotificacao: true,
      tipoReceituarioPadrao: TipoReceituario.NOTIFICACAO_A,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: false,
    },
    {
      lista: ListaControlada.B1,
      descricao: 'Psicotrópicos - Notificação de Receita B (Azul)',
      diasValidadeReceita: 30,
      diasMaxTratamento: 60,
      maxCaixasOuAmpolas: 5,
      exigeNotificacao: true,
      tipoReceituarioPadrao: TipoReceituario.NOTIFICACAO_B,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: false,
    },
    {
      lista: ListaControlada.B2,
      descricao: 'Psicotrópicos Anorexígenos - Notificação de Receita B2 (Azul)',
      diasValidadeReceita: 30,
      diasMaxTratamento: 30,
      maxCaixasOuAmpolas: null,
      exigeNotificacao: true,
      tipoReceituarioPadrao: TipoReceituario.NOTIFICACAO_B,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: false,
    },
    {
      lista: ListaControlada.C1,
      descricao: 'Controle Especial - Receita Branca 2 Vias',
      diasValidadeReceita: 30,
      diasMaxTratamento: 60,
      maxCaixasOuAmpolas: 5,
      exigeNotificacao: false,
      tipoReceituarioPadrao: TipoReceituario.RECEITA_CONTROLE_ESPECIAL,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: false,
    },
    {
      lista: ListaControlada.C2,
      descricao: 'Retinóicos - Notificação Especial + Termo de Consentimento',
      diasValidadeReceita: 30,
      diasMaxTratamento: 30,
      maxCaixasOuAmpolas: null,
      exigeNotificacao: true,
      tipoReceituarioPadrao: TipoReceituario.NOTIFICACAO_ESPECIAL,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: true,
    },
    {
      lista: ListaControlada.C3,
      descricao: 'Imunossupressores (Talidomida) - Dispensação Restrita',
      diasValidadeReceita: 20,
      diasMaxTratamento: 30,
      maxCaixasOuAmpolas: null,
      exigeNotificacao: true,
      tipoReceituarioPadrao: TipoReceituario.NOTIFICACAO_ESPECIAL,
      exigeCid: true,
      exigeDadosComprador: true,
      exigeDadosPaciente: true,
    },
    {
      lista: ListaControlada.C4,
      descricao: 'Antirretrovirais - Formulário Próprio DST/AIDS',
      diasValidadeReceita: 30,
      diasMaxTratamento: 60,
      maxCaixasOuAmpolas: null,
      exigeNotificacao: false,
      tipoReceituarioPadrao: TipoReceituario.RECEITA_CONTROLE_ESPECIAL,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: true,
    },
    {
      lista: ListaControlada.C5,
      descricao: 'Anabolizantes - Receita Branca 2 Vias com CID e CPF',
      diasValidadeReceita: 30,
      diasMaxTratamento: 60,
      maxCaixasOuAmpolas: 5,
      exigeNotificacao: false,
      tipoReceituarioPadrao: TipoReceituario.RECEITA_CONTROLE_ESPECIAL,
      exigeCid: true,
      exigeDadosComprador: true,
      exigeDadosPaciente: true,
    },
    {
      lista: ListaControlada.AM,
      descricao: 'Antimicrobianos (RDC 471/2021) - Validade 10 dias',
      diasValidadeReceita: 10,
      diasMaxTratamento: 90,
      maxCaixasOuAmpolas: null,
      exigeNotificacao: false,
      tipoReceituarioPadrao: TipoReceituario.RECEITA_ANTIMICROBIANO,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: true,
    },
    {
      lista: ListaControlada.GLP1,
      descricao: 'Agonistas de Receptor GLP-1 - Retenção de Receita',
      diasValidadeReceita: 30,
      diasMaxTratamento: 60,
      maxCaixasOuAmpolas: null,
      exigeNotificacao: false,
      tipoReceituarioPadrao: TipoReceituario.RECEITA_CONTROLE_ESPECIAL,
      exigeCid: false,
      exigeDadosComprador: true,
      exigeDadosPaciente: true,
    },
  ];

  for (const regra of regrasSanitarias) {
    await prisma.regraSanitariaLista.upsert({
      where: { lista: regra.lista },
      update: regra,
      create: regra,
    });
  }

  const farmaciaDemo = await prisma.farmacia.upsert({
    where: { cnpj: '12345678000199' },
    update: {},
    create: {
      razaoSocial: 'DROGARIA MODELO KARDEXIA LTDA',
      nomeFantasia: 'Drogaria Modelo Kardexia',
      cnpj: '12345678000199',
      inscricaoEstadual: '110042490114',
      autorizacaoFuncionamento: '1.09999-9',
      uf: 'SP',
      cidade: 'São Paulo',
      endereco: 'Av. Engenheiro Caetano Álvares, 1500 - Casa Verde',
      cep: '02546000',
      emailSngpc: 'rt@kardexia.com.br',
      inventarioAberto: true,
      dataAberturaInv: new Date('2026-01-01T00:00:00Z'),
    },
  });

  const senhaPadraoHash = bcrypt.hashSync('123456', 10);

  const farmaceuticoRt = await prisma.usuario.upsert({
    where: { email: 'rt@kardexia.com.br' },
    update: { senhaHash: senhaPadraoHash },
    create: {
      farmaciaId: farmaciaDemo.id,
      nome: 'Dr. Adriano (Farmacêutico RT)',
      email: 'rt@kardexia.com.br',
      cpf: '11122233344',
      senhaHash: senhaPadraoHash,
      perfil: PerfilUsuario.FARMACEUTICO_RT,
      crfNumero: '123456',
      crfUf: 'SP',
    },
  });

  await prisma.usuario.upsert({
    where: { email: 'balcao@kardexia.com.br' },
    update: { senhaHash: senhaPadraoHash },
    create: {
      farmaciaId: farmaciaDemo.id,
      nome: 'Operador de Balcão',
      email: 'balcao@kardexia.com.br',
      cpf: '55566677788',
      senhaHash: senhaPadraoHash,
      perfil: PerfilUsuario.BALCONISTA,
    },
  });

  const produtosIniciais = [
    {
      registroMs: '1010000720042',
      codigoBarrasEan: '7896226501123',
      dcbCodigo: '02247',
      principioAtivo: 'CLONAZEPAM',
      nomeComercial: 'RIVOTRIL',
      apresentacao: '2 MG COM CT BL AL PLAS INC X 30',
      laboratorio: 'CHEPLAPHARM',
      listaControlada: ListaControlada.B1,
      unidadePadrao: UnidadeMedida.UN,
      fatorConversao: 30,
      loteTeste: { numero: 'LOTE-B1-001', validade: new Date('2028-06-30'), saldo: 25 },
    },
    {
      registroMs: '1058308200034',
      codigoBarrasEan: '7896004712345',
      dcbCodigo: '00712',
      principioAtivo: 'AMOXICILINA TRI-HIDRATADA',
      nomeComercial: 'AMOXICILINA GENÉRICO',
      apresentacao: '500 MG CAP DURA CT BL AL PLAS TRANS X 21',
      laboratorio: 'EMS',
      listaControlada: ListaControlada.AM,
      unidadePadrao: UnidadeMedida.UN,
      fatorConversao: 21,
      loteTeste: { numero: 'LOTE-AM-001', validade: new Date('2027-11-30'), saldo: 60 },
    },
    {
      registroMs: '1176600360011',
      codigoBarrasEan: '7897705201987',
      dcbCodigo: '11564',
      principioAtivo: 'SEMAGLUTIDA',
      nomeComercial: 'OZEMPIC',
      apresentacao: '1,34 MG/ML SOL INJ CT 1 SIST APLIC PREENCH + 4 AGULHAS',
      laboratorio: 'NOVO NORDISK',
      listaControlada: ListaControlada.GLP1,
      unidadePadrao: UnidadeMedida.UN,
      fatorConversao: 1,
      loteTeste: { numero: 'LOTE-GLP-01', validade: new Date('2027-09-30'), saldo: 12 },
    },
    {
      registroMs: '1029800970058',
      codigoBarrasEan: '7896676400456',
      dcbCodigo: '06154',
      principioAtivo: 'SULFATO DE MORFINA',
      nomeComercial: 'DIMORF',
      apresentacao: '10 MG COM CT BL AL PLAS TRANS X 50',
      laboratorio: 'CRISTÁLIA',
      listaControlada: ListaControlada.A1,
      unidadePadrao: UnidadeMedida.UN,
      fatorConversao: 50,
      loteTeste: { numero: 'LOTE-A1-001', validade: new Date('2028-01-20'), saldo: 10 },
    },
  ];

  for (const item of produtosIniciais) {
    const { loteTeste, ...dadosProduto } = item;
    const produto = await prisma.produto.upsert({
      where: { registroMs: dadosProduto.registroMs! },
      update: dadosProduto,
      create: dadosProduto,
    });

    const loteExistente = await prisma.loteEstoque.findUnique({
      where: {
        farmaciaId_produtoId_numeroLote_dataValidade: {
          farmaciaId: farmaciaDemo.id,
          produtoId: produto.id,
          numeroLote: loteTeste.numero,
          dataValidade: loteTeste.validade,
        },
      },
    });

    if (!loteExistente) {
      await prisma.$transaction(async (tx) => {
        const novoLote = await tx.loteEstoque.create({
          data: {
            farmaciaId: farmaciaDemo.id,
            produtoId: produto.id,
            numeroLote: loteTeste.numero,
            dataValidade: loteTeste.validade,
            unidadeMedida: produto.unidadePadrao,
            saldoAtual: loteTeste.saldo,
          },
        });

                await tx.movimentacao.create({
          data: {
            farmaciaId: farmaciaDemo.id,
            loteEstoqueId: novoLote.id,
            tipo: TipoMovimentacao.AJUSTE_INVENTARIO,
            quantidade: loteTeste.saldo,
            saldoAnterior: 0,
            saldoPosterior: loteTeste.saldo,
            observacao: 'Carga inicial de inventário Kardexia',
            usuarioId: farmaceuticoRt.id,
          },
        });
      });
    }
  }

  console.log('✔ Seed do Kardexia concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

