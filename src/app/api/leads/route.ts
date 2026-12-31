// src/app/api/leads/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { farmacia, responsavel, whatsapp, uf } = body;

    if (!farmacia || !responsavel || !whatsapp) {
      return NextResponse.json(
        { erro: 'Preencha o nome da farmácia, responsável e WhatsApp.' },
        { status: 400 }
      );
    }

    // Registra o lead nos logs de produção da Vercel (visível na aba Logs do painel Vercel)
    console.log('🚀 NOVO LEAD KORASYS:', {
      data: new Date().toISOString(),
      farmacia,
      responsavel,
      whatsapp,
      uf: uf || 'N/I',
    });

    return NextResponse.json({
      sucesso: true,
      mensagem: 'Solicitação recebida! Nossa equipe entrará em contato pelo WhatsApp.',
    });
  } catch {
    return NextResponse.json(
      { erro: 'Erro ao registrar solicitação.' },
      { status: 500 }
    );
  }
}
