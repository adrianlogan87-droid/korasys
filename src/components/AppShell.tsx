// src/components/AppShell.tsx
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FilePlus2,
  Zap,
  Package,
  Pill,
  Stethoscope,
  UserCheck,
  HeartPulse,
  Truck,
  FileCode2,
  Send,
  FileText,
  Settings,
  LogOut,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';

interface UsuarioSessao {
  nome: string;
  perfil: string;
  crf: string | null;
}

interface AppShellProps {
  titulo: string;
  breadcrumb: string;
  children: React.ReactNode;
}

const ITENS_MENU = [
  { href: '/dashboard', rotulo: 'Dashboard', icon: LayoutDashboard },
  { href: '/receita', rotulo: 'Nova Receita (OCR)', icon: FilePlus2 },
  { href: '/balcao', rotulo: 'Balcão Rápido', icon: Zap },
  { href: '/estoque', rotulo: 'Estoque & Ledger', icon: Package },
  { href: '/medicamentos', rotulo: 'Medicamentos', icon: Pill },
  { href: '/prescritores', rotulo: 'Prescritores', icon: Stethoscope },
  { href: '/compradores', rotulo: 'Compradores', icon: UserCheck },
  { href: '/pacientes', rotulo: 'Pacientes', icon: HeartPulse },
  { href: '/fornecedores', rotulo: 'Fornecedores', icon: Truck },
  { href: '/entrada-nfe', rotulo: 'Entrada NF-e (XML)', icon: FileCode2 },
  { href: '/sngpc', rotulo: 'Escrituração SNGPC', icon: Send },
  { href: '/relatorios', rotulo: 'Relatórios PDF', icon: FileText },
  { href: '/admin', rotulo: 'Cadastros & Equipe', icon: Settings },
];

export function AppShell({ titulo, breadcrumb, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);

  useEffect(() => {
    fetch('/api/lotes')
      .then((res) => {
        if (res.status === 401) {
          router.push('/login');
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data?.usuario) setUsuario(data.usuario);
      })
      .catch(() => {});
  }, [router]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="flex w-64 shrink-0 flex-col justify-between bg-[#1E1B4B] text-white">
        <div>
          <div className="flex h-16 items-center gap-2 border-b border-white/10 px-6 text-xl tracking-tight">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-cyan-500/20 font-black text-cyan-400">
              K
            </span>
            <div>
              <span className="font-bold text-white">Kora</span>
              <span className="font-bold text-cyan-400">Sys</span>
            </div>
          </div>

          <nav className="space-y-1 p-4 text-sm font-medium">
            {ITENS_MENU.map((item) => {
              const Icon = item.icon;
              const ativo = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition ${
                    ativo
                      ? 'bg-white/10 text-white shadow-sm ring-1 ring-white/15'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${ativo ? 'text-cyan-400' : 'text-slate-400'}`} />
                  <span>{item.rotulo}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4 space-y-3">
          {usuario && (
            <div className="rounded-lg bg-white/5 p-3">
              <p className="text-xs font-semibold text-white truncate">{usuario.nome}</p>
              <p className="text-[11px] text-cyan-300 font-medium">
                {usuario.crf ? `CRF ${usuario.crf}` : usuario.perfil}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Encerrar Sessão
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4 lg:px-8">
          <div>
            <p className="text-xs font-medium text-slate-400">{breadcrumb}</p>
            <div className="mt-0.5 flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900">{titulo}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                SNGPC Sincronizado
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-600" />
              Portaria 344/98 Ativa
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-cyan-800 ring-1 ring-cyan-200">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              Sessão Ativa
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
