# xml-service/sngpc_xml_service.py
import hashlib
from datetime import date
from decimal import Decimal
from typing import List, Optional
from lxml import etree
from pydantic import BaseModel
import xmlschema

SNGPC_NS = "urn:sngpc-schema"

class EntradaSNGPCItem(BaseModel):
    numero_nota_fiscal: str
    tipo_operacao_nota: str = "1"
    cnpj_origem: str
    data_recebimento: date
    registro_ms: str
    numero_lote: str
    quantidade: Decimal

class SaidaVendaSNGPCItem(BaseModel):
    tipo_receituario: str
    numero_notificacao: Optional[str] = None
    data_prescricao: date
    prescritor_nome: str
    prescritor_conselho: str
    prescritor_numero: str
    prescritor_uf: str
    comprador_nome: str
    comprador_tipo_doc: str
    comprador_num_doc: str
    comprador_orgao_emissor: str
    comprador_uf_doc: str
    data_venda: date
    registro_ms: str
    numero_lote: str
    quantidade: Decimal
    uso_prolongado: bool = False

class PerdaSNGPCItem(BaseModel):
    motivo_perda: str
    data_perda: date
    registro_ms: str
    numero_lote: str
    quantidade: Decimal

class PayloadEnvioSNGPC(BaseModel):
    cnpj_emissor: str
    cpf_transmissor: str
    data_inicio: date
    data_fim: date
    entradas: List[EntradaSNGPCItem] = []
    saidas_venda: List[SaidaVendaSNGPCItem] = []
    perdas: List[PerdaSNGPCItem] = []

class ResultadoGeracaoXML(BaseModel):
    xml_string: str
    hash_md5: str
    valido_xsd: bool
    erros_xsd: List[str] = []

def gerar_e_validar_xml_sngpc(
    payload: PayloadEnvioSNGPC,
    caminho_xsd_anvisa: Optional[str] = None,
) -> ResultadoGeracaoXML:
    nsmap = {None: SNGPC_NS}
    root = etree.Element("mensagemSNGPC", nsmap=nsmap)

    cabecalho = etree.SubElement(root, "cabecalho")
    etree.SubElement(cabecalho, "cnpjEmissor").text = payload.cnpj_emissor
    etree.SubElement(cabecalho, "cpfTransmissor").text = payload.cpf_transmissor
    etree.SubElement(cabecalho, "dataInicio").text = payload.data_inicio.isoformat()
    etree.SubElement(cabecalho, "dataFim").text = payload.data_fim.isoformat()

    corpo = etree.SubElement(root, "corpo")
    medicamentos = etree.SubElement(corpo, "medicamentos")

    for ent in payload.entradas:
        entrada_el = etree.SubElement(medicamentos, "entradaMedicamentos")
        nf_el = etree.SubElement(entrada_el, "notaFiscalEntradaMedicamento")
        etree.SubElement(nf_el, "numeroNotaFiscal").text = ent.numero_nota_fiscal
        etree.SubElement(nf_el, "tipoOperacaoNotaFiscal").text = ent.tipo_operacao_nota
        etree.SubElement(nf_el, "cnpjOrigem").text = ent.cnpj_origem
        etree.SubElement(nf_el, "cnpjDestino").text = payload.cnpj_emissor
        etree.SubElement(nf_el, "dataNotaFiscal").text = ent.data_recebimento.isoformat()

        med_el = etree.SubElement(entrada_el, "medicamentoEntrada")
        etree.SubElement(med_el, "registroMSMedicamento").text = ent.registro_ms
        etree.SubElement(med_el, "numeroLoteMedicamento").text = ent.numero_lote
        etree.SubElement(med_el, "quantidadeMedicamento").text = str(int(ent.quantidade))
        etree.SubElement(entrada_el, "dataRecebimentoMedicamento").text = ent.data_recebimento.isoformat()

    for sai in payload.saidas_venda:
        saida_el = etree.SubElement(medicamentos, "saidaMedicamentoVendaAoConsumidor")
        etree.SubElement(saida_el, "tipoReceituarioMedicamento").text = sai.tipo_receituario
        etree.SubElement(saida_el, "numeroNotificacaoMedicamento").text = sai.numero_notificacao or ""
        etree.SubElement(saida_el, "dataPrescricaoMedicamento").text = sai.data_prescricao.isoformat()

        presc_el = etree.SubElement(saida_el, "prescritorMedicamento")
        etree.SubElement(presc_el, "nomePrescritor").text = sai.prescritor_nome
        etree.SubElement(presc_el, "numeroRegistroProfissional").text = sai.prescritor_numero
        etree.SubElement(presc_el, "conselhoProfissional").text = sai.prescritor_conselho
        etree.SubElement(presc_el, "UFConselho").text = sai.prescritor_uf

        etree.SubElement(saida_el, "usoMedicamento").text = "1"

        comp_el = etree.SubElement(saida_el, "compradorMedicamento")
        etree.SubElement(comp_el, "nomeComprador").text = sai.comprador_nome
        etree.SubElement(comp_el, "tipoDocumento").text = sai.comprador_tipo_doc
        etree.SubElement(comp_el, "numeroDocumento").text = sai.comprador_num_doc
        etree.SubElement(comp_el, "orgaoExpedidor").text = sai.comprador_orgao_emissor
        etree.SubElement(comp_el, "UFEmissaoDocumento").text = sai.comprador_uf_doc

        med_el = etree.SubElement(saida_el, "medicamentoVenda")
        etree.SubElement(med_el, "registroMSMedicamento").text = sai.registro_ms
        etree.SubElement(med_el, "numeroLoteMedicamento").text = sai.numero_lote
        etree.SubElement(med_el, "quantidadeMedicamento").text = str(int(sai.quantidade))
        etree.SubElement(med_el, "unidadeMedidaMedicamento").text = "1"

        etree.SubElement(saida_el, "dataVendaMedicamento").text = sai.data_venda.isoformat()
        etree.SubElement(saida_el, "usoProlongado").text = "S" if sai.uso_prolongado else "N"

    for perda in payload.perdas:
        perda_el = etree.SubElement(medicamentos, "saidaMedicamentoPerda")
        etree.SubElement(perda_el, "motivoPerdaMedicamento").text = perda.motivo_perda
        med_el = etree.SubElement(perda_el, "medicamentoPerda")
        etree.SubElement(med_el, "registroMSMedicamento").text = perda.registro_ms
        etree.SubElement(med_el, "numeroLoteMedicamento").text = perda.numero_lote
        etree.SubElement(med_el, "quantidadeMedicamento").text = str(int(perda.quantidade))
        etree.SubElement(perda_el, "dataPerdaMedicamento").text = perda.data_perda.isoformat()

    xml_bytes = etree.tostring(
        root,
        xml_declaration=True,
        encoding="UTF-8",
        pretty_print=True,
    )
    xml_string = xml_bytes.decode("utf-8")
    hash_md5 = hashlib.md5(xml_bytes).hexdigest()

    valido_xsd = True
    erros_xsd: List[str] = []

    if caminho_xsd_anvisa:
        try:
            schema = xmlschema.XMLSchema(caminho_xsd_anvisa)
            schema.validate(xml_string)
        except xmlschema.XMLSchemaException as exc:
            valido_xsd = False
            erros_xsd.append(str(exc))

    return ResultadoGeracaoXML(
        xml_string=xml_string,
        hash_md5=hash_md5,
        valido_xsd=valido_xsd,
        erros_xsd=erros_xsd,
    )
