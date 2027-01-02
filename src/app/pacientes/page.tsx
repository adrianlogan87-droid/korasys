'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Search, HeartPulse, ChevronDown, ChevronUp, FileText } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface PacienteItem {
  id: string;
  nome: string;
  dataNascimento: string | null;
  sexo: string;
  total: number;
  ultimoAtendimento: string | null;
  historico: Array<{
    id: string;
    data: string;
    notificacao: string;
    medicamento: string;
    lista: string;
    prescritor: string;
    comprador: string;
  }>;
}

export default function PacientesPage() {
  const [lista, setLista] = useState<PacienteItem[]>([]);
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (busca.trim()) params.set('q', busca.trim());
    const res = await fetch('/api/pacientes?' + params.toString());
    const data = await res.json();
    setLista(data.pacientes || []);
    setLoading(false);
  }, [busca]);

  useEffect(() => {
    const t = setTimeout(carregar, 250);
    return () => clearTimeout(t);
  }, [carregar]);

  return (
    <AppShell titulo="Consulta de Pacientes" breadcrumb="Cadastros > Pacientes">
      <div className="max-w-6xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar paciente pelo nome..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between border-b px-5 py-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <HeartPulse className="h-4 w-4 text-cyan-600" /> Pacientes Registrados ({lista.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-6 text-center text-xs text-slate-500">Carregando...</p>
          ) : lista.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">Nenhum paciente encontrado.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-3">Nome do Paciente</th>
                  <th className="p-3">Data de Nascimento</th>
                  <th className="p-3">Sexo</th>
                  <th className="p-3 text-center">Dispensações</th>
                  <th className="p-3">Último Atendimento</th>
                  <th className="p-3 text-right">Histórico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lista.map((p) => (
                  <React.Fragment key={p.id}>
                    <tr className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">{p.nome}</td>
                      <td className="p-3 font-mono">{p.dataNascimento || '—'}</td>
                      <td className="p-3">{p.sexo}</td>
                      <td className="p-3 text-center font-bold">{p.total}</td>
                      <td className="p-3">{p.ultimoAtendimento || '—'}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => setAberto(aberto === p.id ? null : p.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 font-semibold hover:bg-cyan-50"
                        >
                          <FileText className="h-3 w-3" />
                          Tratamentos {aberto === p.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                        </button>
                      </td>
                    </tr>
                    {aberto === p.id && (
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
                                <th className="p-2">Retirado por</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {p.historico.map((h) => (
                                <tr key={h.id}>
                                  <td className="p-2">{h.data}</td>
                                  <td className="p-2 font-mono">{h.notificacao}</td>
                                  <td className="p-2 font-bold text-cyan-700">{h.lista}</td>
                                  <td className="p-2">{h.medicamento}</td>
                                  <td className="p-2 font-mono">{h.prescritor}</td>
                                  <td className="p-2">{h.comprador}</td>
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