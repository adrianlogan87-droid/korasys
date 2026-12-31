// src/app/api/admin/leads/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const leads = await prisma.leadComercial.findMany({
    orderBy: { criadoEm: 'desc' },
  });

  return NextResponse.json({ leads });
}

export async function PATCH(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const { id, status } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ erro: 'ID e status são obrigatórios.' }, { status: 400 });
    }

    const atualizado = await prisma.leadComercial.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json({ sucesso: true, lead: atualizado });
  } catch {
    return NextResponse.json({ erro: 'Erro ao atualizar status do lead.' }, { status: 500 });
  }
}
