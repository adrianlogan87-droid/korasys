'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, Stethoscope, ChevronDown, ChevronUp } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface PrescritorItem {
  id: string;
  nome: string;
  conselho: string;
  numero: string;
  uf: string;
  total: number;
  ultima: string | null;
  historico: Array<{
    id: string;
    data: string;
    notificacao: string;
    comprador: string;
    medicamento: string;
    lista: string;
  }>;
}

export default function PrescritoresPage() {
  const [lista, setLista] = useState<PrescritorItem[]>([]);
  const [busca, setBusca] = useState('');
  const [conselho, setConselho] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (busca.trim()) params.set('q', busca.trim());
    if (conselho) params.set('conselho', conselho);
    const res = await fetch('/api/prescritores?' + params.toString());
    const data = await res.json();
    setLista(data.prescritores || []);
    setLoading(false);
  }, [busca, conselho]);

  useEffect(() => {
    const t = setTimeout(carregar, 250);
    return () => clearTimeout(t);
  }, [carregar]);

  return (
    <AppShell titulo="Consulta de Prescritores" breadcrumb="Cadastros > Prescritores">
      <div className="max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nome, CRM/CRO/CRMV ou UF..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
            />
          </div>
          <div className="flex gap-1.5">
            {['', 'CRM', 'CRO', 'CRMV', 'RMS'].map((c) => (
              <button
                key={c || 'TODOS'}
                type="button"
                onClick={() => setConselho(c)}
                className={'rounded-lg px-3 py-1.5 text-xs font-semibold ' + (conselho === c ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-600')}
              >
                {c || 'Todos'}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Stethoscope className="h-4 w-4 text-cyan-600" /> Prescritores Cadastrados ({lista.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-center text-xs text-slate-500">Carregando...</p>
          ) : lista.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">Nenhum prescritor encontrado.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Nome do Profissional</th>
                  <th className="p-3">Registro</th>
                  <th className="p-3 text-center">Receitas na Loja</th>
                  <th className="p-3">Última Prescrição</th>
                  <th className="p-3 text-right">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lista.map((p) => (
                  <React.Fragment key={p.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">{p.nome}</td>
                      <td className="p-3 font-mono font-bold text-cyan-800">{p.conselho} {p.numero}/{p.uf}</td>
                      <td className="p-3 text-center font-bold">{p.total}</td>
                      <td className="p-3">{p.ultima || '—'}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => setAberto(aberto === p.id ? null : p.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-semibold hover:bg-cyan-50"
                        >
                          Receitas {aberto === p.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </button>
                      </td>
                    </tr>
                    {aberto === p.id && (
                      <tr className="bg-slate-50">
                        <td colSpan={5} className="p-4">
                          {p.historico.length === 0 ? (
                            <p className="text-slate-400">Nenhuma receita dispensada nesta loja.</p>
                          ) : (
                            <table className="w-full text-[11px] bg-white rounded border">
                              <thead className="bg-slate-100">
                                <tr>
                                  <th className="p-2">Data</th>
                                  <th className="p-2">Notificação</th>
                                  <th className="p-2">Lista</th>
                                  <th className="p-2">Medicamento</th>
                                  <th className="p-2">Comprador</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y">
                                {p.historico.map((h) => (
                                  <tr key={h.id}>
                                    <td className="p-2">{h.data}</td>
                                    <td className="p-2 font-mono">{h.notificacao}</td>
                                    <td className="p-2 font-bold text-cyan-700">{h.lista}</td>
                                    <td className="p-2">{h.medicamento}</td>
                                    <td className="p-2">{h.comprador}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}
