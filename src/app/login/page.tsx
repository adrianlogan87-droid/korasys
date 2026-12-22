// src/app/login/page.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErro(data.erro || 'Falha no login.');
        return;
      }

      router.push('/balcao');
      router.refresh();
    } catch {
      setErro('Erro de conexão com o servidor.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 text-slate-900">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-md border border-slate-200 space-y-6">
        <div className="text-center space-y-1">
          <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-blue-700">
            SNGPC • SNCR • PORTARIA 344/98
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Kardexia
          </h1>
          <p className="text-xs text-slate-500">
            Escrituração Sanitária & Controle Especial Inteligente
          </p>
        </div>

        {erro && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium">
            {erro}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              E-mail Corporativo
            </label>
            <input
              type="email"
              required
              placeholder="rt@kardexia.com.br"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Senha
            </label>
            <input
              type="password"
              required
              placeholder="••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-700 disabled:opacity-50"
          >
            {carregando ? 'Autenticando...' : 'Entrar no Kardexia'}
          </button>
        </form>

        <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500 border border-slate-200 space-y-1">
          <p className="font-semibold text-slate-700">Acessos de Teste (Seed):</p>
          <p>• <strong>Farmacêutico RT:</strong> rt@kardexia.com.br (senha: 123456)</p>
          <p>• <strong>Balconista:</strong> balcao@kardexia.com.br (senha: 123456)</p>
        </div>
      </div>
    </div>
  );
}
