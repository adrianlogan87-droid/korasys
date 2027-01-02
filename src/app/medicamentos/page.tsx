'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, Barcode, FileBadge2, Pill } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface MedicamentoItem {
  id: string;
  nomeComercial: string;
  principioAtivo: string;
  apresentacao: string;
  laboratorio: string;
  registroMs: string;
  codigoBarrasEan: string;
  listaControlada: string;
  unidadePadrao: string;
  saldoLoja: number;
}

const LISTAS = ['', 'A1', 'A2', 'A3', 'B1', 'B2', 'C1', 'C2', 'C5', 'AM', 'GLP1'];

export default function MedicamentosPage() {
  const [lista, setLista] = useState<MedicamentoItem[]>([]);
  const [buscaNome, setBuscaNome] = useState('');
  const [buscaEan, setBuscaEan] = useState('');
  const [buscaMs, setBuscaMs] = useState('');
  const [filtroLista, setFiltroLista] = useState('');
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (buscaNome.trim()) params.set('nome', buscaNome.trim());
      if (buscaEan.trim()) params.set('ean', buscaEan.trim());
      if (buscaMs.trim()) params.set('ms', buscaMs.trim());
      if (filtroLista) params.set('lista', filtroLista);

      const res = await fetch('/api/medicamentos?' + params.toString());
      if (res.ok) {
        const data = await res.json();
        setLista(data.medicamentos || []);
      }
    } finally {
      setLoading(false);
    }
  }, [buscaNome, buscaEan, buscaMs, filtroLista]);

  useEffect(() => {
    const t = setTimeout(carregar, 250);
    return () => clearTimeout(t);
  }, [carregar]);

  function limparFiltros() {
    setBuscaNome('');
    setBuscaEan('');
    setBuscaMs('');
    setFiltroLista('');
  }

  return (
    <AppShell titulo="Catálogo de Medicamentos" breadcrumb="Cadastros > Consulta de Medicamentos">
      <div className="max-w-6xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Nome comercial, princípio ativo ou laboratório..."
                value={buscaNome}
                onChange={(e) => setBuscaNome(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>

            <div className="relative md:col-span-4">
              <Barcode className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Código de Barras (EAN / GTIN)..."
                value={buscaEan}
                onChange={(e) => setBuscaEan(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 font-mono text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>

            <div className="relative md:col-span-3">
              <FileBadge2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Registro M.S. (13 dígitos)..."
                value={buscaMs}
                onChange={(e) => setBuscaMs(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 font-mono text-sm focus:border-cyan-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {LISTAS.map((l) => (
                <button
                  key={l || 'TODAS'}
                  type="button"
                  onClick={() => setFiltroLista(l)}
                  className={
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition ' +
                    (filtroLista === l
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200')
                  }
                >
                  {l ? 'Lista ' + l : 'Todas as Listas'}
                </button>
              ))}
            </div>

            {(buscaNome || buscaEan || buscaMs || filtroLista) && (
              <button
                type="button"
                onClick={limparFiltros}
                className="text-xs font-semibold text-cyan-700 hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Pill className="h-4 w-4 text-cyan-600" /> Medicamentos Cadastrados ({lista.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-center text-xs text-slate-500">Carregando catálogo...</p>
          ) : lista.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">
              Nenhum medicamento encontrado para os critérios pesquisados.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Lista</th>
                  <th className="p-3">Medicamento / Apresentação</th>
                  <th className="p-3">Princípio Ativo (DCB)</th>
                  <th className="p-3">Cód. Barras (EAN)</th>
                  <th className="p-3">Registro M.S.</th>
                  <th className="p-3 text-right">Saldo Loja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lista.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-cyan-800">{m.listaControlada}</td>
                    <td className="p-3">
                      <p className="font-semibold text-slate-900">{m.nomeComercial}</p>
                      <p className="text-[11px] text-slate-500">
                        {m.apresentacao} • {m.laboratorio}
                      </p>
                    </td>
                    <td className="p-3 font-medium text-slate-700">{m.principioAtivo}</td>
                    <td className="p-3 font-mono text-slate-600">{m.codigoBarrasEan}</td>
                    <td className="p-3 font-mono font-semibold text-slate-800">{m.registroMs}</td>
                    <td className="p-3 text-right">
                      <span
                        className={
                          'rounded-full px-2.5 py-0.5 font-bold ' +
                          (m.saldoLoja > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500')
                        }
                      >
                        {m.saldoLoja} {m.unidadePadrao}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}