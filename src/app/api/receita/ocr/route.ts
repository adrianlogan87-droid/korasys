// src/app/api/receita/ocr/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { getSessaoAtual } from '@/lib/auth';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { erro: 'Chave GEMINI_API_KEY não configurada no arquivo .env.' },
      { status: 500 }
    );
  }

  try {
    const formData = await req.formData();
    const arquivo = formData.get('imagem') as File | null;

    if (!arquivo) {
      return NextResponse.json({ erro: 'Nenhuma imagem enviada.' }, { status: 400 });
    }

    const bytes = await arquivo.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');

    const prompt = `
      Você é um farmacêutico especialista na Portaria 344/98 e RDC 471/2021 da Anvisa.
      Analise a foto desta receita médica ou notificação de receita (A, B, B2, C1, C2, C5 ou Antimicrobiano).
      Extraia com precisão os campos visíveis. Se algum campo estiver ilegível ou ausente, retorne string vazia "".
      Regras de formatação:
      - dataPrescricao: formato YYYY-MM-DD.
      - ufConselho: sigla do estado em 2 letras maiúsculas (ex: SP, RJ, MG).
      - conselho: apenas CRM, CRO, CRMV ou RMS.
      - numeroConselho: apenas dígitos do registro profissional.
      - medicamentoDetectado: nome comercial ou princípio ativo principal prescrito em MAIÚSCULAS.
      - pacienteSexo: "M" ou "F" se identificável, senão "".
      - confianca: nível de legibilidade geral ("ALTA", "MEDIA" ou "BAIXA").
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: [
        {
          inlineData: {
            mimeType: arquivo.type || 'image/jpeg',
            data: base64,
          },
        },
        prompt,
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            numeroNotificacao: { type: Type.STRING },
            dataPrescricao: { type: Type.STRING },
            cid: { type: Type.STRING },
            prescritorNome: { type: Type.STRING },
            conselho: { type: Type.STRING },
            numeroConselho: { type: Type.STRING },
            ufConselho: { type: Type.STRING },
            medicamentoDetectado: { type: Type.STRING },
            quantidadeSugerida: { type: Type.INTEGER },
            diasTratamentoSugerido: { type: Type.INTEGER },
            pacienteNome: { type: Type.STRING },
            pacienteSexo: { type: Type.STRING },
            confianca: { type: Type.STRING },
          },
          required: [
            'numeroNotificacao',
            'dataPrescricao',
            'cid',
            'prescritorNome',
            'conselho',
            'numeroConselho',
            'ufConselho',
            'medicamentoDetectado',
            'quantidadeSugerida',
            'diasTratamentoSugerido',
            'pacienteNome',
            'pacienteSexo',
            'confianca',
          ],
        },
      },
    });

    const dadosExtraidos = JSON.parse(response.text || '{}');

    return NextResponse.json({
      sucesso: true,
      dados: dadosExtraidos,
    });
  } catch (error) {
    return NextResponse.json(
      {
        sucesso: false,
        erro: error instanceof Error ? error.message : 'Falha ao processar OCR da receita.',
      },
      { status: 500 }
    );
  }
}
