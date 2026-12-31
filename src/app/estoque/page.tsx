// src/app/estoque/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';

interface LoteItem {
  id: string;
  nomeComercial: string;
  principioAtivo: string;
  apresentacao: string;
  registroMs: string | null;
  lista: string;
  numeroLote: string;
  validade: string;
  diasParaVencer: number;
  statusValidade: 'VENCIDO' | 'CRITICO_30' | 'ALERTA_90' | 'NORMAL';
  saldoAtual: number;
  unidade: string;
}

interface MovimentacaoItem {
  id: string;
  data: string;
  tipo: string;
  produto: string;
  lista: string;
  lote: string;
  quantidade: number;
  saldoAnterior: number;
  saldoPosterior: number;
  operador: string;
  observacao: string | null;
  estornada: boolean;
  motivoEstorno: string | null;
  enviadaSngpc: boolean;
  receitaRef: string | null;
}

const CORES_VALIDADE: Record<LoteItem['statusValidade'], string> = {
  VENCIDO: 'bg-red-100 text-red-800',
  CRITICO_30: 'bg-amber-100 text-amber-800',
  ALERTA_90: 'bg-yellow-100 text-yellow-800',
  NORMAL: 'bg-emerald-50 text-emerald-700',
};

export default function EstoqueELedgerPage() {
  const router = useRouter();
  const [lotes, setLotes] = useState<LoteItem[]>([]);
  const [movs, setMovs] = useState<MovimentacaoItem[]>([]);
  const [perfil, setPerfil] = useState('');
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [movEstornoId, setMovEstornoId] = useState<string | null>(null);
  const [motivoEstorno, setMotivoEstorno] = useState('');
  const [erroEstorno, setErroEstorno] = useState<string | null>(null);
  const [sucessoMsg, setSucessoMsg] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  const carregarDados = useCallback(async () => {
    setErroCarga(null);
    try {
      const res = await fetch('/api/estoque');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (!res.ok) throw new Error('Falha ao buscar estoque');

      const data = await res.json();
      setLotes(data.lotes || []);
      setMovs(data.movimentacoes || []);
      setPerfil(data.perfilUsuario || '');
    } catch {
      setErroCarga('Não foi possível carregar o estoque.');
    } finally {
      setCarregando(false);
    }
  }, [router]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  async function confirmarEstorno() {
    if (!movEstornoId || processando) return;
    const motivo = motivoEstorno.trim();
    if (!motivo) {
      setErroEstorno('Informe a justificativa do estorno.');
      return;
    }
    setErroEstorno(null);
    setProcessando(true);

    try {
      const res = await fetch('/api/movimentacoes/estornar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movimentacaoId: movEstornoId, motivoEstorno: motivo }),
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();

      if (!res.ok || !data.sucesso) {
        setErroEstorno(data.erro || 'Não foi possível estornar.');
        return;
      }

      fecharEstorno();
      setSucessoMsg('Estorno lógico registrado no ledger e saldo recomposto.');
      await carregarDados();
    } catch {
      setErroEstorno('Erro de conexão com o servidor.');
    } finally {
      setProcessando(false);
    }
  }

  const termo = busca.trim().toLowerCase();
  const lotesFiltrados = lotes.filter(
    (l) =>
      l.nomeComercial.toLowerCase().includes(termo) ||
      l.principioAtivo.toLowerCase().includes(termo) ||
      l.numeroLote.toLowerCase().includes(termo)
  );

  function abrirEstorno(id: string) {
    setMovEstornoId(id);
    setMotivoEstorno('');
    setErroEstorno(null);
    setSucessoMsg(null);
  }

  function fecharEstorno() {
    setMovEstornoId(null);
    setMotivoEstorno('');
    setErroEstorno(null);
  }

  const podeEstornar =
    perfil === 'FARMACEUTICO_RT' || perfil === 'FARMACEUTICO_SUBSTITUTO';

  return (
    <AppShell titulo="Estoque Controlados & Auditoria" breadcrumb="Estoque > Lotes FEFO e Ledger">
      <div className="space-y-6">
        {erroCarga && (
          <div className="rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-900">
            {erroCarga}
          </div>
        )}
        {sucessoMsg && (
          <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
            {sucessoMsg}
          </div>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-800">
              Posição Física por Lote (Ordenado por Validade FEFO)
            </h2>
            <input
              type="text"
              placeholder="Filtrar medicamento, substância ou lote..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-cyan-600 focus:outline-none"
            />
          </div>

          {carregando ? (
            <p className="text-xs text-slate-500">Carregando inventário...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="p-2.5">Lista</th>
                    <th className="p-2.5">Medicamento / Apresentação</th>
                    <th className="p-2.5">Reg. MS</th>
                    <th className="p-2.5">Lote</th>
                    <th className="p-2.5">Validade (FEFO)</th>
                    <th className="p-2.5 text-right">Saldo Atual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lotesFiltrados.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="p-2.5">
                        <span className="rounded bg-cyan-50 px-2 py-0.5 font-bold text-cyan-800 ring-1 ring-cyan-200">
                          {l.lista}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <p className="font-semibold text-slate-800">{l.nomeComercial}</p>
                        <p className="text-[11px] text-slate-500">
                          {l.principioAtivo} • {l.apresentacao}
                        </p>
                      </td>
                      <td className="p-2.5 font-mono text-slate-600">{l.registroMs || '-'}</td>
                      <td className="p-2.5 font-mono font-medium">{l.numeroLote}</td>
                      <td className="p-2.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${CORES_VALIDADE[l.statusValidade]}`}
                        >
                          {l.validade} (
                          {l.diasParaVencer < 0
                            ? `vencido há ${Math.abs(l.diasParaVencer)}d`
                            : `${l.diasParaVencer}d`}
                          )
                        </span>
                      </td>
                      <td className="p-2.5 text-right font-bold text-slate-900">
                        {l.saldoAtual} {l.unidade}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              Livro de Movimentações Auditável (Ledger Imutável)
            </h2>
            <p className="text-[11px] text-slate-500">
              Nenhuma movimentação é apagada. Estornos geram lançamento compensatório vinculado ao CRF.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="p-2.5">Data/Hora</th>
                  <th className="p-2.5">Operação</th>
                  <th className="p-2.5">Produto / Lote</th>
                  <th className="p-2.5 text-right">Qtd</th>
                  <th className="p-2.5 text-right">Saldo Ant → Pós</th>
                  <th className="p-2.5">Responsável</th>
                  <th className="p-2.5">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movs.map((m) => (
                  <tr
                    key={m.id}
                    className={m.estornada ? 'bg-red-50/50 text-slate-400' : 'hover:bg-slate-50'}
                  >
                    <td className="p-2.5 whitespace-nowrap">
                      {new Date(m.data).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-2.5">
                      <p className="font-semibold">{m.tipo}</p>
                      {m.observacao && <p className="text-[11px] text-slate-500">{m.observacao}</p>}
                    </td>
                    <td className="p-2.5">
                      <p className="font-medium">{m.produto}</p>
                      <p className="text-[11px] text-slate-500">Lote: {m.lote}</p>
                    </td>
                    <td className="p-2.5 text-right font-bold">{m.quantidade}</td>
                    <td className="p-2.5 text-right font-mono">
                      {m.saldoAnterior} → {m.saldoPosterior}
                    </td>
                    <td className="p-2.5">{m.operador}</td>
                    <td className="p-2.5">
                      {m.estornada ? (
                        <span
                          title={m.motivoEstorno ?? undefined}
                          className="rounded bg-red-100 px-2 py-0.5 font-bold text-red-800"
                        >
Estornada
                        </span>
                      ) : m.enviadaSngpc ? (
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-700">
                          Enviada ao SNGPC
                        </span>
                      ) : podeEstornar && m.tipo !== 'AJUSTE_INVENTARIO' ? (
                        <button
                          type="button"
                          onClick={() => abrirEstorno(m.id)}
                          className="rounded border border-red-200 px-2 py-1 font-medium text-red-700 hover:bg-red-50"
                        >
                          Estornar
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {movEstornoId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-estorno"
            className="w-full max-w-md space-y-4 rounded-xl bg-white p-5 shadow-xl"
          >
            <h3 id="titulo-estorno" className="text-sm font-bold text-slate-800">
              Estorno Lógico Auditável (Ato Privativo Farmacêutico)
            </h3>

            {erroEstorno && (
              <p className="rounded bg-red-50 p-2 text-xs text-red-700">{erroEstorno}</p>
            )}

            <label className="block text-xs font-medium text-slate-600">
              Justificativa Sanitária Obrigatória *
              <textarea
                rows={3}
                value={motivoEstorno}
                onChange={(e) => setMotivoEstorno(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-xs"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={fecharEstorno}
                disabled={processando}
                className="rounded-lg border px-4 py-2 text-xs font-medium text-slate-600 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={processando || !motivoEstorno.trim()}
                onClick={confirmarEstorno}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {processando ? 'Processando...' : 'Confirmar Estorno'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}