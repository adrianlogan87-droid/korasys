# xml-service/main.py
import os
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from nfe_parser import parse_nfe_xml, NotaFiscalExtraida
from sngpc_xml_service import (
    PayloadEnvioSNGPC,
    ResultadoGeracaoXML,
    gerar_e_validar_xml_sngpc,
)
from relatorios_pdf import (
    PayloadBmpoPDF,
    PayloadRmnrPDF,
    gerar_pdf_bmpo,
    gerar_pdf_rmnr,
)

app = FastAPI(
    title="KoraSys — Motor XML & Relatórios Sanitários",
    version="1.0.0",
)

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

frontend_url = os.getenv("FRONTEND_URL")
if frontend_url:
    origins.append(frontend_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "korasys-xml-sanitario"}

@app.post("/api/nfe/parse", response_model=NotaFiscalExtraida)
async def endpoint_parse_nfe(arquivo: UploadFile = File(...)):
    if not arquivo.filename.lower().endswith(".xml"):
        raise HTTPException(status_code=400, detail="Envie um arquivo com extensão .xml")

    try:
        conteudo = await arquivo.read()
        return parse_nfe_xml(conteudo)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Falha ao processar XML da NF-e: {exc}")

@app.post("/api/sngpc/gerar-xml", response_model=ResultadoGeracaoXML)
def endpoint_gerar_xml_sngpc(payload: PayloadEnvioSNGPC):
    try:
        return gerar_e_validar_xml_sngpc(payload, caminho_xsd_anvisa=None)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Erro ao gerar XML SNGPC: {exc}")

@app.post("/api/relatorios/bmpo-pdf")
def endpoint_bmpo_pdf(payload: PayloadBmpoPDF):
    pdf_bytes = gerar_pdf_bmpo(payload)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=BMPO_KoraSys.pdf"},
    )

@app.post("/api/relatorios/rmnr-pdf")
def endpoint_rmnr_pdf(payload: PayloadRmnrPDF):
    pdf_bytes = gerar_pdf_rmnr(payload)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=RMNR_KoraSys.pdf"},
    )
