// src/app/balcao/page.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

type ListaControlada = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'C1' | 'C2' | 'C5' | 'AM' | 'GLP1';
type SexoPaciente = 'F' | 'M';

interface LoteOption {
  id: string;
  nomeComercial: string;
  principioAtivo: string;
  lista: ListaControlada;
  numeroLote: string;
  validade: string;
  saldo: number;
}

const MAPA_RECEITUARIO: Record<ListaControlada, string> = {
  A1: 'NOTIFICACAO_A',
  A2: 'NOTIFICACAO_A',
  A3: 'NOTIFICACAO_A',
  B1: 'NOTIFICACAO_B',
  B2: 'NOTIFICACAO_B',
  C1: 'RECEITA_CONTROLE_ESPECIAL',
  C2: 'NOTIFICACAO_ESPECIAL',
  C5: 'RECEITA_CONTROLE_ESPECIAL',
  AM: 'RECEITA_ANTIMICROBIANO',
  GLP1: 'RECEITA_CONTROLE_ESPECIAL',
};

const LISTAS_COM_PACIENTE = new Set<ListaControlada>(['AM', 'GLP1', 'C2', 'C5']);

const CLASSE_CAMPO =
  'mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-cyan-600 focus:outline-none';
const CLASSE_LABEL = 'block text-xs font-medium text-slate-600';
const CLASSE_SECAO = 'rounded-xl bg-white p-5 shadow-sm border border-slate-200 space-y-4';

function hojeLocal() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

