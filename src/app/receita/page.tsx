// src/app/receita/page.tsx
'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Sparkles, CheckCircle2, AlertTriangle, RotateCcw, Search } from 'lucide-react';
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

interface ResultadoOcr {
  numeroNotificacao: string;
  dataPrescricao: string;
  cid: string;
  prescritorNome: string;
  conselho: string;
  numeroConselho: string;
  ufConselho: string;
  medicamentoDetectado: string;
  quantidadeSugerida: number;
  diasTratamentoSugerido: number;
  pacienteNome: string;
  pacienteSexo: string;
  confianca: 'ALTA' | 'MEDIA' | 'BAIXA';
}

const RECEITUARIO: Record<ListaControlada, { codigo: string; rotulo: string }> = {
  A1: { codigo: 'NOTIFICACAO_A', rotulo: 'Notificação de Receita A' },
  A2: { codigo: 'NOTIFICACAO_A', rotulo: 'Notificação de Receita A' },
  A3: { codigo: 'NOTIFICACAO_A', rotulo: 'Notificação de Receita A' },
  B1: { codigo: 'NOTIFICACAO_B', rotulo: 'Notificação de Receita B' },
  B2: { codigo: 'NOTIFICACAO_B', rotulo: 'Notificação de Receita B2' },
  C1: { codigo: 'RECEITA_CONTROLE_ESPECIAL', rotulo: 'Receita de Controle Especial' },
  C2: { codigo: 'NOTIFICACAO_ESPECIAL', rotulo: 'Notificação Especial' },
  C5: { codigo: 'RECEITA_CONTROLE_ESPECIAL', rotulo: 'Receita de Controle Especial' },
  AM: { codigo: 'RECEITA_ANTIMICROBIANO', rotulo: 'Receita de Antimicrobiano' },
  GLP1: { codigo: 'RECEITA_CONTROLE_ESPECIAL', rotulo: 'Receita de Controle Especial' },
};

const LISTAS_COM_PACIENTE: ListaControlada[] = ['AM', 'GLP1', 'C2', 'C5'];

const CAMPO =
  'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-50 focus:border-cyan-600 focus:outline-none';
const CARTAO = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm';

function hojeLocal() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

function formularioVazio() {
  return {
    loteId: '',
    quantidade: '1',
    diasTratamento: '30',
    numeroNotificacao: '',
    dataPrescricao: '',
    cid: '',
    prescritorNome: '',
    conselho: 'CRM',
    numeroConselho: '',
    ufConselho: 'SP',
    compradorNome: '',
    compradorDoc: '',
    compradorCpf: '',
    pacienteNome: '',
    pacienteNascimento: '',
    pacienteSexo: 'F',
  };
}

type Formulario = ReturnType<typeof formularioVazio>;

