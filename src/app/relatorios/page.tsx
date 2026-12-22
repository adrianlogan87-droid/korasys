// src/app/relatorios/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function RelatoriosSanitariosPage() {
  const [tipo, setTipo] = useState<'BMPO' | 'RMNRA' | 'RMNRB2'>('BMPO');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const hoje = new Date();
    const primeiroDiaMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
      .toISOString()
      .split('T')[0];
    const hojeStr = hoje.toISOString().split('T')[0];
    setDataInicio(primeiroDiaMes);
    setDataFim(hojeStr);
  }, []);

  async function handleBaixarPdf() {
    if (gerando) return;
    setErro(null);
    setGerando(true);

    try {
      const res = await fetch('/api/relatorios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo, dataInicio, dataFim }),
      });

      if (!res.ok) {
        setErro('Falha ao gerar PDF. Verifique se o serviço Python está rodando na porta 8000.');
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Kardexia_${tipo}_${dataInicio}_a_${dataFim}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErro('Erro de conexão com o servidor.');
    } finally {
      setGerando(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-blue-700 text-lg">Kardexia</span>
            <span className="text-slate-300">|</span>
            <h1 className="text-base font-bold text-slate-800">
              Relatórios Sanitários Oficiais (Portaria 344/98)
            </h1>
          </div>
          <Link href="/balcao" className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium hover:bg-slate-200">
            ← Voltar ao Balcão
          </Link>
        </header>

        {erro && (
          <div className="rounded-xl bg-red-50 border-l-4 border-red-600 p-4 text-sm text-red-800">
            {erro}
          </div>
        )}

        <div className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-2">
              Selecione o Documento Oficial
            </label>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[
                {
                  id: 'BMPO',
                  titulo: 'BMPO (Trimestral / Anual)',
                  desc: 'Balanço de Medicamentos Psicoativos e Sujeitos a Controle Especial.',
                },
                {
                  id: 'RMNRA',
                  titulo: 'RMNRA (Mensal — Lista A)',
                  desc: 'Relação Mensal de Notificações de Receita A (Talonário Amarelo).',
                },
                {
                  id: 'RMNRB2',
                  titulo: 'RMNRB2 (Mensal — Lista B2)',
                  desc: 'Relação Mensal de Notificações de Receita B2 (Anorexígenos).',
                },
              ].map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setTipo(doc.id as 'BMPO' | 'RMNRA' | 'RMNRB2')}
                  className={`rounded-xl border p-4 text-left transition ${
                    tipo === doc.id
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="font-bold text-sm text-slate-900">{doc.titulo}</p>
                  <p className="mt-1 text-xs text-slate-500">{doc.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Data Início</label>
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
              onClick={handleBaixarPdf}
              disabled={gerando}
              className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-700 disabled:opacity-50"
            >
              {gerando ? 'Gerando PDF Oficial...' : `Baixar ${tipo} em PDF`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
