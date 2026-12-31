// src/app/balcao/page.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';

type ListaControlada = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'C1' | 'C2' | 'C5' | 'AM' | 'GLP1';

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

const LISTAS_COM_PACIENTE: ListaControlada[] = ['AM', 'GLP1', 'C2', 'C5'];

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
  const buscaInputRef = useRef<HTMLSelectElement>(null);

  const [lotes, setLotes] = useState<LoteOption[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const [loteSelecionadoId, setLoteSelecionadoId] = useState('');
  const [quantidade, setQuantidade] = useState(1);
  const [diasTratamento, setDiasTratamento] = useState(30);

  const [dataPrescricao, setDataPrescricao] = useState('');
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
  const [pacienteSexo, setPacienteSexo] = useState<'F' | 'M'>('F');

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
      const novosLotes: LoteOption[] = data.lotes || [];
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
  setDataPrescricao(hojeLocal());
  }, []);

  const loteAtual = lotes.find((l) => l.id === loteSelecionadoId);
  const exigePaciente = loteAtual ? LISTAS_COM_PACIENTE.includes(loteAtual.lista) : false;

  const limparFormulario = useCallback(() => {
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
        setErros(data.erros || ['Falha na validação sanitária.']);
        setAlertas(data.alertas || []);
        return;
      }

      setAlertas(data.alertas || []);
      setSucesso(
        `Dispensação registrada! ID Receita: ${data.receitaId.slice(0, 8)}... | Saldo atualizado no banco.`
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
            Atalhos de produtividade: <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">F2</kbd> Focar Produto •{' '}
            <kbd className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">Ctrl + Enter</kbd> Validar e Gravar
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
            <h2 className="font-bold text-sm uppercase text-red-700">Bloqueio Sanitário</h2>
            <ul className="mt-1 list-disc pl-5 text-sm space-y-1">
              {erros.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {alertas.length > 0 && (
          <div className="rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4 text-amber-900 shadow-sm">
            <h2 className="font-bold text-sm uppercase text-amber-800">Alerta Preventivo VISA</h2>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {alertas.map((al, i) => (
                <li key={i}>{al}</li>
              ))}
            </ul>
          </div>
        )}

        {sucesso && (
          <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4 text-emerald-900 text-sm font-medium">
            {sucesso}
          </div>
        )}

        {carregando ? (
          <p className="text-sm text-slate-500">Carregando estoque FEFO...</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className={CLASSE_SECAO}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-800">1. Medicamento & Lote (FEFO)</h2>
                {loteAtual && (
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
                    Lista {loteAtual.lista}
                  </span>
                )}
              </div>

              <label className={CLASSE_LABEL}>
                Produto em Estoque (F2)
                <select
                  ref={buscaInputRef}
                  value={loteSelecionadoId}
                  onChange={(e) => setLoteSelecionadoId(e.target.value)}
                  className={CLASSE_CAMPO}
                >
                  {lotes.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nomeComercial} | Lote {l.numeroLote} (Val: {l.validade} • Saldo: {l.saldo})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className={CLASSE_LABEL}>
                  Qtd. Caixas/Unidades
                  <input
                    type="number"
                    min={1}
                    max={loteAtual?.saldo ?? 99}
                    value={quantidade}
                    onChange={(e) => setQuantidade(Number(e.target.value))}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <label className={CLASSE_LABEL}>
                  Dias Tratamento
                  <input
                    type="number"
                    min={1}
                    value={diasTratamento}
                    onChange={(e) => setDiasTratamento(Number(e.target.value))}
                    className={CLASSE_CAMPO}
                  />
                </label>
              </div>
            </section>

            <section className={CLASSE_SECAO}>
              <h2 className="font-semibold text-slate-800">2. Receituário & Prescritor</h2>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={isDigitalSncr}
                  onChange={(e) => setIsDigitalSncr(e.target.checked)}
                />
                Receita digital (SNCR)
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className={CLASSE_LABEL}>
                  Data Prescrição
                  <input
                    type="date"
                    value={dataPrescricao}
                    onChange={(e) => setDataPrescricao(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <label className={CLASSE_LABEL}>
                  {isDigitalSncr ? 'Chave Verificação SNCR' : 'Nº Notificação (Talonário)'}
                  <input
                    type="text"
                    value={isDigitalSncr ? codigoSncr : numeroNotificacao}
                    onChange={(e) =>
                      isDigitalSncr ? setCodigoSncr(e.target.value) : setNumeroNotificacao(e.target.value)
                    }
                    className={CLASSE_CAMPO}
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className={CLASSE_LABEL}>
                  Conselho
                  <select value={conselho} onChange={(e) => setConselho(e.target.value)} className={CLASSE_CAMPO}>
                    <option value="CRM">CRM</option>
                    <option value="CRO">CRO</option>
                    <option value="CRMV">CRMV</option>
                    <option value="RMS">RMS</option>
                  </select>
                </label>
                <label className={CLASSE_LABEL}>
                  Número
                  <input
                    type="text"
                    value={numeroConselho}
                    onChange={(e) => setNumeroConselho(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <label className={CLASSE_LABEL}>
                  UF
                  <input
                    type="text"
                    maxLength={2}
                    value={ufConselho}
                    onChange={(e) => setUfConselho(e.target.value.toUpperCase())}
                    className={`${CLASSE_CAMPO} uppercase`}
                  />
                </label>
              </div>

              <label className={CLASSE_LABEL}>
                CID (Lista C5)
                <input
                  type="text"
                  value={cid}
                  onChange={(e) => setCid(e.target.value.toUpperCase())}
                  className={`${CLASSE_CAMPO} uppercase`}
                />
              </label>

              <label className={CLASSE_LABEL}>
                Nome do Prescritor *
                <input
                  type="text"
                  value={nomePrescritor}
                  onChange={(e) => setNomePrescritor(e.target.value)}
                  className={CLASSE_CAMPO}
                />
              </label>
            </section>

            <section className={`${CLASSE_SECAO} md:col-span-2`}>
              <h2 className="font-semibold text-slate-800">3. Comprador & Paciente</h2>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <label className={CLASSE_LABEL}>
                  Nome Comprador *
                  <input
                    type="text"
                    value={compradorNome}
                    onChange={(e) => setCompradorNome(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <label className={CLASSE_LABEL}>
                  RG / CNH Comprador *
                  <input
                    type="text"
                    value={compradorDoc}
                    onChange={(e) => setCompradorDoc(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <label className={CLASSE_LABEL}>
                  CPF (Obrigatório C5)
                  <input
                    type="text"
                    value={compradorCpf}
                    onChange={(e) => setCompradorCpf(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </label>
              </div>

              {exigePaciente && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <label className={CLASSE_LABEL}>
                    Nome Paciente *
                    <input
                      type="text"
                      value={pacienteNome}
                      onChange={(e) => setPacienteNome(e.target.value)}
                      className={CLASSE_CAMPO}
                    />
                  </label>
                  <label className={CLASSE_LABEL}>
                    Data Nascimento (RDC 471)
                    <input
                      type="date"
                      value={pacienteNascimento}
                      onChange={(e) => setPacienteNascimento(e.target.value)}
                      className={CLASSE_CAMPO}
                    />
                  </label>
                  <label className={CLASSE_LABEL}>
                    Sexo
                    <select
                      value={pacienteSexo}
                      onChange={(e) => setPacienteSexo(e.target.value as 'F' | 'M')}
                      className={CLASSE_CAMPO}
                    >
                      <option value="F">Feminino</option>
                      <option value="M">Masculino</option>
                    </select>
                  </label>
                </div>
              )}

              <button
                type="button"
                onClick={handleDispensar}
                disabled={enviando || !loteAtual}
                className="w-full rounded-lg bg-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow hover:bg-cyan-700 disabled:opacity-50"
              >
                {enviando ? 'Validando...' : 'Validar e Gravar Dispensação (Ctrl + Enter)'}
              </button>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}