// src/app/entrada-nfe/page.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Upload, FileCode2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nfeData, setNfeData] = useState<NfeParseResponse | null>(null);
  const [nomeArquivo, setNomeArquivo] = useState<string>('');
  const [dataRecebimento, setDataRecebimento] = useState('');
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  useEffect(() => {
    setDataRecebimento(new Date().toISOString().split('T')[0]);
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setNomeArquivo(file.name);
    setErro(null);
    setMensagem(null);

    const formData = new FormData();
    formData.append('arquivo', file);

    try {
      const baseUrl = process.env.NEXT_PUBLIC_XML_SERVICE_URL || 'http://127.0.0.1:8000';
      const res = await fetch(baseUrl + '/api/nfe/parse', {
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
      setErro('Microserviço XML Python offline. Verifique se o servidor está rodando.');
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
      setNomeArquivo('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch {
      setErro('Erro de comunicação com o servidor.');
    } finally {
      setProcessando(false);
    }
  }

  return (
    <AppShell titulo="Entrada Automática de NF-e" breadcrumb="Estoque > Importação XML <rastro>">
      <div className="max-w-4xl space-y-6">
        {erro && (
          <div className="rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800">
            {erro}
          </div>
        )}
        {mensagem && (
          <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4 text-sm text-emerald-800">
            {mensagem}
          </div>
        )}

        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              Selecione o arquivo XML da Nota Fiscal do Distribuidor / Laboratório
            </p>
            <p className="text-xs text-slate-500">
              Extração automática de Registro MS, Lote e Data de Validade via tag &lt;rastro&gt;
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xml"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-cyan-700 transition cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Escolher arquivo
            </button>

            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 min-w-[230px] justify-center">
              <FileCode2 className="h-4 w-4 text-slate-400 shrink-0" />
              <span className={nomeArquivo ? 'font-semibold text-slate-800' : 'text-slate-500'}>
                {nomeArquivo || 'Nenhum arquivo escolhido'}
              </span>
            </div>
          </div>
        </div>

        {nfeData && (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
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
                  className="rounded border border-slate-300 p-1.5 text-xs"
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
                type="button"
                onClick={handleConfirmarEntrada}
                disabled={processando}
                className="rounded-lg bg-cyan-600 px-5 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
              >
                {processando ? 'Gravando...' : 'Confirmar Entrada no Estoque →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
