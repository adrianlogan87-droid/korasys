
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
  PackageCheck,
  RefreshCcw,
  Building2,
  Cloud,
  ClipboardCheck,
} from 'lucide-react';

export default function LandingPage() {
  const [farmacia, setFarmacia] = useState('');
  const [responsavel, setResponsavel] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [uf, setUf] = useState('SP');

  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSolicitarDemo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (enviando) return;

    setErro(null);
    setEnviando(true);

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          farmacia,
          responsavel,
          whatsapp,
          uf,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.erro || 'NÃ£o foi possÃ­vel enviar.');
        return;
      }

      setEnviado(true);
      setFarmacia('');
      setResponsavel('');
      setWhatsapp('');

    } catch {
      setErro('Erro de conexÃ£o. Tente novamente.');

    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* CABEÃ‡ALHO */}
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
            Entrar no Sistema â†’
          </Link>

        </div>
      </header>

      {/* APRESENTAÃ‡ÃƒO PRINCIPAL */}
      <section className="bg-[#1E1B4B] pt-16 pb-24 text-white">
        <div className="mx-auto max-w-6xl px-6 grid grid-cols-1 gap-12 lg:grid-cols-12 items-center">

          <div className="space-y-6 lg:col-span-7">

            <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500/15 px-3.5 py-1 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              Nova GeraÃ§Ã£o em EscrituraÃ§Ã£o SanitÃ¡ria â€¢ SNGPC & SNCR
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
              Zero autuaÃ§Ãµes da VISA.{' '}
              <span className="text-cyan-400">
                Controle especial inteligente
              </span>{' '}
              no balcÃ£o da sua farmÃ¡cia.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Substitua softwares lentos e propensos a erros de digitaÃ§Ã£o.
              O <strong>KoraSys</strong> lÃª receitas por foto com IA,
              bloqueia irregularidades da Portaria 344/98 antes da venda,
              importa NF-e via tag &lt;rastro&gt; e gera balanÃ§os oficiais em PDF.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">

              <a
                href="#demonstracao"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-[#1E1B4B] shadow-lg hover:bg-cyan-400 transition"
              >
                Solicitar Acesso para Minha FarmÃ¡cia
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
                ProntidÃ£o SNCR & GLP-1
              </span>

              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                Auditoria ImutÃ¡vel
              </span>

            </div>
          </div>

          {/* MOTOR SANITÃRIO */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur space-y-4 shadow-2xl">

              <div className="flex items-center justify-between border-b border-white/10 pb-3">

                <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                  Motor SanitÃ¡rio Preventivo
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
                    Fotografe a notificaÃ§Ã£o amarela, azul ou receita branca
                    e preencha CRM, data e medicamento em segundos.
                  </p>
                </div>

                <div className="rounded-xl bg-white/10 p-3.5">
                  <p className="font-bold text-white">
                    2. Bloqueio Antes da DispensaÃ§Ã£o
                  </p>

                  <p className="mt-1 text-slate-300">
                    Valida prazo (10, 20 ou 30 dias), UF do prescritor,
                    limite de tratamento, CID (C5) e estoque FEFO.
                  </p>
                </div>

                <div className="rounded-xl bg-white/10 p-3.5">
                  <p className="font-bold text-white">
                    3. XML SNGPC + BalanÃ§os BMPO/RMNR
                  </p>

                  <p className="mt-1 text-slate-300">
                    GeraÃ§Ã£o automÃ¡tica de arquivos com Hash MD5
                    e PDFs prontos para assinatura do FarmacÃªutico RT.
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
            Projetado para o FarmacÃªutico RT e o BalcÃ£o
          </p>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Tudo o que a escrituraÃ§Ã£o sanitÃ¡ria exige,
            sem planilhas paralelas
          </h2>

        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">

          {/* PORTARIA 344 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Blindagem Portaria 344/98 e RDC 471
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Regras parametrizadas por lista (A1 a C5, Antimicrobianos
              e GLP-1). Impede venda de receita vencida, notificaÃ§Ã£o
              de outra UF ou lote expirado.
            </p>

          </div>

          {/* NF-E */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <FileCode2 className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Entrada NF-e pela Tag &lt;rastro&gt;
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Importe o XML da distribuidora e alimente automaticamente
              Registro MS, nÃºmero de lote, fabricaÃ§Ã£o e validade
              sem digitar uma Ãºnica linha.
            </p>

          </div>

          {/* BALANÃ‡OS */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <FileText className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              BalanÃ§os Oficiais BMPO, RMNRA e RMNRB2
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Emita em um clique os balanÃ§os trimestrais/anuais
              e relaÃ§Ãµes mensais de notificaÃ§Ãµes em PDF formatados
              para protocolar na VigilÃ¢ncia SanitÃ¡ria.
            </p>

          </div>

          {/* CONTROLE DE ACESSO */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <Lock className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              SegregaÃ§Ã£o por Perfil e CRF (RBAC)
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Balconistas operam o atendimento rÃ¡pido com atalhos
              de teclado, enquanto transmissÃµes SNGPC e estornos
              exigem CRF ativo do FarmacÃªutico.
            </p>

          </div>

          {/* FEFO */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <PackageCheck className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Estoque FEFO e Estorno AuditÃ¡vel
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Sugere automaticamente o lote com vencimento mais prÃ³ximo
              e registra estornos com lanÃ§amento compensatÃ³rio
              e justificativa sanitÃ¡ria.
            </p>

          </div>

          {/* MULTILOJA */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">

            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
              <Layers className="h-5 w-5" />
            </div>

            <h3 className="font-bold text-base">
              Multi-Loja e Backup ContÃ­nuo
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed">
              Gerencie uma ou vÃ¡rias filiais de qualquer navegador,
              com criptografia TLS e zero risco de perder inventÃ¡rio
              por falha em computador local.
            </p>

          </div>

        </div>
      </section>

      {/* IMPLANTAÃ‡ÃƒO ASSISTIDA */}
      <section
        id="demonstracao"
        className="bg-[#1E1B4B] py-20 text-white"
      >

        <div className="mx-auto max-w-6xl px-6">

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

            <div className="space-y-6">

              <span className="inline-flex items-center gap-2 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
                <Sparkles className="h-4 w-4" />
                ImplantaÃ§Ã£o Assistida
              </span>

              <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
                Leve o KoraSys para sua drogaria ou rede
              </h2>

              <p className="text-sm leading-relaxed text-slate-300">
                Preencha os dados ao lado para liberar o ambiente
                da sua farmÃ¡cia com importaÃ§Ã£o do seu inventÃ¡rio inicial
                e treinamento para a equipe de balcÃ£o e RT.
              </p>

              <div className="space-y-4 text-sm text-slate-300">

                <div className="flex items-start gap-3">
                  <PackageCheck className="h-5 w-5 shrink-0 text-cyan-400" />
                  <span>
                    ImportaÃ§Ã£o e configuraÃ§Ã£o do inventÃ¡rio inicial.
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <ClipboardCheck className="h-5 w-5 shrink-0 text-cyan-400" />
                  <span>
                    Treinamento para farmacÃªuticos RT e equipe de balcÃ£o.
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="h-5 w-5 shrink-0 text-cyan-400" />
                  <span>
                    Estrutura preparada para uma ou vÃ¡rias filiais.
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <Cloud className="h-5 w-5 shrink-0 text-cyan-400" />
                  <span>
                    Ambiente acessÃ­vel pela nuvem.
                  </span>
                </div>

              </div>

              <p className="text-sm text-slate-300 pt-4">
                Quer testar agora mesmo? Clique em{' '}
                <Link
                  href="/login"
                  className="font-bold text-cyan-400 underline hover:text-cyan-300"
                >
                  Entrar no Sistema
                </Link>{' '}
                e utilize o acesso de demonstraÃ§Ã£o disponÃ­vel na tela de login.
              </p>

            </div>

            {/* FORMULÃRIO */}
            <div className="rounded-2xl border border-white/10 bg-white p-7 text-slate-900 shadow-2xl">

              {enviado ? (

                <div className="py-8 text-center space-y-4">

                  <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />

                  <h3 className="text-xl font-extrabold">
                    SolicitaÃ§Ã£o Enviada!
                  </h3>

                  <p className="text-sm text-slate-600">
                    Recebemos os dados da sua farmÃ¡cia.
                    Em breve nossa equipe entrarÃ¡ em contato pelo WhatsApp.
                  </p>

                  <button
                    type="button"
                    onClick={() => setEnviado(false)}
                    className="mt-2 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
                  >
                    Enviar outra solicitaÃ§Ã£o
                  </button>

                </div>

              ) : (

                <form
                  onSubmit={handleSolicitarDemo}
                  className="space-y-4"
                >

                  <div className="space-y-1">
                    <h3 className="text-xl font-extrabold">
                      Solicitar DemonstraÃ§Ã£o
                    </h3>

                    <p className="text-xs text-slate-500">
                      Preencha os dados para conhecer o KoraSys.
                    </p>
                  </div>

                  {erro && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      {erro}
                    </div>
                  )}

                  {/* FARMÃCIA */}
                  <div className="space-y-1.5">

                    <label className="text-xs font-semibold">
                      Nome da FarmÃ¡cia / Drogaria *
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

                  {/* RESPONSÃVEL */}
                  <div className="space-y-1.5">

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

                  {/* UF */}
                  <div className="space-y-1.5">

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

                  {/* WHATSAPP */}
                  <div className="space-y-1.5">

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

                  {/* ENVIAR */}
                  <button
                    type="submit"
                    disabled={enviando}
                    className="w-full rounded-lg bg-cyan-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {enviando
                      ? 'Enviando...'
                      : 'Quero Conhecer o KoraSys â†’'}
                  </button>

                  <p className="text-[10px] text-center text-slate-400">
                    * Campos obrigatÃ³rios.
                  </p>

                </form>

              )}

            </div>

          </div>
        </div>
      </section>

      {/* RODAPÃ‰ */}
      <footer className="border-t border-slate-200 bg-white py-8">

        <div className="mx-auto max-w-6xl px-6 text-center space-y-2">

          <p className="text-sm font-extrabold text-slate-800">
            KoraSys â€” EscrituraÃ§Ã£o SanitÃ¡ria Inteligente
          </p>

          <p className="text-xs text-slate-500">
            Conformidade Portaria SVS/MS nÂº 344/1998 â€¢ RDC 471/2021 â€¢ SNGPC â€¢ SNCR
          </p>

          <p className="text-[10px] text-slate-400">
            Â© 2026 KoraSys. Todos os direitos reservados.
          </p>

        </div>

      </footer>

    </div>
  );
}
