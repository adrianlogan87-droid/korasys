// src/app/balcao/page.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, UserCheck, PhoneOff } from 'lucide-react';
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

interface CompradorSugestao {
  id: string;
  nome: string;
  numeroDocumento: string;
  cpf: string | null;
  telefone: string | null;
  cep: string | null;
  endereco: string | null;
  cidade: string | null;
  uf: string | null;
  ultimoPaciente: {
    nome: string;
    dataNascimento: string | null;
    sexo: 'M' | 'F';
  } | null;
}

interface PacienteSugestao {
  nome: string;
  dataNascimento: string | null;
  sexo: 'M' | 'F';
}

interface PrescritorSugestao {
  id: string;
  nome: string;
  conselho: string;
  numero: string;
  uf: string;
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
  return d.getFullYear() + '-' + mes + '-' + dia;
}

function formatarTelefone(valor: string) {
  const d = valor.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
  if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
  return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
}

function formatarCep(valor: string) {
  const d = valor.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 5) return d;
  return d.slice(0, 5) + '-' + d.slice(5);
}

export default function BalcaoDispensacaoPage() {
  const router = useRouter();
  const buscaInputRef = useRef<HTMLInputElement>(null);

  const [lotes, setLotes] = useState<LoteOption[]>([]);
  const [buscaProduto, setBuscaProduto] = useState('');
  const [mostrarLista, setMostrarLista] = useState(false);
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
  const [compradorCep, setCompradorCep] = useState('');
  const [compradorEndereco, setCompradorEndereco] = useState('');
  const [compradorCidade, setCompradorCidade] = useState('');
  const [compradorUf, setCompradorUf] = useState('SP');
  const [compradorTelefone, setCompradorTelefone] = useState('');

  const [pacienteNome, setPacienteNome] = useState('');
  const [pacienteNascimento, setPacienteNascimento] = useState('');
  const [pacienteSexo, setPacienteSexo] = useState<'F' | 'M'>('F');

  const [sugestoesPrescritor, setSugestoesPrescritor] = useState<PrescritorSugestao[]>([]);
  const [mostrarSugestoesPresc, setMostrarSugestoesPresc] = useState(false);
  const [sugestoesComprador, setSugestoesComprador] = useState<CompradorSugestao[]>([]);
  const [mostrarSugestoesComp, setMostrarSugestoesComp] = useState(false);
  const [sugestoesPaciente, setSugestoesPaciente] = useState<PacienteSugestao[]>([]);
  const [mostrarSugestoesPac, setMostrarSugestoesPac] = useState(false);

  const [erros, setErros] = useState<string[]>([]);
  const [alertas, setAlertas] = useState<string[]>([]);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [avisoSemTelefone, setAvisoSemTelefone] = useState(false);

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
        novosLotes.some((l) => l.id === atual) ? atual : (novosLotes[0]?.id ?? ''),
      );
    } catch {
      setErros(['Não foi possível carregar o estoque.']);
    } finally {
      setCarregando(false);
    }
  }, [router]);

  useEffect(() => {
    setDataPrescricao(hojeLocal());
    carregarLotes();
  }, [carregarLotes]);

  // Busca automática de endereço via ViaCEP ao digitar 8 dígitos
  useEffect(() => {
    const cepDigitos = compradorCep.replace(/\D/g, '');
    if (cepDigitos.length !== 8) return;

    fetch('https://viacep.com.br/ws/' + cepDigitos + '/json/')
      .then((r) => (r.ok ? r.json() : null))
      .then((dados) => {
        if (dados && !dados.erro) {
          if (dados.logradouro) setCompradorEndereco(dados.logradouro);
          if (dados.localidade) setCompradorCidade(dados.localidade);
          if (dados.uf) setCompradorUf(dados.uf);
        }
      })
      .catch(() => {});
  }, [compradorCep]);

  useEffect(() => {
    const numLimpo = numeroConselho.trim();
    const nomeLimpo = nomePrescritor.trim();
    const termo = numLimpo.length >= 2 ? numLimpo : nomeLimpo;

    if (termo.length < 2) {
      setSugestoesPrescritor([]);
      return;
    }

    const timer = setTimeout(() => {
      fetch('/api/pessoas/buscar?q=' + encodeURIComponent(termo))
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.prescritores) setSugestoesPrescritor(data.prescritores);
        })
        .catch(() => {});
    }, 300);

    return () => clearTimeout(timer);
  }, [nomePrescritor, numeroConselho]);

  useEffect(() => {
    const termo = (
      compradorCpf.replace(/\D/g, '').length >= 3 ? compradorCpf.replace(/\D/g, '') : compradorNome
    ).trim();

    if (termo.length < 3) {
      setSugestoesComprador([]);
      return;
    }

    const timer = setTimeout(() => {
      fetch('/api/pessoas/buscar?q=' + encodeURIComponent(termo))
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.compradores) setSugestoesComprador(data.compradores);
        })
        .catch(() => {});
    }, 300);

    return () => clearTimeout(timer);
  }, [compradorNome, compradorCpf]);

  useEffect(() => {
    const termo = pacienteNome.trim();
    if (termo.length < 3) {
      setSugestoesPaciente([]);
      return;
    }

    const timer = setTimeout(() => {
      fetch('/api/pessoas/buscar?q=' + encodeURIComponent(termo))
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.pacientes) setSugestoesPaciente(data.pacientes);
        })
        .catch(() => {});
    }, 300);

    return () => clearTimeout(timer);
  }, [pacienteNome]);

  const loteAtual = lotes.find((l) => l.id === loteSelecionadoId);
  const exigePaciente = loteAtual ? LISTAS_COM_PACIENTE.includes(loteAtual.lista) : false;

  const termoBusca = buscaProduto.trim().toLowerCase();
  const lotesFiltrados = termoBusca
    ? lotes.filter(
        (l) =>
          l.nomeComercial.toLowerCase().includes(termoBusca) ||
          l.principioAtivo.toLowerCase().includes(termoBusca) ||
          l.numeroLote.toLowerCase().includes(termoBusca),
      )
    : lotes;

  function selecionarLote(lote: LoteOption) {
    setLoteSelecionadoId(lote.id);
    setBuscaProduto('');
    setMostrarLista(false);
  }

  function aplicarPrescritor(presc: PrescritorSugestao) {
    setNomePrescritor(presc.nome);
    if (['CRM', 'CRO', 'CRMV', 'RMS'].includes(presc.conselho)) {
      setConselho(presc.conselho);
    }
    setNumeroConselho(presc.numero);
    setUfConselho(presc.uf);
    setMostrarSugestoesPresc(false);
  }

  function aplicarComprador(comp: CompradorSugestao) {
    setCompradorNome(comp.nome);
    setCompradorDoc(comp.numeroDocumento);
    if (comp.cpf) setCompradorCpf(comp.cpf);
    if (comp.telefone) setCompradorTelefone(formatarTelefone(comp.telefone));
    if (comp.cep) setCompradorCep(formatarCep(comp.cep));
    if (comp.endereco) setCompradorEndereco(comp.endereco);
    if (comp.cidade) setCompradorCidade(comp.cidade);
    if (comp.uf) setCompradorUf(comp.uf);
    if (comp.ultimoPaciente) {
      setPacienteNome(comp.ultimoPaciente.nome);
      if (comp.ultimoPaciente.dataNascimento) {
        setPacienteNascimento(comp.ultimoPaciente.dataNascimento);
      }
      setPacienteSexo(comp.ultimoPaciente.sexo);
    }
    setMostrarSugestoesComp(false);
    setAvisoSemTelefone(false);
  }
  function aplicarPaciente(pac: PacienteSugestao) {
    setPacienteNome(pac.nome);
    if (pac.dataNascimento) setPacienteNascimento(pac.dataNascimento);
    setPacienteSexo(pac.sexo);
    setMostrarSugestoesPac(false);
  }
  const limparFormulario = useCallback(() => {
    setBuscaProduto('');
    setMostrarLista(false);
    setSugestoesPrescritor([]);
    setSugestoesComprador([]);
    setSugestoesPaciente([]);
    setAvisoSemTelefone(false);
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
    setCompradorCep('');
    setCompradorEndereco('');
    setCompradorCidade('');
    setCompradorUf('SP');
    setCompradorTelefone('');
    setPacienteNome('');
    setPacienteNascimento('');
    setPacienteSexo('F');
  }, []);
  const executarGravacao = useCallback(async () => {
    if (!loteAtual || enviando) return;
    setErros([]);
    setAlertas([]);
    setSucesso(null);
    setAvisoSemTelefone(false);
    setEnviando(true);
    try {
      const tipoReceituario = isDigitalSncr
        ? 'RECEITA_DIGITAL_SNCR'
        : MAPA_RECEITUARIO[loteAtual.lista];
      const cepLimpo = compradorCep.replace(/\D/g, '');
      const foneLimpo = compradorTelefone.replace(/\D/g, '');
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
            compradorCep: cepLimpo || undefined,
            compradorEndereco: compradorEndereco.trim() || undefined,
            compradorCidade: compradorCidade.trim() || undefined,
            compradorUf: compradorUf.trim().toUpperCase() || undefined,
            compradorTelefone: foneLimpo || undefined,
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
      const idCurto = typeof data.receitaId === 'string' ? data.receitaId.slice(0, 8) : '...';
      setAlertas(data.alertas || []);
      setSucesso(
        'Dispensação registrada! ID Receita: ' + idCurto + '... | Saldo atualizado no banco.',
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
    compradorCep,
    compradorEndereco,
    compradorCidade,
    compradorUf,
    compradorTelefone,
    pacienteNome,
    pacienteNascimento,
    pacienteSexo,
    quantidade,
    diasTratamento,
    limparFormulario,
    carregarLotes,
    router,
  ]);
  const handleDispensar = useCallback(async () => {
    if (!loteAtual || enviando) return;
    const foneLimpo = compradorTelefone.replace(/\D/g, '');
    if (foneLimpo.length === 0 && !avisoSemTelefone) {
      setAvisoSemTelefone(true);
      return;
    }
    await executarGravacao();
  }, [loteAtual, enviando, compradorTelefone, avisoSemTelefone, executarGravacao]);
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
          <div className="space-y-6">
            <section className={CLASSE_SECAO}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  1. Medicamento &amp; Lote (FEFO)
                </h2>
                {loteAtual && (
                  <span className="rounded bg-cyan-50 px-2 py-0.5 text-xs font-bold text-cyan-800 ring-1 ring-cyan-200">
                    Lista {loteAtual.lista}
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="busca-produto" className={CLASSE_LABEL}>
                  Digitar Medicamento, Substância ou Lote (F2)
                </label>
                <div className="relative mt-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    id="busca-produto"
                    ref={buscaInputRef}
                    type="text"
                    placeholder="Digite para filtrar (ex: Ozempic, Rivotril, lote)..."
                    value={buscaProduto}
                    onFocus={() => setMostrarLista(true)}
                    onBlur={() => setTimeout(() => setMostrarLista(false), 180)}
                    onChange={(e) => {
                      setBuscaProduto(e.target.value);
                      setMostrarLista(true);
                    }}
                    className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
                  />

                  {mostrarLista && (
                    <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                      {lotesFiltrados.length === 0 ? (
                        <li className="p-2.5 text-xs text-slate-500">
                          Nenhum medicamento ou lote encontrado.
                        </li>
                      ) : (
                        lotesFiltrados.map((l) => (
                          <li
                            key={l.id}
                            onClick={() => selecionarLote(l)}
                            className={
                              'cursor-pointer p-2.5 text-xs hover:bg-cyan-50 ' +
                              (l.id === loteSelecionadoId ? 'bg-cyan-50/70' : '')
                            }
                          >
                            <span className="block font-semibold text-slate-800">
                              {l.nomeComercial}
                            </span>
                            <span className="text-slate-500">
                              {l.principioAtivo} • Lote {l.numeroLote} • Val: {l.validade} • Saldo:{' '}
                              {l.saldo}
                            </span>
                          </li>
                        ))
                      )}
                    </ul>
                  )}
                </div>
              </div>

              {loteAtual && (
                <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <p className="text-sm font-semibold text-slate-800">{loteAtual.nomeComercial}</p>
                  <p>
                    Substância: {loteAtual.principioAtivo} | Lote:{' '}
                    <span className="font-mono">{loteAtual.numeroLote}</span> | Val:{' '}
                    {loteAtual.validade} | Saldo:{' '}
                    <span className="font-semibold">{loteAtual.saldo}</span>
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className={CLASSE_LABEL}>
                  Qtd. Caixas/Unidades
                  <input
                    type="number"
                    min={1}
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
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  2. Receituário &amp; Prescritor
                </h2>
                {sugestoesPrescritor.length > 0 && (
                  <span className="text-xs text-cyan-700">
                    {sugestoesPrescritor.length} prescritor(es) encontrado(s)
                  </span>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={isDigitalSncr}
                  onChange={(e) => setIsDigitalSncr(e.target.checked)}
                />
                Receita digital (SNCR)
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                      isDigitalSncr
                        ? setCodigoSncr(e.target.value)
                        : setNumeroNotificacao(e.target.value)
                    }
                    className={CLASSE_CAMPO}
                  />
                </label>
              </div>

              <div className="relative space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className={CLASSE_LABEL}>
                    Conselho
                    <select
                      value={conselho}
                      onChange={(e) => setConselho(e.target.value)}
                      className={CLASSE_CAMPO}
                    >
                      <option value="CRM">CRM</option>
                      <option value="CRO">CRO</option>
                      <option value="CRMV">CRMV</option>
                      <option value="RMS">RMS</option>
                    </select>
                  </label>
                  <label className={CLASSE_LABEL}>
                    Número (digite p/ buscar)
                    <input
                      type="text"
                      autoComplete="off"
                      value={numeroConselho}
                      onChange={(e) => setNumeroConselho(e.target.value)}
                      onFocus={() => setMostrarSugestoesPresc(true)}
                      onBlur={() => setTimeout(() => setMostrarSugestoesPresc(false), 180)}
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
                      className={CLASSE_CAMPO}
                    />
                  </label>
                </div>
                <label className={CLASSE_LABEL}>
                  Nome do Prescritor * (digite p/ buscar)
                  <input
                    type="text"
                    autoComplete="off"
                    value={nomePrescritor}
                    onChange={(e) => setNomePrescritor(e.target.value)}
                    onFocus={() => setMostrarSugestoesPresc(true)}
                    onBlur={() => setTimeout(() => setMostrarSugestoesPresc(false), 180)}
                    className={CLASSE_CAMPO}
                  />
                </label>
                {mostrarSugestoesPresc && sugestoesPrescritor.length > 0 && (
                  <ul className="absolute z-10 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                    {sugestoesPrescritor.map((presc) => (
                      <li
                        key={presc.id}
                        onClick={() => aplicarPrescritor(presc)}
                        className="flex cursor-pointer items-center justify-between p-2.5 text-xs hover:bg-cyan-50"
                      >
                        <span className="font-semibold text-slate-800">{presc.nome}</span>
                        <span className="text-slate-500">
                          {presc.conselho} {presc.numero}/{presc.uf}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <label className={CLASSE_LABEL}>
                CID (Lista C5)
                <input
                  type="text"
                  value={cid}
                  onChange={(e) => setCid(e.target.value)}
                  className={CLASSE_CAMPO}
                />
              </label>
            </section>

            <section className={CLASSE_SECAO}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800">
                  3. Comprador &amp; Paciente
                </h2>
                {sugestoesComprador.length > 0 && (
                  <span className="text-xs text-cyan-700">
                    {sugestoesComprador.length} comprador(es) encontrado(s) no histórico
                  </span>
                )}
              </div>
              <div className="relative">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className={CLASSE_LABEL}>
                    Nome Comprador * (digite p/ buscar)
                    <input
                      type="text"
                      autoComplete="off"
                      value={compradorNome}
                      onChange={(e) => setCompradorNome(e.target.value)}
                      onFocus={() => setMostrarSugestoesComp(true)}
                      onBlur={() => setTimeout(() => setMostrarSugestoesComp(false), 180)}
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
                    CPF (digite p/ buscar • Obrigatório C5)
                    <input
                      type="text"
                      autoComplete="off"
                      value={compradorCpf}
                      onChange={(e) => setCompradorCpf(e.target.value)}
                      onFocus={() => setMostrarSugestoesComp(true)}
                      onBlur={() => setTimeout(() => setMostrarSugestoesComp(false), 180)}
                      className={CLASSE_CAMPO}
                    />
                  </label>
                </div>
                {mostrarSugestoesComp && sugestoesComprador.length > 0 && (
                  <ul className="absolute z-10 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                    {sugestoesComprador.map((comp) => (
                      <li
                        key={comp.id}
                        onClick={() => aplicarComprador(comp)}
                        className="flex cursor-pointer items-center justify-between p-2.5 text-xs hover:bg-cyan-50"
                      >
                        <span className="font-semibold text-slate-800">{comp.nome}</span>
                        <span className="text-slate-500">
                          {comp.numeroDocumento}
                          {comp.cpf ? ' • CPF ' + comp.cpf : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className={CLASSE_LABEL}>
                  CEP
                  <input
                    type="text"
                    inputMode="numeric"
                    value={compradorCep}
                    onChange={(e) => {
                      setCompradorCep(formatarCep(e.target.value));
                    }}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <div className="sm:col-span-2">
                  <label className={CLASSE_LABEL}>
                    Endereço / Logradouro
                    <input
                      type="text"
                      value={compradorEndereco}
                      onChange={(e) => setCompradorEndereco(e.target.value)}
                      className={CLASSE_CAMPO}
                    />
                  </label>
                </div>
                <label className={CLASSE_LABEL}>
                  Cidade
                  <input
                    type="text"
                    value={compradorCidade}
                    onChange={(e) => setCompradorCidade(e.target.value)}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <label className={CLASSE_LABEL}>
                  Estado (UF)
                  <input
                    type="text"
                    value={compradorUf}
                    onChange={(e) => setCompradorUf(e.target.value)}
                    maxLength={2}
                    className={CLASSE_CAMPO}
                  />
                </label>
                <label className={CLASSE_LABEL}>
                  Telefone (DDD + 9 ou 8 dígitos)
                  <input
                    type="text"
                    inputMode="numeric"
                    value={compradorTelefone}
                    onChange={(e) => {
                      setCompradorTelefone(formatarTelefone(e.target.value));
                      setAvisoSemTelefone(false);
                    }}
                    className={CLASSE_CAMPO}
                  />
                </label>
              </div>

              {exigePaciente && (
                <div className="space-y-4 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-800">Dados do Paciente</h3>
                    {compradorNome.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => setPacienteNome(compradorNome)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-cyan-50 hover:text-cyan-800 transition"
                      >
                        <UserCheck className="h-3.5 w-3.5" />O mesmo do comprador
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <label className={CLASSE_LABEL}>
                        Nome Paciente * (digite p/ buscar)
                        <input
                          type="text"
                          autoComplete="off"
                          value={pacienteNome}
                          onChange={(e) => setPacienteNome(e.target.value)}
                          onFocus={() => setMostrarSugestoesPac(true)}
                          onBlur={() => setTimeout(() => setMostrarSugestoesPac(false), 180)}
                          className={CLASSE_CAMPO}
                        />
                      </label>
                      <label className={CLASSE_LABEL}>
                        Data de Nascimento (RDC 471)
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
                    {mostrarSugestoesPac && sugestoesPaciente.length > 0 && (
                      <ul className="absolute z-10 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                        {sugestoesPaciente.map((pac, idx) => (
                          <li
                            key={pac.nome + '-' + idx}
                            onClick={() => aplicarPaciente(pac)}
                            className="flex cursor-pointer items-center justify-between p-2.5 text-xs hover:bg-cyan-50"
                          >
                            <span className="font-semibold text-slate-800">{pac.nome}</span>
                            <span className="text-slate-500">
                              {pac.dataNascimento
                                ? pac.dataNascimento.slice(0, 10).split('-').reverse().join('/')
                                : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </section>

            {avisoSemTelefone && (
              <div
                role="alert"
                className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900"
              >
                <PhoneOff className="h-5 w-5 shrink-0" />
                <div className="space-y-2">
                  <p className="text-sm font-semibold">Cadastro sem número de telefone</p>
                  <p className="text-xs">
                    O campo telefone do comprador não foi preenchido. Deseja prosseguir com a
                    dispensação mesmo assim?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setAvisoSemTelefone(false)}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Voltar e preencher telefone
                    </button>
                    <button
                      type="button"
                      onClick={executarGravacao}
                      disabled={enviando}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      {enviando ? 'Registrando...' : 'Sim, prosseguir sem telefone'}
                    </button>
                  </div>
                </div>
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
          </div>
        )}
      </div>
    </AppShell>
  );
}