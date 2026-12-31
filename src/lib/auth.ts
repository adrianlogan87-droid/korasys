import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { PerfilUsuario } from '@prisma/client';

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || 'kardexia-segredo-jwt-super-seguro-32-caracteres-2026'
);

export const COOKIE_NAME = 'kardexia_session';

export interface SessaoUsuario {
  userId: string;
  farmaciaId: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  crfNumero: string | null;
  crfUf: string | null;
}

export const PERMISSOES = {
  DISPENSAR_BALCAO: [
    PerfilUsuario.ADMIN_REDE,
    PerfilUsuario.FARMACEUTICO_RT,
    PerfilUsuario.FARMACEUTICO_SUBSTITUTO,
    PerfilUsuario.BALCONISTA,
  ],
  IMPORTAR_NFE: [
    PerfilUsuario.ADMIN_REDE,
    PerfilUsuario.FARMACEUTICO_RT,
    PerfilUsuario.FARMACEUTICO_SUBSTITUTO,
  ],
  TRANSMITIR_SNGPC: [
    PerfilUsuario.FARMACEUTICO_RT,
    PerfilUsuario.FARMACEUTICO_SUBSTITUTO,
  ],
  ESTORNAR_OU_PERDA: [
    PerfilUsuario.FARMACEUTICO_RT,
    PerfilUsuario.FARMACEUTICO_SUBSTITUTO,
  ],
  GERENCIAR_CADASTROS: [
    PerfilUsuario.ADMIN_REDE,
    PerfilUsuario.FARMACEUTICO_RT,
    PerfilUsuario.FARMACEUTICO_SUBSTITUTO,
  ],

};

export function temPermissao(
  sessao: SessaoUsuario,
  perfisPermitidos: PerfilUsuario[]
): boolean {
  if (!perfisPermitidos.includes(sessao.perfil)) return false;

  if (
    (sessao.perfil === PerfilUsuario.FARMACEUTICO_RT ||
      sessao.perfil === PerfilUsuario.FARMACEUTICO_SUBSTITUTO) &&
    (!sessao.crfNumero || !sessao.crfUf)
  ) {
    return false;
  }

  return true;
}

export async function criarTokenSessao(payload: SessaoUsuario): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(SECRET_KEY);
}

export async function verificarTokenSessao(
  token: string
): Promise<SessaoUsuario | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload as unknown as SessaoUsuario;
  } catch {
    return null;
  }
}

export async function getSessaoAtual(): Promise<SessaoUsuario | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verificarTokenSessao(token);
}
