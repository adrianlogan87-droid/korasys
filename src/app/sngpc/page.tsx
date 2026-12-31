// src/app/sngpc/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { AppShell } from '@/components/AppShell';

export default function FechamentoSngpcPage() {
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [totalPendentes, setTotalPendentes] = useState(0);
  const [xmlGerado, setXmlGerado] = useState<string | null>(null);
  const [hashMd5, setHashMd5] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    const hoje = new Date().toISOString().split('T')[0];
    setDataInicio(hoje);
    setDataFim(hoje);

    fetch('/api/sngpc/fechamento')
      .then((r) => r.json())
      .then((d) => setTotalPendentes(d.totalPendentes || 0));
  }, []);

  async function handleGerarArquivo() {
    if (gerando) return;
    setErro(null);
    setGerando(true);

    try {
      const res = await fetch('/api/sngpc/fechamento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataInicio, dataFim }),
      });
      const data = await res.json();
      if (!res.ok || !data.sucesso) {
        setErro(data.erros?.join(' | ') || 'Erro ao gerar arquivo.');
        return;
      }
      setXmlGerado(data.xml);
      setHashMd5(data.hashMd5);
      setTotalPendentes(0);
    } catch {
      setErro('Erro de comunicação com o servidor ou microserviço XML offline.');
    } finally {
      setGerando(false);
    }
  }

  function handleBaixarXml() {
    if (!xmlGerado) return;
    const blob = new Blob([xmlGerado], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KoraSys_SNGPC_${dataInicio}_a_${dataFim}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AppShell titulo="Escrituração & Transmissão SNGPC" breadcrumb="SNGPC > Fechamento de Período">
      <div className="max-w-4xl space-y-6">
        {erro && (
          <div className="rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800">
            {erro}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Data Início (Janela 1-7 dias)
              </label>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="rounded-lg border border-slate-300 p-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Data Fim</label>
              <input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="rounded-lg border border-slate-300 p-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleGerarArquivo}
              disabled={gerando}
              className="rounded-lg bg-cyan-600 px-5 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              {gerando ? 'Gerando XML...' : 'Fechar Período e Validar XML →'}
            </button>
          </div>

          <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
            Pendentes na fila: <strong>{totalPendentes}</strong>
          </span>
        </div>

        {xmlGerado && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-emerald-700">XML Validado com Sucesso!</p>
                <p className="text-xs font-mono text-slate-500">Hash MD5: {hashMd5}</p>
              </div>
              <button
                type="button"
                onClick={handleBaixarXml}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Baixar Arquivo .XML
              </button>
            </div>
            <pre className="max-h-80 overflow-auto rounded-lg bg-[#1E1B4B] p-4 text-xs text-cyan-300 font-mono">
              {xmlGerado}
            </pre>
          </div>
        )}
      </div>
    </AppShell>
  );
}
