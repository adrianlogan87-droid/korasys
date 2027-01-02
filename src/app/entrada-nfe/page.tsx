// src/app/entrada-nfe/page.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Upload,
  FileCode2,
  Keyboard,
  History,
  Plus,
  Trash2,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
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

interface ProdutoCatalogo {
  id: string;
  nomeComercial: string;
  principioAtivo: string;
  apresentacao: string;
  registroMs: string | null;
  listaControlada: string;
}

interface ItemManual {
  id: string;
  produtoId: string;
  numeroLote: string;
  dataValidade: string;
  quantidade: string;
}

interface FornecedorSugestao {
  cnpj: string;
  nome: string;
}

interface NotaHistorico {
  id: string;
  chaveAcesso: string;
  numeroNota: string;
  cnpjFornecedor: string;
  nomeFornecedor: string;
  dataEntrada: string;
  itens: Array<{
    id: string;
    medicamento: string;
    lista: string;
    registroMs: string;
    lote: string;
    validade: string;
    quantidade: number;
  }>;
}

const CAMPO =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm focus:border-cyan-600 focus:outline-none';
const LABEL = 'block text-xs font-medium text-slate-600';

export default function EntradaNfePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [aba, setAba] = useState<'xml' | 'manual' | 'historico'>('xml');

  // Estados XML
  const [nfeData, setNfeData] = useState<NfeParseResponse | null>(null);
  const [nomeArquivo, setNomeArquivo] = useState<string>('');

  // Estados Manual + Busca de Fornecedor
  const [catalogo, setCatalogo] = useState<ProdutoCatalogo[]>([]);
  const [chaveManual, setChaveManual] = useState('');
  const [nomeFornecedorManual, setNomeFornecedorManual] = useState('');
  const [cnpjManual, setCnpjManual] = useState('');
  const [sugestoesFornecedor, setSugestoesFornecedor] = useState<FornecedorSugestao[]>([]);
  const [mostrarSugestoesForn, setMostrarSugestoesForn] = useState(false);
  const [itensManuais, setItensManuais] = useState<ItemManual[]>([
    { id: '1', produtoId: '', numeroLote: '', dataValidade: '', quantidade: '1' },
  ]);

  // Estados Histórico
  const [historicoNotas, setHistoricoNotas] = useState<NotaHistorico[]>([]);
  const [filtroNomeForn, setFiltroNomeForn] = useState('');
  const [filtroCnpjForn, setFiltroCnpjForn] = useState('');
  const [carregandoHist, setCarregandoHist] = useState(false);
  const [notaExpandida, setNotaExpandida] = useState<string | null>(null);

  // Estados Comuns
  const [dataRecebimento, setDataRecebimento] = useState('');
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  const carregarHistorico = useCallback(async () => {
    setCarregandoHist(true);
    try {
      const params = new URLSearchParams();
      if (filtroNomeForn.trim()) params.set('nome', filtroNomeForn.trim());
      if (filtroCnpjForn.trim()) params.set('cnpj', filtroCnpjForn.trim());

      const res = await fetch('/api/nfe/historico?' + params.toString());
      if (res.ok) {
        const data = await res.json();
        setHistoricoNotas(data.notas || []);
      }
    } finally {
      setCarregandoHist(false);
    }
  }, [filtroNomeForn, filtroCnpjForn]);

  useEffect(() => {
    setDataRecebimento(new Date().toISOString().split('T')[0]);
    fetch('/api/admin/produtos')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.produtos) setCatalogo(data.produtos);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (aba === 'historico') {
      const t = setTimeout(carregarHistorico, 250);
      return () => clearTimeout(t);
    }
  }, [aba, carregarHistorico]);

  // Busca automática de fornecedor ao digitar 3+ dígitos do CNPJ ou 3+ letras do nome
  useEffect(() => {
    const digitos = cnpjManual.replace(/\D/g, '');
    const nomeLimpo = nomeFornecedorManual.trim();
    const termo = digitos.length >= 3 ? digitos : nomeLimpo;

    if (termo.length < 3) {
      setSugestoesFornecedor([]);
      return;
    }

    const t = setTimeout(() => {
      fetch('/api/fornecedores/buscar?q=' + encodeURIComponent(termo))
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.fornecedores) setSugestoesFornecedor(data.fornecedores);
        })
        .catch(() => {});
    }, 250);

    return () => clearTimeout(t);
  }, [cnpjManual, nomeFornecedorManual]);

  function aplicarFornecedor(f: FornecedorSugestao) {
    setNomeFornecedorManual(f.nome);
    setCnpjManual(f.cnpj);
    setMostrarSugestoesForn(false);
  }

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
      setErro('Microserviço XML offline. Utilize a aba "Entrada Manual (Contingência)".');
    }
  }

  async function enviarParaConfirmacao(payload: {
    chaveAcesso: string;
    cnpjEmitente: string;
    nomeEmitente?: string;
    dataRecebimento: string;
    itens: Array<{
      descricao: string;
      registro_ms: string | null;
      lotes: Array<{ numero_lote: string; quantidade: string; data_validade: string }>;
    }>;
  }) {
    setErro(null);
    setMensagem(null);
    setProcessando(true);

    try {
      const res = await fetch('/api/nfe/confirmar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.sucesso) {
        setErro(data.erro || 'Erro ao gravar entrada da NF-e.');
        return false;
      }

      setMensagem(
        'Entrada confirmada! ' + data.totalLotesImportados + ' lote(s) adicionados ao estoque.',
      );
      return true;
    } catch {
      setErro('Erro de comunicação com o servidor.');
      return false;
    } finally {
      setProcessando(false);
    }
  }

  async function handleConfirmarXml() {
    if (!nfeData || processando) return;
    const ok = await enviarParaConfirmacao({
      chaveAcesso: nfeData.chave_acesso,
      cnpjEmitente: nfeData.cnpj_emitente,
      nomeEmitente: nfeData.nome_emitente,
      dataRecebimento,
      itens: nfeData.itens_medicamentos,
    });
    if (ok) {
      setNfeData(null);
      setNomeArquivo('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function adicionarLinhaManual() {
    setItensManuais((atual) => [
      ...atual,
      { id: String(Date.now()), produtoId: '', numeroLote: '', dataValidade: '', quantidade: '1' },
    ]);
  }

  function removerLinhaManual(id: string) {
    setItensManuais((atual) => (atual.length > 1 ? atual.filter((item) => item.id !== id) : atual));
  }

  function atualizarLinhaManual(id: string, campo: keyof ItemManual, valor: string) {
    setItensManuais((atual) =>
      atual.map((item) => (item.id === id ? { ...item, [campo]: valor } : item)),
    );
  }

  async function handleConfirmarManual(e: React.FormEvent) {
    e.preventDefault();
    if (processando) return;
    setErro(null);

    const chaveLimpa = chaveManual.replace(/\D/g, '');
    const cnpjLimpo = cnpjManual.replace(/\D/g, '');

    if (chaveLimpa.length !== 44) {
      setErro('A Chave de Acesso da NF-e deve conter exatamente 44 dígitos.');
      return;
    }
    if (!nomeFornecedorManual.trim() || nomeFornecedorManual.trim().length < 3) {
      setErro('Informe o Nome do Distribuidor ou Laboratório (mínimo 3 caracteres).');
      return;
    }
    if (cnpjLimpo.length !== 14) {
      setErro('O CNPJ do Distribuidor / Laboratório deve conter 14 dígitos.');
      return;
    }

    const itensFormatados = [];
    for (let i = 0; i < itensManuais.length; i++) {
      const linha = itensManuais[i];
      const prod = catalogo.find((p) => p.id === linha.produtoId);
      if (!prod) {
        setErro('Item ' + (i + 1) + ': selecione um medicamento do catálogo.');
        return;
      }
      if (!prod.registroMs) {
        setErro(
          'Item ' +
            (i + 1) +
            ' (' +
            prod.nomeComercial +
            '): este produto não possui Registro MS cadastrado.',
        );
        return;
      }
      if (!linha.numeroLote.trim() || !linha.dataValidade || Number(linha.quantidade) <= 0) {
        setErro('Item ' + (i + 1) + ': preencha lote, data de validade e quantidade.');
        return;
      }

      itensFormatados.push({
        descricao: prod.nomeComercial,
        registro_ms: prod.registroMs,
        lotes: [
          {
            numero_lote: linha.numeroLote.trim().toUpperCase(),
            quantidade: String(Number(linha.quantidade)),
            data_validade: linha.dataValidade,
          },
        ],
      });
    }

    const ok = await enviarParaConfirmacao({
      chaveAcesso: chaveLimpa,
      cnpjEmitente: cnpjLimpo,
      nomeEmitente: nomeFornecedorManual.trim(),
      dataRecebimento,
      itens: itensFormatados,
    });

    if (ok) {
      setChaveManual('');
      setNomeFornecedorManual('');
      setCnpjManual('');
      setItensManuais([
        {
          id: String(Date.now()),
          produtoId: '',
          numeroLote: '',
          dataValidade: '',
          quantidade: '1',
        },
      ]);
    }
  }
  return (
    <AppShell
      titulo="Entrada de NF-e (XML & Manual)"
      breadcrumb="Estoque > Recebimento de Mercadorias"
    >
      <div className="max-w-5xl space-y-6">
        {/* Seletor de Modo: Automático (XML) vs Contingência (Manual) */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => {
              setAba('xml');
              setErro(null);
              setMensagem(null);
            }}
            className={
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ' +
              (aba === 'xml'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50')
            }
          >
            <FileCode2 className="h-4 w-4" />
            Importação Automática (XML)
          </button>

          <button
            type="button"
            onClick={() => {
              setAba('manual');
              setErro(null);
              setMensagem(null);
            }}
            className={
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ' +
              (aba === 'manual'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50')
            }
          >
            <Keyboard className="h-4 w-4" />
            Entrada Manual (Contingência)
          </button>

          <button
            type="button"
            onClick={() => {
              setAba('historico');
              setErro(null);
              setMensagem(null);
            }}
            className={
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ' +
              (aba === 'historico'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50')
            }
          >
            <History className="h-4 w-4" />
            Histórico de NF-e
          </button>
        </div>

        {erro && (
          <div className="rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800">
            {erro}
          </div>
        )}
        {mensagem && (
          <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            {mensagem}
          </div>
        )}

        {/* ABA 1: IMPORTAÇÃO VIA XML */}
        {aba === 'xml' && (
          <>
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

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-cyan-700 transition cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Escolher arquivo
              </button>
              <p className="text-xs">
                <span className={nomeArquivo ? 'font-semibold text-slate-800' : 'text-slate-500'}>
                  {nomeArquivo || 'Nenhum arquivo escolhido'}
                </span>
              </p>
            </div>

            {nfeData && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{nfeData.nome_emitente}</p>
                    <p className="text-xs text-slate-500">
                      NF-e Nº {nfeData.numero_nota} • Chave: {nfeData.chave_acesso}
                    </p>
                  </div>
                  <label className={LABEL}>
                    Data Recebimento Físico
                    <input
                      type="date"
                      value={dataRecebimento}
                      onChange={(e) => setDataRecebimento(e.target.value)}
                      className="mt-1 block rounded border border-slate-300 p-1.5 text-xs"
                    />
                  </label>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="p-2">Medicamento</th>
                        <th className="p-2">Registro MS</th>
                        <th className="p-2">Lote</th>
                        <th className="p-2">Validade</th>
                        <th className="p-2">Qtd</th>
                      </tr>
                    </thead>
                    <tbody>
                      {nfeData.itens_medicamentos.map((item, idx) =>
                        item.lotes.map((lote, lIdx) => (
                          <tr key={idx + '-' + lIdx} className="border-b border-slate-100">
                            <td className="p-2">{item.descricao}</td>
                            <td className="p-2">{item.registro_ms || 'N/A'}</td>
                            <td className="p-2">{lote.numero_lote}</td>
                            <td className="p-2">{lote.data_validade}</td>
                            <td className="p-2">{lote.quantidade}</td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleConfirmarXml}
                    disabled={processando}
                    className="rounded-lg bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-700 disabled:opacity-50"
                  >
                    {processando ? 'Gravando...' : 'Confirmar Entrada no Estoque →'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ABA 2: DIGITAÇÃO MANUAL (CONTINGÊNCIA) */}
        {aba === 'manual' && (
          <form onSubmit={handleConfirmarManual} className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-800">
                  1. Dados Fiscais da NF-e (DANFE)
                </h2>
                <p className="text-xs text-slate-500">
                  Digite o nome ou os 3 primeiros dígitos do CNPJ para buscar
                  distribuidores/laboratórios já cadastrados.
                </p>
              </div>
              <div className="relative">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className={LABEL}>
                    Distribuidor / Laboratório * (digite p/ buscar)
                    <input
                      type="text"
                      autoComplete="off"
                      value={nomeFornecedorManual}
                      onChange={(e) => setNomeFornecedorManual(e.target.value)}
                      onFocus={() => setMostrarSugestoesForn(true)}
                      onBlur={() => setTimeout(() => setMostrarSugestoesForn(false), 180)}
                      className={CAMPO}
                    />
                  </label>
                  <label className={LABEL}>
                    CNPJ Fornecedor (14 dígitos) * (3+ dígitos buscam)
                    <input
                      type="text"
                      autoComplete="off"
                      value={cnpjManual}
                      onChange={(e) => setCnpjManual(e.target.value)}
                      onFocus={() => setMostrarSugestoesForn(true)}
                      onBlur={() => setTimeout(() => setMostrarSugestoesForn(false), 180)}
                      className={CAMPO}
                    />
                  </label>
                  <label className={LABEL}>
                    Data Recebimento Físico *
                    <input
                      type="date"
                      required
                      value={dataRecebimento}
                      onChange={(e) => setDataRecebimento(e.target.value)}
                      className={CAMPO}
                    />
                  </label>
                </div>
                {mostrarSugestoesForn && sugestoesFornecedor.length > 0 && (
                  <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                    {sugestoesFornecedor.map((f) => (
                      <li
                        key={f.cnpj}
                        onClick={() => aplicarFornecedor(f)}
                        className="flex cursor-pointer items-center justify-between p-2.5 text-xs hover:bg-cyan-50"
                      >
                        <span className="font-semibold text-slate-800">{f.nome}</span>
                        <span className="font-mono text-slate-500">{f.cnpj}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <label className={LABEL}>
                Chave de Acesso NF-e (44 dígitos) *
                <input
                  type="text"
                  inputMode="numeric"
                  value={chaveManual}
                  onChange={(e) => setChaveManual(e.target.value)}
                  className={CAMPO + ' font-mono'}
                />
              </label>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-800">
                    2. Medicamentos e Lotes Recebidos
                  </h2>
                  <p className="text-xs text-slate-500">
                    Selecione o produto cadastrado no catálogo (com Registro MS) e informe lote,
                    validade e quantidade.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={adicionarLinhaManual}
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Lote
                </button>
              </div>

              {itensManuais.map((item, idx) => {
                const prodSelecionado = catalogo.find((p) => p.id === item.produtoId);
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-start gap-3 rounded-lg bg-slate-50 p-3"
                  >
                    <div className="min-w-[14rem] flex-1">
                      <label className={LABEL}>
                        Medicamento / Substância (Item {idx + 1}) *
                        <select
                          value={item.produtoId}
                          onChange={(e) =>
                            atualizarLinhaManual(item.id, 'produtoId', e.target.value)
                          }
                          className={CAMPO}
                        >
                          <option value="">Selecione...</option>
                          {catalogo.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nomeComercial} - {p.apresentacao}
                            </option>
                          ))}
                        </select>
                      </label>
                      {prodSelecionado && (
                        <p className="mt-1 text-[11px] text-slate-500">
                          Princípio Ativo: {prodSelecionado.principioAtivo} | Reg. MS:{' '}
                          {prodSelecionado.registroMs || 'N/A'}
                        </p>
                      )}
                    </div>
                    <label className={LABEL}>
                      Nº do Lote *
                      <input
                        type="text"
                        value={item.numeroLote}
                        onChange={(e) =>
                          atualizarLinhaManual(item.id, 'numeroLote', e.target.value)
                        }
                        className={CAMPO}
                      />
                    </label>
                    <label className={LABEL}>
                      Data de Validade *
                      <input
                        type="date"
                        value={item.dataValidade}
                        onChange={(e) =>
                          atualizarLinhaManual(item.id, 'dataValidade', e.target.value)
                        }
                        className={CAMPO}
                      />
                    </label>
                    <label className={LABEL + ' w-24'}>
                      Qtd. *
                      <input
                        type="number"
                        min={1}
                        value={item.quantidade}
                        onChange={(e) =>
                          atualizarLinhaManual(item.id, 'quantidade', e.target.value)
                        }
                        className={CAMPO}
                      />
                    </label>
                    {itensManuais.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removerLinhaManual(item.id)}
                        title="Remover item"
                        className="mb-0.5 rounded-lg border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={processando}
                className="rounded-lg bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-700 disabled:opacity-50"
              >
                {processando ? 'Gravando Entrada...' : 'Gravar Entrada Manual no Estoque →'}
              </button>
            </div>
          </form>
        )}

        {/* ABA 3: HISTÓRICO COMPLETO DE NF-E */}
        {aba === 'historico' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filtrar por nome do distribuidor / laboratório..."
                  value={filtroNomeForn}
                  onChange={(e) => setFiltroNomeForn(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filtrar por CNPJ do distribuidor..."
                  value={filtroCnpjForn}
                  onChange={(e) => setFiltroCnpjForn(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 font-mono text-sm focus:border-cyan-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-semibold text-slate-800">
                Notas Fiscais de Entrada Registradas ({historicoNotas.length})
              </h2>
              {carregandoHist ? (
                <p className="text-sm text-slate-500">Carregando notas fiscais...</p>
              ) : historicoNotas.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nenhuma nota fiscal de entrada encontrada para os filtros informados.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="p-2">Data / Horário Entrada</th>
                        <th className="p-2">Distribuidor / Laboratório</th>
                        <th className="p-2">CNPJ</th>
                        <th className="p-2">Chave de Acesso NF-e</th>
                        <th className="p-2">Lotes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historicoNotas.map((nota) => {
                        const aberta = notaExpandida === nota.id;
                        return (
                          <React.Fragment key={nota.id}>
                            <tr
                              onClick={() => setNotaExpandida(aberta ? null : nota.id)}
                              className="cursor-pointer border-b border-slate-100 hover:bg-slate-50"
                            >
                              <td className="p-2">
                                {new Date(nota.dataEntrada).toLocaleString('pt-BR')}
                              </td>
                              <td className="p-2 font-semibold text-slate-800">
                                {nota.nomeFornecedor}
                              </td>
                              <td className="p-2 font-mono">{nota.cnpjFornecedor}</td>
                              <td className="p-2 font-mono break-all">{nota.chaveAcesso}</td>
                              <td className="p-2">
                                <button
                                  type="button"
                                  aria-expanded={aberta}
                                  className="inline-flex items-center gap-1 text-cyan-700"
                                >
                                  {nota.itens.length}
                                  {aberta ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </button>
                              </td>
                            </tr>
                            {aberta && (
                              <tr>
                                <td colSpan={5} className="bg-slate-50 p-3">
                                  <table className="w-full text-left">
                                    <thead className="text-slate-500">
                                      <tr>
                                        <th className="p-1">Medicamento</th>
                                        <th className="p-1">Lista</th>
                                        <th className="p-1">Registro MS</th>
                                        <th className="p-1">Lote</th>
                                        <th className="p-1">Validade</th>
                                        <th className="p-1">Qtd</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {nota.itens.map((item) => (
                                        <tr key={item.id}>
                                          <td className="p-1">{item.medicamento}</td>
                                          <td className="p-1">{item.lista}</td>
                                          <td className="p-1">{item.registroMs}</td>
                                          <td className="p-1">{item.lote}</td>
                                          <td className="p-1">{item.validade}</td>
                                          <td className="p-1">{item.quantidade}</td>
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
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}