'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, Truck, ChevronDown, ChevronUp, FileCode2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface FornecedorItem {
  cnpj: string;
  nome: string;
  totalNotas: number;
  ultimaEntrada: string;
  historico: Array<{
    id: string;
    numeroNota: string;
    chaveAcesso: string;
    dataEntrada: string;
    qtdItens: number;
  }>;
}

export default function FornecedoresPage() {
  const [lista, setLista] = useState<FornecedorItem[]>([]);
  const [buscaNome, setBuscaNome] = useState('');
  const [buscaCnpj, setBuscaCnpj] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (buscaNome.trim()) params.set('nome', buscaNome.trim());
      if (buscaCnpj.trim()) params.set('cnpj', buscaCnpj.trim());

      const res = await fetch('/api/fornecedores?' + params.toString());
      if (res.ok) {
        const data = await res.json();
        setLista(data.fornecedores || []);
      }
    } finally {
      setLoading(false);
    }
  }, [buscaNome, buscaCnpj]);

  useEffect(() => {
    const t = setTimeout(carregar, 250);
    return () => clearTimeout(t);
  }, [carregar]);

  return (
    <AppShell titulo="Consulta de Fornecedores" breadcrumb="Cadastros > Distribuidores & Laboratórios">
      <div className="max-w-6xl space-y-5">
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar por nome do distribuidor ou laboratório..."
              value={buscaNome}
              onChange={(e) => setBuscaNome(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
            />
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar por CNPJ (apenas números ou formatado)..."
              value={buscaCnpj}
              onChange={(e) => setBuscaCnpj(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 font-mono text-sm focus:border-cyan-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Truck className="h-4 w-4 text-cyan-600" /> Fornecedores Cadastrados ({lista.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-center text-xs text-slate-500">Carregando fornecedores...</p>
          ) : lista.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">
              Nenhum fornecedor encontrado para os filtros informados.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Distribuidor / Laboratório</th>
                  <th className="p-3">CNPJ</th>
                  <th className="p-3 text-center">Notas de Entrada</th>
                  <th className="p-3">Último Recebimento</th>
                  <th className="p-3 text-right">Histórico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lista.map((f) => {
                  const expandido = aberto === f.cnpj;
                  return (
                    <React.Fragment key={f.cnpj}>
                      <tr className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-slate-900">{f.nome}</td>
                        <td className="p-3 font-mono text-slate-700">{f.cnpj}</td>
                        <td className="p-3 text-center font-bold">{f.totalNotas}</td>
                        <td className="p-3">
                          {new Date(f.ultimaEntrada).toLocaleString('pt-BR')}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => setAberto(expandido ? null : f.cnpj)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-semibold hover:bg-cyan-50"
                          >
                            <FileCode2 className="h-3 w-3" />
                            NF-e{' '}
                            {expandido ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </button>
                        </td>
                      </tr>
                      {expandido && (
                        <tr className="bg-slate-50">
                          <td colSpan={5} className="p-4">
                            <table className="w-full rounded border bg-white text-[11px]">
                              <thead className="bg-slate-100 text-slate-600">
                                <tr>
                                  <th className="p-2">Data / Hora Entrada</th>
                                  <th className="p-2">Nº Nota</th>
                                  <th className="p-2">Chave de Acesso NF-e</th>
                                  <th className="p-2 text-right">Lotes na Nota</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y">
                                {f.historico.map((h) => (
                                  <tr key={h.id}>
                                    <td className="p-2 whitespace-nowrap">
                                      {new Date(h.dataEntrada).toLocaleString('pt-BR')}
                                    </td>
                                    <td className="p-2 font-mono font-bold">{h.numeroNota}</td>
                                    <td className="p-2 font-mono text-slate-600">
                                      {h.chaveAcesso}
                                    </td>
                                    <td className="p-2 text-right font-semibold">{h.qtdItens}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}