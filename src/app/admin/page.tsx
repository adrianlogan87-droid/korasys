
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Pill,
  Users,
  Building2,
  MessageSquarePlus,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface ProdutoItem {
  id: string;
  nomeComercial: string;
  principioAtivo: string;
  apresentacao: string;
  registroMs: string | null;
  listaControlada: string;
  unidadePadrao: string;
}

interface UsuarioItem {
  id: string;
  nome: string;
  email: string;
  cpf: string;
  perfil: string;
  crfNumero: string | null;
  crfUf: string | null;
  ativo: boolean;
}

interface FarmaciaItem {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  cidade: string;
  uf: string;
  autorizacaoFuncionamento: string | null;
}

interface LeadItem {
  id: string;
  farmacia: string;
  responsavel: string;
  whatsapp: string;
  uf: string;
  status: string;
  criadoEm: string;
}

const CAMPO =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100';

const LABEL = 'block text-xs font-medium text-slate-600';

const BOTAO =
  'inline-flex items-center justify-center rounded-lg bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60';

const ESTADOS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

// Ajuste estas opções caso sua API utilize outros valores de status.
const STATUS_LEAD = [
  'NOVO',
  'EM_CONTATO',
  'CONVERTIDO',
  'DESCARTADO',
];

export default function AdminCadastrosPage() {
  const [aba, setAba] = useState<
    'produtos' | 'usuarios' | 'farmacias' | 'leads'
  >('produtos');

  const [produtos, setProdutos] = useState<ProdutoItem[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [farmacias, setFarmacias] = useState<FarmaciaItem[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);

  const [sucesso, setSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [carregando, setCarregando] = useState(false);

  // Produto
  const [nomeComercial, setNomeComercial] = useState('');
  const [principioAtivo, setPrincipioAtivo] = useState('');
  const [apresentacao, setApresentacao] = useState('');
  const [registroMs, setRegistroMs] = useState('');
  const [listaControlada, setListaControlada] = useState('C1');
  const [unidadePadrao, setUnidadePadrao] = useState('UN');

  // Usuário
  const [userNome, setUserNome] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userCpf, setUserCpf] = useState('');
  const [userSenha, setUserSenha] = useState('');
  const [userPerfil, setUserPerfil] = useState('BALCONISTA');
  const [userCrf, setUserCrf] = useState('');
  const [userCrfUf, setUserCrfUf] = useState('SP');
  const [userFarmaciaId, setUserFarmaciaId] = useState('');

  // Farmácia
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [afe, setAfe] = useState('');
  const [endereco, setEndereco] = useState('');
  const [cidade, setCidade] = useState('');
  const [uf, setUf] = useState('SP');
  const [cep, setCep] = useState('');

  const isFarmaceutico =
    userPerfil === 'FARMACEUTICO_RT' ||
    userPerfil === 'FARMACEUTICO_SUBSTITUTO';

  const carregarTudo = useCallback(async () => {
    setCarregando(true);

    try {
      const respostas = await Promise.all([
        fetch('/api/admin/produtos'),
        fetch('/api/admin/usuarios'),
        fetch('/api/admin/farmacias'),
        fetch('/api/admin/leads'),
      ]);

      for (const resposta of respostas) {
        if (!resposta.ok) {
          throw new Error('Não foi possível carregar todos os dados.');
        }
      }

      const [resProd, resUser, resFarm, resLeads] =
        await Promise.all(respostas.map((r) => r.json()));

      setProdutos(resProd.produtos || []);
      setUsuarios(resUser.usuarios || []);
      setFarmacias(resFarm.farmacias || []);
      setLeads(resLeads.leads || []);
    } catch (error) {
      console.error('Erro ao carregar cadastros:', error);
      setErro('Não foi possível carregar os dados. Tente novamente.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  async function salvarProduto(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    setSalvando(true);

    try {
      const res = await fetch('/api/admin/produtos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nomeComercial,
          principioAtivo,
          apresentacao,
          registroMs,
          listaControlada,
          unidadePadrao,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.erro || 'Erro ao salvar medicamento.');
        return;
      }

      setSucesso('Medicamento / Insumo cadastrado com sucesso!');
      setNomeComercial('');
      setPrincipioAtivo('');
      setApresentacao('');
      setRegistroMs('');

      await carregarTudo();
    } catch (error) {
      console.error(error);
      setErro('Erro de comunicação ao cadastrar medicamento.');
    } finally {
      setSalvando(false);
    }
  }

  async function salvarUsuario(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    setSalvando(true);

    try {
      const res = await fetch('/api/admin/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: userNome,
          email: userEmail,
          cpf: userCpf,
          senha: userSenha,
          perfil: userPerfil,
          crfNumero: userCrf,
          crfUf: userCrfUf,
          farmaciaDestinoId: userFarmaciaId || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.erro || 'Erro ao salvar usuário.');
        return;
      }

      setSucesso('Colaborador cadastrado com sucesso!');
      setUserNome('');
      setUserEmail('');
      setUserCpf('');
      setUserSenha('');
      setUserCrf('');
      setUserFarmaciaId('');

      await carregarTudo();
    } catch (error) {
      console.error(error);
      setErro('Erro de comunicação ao cadastrar usuário.');
    } finally {
      setSalvando(false);
    }
  }

  async function salvarFarmacia(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setSucesso(null);
    setSalvando(true);

    try {
      const res = await fetch('/api/admin/farmacias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razaoSocial,
          nomeFantasia,
          cnpj,
          autorizacaoFuncionamento: afe,
          endereco,
          cidade,
          uf,
          cep,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.erro || 'Erro ao salvar farmácia.');
        return;
      }

      setSucesso('Unidade / Filial cadastrada com sucesso!');
      setRazaoSocial('');
      setNomeFantasia('');
      setCnpj('');
      setAfe('');
      setEndereco('');
      setCidade('');
      setCep('');

      await carregarTudo();
    } catch (error) {
      console.error(error);
      setErro('Erro de comunicação ao cadastrar farmácia.');
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatusLead(id: string, status: string) {
    setErro(null);
    setSucesso(null);

    try {
      const res = await fetch('/api/admin/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErro(data.erro || 'Não foi possível alterar o status do lead.');
        return;
      }

      setSucesso('Status do lead atualizado com sucesso!');
      await carregarTudo();
    } catch (error) {
      console.error(error);
      setErro('Erro de comunicação ao atualizar o lead.');
    }
  }

  function mudarAba(
    novaAba: 'produtos' | 'usuarios' | 'farmacias' | 'leads'
  ) {
    setAba(novaAba);
    setErro(null);
    setSucesso(null);
  }

  function formatarData(data: string) {
    const dataObj = new Date(data);

    if (Number.isNaN(dataObj.getTime())) {
      return 'Data indisponível';
    }

    return dataObj.toLocaleString('pt-BR');
  }

  function linkWhatsApp(numero: string) {
    const foneLimpo = numero.replace(/\D/g, '');
    const numeroComPais = foneLimpo.startsWith('55')
      ? foneLimpo
      : `55${foneLimpo}`;

    return `https://wa.me/${numeroComPais}`;
  }

  return (
    <AppShell
      titulo="Cadastros & Administração"
      breadcrumb="Administração > Catálogo, Equipe, Filiais e Leads"
    >
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Navegação das abas */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => mudarAba('produtos')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              aba === 'produtos'
                ? 'bg-cyan-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Pill className="h-4 w-4" />
            Medicamentos &amp; Insumos ({produtos.length})
          </button>

          <button
            type="button"
            onClick={() => mudarAba('usuarios')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              aba === 'usuarios'
                ? 'bg-cyan-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="h-4 w-4" />
            Equipe &amp; CRF ({usuarios.length})
          </button>

          <button
            type="button"
            onClick={() => mudarAba('farmacias')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              aba === 'farmacias'
                ? 'bg-cyan-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Farmácias / Filiais ({farmacias.length})
          </button>

          <button
            type="button"
            onClick={() => mudarAba('leads')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              aba === 'leads'
                ? 'bg-cyan-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <MessageSquarePlus className="h-4 w-4" />
            Leads Demo ({leads.length})
          </button>
        </div>

        {/* Mensagens */}
        {erro && (
          <div className="rounded-xl border-l-4 border-red-600 bg-red-50 p-4 text-sm text-red-800">
            {erro}
          </div>
        )}

        {sucesso && (
          <div className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            {sucesso}
          </div>
        )}

        {/* =====================================================
            ABA 1 - PRODUTOS
        ====================================================== */}
        {aba === 'produtos' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">

            <form
              onSubmit={salvarProduto}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
            >
              <h2 className="text-sm font-bold text-slate-800">
                Novo Medicamento / Insumo
              </h2>

              <label className={LABEL}>
                Nome Comercial *
                <input
                  required
                  value={nomeComercial}
                  onChange={(e) => setNomeComercial(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Princípio Ativo (DCB) *
                <input
                  required
                  value={principioAtivo}
                  onChange={(e) => setPrincipioAtivo(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Apresentação *
                <input
                  required
                  value={apresentacao}
                  onChange={(e) => setApresentacao(e.target.value)}
                  placeholder="Ex.: Comprimido 500mg"
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Registro MS (13 dígitos)
                <input
                  value={registroMs}
                  onChange={(e) =>
                    setRegistroMs(e.target.value.replace(/\D/g, '').slice(0, 13))
                  }
                  inputMode="numeric"
                  maxLength={13}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Lista Controlada *
                <select
                  required
                  value={listaControlada}
                  onChange={(e) => setListaControlada(e.target.value)}
                  className={CAMPO}
                >
                  {[
                    'A1', 'A2', 'A3', 'B1', 'B2',
                    'C1', 'C2', 'C5', 'AM', 'GLP1',
                  ].map((lista) => (
                    <option key={lista} value={lista}>
                      {lista}
                    </option>
                  ))}
                </select>
              </label>

              <label className={LABEL}>
                Unidade de Medida
                <input
                  value={unidadePadrao}
                  onChange={(e) => setUnidadePadrao(e.target.value)}
                  placeholder="Ex.: UN, CAIXA, FRASCO"
                  className={CAMPO}
                />
              </label>

              <button
                type="submit"
                disabled={salvando}
                className={`${BOTAO} w-full`}
              >
                {salvando ? 'Salvando...' : 'Cadastrar no Catálogo'}
              </button>
            </form>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
              <div className="border-b border-slate-200 p-5">
                <h2 className="text-sm font-bold text-slate-800">
                  Catálogo Sanitário Ativo
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Medicamentos e insumos cadastrados no sistema.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Lista</th>
                      <th className="px-4 py-3 font-semibold">
                        Medicamento / Princípio Ativo
                      </th>
                      <th className="px-4 py-3 font-semibold">Reg. MS</th>
                      <th className="px-4 py-3 font-semibold">Unidade</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {produtos.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          Nenhum produto cadastrado.
                        </td>
                      </tr>
                    ) : (
                      produtos.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <span className="rounded-md bg-cyan-50 px-2 py-1 font-semibold text-cyan-700">
                              {p.listaControlada}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800">
                              {p.nomeComercial}
                            </div>
                            <div className="mt-1 text-slate-500">
                              {p.principioAtivo} • {p.apresentacao}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {p.registroMs || '-'}
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {p.unidadePadrao}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
                {produtos.length} registro(s) no catálogo.
              </div>
            </section>
          </div>
        )}

        {/* =====================================================
            ABA 2 - USUÁRIOS
        ====================================================== */}
        {aba === 'usuarios' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">

            <form
              onSubmit={salvarUsuario}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
            >
              <h2 className="text-sm font-bold text-slate-800">
                Novo Colaborador
              </h2>

              <label className={LABEL}>
                Nome Completo *
                <input
                  required
                  value={userNome}
                  onChange={(e) => setUserNome(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                E-mail de Acesso *
                <input
                  required
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                CPF (11 dígitos) *
                <input
                  required
                  value={userCpf}
                  onChange={(e) =>
                    setUserCpf(e.target.value.replace(/\D/g, '').slice(0, 11))
                  }
                  inputMode="numeric"
                  maxLength={11}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Senha Inicial *
                <input
                  required
                  type="password"
                  value={userSenha}
                  onChange={(e) => setUserSenha(e.target.value)}
                  minLength={6}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Perfil Sanitário (RBAC) *
                <select
                  required
                  value={userPerfil}
                  onChange={(e) => setUserPerfil(e.target.value)}
                  className={CAMPO}
                >
                  <option value="BALCONISTA">Balconista</option>
                  <option value="FARMACEUTICO_RT">
                    Farmacêutico RT
                  </option>
                  <option value="FARMACEUTICO_SUBSTITUTO">
                    Farmacêutico Substituto
                  </option>
                </select>
              </label>

              {isFarmaceutico && (
                <>
                  <label className={LABEL}>
                    Número CRF *
                    <input
                      required
                      value={userCrf}
                      onChange={(e) => setUserCrf(e.target.value)}
                      className={CAMPO}
                    />
                  </label>

                  <label className={LABEL}>
                    UF CRF *
                    <select
                      required
                      value={userCrfUf}
                      onChange={(e) => setUserCrfUf(e.target.value)}
                      className={CAMPO}
                    >
                      {ESTADOS.map((estado) => (
                        <option key={estado} value={estado}>
                          {estado}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {farmacias.length > 1 && (
                <label className={LABEL}>
                  Unidade / Filial
                  <select
                    value={userFarmaciaId}
                    onChange={(e) => setUserFarmaciaId(e.target.value)}
                    className={CAMPO}
                  >
                    <option value="">Selecione uma unidade</option>
                    {farmacias.map((farmacia) => (
                      <option key={farmacia.id} value={farmacia.id}>
                        {farmacia.nomeFantasia}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <button
                type="submit"
                disabled={salvando}
                className={`${BOTAO} w-full`}
              >
                {salvando ? 'Salvando...' : 'Cadastrar Usuário'}
              </button>
            </form>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
              <div className="border-b border-slate-200 p-5">
                <h2 className="text-sm font-bold text-slate-800">
                  Equipe Cadastrada
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">
                        Nome / E-mail
                      </th>
                      <th className="px-4 py-3 font-semibold">Perfil</th>
                      <th className="px-4 py-3 font-semibold">CRF</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {usuarios.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          Nenhum colaborador cadastrado.
                        </td>
                      </tr>
                    ) : (
                      usuarios.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800">
                              {u.nome}
                            </div>
                            <div className="mt-1 text-slate-500">
                              {u.email}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {u.perfil}
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {u.crfNumero
                              ? `${u.crfNumero}/${u.crfUf || ''}`
                              : '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
                {usuarios.length} colaborador(es) cadastrado(s).
              </div>
            </section>
          </div>
        )}

        {/* =====================================================
            ABA 3 - FARMÁCIAS
        ====================================================== */}
        {aba === 'farmacias' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">

            <form
              onSubmit={salvarFarmacia}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
            >
              <h2 className="text-sm font-bold text-slate-800">
                Nova Farmácia / Filial
              </h2>

              <label className={LABEL}>
                Razão Social *
                <input
                  required
                  value={razaoSocial}
                  onChange={(e) => setRazaoSocial(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Nome Fantasia *
                <input
                  required
                  value={nomeFantasia}
                  onChange={(e) => setNomeFantasia(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                CNPJ (14 dígitos) *
                <input
                  required
                  value={cnpj}
                  onChange={(e) =>
                    setCnpj(e.target.value.replace(/\D/g, '').slice(0, 14))
                  }
                  inputMode="numeric"
                  maxLength={14}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                AFE Anvisa
                <input
                  value={afe}
                  onChange={(e) => setAfe(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Endereço Completo *
                <input
                  required
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <label className={LABEL}>
                Cidade *
                <input
                  required
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className={LABEL}>
                  UF *
                  <select
                    required
                    value={uf}
                    onChange={(e) => setUf(e.target.value)}
                    className={CAMPO}
                  >
                    {ESTADOS.map((estado) => (
                      <option key={estado} value={estado}>
                        {estado}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={LABEL}>
                  CEP *
                  <input
                    required
                    value={cep}
                    onChange={(e) =>
                      setCep(e.target.value.replace(/\D/g, '').slice(0, 8))
                    }
                    inputMode="numeric"
                    maxLength={8}
                    className={CAMPO}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={salvando}
                className={`${BOTAO} w-full`}
              >
                {salvando ? 'Salvando...' : 'Cadastrar Unidade'}
              </button>
            </form>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
              <div className="border-b border-slate-200 p-5">
                <h2 className="text-sm font-bold text-slate-800">
                  Unidades Vinculadas
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">
                        Unidade / Razão Social
                      </th>
                      <th className="px-4 py-3 font-semibold">CNPJ</th>
                      <th className="px-4 py-3 font-semibold">
                        Cidade/UF
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {farmacias.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-4 py-8 text-center text-slate-400"
                        >
                          Nenhuma unidade cadastrada.
                        </td>
                      </tr>
                    ) : (
                      farmacias.map((f) => (
                        <tr key={f.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800">
                              {f.nomeFantasia}
                            </div>
                            <div className="mt-1 text-slate-500">
                              {f.razaoSocial}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {f.cnpj}
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {f.cidade}/{f.uf}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
                {farmacias.length} unidade(s) cadastrada(s).
              </div>
            </section>
          </div>
        )}

        {/* =====================================================
            ABA 4 - LEADS
        ====================================================== */}
        {aba === 'leads' && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Solicitações de Demonstração (Landing Page)
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Drogarias e redes interessadas captadas diretamente pelo site korasys.com.br
                </p>
              </div>

              <button
                type="button"
                onClick={carregarTudo}
                disabled={carregando}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${carregando ? 'animate-spin' : ''}`}
                />
                Atualizar
              </button>
            </div>

            {leads.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <MessageSquarePlus className="mx-auto h-9 w-9 text-slate-300" />

                <p className="mt-3 text-sm font-semibold text-slate-600">
                  Nenhuma solicitação de demonstração recebida ainda.
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Quando alguém preencher o formulário do site, o contato aparecerá aqui.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Data</th>
                      <th className="px-4 py-3 font-semibold">
                        Farmácia / Drogaria
                      </th>
                      <th className="px-4 py-3 font-semibold">
                        Responsável
                      </th>
                      <th className="px-4 py-3 font-semibold">UF</th>
                      <th className="px-4 py-3 font-semibold">WhatsApp</th>
                      <th className="px-4 py-3 font-semibold">
                        Status Comercial
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          {formatarData(lead.criadoEm)}
                        </td>

                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {lead.farmacia}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {lead.responsavel}
                        </td>

                        <td className="px-4 py-3 text-slate-600">
                          {lead.uf}
                        </td>

                        <td className="px-4 py-3">
                          <a
                            href={linkWhatsApp(lead.whatsapp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-800"
                          >
                            {lead.whatsapp}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>

                        <td className="px-4 py-3">
                          <select
                            value={lead.status}
                            onChange={(e) =>
                              alterarStatusLead(lead.id, e.target.value)
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700 focus:border-cyan-600 focus:outline-none"
                          >
                            {!STATUS_LEAD.includes(lead.status) && (
                              <option value={lead.status}>
                                {lead.status}
                              </option>
                            )}

                            {STATUS_LEAD.map((status) => (
                              <option key={status} value={status}>
                                {status.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
              {leads.length} solicitação(ões) recebida(s).
            </div>
          </section>
        )}

      </div>
    </AppShell>
  );
}
