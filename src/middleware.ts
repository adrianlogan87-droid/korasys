// src/middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import {
  COOKIE_NAME,
  verificarTokenSessao,
  PERMISSOES,
  temPermissao,
} from '@/lib/auth';

const ROTAS_PUBLICAS = ['/', '/login', '/api/auth/login', '/api/leads'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    ROTAS_PUBLICAS.includes(pathname) ||
    pathname.startsWith('/_next') ||
    pathname.includes('.')
  ) {
    if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    if (!temPermissao(sessao, PERMISSOES.GERENCIAR_CADASTROS)) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { erro: 'Acesso restrito a Farmacêuticos ou Administradores.' },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL('/receita?erro=acesso-restrito-admin', req.url));
    }
  }

    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  const sessao = token ? await verificarTokenSessao(token) : null;

  if (!sessao) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', req.url));
  }

  if (pathname.startsWith('/sngpc') || pathname.startsWith('/api/sngpc')) {
    if (!temPermissao(sessao, PERMISSOES.TRANSMITIR_SNGPC)) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { erro: 'Acesso restrito a Farmacêutico (RT ou Substituto) com CRF ativo.' },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL('/balcao?erro=acesso-restrito-rt', req.url));
    }
  }

  if (pathname.startsWith('/entrada-nfe') || pathname.startsWith('/api/nfe')) {
    if (!temPermissao(sessao, PERMISSOES.IMPORTAR_NFE)) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { erro: 'Apenas Farmacêuticos ou Administradores podem dar entrada em NF-e.' },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL('/balcao?erro=acesso-restrito-nfe', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
