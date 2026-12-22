// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { COOKIE_NAME, criarTokenSessao } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { email, senha } = await req.json();

    if (!email || !senha) {
      return NextResponse.json(
        { erro: 'Informe e-mail e senha.' },
        { status: 400 }
      );
    }

    const usuario = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { farmacia: true },
    });

    if (!usuario || !usuario.ativo || !usuario.farmacia.ativo) {
      return NextResponse.json(
        { erro: 'Credenciais inválidas ou usuário inativo.' },
        { status: 401 }
      );
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senhaHash);
    if (!senhaValida) {
      return NextResponse.json(
        { erro: 'Credenciais inválidas.' },
        { status: 401 }
      );
    }

    const token = await criarTokenSessao({
      userId: usuario.id,
      farmaciaId: usuario.farmaciaId,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      crfNumero: usuario.crfNumero,
      crfUf: usuario.crfUf,
    });

    const res = NextResponse.json({
      sucesso: true,
      usuario: {
        nome: usuario.nome,
        perfil: usuario.perfil,
        crf: usuario.crfNumero ? `${usuario.crfNumero}/${usuario.crfUf}` : null,
      },
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch {
    return NextResponse.json(
      { erro: 'Erro interno ao autenticar.' },
      { status: 500 }
    );
  }
}