export default function RegistroReceitaPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [lotes, setLotes] = useState<LoteOption[]>([]);
  const [form, setForm] = useState<Formulario>(formularioVazio);
  const [dataHoje, setDataHoje] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [alertas, setAlertas] = useState<string[]>([]);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Busca por digitação
  const [buscaMedicamento, setBuscaMedicamento] = useState('');
  const [mostrarLista, setMostrarLista] = useState(false);

  // Estados do OCR
  const [imagemPreview, setImagemPreview] = useState<string | null>(null);
  const [lendoOcr, setLendoOcr] = useState(false);
  const [resultadoOcr, setResultadoOcr] = useState<ResultadoOcr | null>(null);
  const [erroOcr, setErroOcr] = useState<string | null>(null);

  const carregarLotes = useCallback(async () => {
    try {
      const res = await fetch('/api/lotes');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (!res.ok) throw new Error('Falha ao buscar lotes');
      const data = await res.json();
      setLotes(data.lotes || []);
    } catch {
      setErros(['Não foi possível carregar o estoque.']);
    }
  }, [router]);

  useEffect(() => {
    const hoje = hojeLocal();
    setDataHoje(hoje);
    setForm((atual) => ({ ...atual, dataPrescricao: atual.dataPrescricao || hoje }));
    carregarLotes();
  }, [carregarLotes]);

  const lote = lotes.find((l) => l.id === form.loteId);
  const exigePaciente = lote ? LISTAS_COM_PACIENTE.includes(lote.lista) : false;

  const termoBusca = buscaMedicamento.trim().toLowerCase();
  const lotesFiltrados = termoBusca
    ? lotes.filter(
        (l) =>
          l.nomeComercial.toLowerCase().includes(termoBusca) ||
          l.principioAtivo.toLowerCase().includes(termoBusca) ||
          l.numeroLote.toLowerCase().includes(termoBusca)
      )
    : lotes;

  function selecionarLote(item: LoteOption) {
    setForm((atual) => ({ ...atual, loteId: item.id }));
    setBuscaMedicamento('');
    setMostrarLista(false);
  }

  function campo(nome: keyof Formulario) {
    return {
      name: nome,
      value: form[nome],
      className: CAMPO,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { value } = e.target;
        setForm((atual) => ({ ...atual, [nome]: value }));
      },
    };
  }

  function limpar() {
    const hoje = hojeLocal();
    setForm({ ...formularioVazio(), dataPrescricao: hoje });
    setBuscaMedicamento('');
    setMostrarLista(false);
    setErros([]);
    setAlertas([]);
    setSucesso(null);
    setImagemPreview(null);
    setResultadoOcr(null);
    setErroOcr(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function processarImagemReceita(arquivo: File) {
    setErroOcr(null);
    setResultadoOcr(null);
    setImagemPreview(URL.createObjectURL(arquivo));
    setLendoOcr(true);

    try {
      const formData = new FormData();
      formData.append('imagem', arquivo);

      const res = await fetch('/api/receita/ocr', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!res.ok || !data.sucesso) {
        setErroOcr(data.erro || 'Não foi possível extrair os dados da imagem.');
        return;
      }

      const ocr: ResultadoOcr = data.dados;
      setResultadoOcr(ocr);

      const termoMed = (ocr.medicamentoDetectado || '').trim().toUpperCase();
      const loteEncontrado = termoMed
        ? lotes.find(
            (l) =>
              l.nomeComercial.toUpperCase().includes(termoMed) ||
              l.principioAtivo.toUpperCase().includes(termoMed)
          )
        : undefined;

      if (!loteEncontrado && ocr.medicamentoDetectado) {
        setBuscaMedicamento(ocr.medicamentoDetectado);
      } else {
        setBuscaMedicamento('');
      }

      setForm((atual) => ({
        ...atual,
        loteId: loteEncontrado ? loteEncontrado.id : atual.loteId,
        quantidade: ocr.quantidadeSugerida > 0 ? String(ocr.quantidadeSugerida) : atual.quantidade,
        diasTratamento:
          ocr.diasTratamentoSugerido > 0
            ? String(ocr.diasTratamentoSugerido)
            : atual.diasTratamento,
        numeroNotificacao: ocr.numeroNotificacao || atual.numeroNotificacao,
        dataPrescricao:
          /^\d{4}-\d{2}-\d{2}$/.test(ocr.dataPrescricao)
            ? ocr.dataPrescricao
            : atual.dataPrescricao,
        cid: ocr.cid || atual.cid,
        prescritorNome: ocr.prescritorNome || atual.prescritorNome,
        conselho: ['CRM', 'CRO', 'CRMV', 'RMS'].includes(ocr.conselho)
          ? ocr.conselho
          : atual.conselho,
        numeroConselho: ocr.numeroConselho || atual.numeroConselho,
        ufConselho: ocr.ufConselho?.length === 2 ? ocr.ufConselho.toUpperCase() : atual.ufConselho,
        pacienteNome: ocr.pacienteNome || atual.pacienteNome,
        pacienteSexo:
          ocr.pacienteSexo === 'M' || ocr.pacienteSexo === 'F' ? ocr.pacienteSexo : atual.pacienteSexo,
      }));
    } catch {
      setErroOcr('Erro de conexão ao analisar a receita.');
    } finally {
      setLendoOcr(false);
    }
  }

  async function registrar(e: React.FormEvent) {
    e.preventDefault();
    if (!lote) {
      setErros(['Selecione um medicamento / lote válido antes de registrar.']);
      return;
    }
    if (enviando) return;
    setErros([]);
    setAlertas([]);
    setSucesso(null);
    setEnviando(true);

    try {
      const res = await fetch('/api/dispensacao', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataVenda: new Date().toISOString(),
          receita: {
            tipoReceituario: RECEITUARIO[lote.lista].codigo,
            numeroNotificacao: form.numeroNotificacao || null,
            codigoValidacaoSncr: null,
            dataPrescricao: form.dataPrescricao,
            cid: form.cid.toUpperCase() || null,
            prescritorNome: form.prescritorNome,
            prescritor: {
              conselho: form.conselho,
              numero: form.numeroConselho,
              uf: form.ufConselho.toUpperCase(),
            },
            comprador: {
              nome: form.compradorNome,
              numeroDocumento: form.compradorDoc,
              cpf: form.compradorCpf || null,
            },
            paciente: exigePaciente
              ? {
                  nome: form.pacienteNome,
                  dataNascimento: form.pacienteNascimento || null,
                  sexo: form.pacienteSexo,
                }
              : null,
          },
          itens: [
            {
              loteEstoqueId: lote.id,
              quantidade: Number(form.quantidade),
              diasTratamentoPrescrito: Number(form.diasTratamento),
            },
          ],
        }),
      });

      if (res.status === 401) {
        router.push('/login');
        return;
      }

      const data = await res.json();
      setAlertas(data.alertas || []);
      if (!res.ok || !data.sucesso) {
        setErros(data.erros || ['Falha na validação sanitária.']);
        return;
      }
      limpar();
      setSucesso(`Dispensação registrada! ID Receita: ${data.receitaId.slice(0, 8)}...`);
      await carregarLotes();
    } catch {
      setErros(['Erro de conexão com o servidor.']);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AppShell titulo="Registro de Receita" breadcrumb="Receita > Novo Registro">
      <div className="grid max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <aside className={`${CARTAO} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Sparkles className="h-4 w-4 text-cyan-600" />
              Receita Digitalizada / OCR
            </h2>
            {imagemPreview && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 text-xs font-medium text-cyan-700 hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Nova foto
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processarImagemReceita(file);
            }}
          />

          {!imagemPreview ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-8 text-center transition hover:border-cyan-500 hover:bg-cyan-50/30"
            >
              <Upload className="mb-2 h-6 w-6 text-slate-400" />
              <span className="text-sm font-medium text-slate-700">Enviar foto ou escanear receita</span>
              <span className="mt-1 text-xs text-slate-500">
                A IA extrai CRM, data, medicamento e preenche os campos ao lado
              </span>
            </button>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imagemPreview} alt="Pré-visualização da receita" className="w-full rounded-lg border border-slate-200" />
          )}

          {lendoOcr && (
            <p className="animate-pulse text-xs text-cyan-700">
              Analisando prescrição e cruzando com estoque FEFO...
            </p>
          )}

          {erroOcr && <p className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{erroOcr}</p>}

          {resultadoOcr && (
            <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">Resumo da Extração</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    resultadoOcr.confianca === 'ALTA' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {resultadoOcr.confianca === 'ALTA' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <AlertTriangle className="h-3 w-3" />
                  )}
                  Confiança {resultadoOcr.confianca}
                </span>
              </div>
              <ul className="list-disc space-y-1 pl-4">
                <li>{resultadoOcr.medicamentoDetectado || 'Não identificada'}</li>
                <li>
                  {resultadoOcr.conselho} {resultadoOcr.numeroConselho}/{resultadoOcr.ufConselho}
                </li>
                <li>{resultadoOcr.dataPrescricao || 'Não identificada'}</li>
              </ul>
              <p className="text-slate-500">Confira os campos preenchidos ao lado antes de gravar.</p>
            </div>
          )}
        </aside>

        <form onSubmit={registrar} className="space-y-6 lg:col-span-2">
          {sucesso && (
            <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
              {sucesso}
            </div>
          )}
          {erros.length > 0 && (
            <ul className="space-y-1 rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-900">
              {erros.map((erro, i) => (
                <li key={i}>• {erro}</li>
              ))}
            </ul>
          )}
          {alertas.length > 0 && (
            <ul className="space-y-1 rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4 text-sm text-amber-900">
              {alertas.map((alerta, i) => (
                <li key={i}>• {alerta}</li>
              ))}
            </ul>
          )}

          <section className={`${CARTAO} space-y-4`}>
            <h2 className="text-sm font-semibold text-slate-800">Medicamento e Dispensação</h2>

            <div>
              <label htmlFor="busca-medicamento" className="block text-xs font-medium text-slate-600">
                Digitar Medicamento, Substância ou Lote (FEFO) *
              </label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  id="busca-medicamento"
                  type="text"
                  placeholder="Digite para buscar (ex: Ozempic, Rivotril, lote)..."
                  value={buscaMedicamento}
                  onFocus={() => setMostrarLista(true)}
                  onBlur={() => setTimeout(() => setMostrarLista(false), 180)}
                  onChange={(e) => {
                    setBuscaMedicamento(e.target.value);
                    setMostrarLista(true);
                  }}
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-cyan-600 focus:outline-none"
                />
                {mostrarLista && (
                  <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                    {lotesFiltrados.length === 0 ? (
                      <li className="p-2.5 text-xs text-slate-500">Nenhum medicamento ou lote encontrado em estoque.</li>
                    ) : (
                      lotesFiltrados.map((item) => (
                        <li
                          key={item.id}
                          onClick={() => selecionarLote(item)}
                          className={`cursor-pointer p-2.5 text-xs hover:bg-cyan-50 ${
                            item.id === form.loteId ? 'bg-cyan-50/70' : ''
                          }`}
                        >
                          <span className="block font-semibold text-slate-800">{item.nomeComercial}</span>
                          <span className="text-slate-500">
                            {item.principioAtivo} • Lote {item.numeroLote} • Val: {item.validade} • Saldo: {item.saldo}
                          </span>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </div>
            </div>

            {lote && (
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">{lote.nomeComercial}</span>
                  <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 font-semibold text-cyan-700">
                    Lista {lote.lista}
                  </span>
                </div>
                <p>
                  Substância: {lote.principioAtivo} | Lote: {lote.numeroLote} | Validade: {lote.validade} | Saldo: {lote.saldo}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-600">
                Quantidade Dispensada
                <input type="number" min={1} {...campo('quantidade')} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                Dias de Tratamento
                <input type="number" min={1} {...campo('diasTratamento')} />
              </label>
            </div>
          </section>

          <section className={`${CARTAO} space-y-4`}>
            <h2 className="text-sm font-semibold text-slate-800">Dados da Receita</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                Tipo de Receita (definido pela lista do medicamento)
                <input type="text" readOnly value={lote ? RECEITUARIO[lote.lista].rotulo : ''} className={CAMPO} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                Número de Controle
                <input type="text" {...campo('numeroNotificacao')} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                Data de Emissão
                <input type="date" max={dataHoje || undefined} {...campo('dataPrescricao')} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                CID
                <input type="text" {...campo('cid')} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                Nome do Prescritor
                <input type="text" {...campo('prescritorNome')} />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="text-xs font-medium text-slate-600">
                Conselho
                <select {...campo('conselho')}>
                  <option value="CRM">CRM</option>
                  <option value="CRO">CRO</option>
                  <option value="CRMV">CRMV</option>
                  <option value="RMS">RMS</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600">
                Número do Conselho
                <input type="text" {...campo('numeroConselho')} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                UF
                <input type="text" maxLength={2} {...campo('ufConselho')} />
              </label>
            </div>
          </section>

          <section className={`${CARTAO} space-y-4`}>
            <h2 className="text-sm font-semibold text-slate-800">Dados do Comprador</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="text-xs font-medium text-slate-600">
                Nome Completo
                <input type="text" {...campo('compradorNome')} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                RG / Órgão
                <input type="text" {...campo('compradorDoc')} />
              </label>
              <label className="text-xs font-medium text-slate-600">
                CPF
                <input type="text" {...campo('compradorCpf')} />
              </label>
            </div>
          </section>

          {exigePaciente && (
            <section className={`${CARTAO} space-y-4`}>
              <h2 className="text-sm font-semibold text-slate-800">Dados do Paciente</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="text-xs font-medium text-slate-600">
                  Nome do Paciente
                  <input type="text" {...campo('pacienteNome')} />
                </label>
                <label className="text-xs font-medium text-slate-600">
                  Data de Nascimento
                  <input type="date" {...campo('pacienteNascimento')} />
                </label>
                <label className="text-xs font-medium text-slate-600">
                  Sexo
                  <select {...campo('pacienteSexo')}>
                    <option value="F">Feminino</option>
                    <option value="M">Masculino</option>
                  </select>
                </label>
              </div>
            </section>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={limpar}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Limpar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-cyan-700 disabled:opacity-50"
            >
              {enviando ? 'Validando...' : 'Validar e Registrar'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}