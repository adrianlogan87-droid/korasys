// src/app/api/leads/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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

    const lead = await prisma.leadComercial.create({
      data: {
        farmacia: String(farmacia).trim(),
        responsavel: String(responsavel).trim(),
        whatsapp: String(whatsapp).trim(),
        uf: uf ? String(uf).trim().toUpperCase().slice(0, 2) : 'N/I',
      },
    });

    return NextResponse.json(
      {
        sucesso: true,
        leadId: lead.id,
        mensagem: 'Solicitação recebida! Nossa equipe entrará em contato pelo WhatsApp.',
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { erro: 'Erro ao registrar solicitação.' },
      { status: 500 }
    );
  }
}
