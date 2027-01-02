'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, UserCheck, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface CompradorItem {
  id: string;
  nome: string;
  documento: string;
  cpf: string | null;
  total: number;
  ultimaCompra: string | null;
  historico: Array<{
    id: string;
    data: string;
    notificacao: string;
    medicamento: string;
    lista: string;
    prescritor: string;
    paciente: string;
  }>;
}

export default function CompradoresPage() {
  const [lista, setLista] = useState<CompradorItem[]>([]);
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (busca.trim()) params.set('q', busca.trim());
    const res = await fetch('/api/compradores?' + params.toString());
    const data = await res.json();
    setLista(data.compradores || []);
    setLoading(false);
  }, [busca]);

  useEffect(() => {
    const t = setTimeout(carregar, 250);
    return () => clearTimeout(t);
  }, [carregar]);

  return (
    <AppShell titulo="Consulta de Compradores" breadcrumb="Cadastros > Compradores">
      <div className="max-w-6xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar comprador por nome, RG/CNH ou CPF..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <UserCheck className="h-4 w-4 text-cyan-600" /> Compradores Registrados ({lista.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-center text-xs text-slate-500">Carregando...</p>
          ) : lista.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">Nenhum comprador encontrado.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Nome Completo</th>
                  <th className="p-3">RG / Documento</th>
                  <th className="p-3">CPF</th>
                  <th className="p-3 text-center">Retiradas</th>
                  <th className="p-3">Última Compra</th>
                  <th className="p-3 text-right">Histórico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lista.map((c) => (
                  <React.Fragment key={c.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">{c.nome}</td>
                      <td className="p-3 font-mono">{c.documento}</td>
                      <td className="p-3 font-mono text-slate-600">{c.cpf || '—'}</td>
                      <td className="p-3 text-center font-bold">{c.total}</td>
                      <td className="p-3">{c.ultimaCompra || '—'}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => setAberto(aberto === c.id ? null : c.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-semibold hover:bg-cyan-50"
                        >
                          <FileText className="h-3 w-3" />
                          Compras {aberto === c.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </button>
                      </td>
                    </tr>
                    {aberto === c.id && (
                      <tr className="bg-slate-50">
                        <td colSpan={6} className="p-4">
                          <table className="w-full text-[11px] bg-white rounded border">
                            <thead className="bg-slate-100">
                              <tr>
                                <th className="p-2">Data</th>
                                <th className="p-2">Notificação</th>
                                <th className="p-2">Lista</th>
                                <th className="p-2">Medicamento</th>
                                <th className="p-2">Prescritor</th>
                                <th className="p-2">Paciente</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {c.historico.map((h) => (
                                <tr key={h.id}>
                                  <td className="p-2">{h.data}</td>
                                  <td className="p-2 font-mono">{h.notificacao}</td>
                                  <td className="p-2 font-bold text-cyan-700">{h.lista}</td>
                                  <td className="p-2">{h.medicamento}</td>
                                  <td className="p-2 font-mono">{h.prescritor}</td>
                                  <td className="p-2">{h.paciente}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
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