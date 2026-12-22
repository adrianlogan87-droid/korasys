# xml-service/nfe_parser.py
from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from lxml import etree
from pydantic import BaseModel

NFE_NS = {"nfe": "http://portalfiscal.inf.br"}

class LoteRastroNFe(BaseModel):
    numero_lote: str
    quantidade: Decimal
    data_fabricacao: Optional[date] = None
    data_validade: date

class ItemMedicamentoNFe(BaseModel):
    numero_item: int
    codigo_produto_fornecedor: str
    ean: Optional[str] = None
    descricao: str
    ncm: str
    registro_ms: Optional[str] = None
    quantidade_comercial: Decimal
    lotes: List[LoteRastroNFe]

class NotaFiscalExtraida(BaseModel):
    chave_acesso: str
    numero_nota: str
    serie: str
    data_emissao: datetime
    cnpj_emitente: str
    nome_emitente: str
    cnpj_destinatario: str
    itens_medicamentos: List[ItemMedicamentoNFe]

def parse_nfe_xml(xml_content: str | bytes) -> NotaFiscalExtraida:
    if isinstance(xml_content, str):
        xml_bytes = xml_content.encode("utf-8")
    else:
        xml_bytes = xml_content

    root = etree.fromstring(xml_bytes)

    inf_nfe = root.find(".//nfe:infNFe", namespaces=NFE_NS)
    if inf_nfe is None:
        raise ValueError("XML inválido: tag <infNFe> não encontrada.")

    chave_raw = inf_nfe.attrib.get("Id", "")
    chave_acesso = chave_raw.replace("NFe", "").strip()
    if len(chave_acesso) != 44:
        raise ValueError(f"Chave de acesso inválida na NF-e: {chave_acesso}")

    ide = inf_nfe.find("nfe:ide", namespaces=NFE_NS)
    numero_nota = ide.findtext("nfe:nNF", default="", namespaces=NFE_NS)
    serie = ide.findtext("nfe:serie", default="", namespaces=NFE_NS)
    dh_emi = ide.findtext("nfe:dhEmi", default="", namespaces=NFE_NS)
    data_emissao = datetime.fromisoformat(dh_emi)

    emit = inf_nfe.find("nfe:emit", namespaces=NFE_NS)
    cnpj_emitente = emit.findtext("nfe:CNPJ", default="", namespaces=NFE_NS)
    nome_emitente = emit.findtext("nfe:xNome", default="", namespaces=NFE_NS)

    dest = inf_nfe.find("nfe:dest", namespaces=NFE_NS)
    cnpj_destinatario = dest.findtext("nfe:CNPJ", default="", namespaces=NFE_NS)

    itens_extraidos: List[ItemMedicamentoNFe] = []

    for det in inf_nfe.findall("nfe:det", namespaces=NFE_NS):
        n_item = int(det.attrib.get("nItem", 0))
        prod = det.find("nfe:prod", namespaces=NFE_NS)
        if prod is None:
            continue

        med = prod.find("nfe:med", namespaces=NFE_NS)
        rastros = prod.findall("nfe:rastro", namespaces=NFE_NS)

        if med is None and not rastros:
            continue

        registro_ms = None
        if med is not None:
            cod_anvisa = med.findtext("nfe:cProdANVISA", default="", namespaces=NFE_NS).strip()
            if cod_anvisa and cod_anvisa.upper() != "ISENTO":
                registro_ms = cod_anvisa

        ean_raw = prod.findtext("nfe:cEAN", default="", namespaces=NFE_NS).strip()
        ean = None if ean_raw.upper() == "SEM GTIN" or not ean_raw else ean_raw

        lotes_item: List[LoteRastroNFe] = []
        for rastro in rastros:
            n_lote = rastro.findtext("nfe:nLote", default="", namespaces=NFE_NS).strip()
            q_lote = Decimal(rastro.findtext("nfe:qLote", default="0", namespaces=NFE_NS))
            d_fab_str = rastro.findtext("nfe:dFab", default="", namespaces=NFE_NS).strip()
            d_val_str = rastro.findtext("nfe:dVal", default="", namespaces=NFE_NS).strip()

            if n_lote and d_val_str:
                lotes_item.append(
                    LoteRastroNFe(
                        numero_lote=n_lote,
                        quantidade=q_lote,
                        data_fabricacao=date.fromisoformat(d_fab_str) if d_fab_str else None,
                        data_validade=date.fromisoformat(d_val_str),
                    )
                )

        itens_extraidos.append(
            ItemMedicamentoNFe(
                numero_item=n_item,
                codigo_produto_fornecedor=prod.findtext("nfe:cProd", default="", namespaces=NFE_NS),
                ean=ean,
                descricao=prod.findtext("nfe:xProd", default="", namespaces=NFE_NS),
                ncm=prod.findtext("nfe:NCM", default="", namespaces=NFE_NS),
                registro_ms=registro_ms,
                quantidade_comercial=Decimal(prod.findtext("nfe:qCom", default="0", namespaces=NFE_NS)),
                lotes=lotes_item,
            )
        )

    return NotaFiscalExtraida(
        chave_acesso=chave_acesso,
        numero_nota=numero_nota,
        serie=serie,
        data_emissao=data_emissao,
        cnpj_emitente=cnpj_emitente,
        nome_emitente=nome_emitente,
        cnpj_destinatario=cnpj_destinatario,
        itens_medicamentos=itens_extraidos,
    )
