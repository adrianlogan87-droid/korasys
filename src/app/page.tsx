
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Sparkles,
  FileCode2,
  FileText,
  CheckCircle2,
  ArrowRight,
  Lock,
  Layers,
} from 'lucide-react';

export default function LandingPage() {
  const [farmacia, setFarmacia] = useState('');
  const [responsavel, setResponsavel] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [uf, setUf] = useState('SP');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSolicitarDemo(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;

    setErro(null);
    setEnviando(true);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmacia, responsavel, whatsapp, uf }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.erro || 'Não foi possível enviar.');
        return;
      }

      setEnviado(true);
      setFarmacia('');
      setResponsavel('');
      setWhatsapp('');
    } catch {
      setErro('Erro de conexão. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* CABEÇALHO */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#1E1B4B]/95 backdrop-blur text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">

          <div className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-400">
              K
            </span>
            <span>
              Kora<span className="text-cyan-400">Sys</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
            <a href="#recursos" className="hover:text-white transition">
              Recursos
            </a>
            <a href="#demonstracao" className="hover:text-white transition">
              Agendar Demo
            </a>
          </nav>

          <Link
            href="/login"
            className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-[#1E1B4B] shadow hover:bg-cyan-400 transition"
          >
            Entrar no Sistema →
          </Link>

        </div>
      </header>

      {/* APRESENTAÇÃO */}
      <section className="bg-[#1E1B4B] pt-16 pb-24 text-white">
        <div className="mx-auto max-w-6xl px-6 grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">

          <div className="space-y-6 lg:col-span-7">

            <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500/15 px-3.5 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              Nova Geração em Escrituração Sanitária • SNGPC &amp; SNCR
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
              Zero autuações da VISA.{' '}
              <span className="text-cyan-400">
                Controle especial inteligente
              </span>{' '}
              no balcão da sua farmácia.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Substitua softwares lentos e propensos a erros de digitação.
              O <strong>KoraSys</strong> lê receitas por foto com IA,
              bloqueia irregularidades da Portaria 344/98 antes da venda,
              importa NF-e via tag &lt;rastro&gt; e gera balanços oficiais em PDF.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">

              <a
                href="#demonstracao"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-[#1E1B4B] shadow-lg hover:bg-cyan-400 transition"
              >
                Solicitar Acesso para Minha Farmácia
                <ArrowRight className="h-4 w-4" />
              </a>

              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                Testar Ambiente Demo
              </Link>

            </div>

            <div className="flex flex-wrap gap-6 pt-4 text-xs text-slate-300">

              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                100% na Nuvem
              </span>

              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                Prontidão SNCR &amp; GLP-1
              </span>

              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                Auditoria Imutável
              </span>

            </div>
          </div>

          <div className="lg:col-span-5">

            <div className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur space-y-4 shadow-2xl">

              <div className="flex items-center justify-between border-b border-white/10 pb-3">

                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Motor Sanitário Preventivo
                </span>

                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  Ativo em Tempo Real
                </span>

              </div>

              <div className="space-y-3 text-xs">

                <div className="rounded-xl bg-white/10 p-3.5">
                  <p className="font-bold text-white">
                    1. Leitura de Receita por Foto (OCR + IA)
                  </p>
                  <p className="mt-1 text-slate-300">
                    Fotografe a notificação amarela, azul ou receita branca
                    e preencha CRM, data e medicamento em segundos.
                  </p>
                </div>

                <div className="rounded-xl bg-white/10 p-3.5">
                  <p className="font-bold text-white">
                    2. Bloqueio Antes da Dispensação
                  </p>
                  <p className="mt-1 text-slate-300">
                    Valida prazo (10, 20 ou 30 dias), UF do prescritor,
                    limite de tratamento, CID (C5) e estoque FEFO.
                  </p>
                </div>

                <div className="rounded-xl bg-white/10 p-3.5">
                  <p className="font-bold text-white">
                    3. XML SNGPC + Balanços BMPO/RMNR
                  </p>
                  <p className="mt-1 text-slate-300">
                    Geração automática de arquivos com Hash MD5 e PDFs
                    prontos para assinatura do Farmacêutico RT.
                  </p>
                </div>

              </div>
            </div>
          </div>

        </div>
      </section>

      {/* RECURSOS */}
      <section
        id="recursos"
        className="mx-auto max-w-6xl px-6 py-20 space-y-12"
      >

        <div className="text-center max-w-2xl mx-auto space-y-2">

          <p className="text-xs font-bold uppercase tracking-widest text-cyan-700">
            Projetado para o Farmacêutico RT e o Balcão
          </p>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Tudo o que a escrituração sanitária exige, sem planilhas paralelas
          </h2>

        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Blindagem Portaria 344/98 e RDC 471
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Regras parametrizadas por lista (A1 a C5, Antimicrobianos e GLP-1).
              Impede venda de receita vencida, notificação de outra UF ou lote expirado.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <FileCode2 className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Entrada NF-e pela Tag &lt;rastro&gt;
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Importe o XML da distribuidora e alimente automaticamente
              Registro MS, número de lote, fabricação e validade sem digitar uma única linha.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <FileText className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Balanços Oficiais BMPO, RMNRA e RMNRB2
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Emita em um clique os balanços trimestrais/anuais e relações
              mensais de notificações em PDF formatados para protocolar na Vigilância Sanitária.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <Lock className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Segregação por Perfil e CRF (RBAC)
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Balconistas operam o atendimento rápido com atalhos de teclado,
              enquanto transmissões SNGPC e estornos exigem CRF ativo do Farmacêutico.
            </p>
          </div>

          {/* ESTOQUE FEFO */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <Layers className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Estoque FEFO &amp; Estorno Auditável
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Sugere automaticamente o lote com vencimento mais próximo
              e registra estornos com lançamento compensatório e justificativa sanitária.
            </p>

          </div>

          {/* MULTI-LOJA */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <Layers className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Multi-Loja &amp; Backup Contínuo
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Gerencie uma ou várias filiais de qualquer navegador com
              criptografia TLS e zero risco de perder inventário por falha
              em computador local.
            </p>

          </div>

        </div>
      </section>

      {/* IMPLANTAÇÃO ASSISTIDA */}
      <section
        id="demonstracao"
        className="bg-[#1E1B4B] py-20 text-white"
      >

        <div className="mx-auto max-w-6xl px-6 grid grid-cols-1 gap-12 lg:grid-cols-2 items-center">

          <div className="space-y-6">

            <h2 className="text-3xl font-extrabold">
              Implantação Assistida
            </h2>

            <h3 className="text-2xl font-bold text-cyan-400">
              Leve o KoraSys para sua drogaria ou rede
            </h3>

            <p className="text-sm text-slate-300 leading-relaxed">
              Preencha os dados ao lado para liberar o ambiente da sua farmácia
              com importação do seu inventário inicial e treinamento para a equipe
              de balcão e RT.
            </p>

            <p className="text-sm text-slate-300 leading-relaxed">
              Quer testar agora mesmo? Clique em{' '}
              <Link
                href="/login"
                className="text-cyan-400 underline font-semibold"
              >
                Entrar no Sistema
              </Link>{' '}
              e utilize o acesso de demonstração disponível na tela de login.
            </p>

          </div>

          {/* FORMULÁRIO */}
          <div className="rounded-2xl bg-white p-7 text-slate-900 shadow-xl">

            {enviado ? (

              <div className="space-y-4 text-center py-6">

                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />

                <h3 className="text-xl font-bold">
                  Solicitação Enviada!
                </h3>

                <p className="text-sm text-slate-600">
                  Recebemos os dados da sua farmácia. Em breve nossa equipe
                  entrará em contato pelo WhatsApp.
                </p>

                <button
                  type="button"
                  onClick={() => setEnviado(false)}
                  className="mt-2 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Enviar outra solicitação
                </button>

              </div>

            ) : (

              <form
                onSubmit={handleSolicitarDemo}
                className="space-y-4"
              >

                <h3 className="text-xl font-bold">
                  Solicitar Demonstração
                </h3>

                {erro && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {erro}
                  </p>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold">
                    Nome da Farmácia / Drogaria *
                  </label>

                  <input
                    type="text"
                    required
                    placeholder="Ex: Drogaria Santa Clara"
                    value={farmacia}
                    onChange={(e) => setFarmacia(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">
                    Seu Nome (RT / Gestor) *
                  </label>

                  <input
                    type="text"
                    required
                    placeholder="Ex: Dra. Mariana"
                    value={responsavel}
                    onChange={(e) => setResponsavel(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">
                    UF
                  </label>

                  <input
                    type="text"
                    maxLength={2}
                    value={uf}
                    onChange={(e) => setUf(e.target.value.toUpperCase())}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm uppercase focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">
                    WhatsApp com DDD *
                  </label>

                  <input
                    type="tel"
                    required
                    placeholder="(11) 99999-9999"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full rounded-lg bg-cyan-600 px-4 py-3 text-sm font-bold text-white hover:bg-cyan-700 disabled:opacity-50"
                >
                  {enviando
                    ? 'Enviando...'
                    : 'Quero Conhecer o KoraSys →'}
                </button>

              </form>

            )}

          </div>

        </div>
      </section>

      {/* RODAPÉ */}
      <footer className="border-t border-slate-200 bg-white py-8">

        <div className="mx-auto max-w-6xl px-6 text-center space-y-2">

          <p className="text-sm font-bold text-slate-800">
            KoraSys — Escrituração Sanitária Inteligente
          </p>

          <p className="text-xs text-slate-500">
            Conformidade Portaria SVS/MS nº 344/1998 • RDC 471/2021 • SNGPC • SNCR
          </p>

          <p className="text-xs text-slate-400">
            © 2026 KoraSys. Todos os direitos reservados.
          </p>

        </div>

      </footer>

    </div>
  );
}
