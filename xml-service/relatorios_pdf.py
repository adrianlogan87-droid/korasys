# xml-service/relatorios_pdf.py
import io
from datetime import date
from typing import List, Optional
from pydantic import BaseModel
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer

class DadosFarmaciaPDF(BaseModel):
    razao_social: str
    cnpj: str
    inscricao_estadual: Optional[str] = ""
    afe: Optional[str] = ""
    endereco: str
    cidade_uf: str
    rt_nome: str
    rt_crf: str

class LinhaBmpoItem(BaseModel):
    lista: str
    registro_ms: str
    nome_medicamento: str
    principio_ativo: str
    estoque_inicial: int
    entradas: int
    saidas_venda: int
    perdas: int
    estoque_final: int

class PayloadBmpoPDF(BaseModel):
    farmacia: DadosFarmaciaPDF
    titulo_periodo: str  # Ex: "1º Trimestre de 2026 (01/01/2026 a 31/03/2026)"
    itens: List[LinhaBmpoItem]

class LinhaRmnrItem(BaseModel):
    data_dispensacao: str
    numero_notificacao: str
    data_prescricao: str
    prescritor_conselho_uf: str
    medicamento: str
    quantidade: int
    comprador_nome: str

class PayloadRmnrPDF(BaseModel):
    farmacia: DadosFarmaciaPDF
    tipo_relacao: str  # "RMNRA (Lista A1/A2/A3)" ou "RMNRB2 (Lista B2)"
    mes_referencia: str  # Ex: "12/2026"
    itens: List[LinhaRmnrItem]

def _cabecalho_oficial(farmacia: DadosFarmaciaPDF, titulo_doc: str, subtitulo: str):
    styles = getSampleStyleSheet()
    elementos = []

    elementos.append(Paragraph(f"<b>{titulo_doc}</b>", styles["Title"]))
    elementos.append(Paragraph(f"Portaria SVS/MS nº 344/1998 • {subtitulo}", styles["Normal"]))
    elementos.append(Spacer(1, 10))

    dados_estab = [
        [f"Razão Social: {farmacia.razao_social}", f"CNPJ: {farmacia.cnpj}"],
        [f"AFE Anvisa: {farmacia.afe or 'N/I'} | IE: {farmacia.inscricao_estadual or 'N/I'}", f"Município/UF: {farmacia.cidade_uf}"],
        [f"Endereço: {farmacia.endereco}", f"Farmacêutico RT: {farmacia.rt_nome} (CRF {farmacia.rt_crf})"],
    ]
    tabela_estab = Table(dados_estab, colWidths=[450, 310])
    tabela_estab.setStyle(
        TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.8, colors.black),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, colors.grey),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BACKGROUND", (0, 0), (-1, -1), colors.whitesmoke),
            ("PADDING", (0, 0), (-1, -1), 5),
        ])
    )
    elementos.append(tabela_estab)
    elementos.append(Spacer(1, 14))
    return elementos

def _rodape_assinatura(farmacia: DadosFarmaciaPDF):
    styles = getSampleStyleSheet()
    elementos = [Spacer(1, 28)]
    dados_ass = [
        [
            "_____________________________________________________\n"
            f"Assinatura e Carimbo do Farmacêutico RT\n{farmacia.rt_nome} — CRF {farmacia.rt_crf}",
            "_____________________________________________________\n"
            "Recebido pela Autoridade Sanitária (VISA)\nData: ____/____/20____   Carimbo / Matrícula",
        ]
    ]
    tabela_ass = Table(dados_ass, colWidths=[380, 380])
    tabela_ass.setStyle(
        TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
        ])
    )
    elementos.append(tabela_ass)
    elementos.append(Spacer(1, 10))
    elementos.append(
        Paragraph(
            f"<font size=7 color=grey>Documento gerado eletronicamente pelo sistema Kardexia em {date.today().strftime('%d/%m/%Y')}.</font>",
            styles["Normal"],
        )
    )
    return elementos

def gerar_pdf_bmpo(payload: PayloadBmpoPDF) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        leftMargin=25,
        rightMargin=25,
        topMargin=25,
        bottomMargin=25,
    )

    elementos = _cabecalho_oficial(
        payload.farmacia,
        "BMPO — BALANÇO DE MEDICAMENTOS PSICOATIVOS E OUTROS SUJEITOS A CONTROLE ESPECIAL",
        f"Período de Apuração: {payload.titulo_periodo}",
    )

    cabecalho_tabela = [
        "Lista",
        "Registro MS",
        "Medicamento / Apresentação",
        "Substância (DCB)",
        "Est. Inicial",
        "Entradas",
        "Saídas",
        "Perdas",
        "Est. Final",
    ]
    linhas = [cabecalho_tabela]

    for item in payload.itens:
        linhas.append([
            item.lista,
            item.registro_ms or "-",
            item.nome_medicamento[:42],
            item.principio_ativo[:28],
            str(item.estoque_inicial),
            str(item.entradas),
            str(item.saidas_venda),
            str(item.perdas),
            str(item.estoque_final),
        ])

    if len(linhas) == 1:
        linhas.append(["-", "-", "Sem movimentações controladas no período", "-", "0", "0", "0", "0", "0"])

    tabela = Table(linhas, colWidths=[35, 85, 220, 150, 54, 54, 54, 54, 54], repeatRows=1)
    tabela.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a8a")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7.5),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ALIGN", (0, 0), (1, -1), "CENTER"),
            ("ALIGN", (4, 0), (-1, -1), "RIGHT"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("PADDING", (0, 0), (-1, -1), 4),
        ])
    )
    elementos.append(tabela)
    elementos.extend(_rodape_assinatura(payload.farmacia))

    doc.build(elementos)
    return buffer.getvalue()

def gerar_pdf_rmnr(payload: PayloadRmnrPDF) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        leftMargin=25,
        rightMargin=25,
        topMargin=25,
        bottomMargin=25,
    )

    elementos = _cabecalho_oficial(
        payload.farmacia,
        f"RELAÇÃO MENSAL DE NOTIFICAÇÕES DE RECEITA — {payload.tipo_relacao}",
        f"Mês/Ano de Referência: {payload.mes_referencia}",
    )

    cabecalho_tabela = [
        "Data Venda",
        "Nº Notificação",
        "Data Receita",
        "Prescritor (Conselho/UF)",
        "Medicamento Dispensado",
        "Qtd",
        "Comprador",
    ]
    linhas = [cabecalho_tabela]

    for item in payload.itens:
        linhas.append([
            item.data_dispensacao,
            item.numero_notificacao,
            item.data_prescricao,
            item.prescritor_conselho_uf,
            item.medicamento[:45],
            str(item.quantidade),
            item.comprador_nome[:35],
        ])

    if len(linhas) == 1:
        linhas.append(["-", "-", "-", "-", "Nenhuma notificação dispensada neste mês", "0", "-"])

    tabela = Table(linhas, colWidths=[65, 95, 65, 115, 220, 40, 160], repeatRows=1)
    tabela.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a8a")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7.5),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ALIGN", (0, 0), (2, -1), "CENTER"),
            ("ALIGN", (5, 0), (5, -1), "RIGHT"),
            ("PADDING", (0, 0), (-1, -1), 4),
        ])
    )
    elementos.append(tabela)
    elementos.extend(_rodape_assinatura(payload.farmacia))

    doc.build(elementos)
    return buffer.getvalue()
