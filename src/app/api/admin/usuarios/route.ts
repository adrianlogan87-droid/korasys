// src/app/api/admin/usuarios/route.ts
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { PerfilUsuario } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const usuarios = await prisma.usuario.findMany({
    where: { farmaciaId: sessao.farmaciaId },
    select: {
      id: true,
      nome: true,
      email: true,
      cpf: true,
      perfil: true,
      crfNumero: true,
      crfUf: true,
      ativo: true,
    },
    orderBy: { nome: 'asc' },
  });

  return NextResponse.json({ usuarios });
}

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { nome, email, cpf, senha, perfil, crfNumero, crfUf, farmaciaDestinoId } = body;

    if (!nome || !email || !cpf || !senha || !perfil) {
      return NextResponse.json(
        { erro: 'Preencha nome, e-mail, CPF, senha e perfil.' },
        { status: 400 }
      );
    }

    const isFarmaceutico =
      perfil === PerfilUsuario.FARMACEUTICO_RT ||
      perfil === PerfilUsuario.FARMACEUTICO_SUBSTITUTO;

    if (isFarmaceutico && (!crfNumero || !crfUf)) {
      return NextResponse.json(
        { erro: 'Número e UF do CRF são obrigatórios para perfis de Farmacêutico.' },
        { status: 400 }
      );
    }

    const cpfLimpo = cpf.replace(/\D/g, '');
    if (cpfLimpo.length !== 11) {
      return NextResponse.json({ erro: 'CPF deve conter 11 dígitos.' }, { status: 400 });
    }

    const senhaHash = await bcrypt.hash(senha, 10);

    const usuario = await prisma.usuario.create({
      data: {
        farmaciaId: farmaciaDestinoId || sessao.farmaciaId,
        nome: nome.trim(),
        email: email.toLowerCase().trim(),
        cpf: cpfLimpo,
        senhaHash,
        perfil: perfil as PerfilUsuario,
        crfNumero: isFarmaceutico ? crfNumero.trim() : null,
        crfUf: isFarmaceutico ? crfUf.trim().toUpperCase() : null,
      },
      select: {
        id: true,
        nome: true,
        email: true,
        perfil: true,
        crfNumero: true,
        crfUf: true,
      },
    });

    return NextResponse.json({ sucesso: true, usuario }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        erro:
          error instanceof Error && error.message.includes('Unique')
            ? 'Este e-mail já está cadastrado no sistema.'
            : 'Erro ao cadastrar colaborador.',
      },
      { status: 422 }
    );
  }
}
