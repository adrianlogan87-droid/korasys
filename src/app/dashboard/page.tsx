// src/app/dashboard/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Send,
  AlertTriangle,
  FilePlus2,
  Zap,
  FileCode2,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface DashboardData {
  kpis: {
    totalVendas30d: number;
    pendentesSngpc: number;
    lotesEmAlerta: number;
    ultimoEnvioData: string | null;
  };
  distribuicaoListas: Array<{ lista: string; quantidade: number }>;
  lotesAlerta: Array<{
    id: string;
    produto: string;
    lista: string;
    lote: string;
    validade: string;
    diasRestantes: number;
    saldo: number;
  }>;
  ultimasMovs: Array<{
    id: string;
    data: string;
    tipo: string;
    produto: string;
    lote: string;
    quantidade: number;
    operador: string;
    estornada: boolean;
  }>;
}

export default function DashboardPage() {
  const [dados, setDados] = useState<DashboardData | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    async function carregar() {
      try {
        const res = await fetch('/api/dashboard');
        if (res.status === 401) {
          router.push('/login');
          return;
        }
        if (!res.ok) throw new Error('Falha ao buscar o painel');
        setDados(await res.json());
      } catch {
        setErro('Não foi possível carregar os indicadores.');
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [router]);

  const maxLista =
    dados?.distribuicaoListas.reduce((max, item) => Math.max(max, item.quantidade), 1) || 1;

  return (
    <AppShell titulo="Visão Geral & Conformidade Sanitária" breadcrumb="Painel > Dashboard Gerencial">
      <div className="max-w-6xl space-y-6">
        {/* Atalhos Rápidos */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/receita"
            className="flex items-center justify-between rounded-xl bg-cyan-600 p-4 text-white shadow-sm hover:bg-cyan-700 transition"
          >
            <div>
              <p className="text-xs font-bold">Nova Receita (OCR)</p>
              <p className="text-[11px] text-cyan-100">Leitura com IA</p>
            </div>
            <FilePlus2 className="h-5 w-5" />
          </Link>

          <Link
            href="/balcao"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-slate-800 shadow-sm hover:border-cyan-500 transition"
          >
            <div>
              <p className="text-xs font-bold">Balcão Rápido</p>
              <p className="text-[11px] text-slate-500">Atalho F2 / Ctrl+Enter</p>
            </div>
            <Zap className="h-5 w-5 text-cyan-600" />
          </Link>

          <Link
            href="/entrada-nfe"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-slate-800 shadow-sm hover:border-cyan-500 transition"
          >
            <div>
              <p className="text-xs font-bold">Importar NF-e</p>
              <p className="text-[11px] text-slate-500">XML Tag &lt;rastro&gt;</p>
            </div>
            <FileCode2 className="h-5 w-5 text-cyan-600" />
          </Link>

          <Link
            href="/relatorios"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-slate-800 shadow-sm hover:border-cyan-500 transition"
          >
            <div>
              <p className="text-xs font-bold">Balanços PDF</p>
              <p className="text-[11px] text-slate-500">BMPO / RMNRA / B2</p>
            </div>
            <FileText className="h-5 w-5 text-cyan-600" />
          </Link>
        </div>

        {/* Cards de KPIs */}
        {erro ? (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{erro}</p>
        ) : carregando || !dados ? (
          <p className="text-xs text-slate-500">Calculando indicadores sanitários...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold">Dispensações (Últimos 30d)</span>
                  <Activity className="h-4 w-4 text-cyan-600" />
                </div>
                <p className="text-3xl font-extrabold text-slate-900">
                  {dados.kpis.totalVendas30d}
                </p>
                <p className="text-[11px] text-slate-500">
                  Receitas validadas pela Portaria 344/98 e RDC 471
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold">Pendências de Envio SNGPC</span>
                  <Send className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex items-baseline justify-between">
                  <p className="text-3xl font-extrabold text-slate-900">
                    {dados.kpis.pendentesSngpc}
                  </p>
                  <Link
                    href="/sngpc"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
                  >
                    Fechar período <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <p className="text-[11px] text-slate-500">
                  {dados.kpis.ultimoEnvioData
                    ? `Último fechamento: ${new Date(dados.kpis.ultimoEnvioData).toLocaleDateString('pt-BR')}`
                    : 'Nenhum fechamento registrado ainda'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold">Lotes em Alerta FEFO (≤ 90d)</span>
                  <AlertTriangle
                    className={`h-4 w-4 ${
                      dados.kpis.lotesEmAlerta > 0 ? 'text-amber-500' : 'text-emerald-500'
                    }`}
                  />
                </div>
                <div className="flex items-baseline justify-between">
                  <p className="text-3xl font-extrabold text-slate-900">
                    {dados.kpis.lotesEmAlerta}
                  </p>
                  <Link
                    href="/estoque"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
                  >
                    Ver estoque <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <p className="text-[11px] text-slate-500">
                  Monitoramento preventivo contra perda por vencimento
                </p>
              </div>
            </div>

            {/* Gráfico por Lista e Lotes Próximos ao Vencimento */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 lg:col-span-5">
                <h2 className="text-sm font-bold text-slate-800">
                  Saídas por Lista Controlada (30 dias)
                </h2>
                {dados.distribuicaoListas.length === 0 ? (
                  <p className="text-xs text-slate-400">Nenhuma dispensação nos últimos 30 dias.</p>
                ) : (
                  <div className="space-y-3">
                    {dados.distribuicaoListas.map((item) => (
                      <div key={item.lista} className="space-y-1">
                        <div className="flex justify-between text-xs font-medium">
                          <span>Lista {item.lista}</span>
                          <span className="font-bold text-slate-800">{item.quantidade} un.</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-cyan-600"
                            style={{ width: `${Math.round((item.quantidade / maxLista) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 lg:col-span-7">
                <h2 className="text-sm font-bold text-slate-800">
                  Prioridade FEFO — Lotes com Vencimento Próximo
                </h2>
                {dados.lotesAlerta.length === 0 ? (
                  <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg p-3">
                    Nenhum lote com vencimento nos próximos 90 dias.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600">
                        <tr>
                          <th className="p-2">Lista</th>
                          <th className="p-2">Medicamento</th>
                          <th className="p-2">Lote</th>
                          <th className="p-2">Validade</th>
                          <th className="p-2 text-right">Saldo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {dados.lotesAlerta.map((l) => (
                          <tr key={l.id}>
                            <td className="p-2 font-bold text-cyan-800">{l.lista}</td>
                            <td className="p-2 font-medium">{l.produto}</td>
                            <td className="p-2 font-mono">{l.lote}</td>
                            <td className="p-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                  l.diasRestantes < 0 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {l.validade} ({l.diasRestantes}d)
                              </span>
                            </td>
                            <td className="p-2 text-right font-bold">{l.saldo}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            {/* Últimas Movimentações */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800">Atividade Recente no Ledger</h2>
                <Link href="/estoque" className="text-xs font-semibold text-cyan-700 hover:underline">
                  Histórico completo →
                </Link>
              </div>
              {dados.ultimasMovs.length === 0 ? (
                <p className="text-xs text-slate-400">Nenhuma movimentação registrada.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="p-2">Data/Hora</th>
                        <th className="p-2">Operação</th>
                        <th className="p-2">Medicamento / Lote</th>
                        <th className="p-2 text-right">Qtd</th>
                        <th className="p-2">Operador</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dados.ultimasMovs.map((m) => (
                        <tr key={m.id} className={m.estornada ? 'text-slate-400 line-through' : ''}>
                          <td className="p-2 whitespace-nowrap">{new Date(m.data).toLocaleString('pt-BR')}</td>
                          <td className="p-2 font-semibold">{m.tipo}</td>
                          <td className="p-2">
                            {m.produto} ({m.lote})
                          </td>
                          <td className="p-2 text-right font-bold">{m.quantidade}</td>
                          <td className="p-2">{m.operador}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}