export default function BalcaoDispensacaoPage() {
  const router = useRouter();
  const buscaInputRef = useRef<HTMLInputElement>(null);
  const buscaContainerRef = useRef<HTMLDivElement>(null);

  const [lotes, setLotes] = useState<LoteOption[]>([]);
  const [buscaProduto, setBuscaProduto] = useState('');
  const [mostrarLista, setMostrarLista] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const [loteSelecionadoId, setLoteSelecionadoId] = useState('');
  const [quantidade, setQuantidade] = useState(1);
  const [diasTratamento, setDiasTratamento] = useState(30);

  const [dataPrescricao, setDataPrescricao] = useState(hojeLocal);
  const [numeroNotificacao, setNumeroNotificacao] = useState('');
  const [codigoSncr, setCodigoSncr] = useState('');
  const [cid, setCid] = useState('');
  const [isDigitalSncr, setIsDigitalSncr] = useState(false);

  const [conselho, setConselho] = useState('CRM');
  const [numeroConselho, setNumeroConselho] = useState('');
  const [ufConselho, setUfConselho] = useState('SP');
  const [nomePrescritor, setNomePrescritor] = useState('');

  const [compradorNome, setCompradorNome] = useState('');
  const [compradorDoc, setCompradorDoc] = useState('');
  const [compradorCpf, setCompradorCpf] = useState('');
  const [pacienteNome, setPacienteNome] = useState('');
  const [pacienteNascimento, setPacienteNascimento] = useState('');
  const [pacienteSexo, setPacienteSexo] = useState<SexoPaciente>('F');

  const [erros, setErros] = useState<string[]>([]);
  const [alertas, setAlertas] = useState<string[]>([]);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const carregarLotes = useCallback(async () => {
    try {
      const res = await fetch('/api/lotes');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (!res.ok) throw new Error('Falha ao buscar lotes');

      const data = await res.json();
      const novosLotes: LoteOption[] = data.lotes ?? [];
      setLotes(novosLotes);
      setLoteSelecionadoId((atual) =>
        novosLotes.some((l) => l.id === atual) ? atual : novosLotes[0]?.id ?? ''
      );
    } catch {
      setErros(['Não foi possível carregar o estoque.']);
    } finally {
      setCarregando(false);
    }
  }, [router]);

  useEffect(() => {
    carregarLotes();
  }, [carregarLotes]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        buscaContainerRef.current &&
        !buscaContainerRef.current.contains(event.target as Node)
      ) {
        setMostrarLista(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loteAtual = lotes.find((l) => l.id === loteSelecionadoId);
  const exigePaciente = loteAtual ? LISTAS_COM_PACIENTE.has(loteAtual.lista) : false;

  const termoBusca = buscaProduto.trim().toLowerCase();
  const lotesFiltrados = termoBusca
    ? lotes.filter(
        (l) =>
          l.nomeComercial.toLowerCase().includes(termoBusca) ||
          l.principioAtivo.toLowerCase().includes(termoBusca) ||
          l.numeroLote.toLowerCase().includes(termoBusca)
      )
    : lotes;

  function selecionarLote(lote: LoteOption) {
    setLoteSelecionadoId(lote.id);
    setBuscaProduto('');
    setMostrarLista(false);
  }

  const limparFormulario = useCallback(() => {
    setBuscaProduto('');
    setMostrarLista(false);
    setQuantidade(1);
    setDiasTratamento(30);
    setDataPrescricao(hojeLocal());
    setNumeroNotificacao('');
    setCodigoSncr('');
    setCid('');
    setIsDigitalSncr(false);
    setNumeroConselho('');
    setNomePrescritor('');
    setCompradorNome('');
    setCompradorDoc('');
    setCompradorCpf('');
    setPacienteNome('');
    setPacienteNascimento('');
    setPacienteSexo('F');
  }, []);

  const handleDispensar = useCallback(async () => {
    if (!loteAtual || enviando) return;
    setErros([]);
    setAlertas([]);
    setSucesso(null);
    setEnviando(true);

    try {
      const tipoReceituario = isDigitalSncr
        ? 'RECEITA_DIGITAL_SNCR'
        : MAPA_RECEITUARIO[loteAtual.lista];

      const res = await fetch('/api/dispensacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataVenda: new Date().toISOString(),
          receita: {
            tipoReceituario,
            numeroNotificacao: isDigitalSncr ? null : numeroNotificacao || null,
            codigoValidacaoSncr: isDigitalSncr ? codigoSncr || null : null,
            dataPrescricao,
            cid: cid || null,
            prescritorNome: nomePrescritor,
            prescritor: {
              conselho,
              numero: numeroConselho,
              uf: ufConselho.toUpperCase(),
            },
            comprador: {
              nome: compradorNome,
              numeroDocumento: compradorDoc,
              cpf: compradorCpf || null,
            },
            paciente:
              exigePaciente && pacienteNome
                ? {
                    nome: pacienteNome,
                    dataNascimento: pacienteNascimento || null,
                    sexo: pacienteSexo,
                  }
                : null,
          },
          itens: [
            {
              loteEstoqueId: loteAtual.id,
              quantidade,
              diasTratamentoPrescrito: diasTratamento,
            },
          ],
        }),
      });

      if (res.status === 401) {
        router.push('/login');
        return;
      }

      const data = await res.json();

      if (!res.ok || !data.sucesso) {
        setErros(data.erros ?? ['Falha na validação sanitária.']);
        setAlertas(data.alertas ?? []);
        return;
      }

      setAlertas(data.alertas ?? []);
      const idCurto = typeof data.receitaId === 'string' ? data.receitaId.slice(0, 8) : 'OK';
      setSucesso(
        `Dispensação registrada! ID Receita: ${idCurto}... | Saldo atualizado no banco.`
      );
      limparFormulario();
      await carregarLotes();
    } catch {
      setErros(['Erro de conexão com o servidor.']);
    } finally {
      setEnviando(false);
    }
  }, [
    loteAtual,
    enviando,
    exigePaciente,
    isDigitalSncr,
    numeroNotificacao,
    codigoSncr,
    dataPrescricao,
    cid,
    nomePrescritor,
    conselho,
    numeroConselho,
    ufConselho,
    compradorNome,
    compradorDoc,
    compradorCpf,
    pacienteNome,
    pacienteNascimento,
    pacienteSexo,
    quantidade,
    diasTratamento,
    limparFormulario,
    carregarLotes,
    router,
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        buscaInputRef.current?.focus();
        setMostrarLista(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.repeat) {
        e.preventDefault();
        handleDispensar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDispensar]);

  return (
    <AppShell titulo="Balcão — Dispensação Rápida" breadcrumb="Balcão > Atendimento Ágil">
      <div className="max-w-5xl space-y-6">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 shadow-sm">
          <span>
            Atalhos de produtividade:{' '}
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">F2</kbd>{' '}
            Buscar Produto •{' '}
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
              Ctrl + Enter
            </kbd>{' '}
            Validar e Gravar
          </span>
          <button
            type="button"
            onClick={limparFormulario}
            className="font-medium text-cyan-700 hover:underline"
          >
            Limpar Campos
          </button>
        </div>

        {erros.length > 0 && (
          <div className="rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-red-900 shadow-sm">
            <h2 className="text-sm font-bold uppercase text-red-700">Bloqueio Sanitário</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {erros.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {alertas.length > 0 && (
          <div className="rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4 text-amber-900 shadow-sm">
            <h2 className="text-sm font-bold uppercase text-amber-800">Alerta Preventivo VISA</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {alertas.map((al, i) => (
                <li key={i}>{al}</li>
              ))}
            </ul>
          </div>
        )}

        {sucesso && (
          <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4 text-sm font-medium text-emerald-900 shadow-sm">
            {sucesso}
          </div>
        )}

        {carregando ? (
          <div className={CLASSE_SECAO}>
            <p className="text-sm text-slate-500">Carregando estoque FEFO...</p>
          </div>
        ) : (
          <div className="space-y-6">
            <section className={CLASSE_SECAO}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  1. Medicamento &amp; Lote (FEFO)
                </h2>
                {loteAtual && (
                  <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-800">
                    Lista {loteAtual.lista}
                  </span>
                )}
              </div>

              <div ref={buscaContainerRef} className="relative">
                <label htmlFor="busca-produto" className={CLASSE_LABEL}>
                  Digitar Medicamento, Substância ou Lote (F2)
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="busca-produto"
                    ref={buscaInputRef}
                    type="text"
                    value={buscaProduto}
                    onFocus={() => setMostrarLista(true)}
                    onChange={(e) => {
                      setBuscaProduto(e.target.value);
                      setMostrarLista(true);
                    }}
                    placeholder="Ex.: Dipirona, lote 123..."
                    className={`${CLASSE_CAMPO} pl-9`}
                  />
                </div>

                {mostrarLista && (
                  <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                    {lotesFiltrados.length === 0 ? (
                      <p className="p-3 text-xs text-slate-500">
                        • Nenhum medicamento ou lote encontrado.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {lotesFiltrados.map((l) => (
                          <li key={l.id}>
                            <button
                              type="button"
                              onClick={() => selecionarLote(l)}
                              className={`flex w-full cursor-pointer items-center justify-between p-2.5 text-left text-xs hover:bg-cyan-50 ${
                                l.id === loteSelecionadoId ? 'bg-cyan-50/70' : ''
                              }`}
                            >
                              <div>
                                <span className="font-semibold text-slate-900">
                                  {l.nomeComercial}
                                </span>
                                <span className="ml-2 text-slate-600">
                                  {l.principioAtivo} • Lote {l.numeroLote} • Val: {l.validade}
                                </span>
                              </div>
                              <span className="font-medium text-slate-700">
                                Saldo: {l.saldo}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {loteAtual && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">{loteAtual.nomeComercial}</p>
                  <p className="mt-1">
                    Substância: {loteAtual.principioAtivo} | Lote: {loteAtual.numeroLote} | Val:{' '}
                    {loteAtual.validade} | Saldo: {loteAtual.saldo}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="quantidade" className={CLASSE_LABEL}>
                    Qtd. Caixas/Unidades
                  </label>
                  <input
                    id="quantidade"
                    type="number"
                    min={1}
                    value={quantidade}
                    onChange={(e) => setQuantidade(Math.max(1, Number(e.target.value) || 1))}
                    className={CLASSE_CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="dias-tratamento" className={CLASSE_LABEL}>
                    Dias Tratamento
                  </label>
                  <input
                    id="dias-tratamento"
                    type="number"
                    min={1}
                    value={diasTratamento}
                    onChange={(e) => setDiasTratamento(Math.max(1, Number(e.target.value) || 1))}
                    className={CLASSE_CAMPO}
                  />
                </div>
              </div>
            </section>

            <section className={CLASSE_SECAO}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  2. Receituário &amp; Prescritor
                </h2>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={isDigitalSncr}
                    onChange={(e) => setIsDigitalSncr(e.target.checked)}
                    className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-600"
                  />
                  Receita Digital SNCR
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="data-prescricao" className={CLASSE_LABEL}>
                    Data Prescrição
                  </label>
                  <input
                    id="data-prescricao"
                    type="date"
                    value={dataPrescricao}
                    onChange={(e) => setDataPrescricao(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </div>

                <div>
                  <label htmlFor="numero-receita" className={CLASSE_LABEL}>
                    {isDigitalSncr ? 'Chave Verificação SNCR' : 'Nº Notificação (Talonário)'}
                  </label>
                  <input
                    id="numero-receita"
                    type="text"
                    value={isDigitalSncr ? codigoSncr : numeroNotificacao}
                    onChange={(e) =>
                      isDigitalSncr
                        ? setCodigoSncr(e.target.value)
                        : setNumeroNotificacao(e.target.value)
                    }
                    className={CLASSE_CAMPO}
                  />
                </div>

                <div>
                  <label htmlFor="cid" className={CLASSE_LABEL}>
                    CID (Lista C5)
                  </label>
                  <input
                    id="cid"
                    type="text"
                    value={cid}
                    onChange={(e) => setCid(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="conselho" className={CLASSE_LABEL}>
                    Conselho
                  </label>
                  <select
                    id="conselho"
                    value={conselho}
                    onChange={(e) => setConselho(e.target.value)}
                    className={CLASSE_CAMPO}
                  >
                    <option value="CRM">CRM</option>
                    <option value="CRO">CRO</option>
                    <option value="CRMV">CRMV</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="numero-conselho" className={CLASSE_LABEL}>
                    Número
                  </label>
                  <input
                    id="numero-conselho"
                    type="text"
                    value={numeroConselho}
                    onChange={(e) => setNumeroConselho(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="uf-conselho" className={CLASSE_LABEL}>
                    UF
                  </label>
                  <input
                    id="uf-conselho"
                    type="text"
                    maxLength={2}
                    value={ufConselho}
                    onChange={(e) => setUfConselho(e.target.value.toUpperCase())}
                    className={CLASSE_CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="nome-prescritor" className={CLASSE_LABEL}>
                    Nome do Prescritor *
                  </label>
                  <input
                    id="nome-prescritor"
                    type="text"
                    value={nomePrescritor}
                    onChange={(e) => setNomePrescritor(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </div>
              </div>
            </section>

            <section className={CLASSE_SECAO}>
              <h2 className="text-sm font-semibold text-slate-800">3. Comprador &amp; Paciente</h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="comprador-nome" className={CLASSE_LABEL}>
                    Nome Comprador *
                  </label>
                  <input
                    id="comprador-nome"
                    type="text"
                    value={compradorNome}
                    onChange={(e) => setCompradorNome(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="comprador-doc" className={CLASSE_LABEL}>
                    RG / CNH Comprador *
                  </label>
                  <input
                    id="comprador-doc"
                    type="text"
                    value={compradorDoc}
                    onChange={(e) => setCompradorDoc(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </div>
                <div>
                  <label htmlFor="comprador-cpf" className={CLASSE_LABEL}>
                    CPF (Obrigatório C5)
                  </label>
                  <input
                    id="comprador-cpf"
                    type="text"
                    value={compradorCpf}
                    onChange={(e) => setCompradorCpf(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </div>
              </div>

              {exigePaciente && (
                <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="paciente-nome" className={CLASSE_LABEL}>
                      Nome Paciente *
                    </label>
                    <input
                      id="paciente-nome"
                      type="text"
                      value={pacienteNome}
                      onChange={(e) => setPacienteNome(e.target.value)}
                      className={CLASSE_CAMPO}
                    />
                  </div>
                  <div>
                    <label htmlFor="paciente-nascimento" className={CLASSE_LABEL}>
                      Data de Nascimento (RDC 471)
                    </label>
                    <input
                      id="paciente-nascimento"
                      type="date"
                      value={pacienteNascimento}
                      onChange={(e) => setPacienteNascimento(e.target.value)}
                      className={CLASSE_CAMPO}
                    />
                  </div>
                  <div>
                    <label htmlFor="paciente-sexo" className={CLASSE_LABEL}>
                      Sexo
                    </label>
                    <select
                      id="paciente-sexo"
                      value={pacienteSexo}
                      onChange={(e) => setPacienteSexo(e.target.value as SexoPaciente)}
                      className={CLASSE_CAMPO}
                    >
                      <option value="F">Feminino (F)</option>
                      <option value="M">Masculino (M)</option>
                    </select>
                  </div>
                </div>
              )}
            </section>

            <button
              type="button"
              onClick={handleDispensar}
              disabled={enviando || !loteAtual}
              className="w-full rounded-lg bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow hover:bg-cyan-700 disabled:opacity-50"
            >
              {enviando ? 'Validando...' : 'Validar e Gravar Dispensação (Ctrl + Enter)'}
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
