// src/app/entrada-nfe/page.tsx
'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface NfeParseResponse {
  chave_acesso: string;
  numero_nota: string;
  cnpj_emitente: string;
  nome_emitente: string;
  itens_medicamentos: Array<{
    descricao: string;
    registro_ms: string | null;
    lotes: Array<{
      numero_lote: string;
      quantidade: string;
      data_validade: string;
    }>;
  }>;
}

export default function EntradaNfePage() {
  const [nfeData, setNfeData] = useState<NfeParseResponse | null>(null);
  const [dataRecebimento, setDataRecebimento] = useState(new Date().toISOString().split('T')[0]);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErro(null);
    setMensagem(null);

    const formData = new FormData();
    formData.append('arquivo', file);

    try {
      const res = await fetch('http://localhost:8000/api/nfe/parse', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErro(data.detail || 'Erro ao ler XML da NF-e.');
        return;
      }
      setNfeData(data);
    } catch {
      setErro('Microserviço XML Python offline. Verifique se uvicorn está rodando na porta 8000.');
    }
  }

  async function handleConfirmarEntrada() {
    if (!nfeData || processando) return;
    setErro(null);
    setProcessando(true);

    try {
      const res = await fetch('/api/nfe/confirmar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chaveAcesso: nfeData.chave_acesso,
          cnpjEmitente: nfeData.cnpj_emitente,
          dataRecebimento,
          itens: nfeData.itens_medicamentos,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.sucesso) {
        setErro(data.erro || 'Erro ao gravar entrada.');
        return;
      }

      setMensagem(`Entrada confirmada! ${data.totalLotesImportados} lote(s) adicionados ao estoque.`);
      setNfeData(null);
    } catch {
      setErro('Erro de comunicação com o servidor.');
    } finally {
      setProcessando(false);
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
              Entrada Automática de NF-e (Tag &lt;rastro&gt;)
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
        {mensagem && (
          <div className="rounded-xl bg-emerald-50 border-l-4 border-emerald-600 p-4 text-sm text-emerald-800">
            {mensagem}
          </div>
        )}

        <div className="rounded-xl bg-white p-6 shadow-sm border border-dashed border-slate-300 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            Selecione o arquivo XML da Nota Fiscal do Fornecedor
          </p>
          <input type="file" accept=".xml" onChange={handleFileUpload} className="text-sm" />
        </div>

        {nfeData && (
          <div className="rounded-xl bg-white p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="flex flex-wrap justify-between gap-2 border-b pb-3 text-sm">
              <div>
                <p className="font-bold">{nfeData.nome_emitente}</p>
                <p className="text-xs text-slate-500">
                  NF-e Nº {nfeData.numero_nota} • Chave: {nfeData.chave_acesso}
                </p>
              </div>
              <div>
                <label className="block text-xs text-slate-500">Data Recebimento Físico</label>
                <input
                  type="date"
                  value={dataRecebimento}
                  onChange={(e) => setDataRecebimento(e.target.value)}
                  className="rounded border p-1.5 text-xs"
                />
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-2">Medicamento</th>
                  <th className="p-2">Registro MS</th>
                  <th className="p-2">Lote</th>
                  <th className="p-2">Validade</th>
                  <th className="p-2">Qtd</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {nfeData.itens_medicamentos.map((item, idx) =>
                  item.lotes.map((lote, lIdx) => (
                    <tr key={`${idx}-${lIdx}`}>
                      <td className="p-2 font-medium">{item.descricao}</td>
                      <td className="p-2 font-mono">{item.registro_ms || 'N/A'}</td>
                      <td className="p-2 font-mono">{lote.numero_lote}</td>
                      <td className="p-2">{lote.data_validade}</td>
                      <td className="p-2 font-bold">{lote.quantidade}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="flex justify-end">
              <button
                onClick={handleConfirmarEntrada}
                disabled={processando}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {processando ? 'Gravando...' : 'Confirmar Entrada no Estoque'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
