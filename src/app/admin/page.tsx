
// src/app/admin/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Pill, Users, Building2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

interface ProdutoItem {
  id: string;
  nomeComercial: string;
  principioAtivo: string;
  apresentacao: string;
  registroMs: string | null;
  listaControlada: string;
  unidadePadrao: string;
  isInsumo: boolean;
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

const CAMPO =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm text-slate-800 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100';

const LABEL = 'block text-xs font-medium text-slate-600';

const CARD =
  'rounded-xl border border-slate-200 bg-white p-5 shadow-sm';

const BOTAO =
  'inline-flex items-center justify-center rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60';

export default function AdminCadastrosPage() {
  const [aba, setAba] = useState<'produtos' | 'usuarios' | 'farmacias'>('produtos');

  const [produtos, setProdutos] = useState<ProdutoItem[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [farmacias, setFarmacias] = useState<FarmaciaItem[]>([]);

  const [sucesso, setSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Form Produto
  const [nomeComercial, setNomeComercial] = useState('');
  const [principioAtivo, setPrincipioAtivo] = useState('');
  const [apresentacao, setApresentacao] = useState('');
  const [registroMs, setRegistroMs] = useState('');
  const [listaControlada, setListaControlada] = useState('C1');
  const [unidadePadrao, setUnidadePadrao] = useState('CAIXA');
  const [isInsumo, setIsInsumo] = useState(false);

  // Form Usuário
  const [userNome, setUserNome] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userCpf, setUserCpf] = useState('');
  const [userSenha, setUserSenha] = useState('');
  const [userPerfil, setUserPerfil] = useState('BALCONISTA');
  const [userCrf, setUserCrf] = useState('');
  const [userCrfUf, setUserCrfUf] = useState('SP');
  const [userFarmaciaId, setUserFarmaciaId] = useState('');

  // Form Farmácia
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [afe, setAfe] = useState('');
  const [endereco, setEndereco] = useState('');
  const [cidade, setCidade] = useState('');
  const [uf, setUf] = useState('SP');
  const [cep, setCep] = useState('');

  const carregarTudo = useCallback(async () => {
    const [resProd, resUser, resFarm] = await Promise.all([
      fetch('/api/admin/produtos').then((r) => r.json()),
      fetch('/api/admin/usuarios').then((r) => r.json()),
      fetch('/api/admin/farmacias').then((r) => r.json()),
    ]);

    setProdutos(resProd.produtos || []);
    setUsuarios(resUser.usuarios || []);
    setFarmacias(resFarm.farmacias || []);
  }, []);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  async function salvarProduto(e: React.FormEvent) {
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
          isInsumo,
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
    } finally {
      setSalvando(false);
    }
  }

  async function salvarUsuario(e: React.FormEvent) {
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

      await carregarTudo();
    } finally {
      setSalvando(false);
    }
  }

  async function salvarFarmacia(e: React.FormEvent) {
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
    } finally {
      setSalvando(false);
    }
  }

  const isFarmaceutico =
    userPerfil === 'FARMACEUTICO_RT' ||
    userPerfil === 'FARMACEUTICO_SUBSTITUTO';

  return (
    <AppShell
      titulo="Cadastros & Administração"
      breadcrumb="Administração > Catálogo, Equipe e Filiais"
    >
      <div className="mx-auto w-full max-w-6xl space-y-6">

        {/* NAVEGAÇÃO DAS ABAS */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => {
              setAba('produtos');
              setErro(null);
              setSucesso(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
              aba === 'produtos'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Pill className="h-4 w-4" />
            Medicamentos &amp; Insumos ({produtos.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setAba('usuarios');
              setErro(null);
              setSucesso(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
              aba === 'usuarios'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="h-4 w-4" />
            Equipe &amp; CRF ({usuarios.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setAba('farmacias');
              setErro(null);
              setSucesso(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
              aba === 'farmacias'
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Farmácias / Filiais ({farmacias.length})
          </button>
        </div>

        {/* MENSAGENS */}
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

        {/* ================================================== */}
        {/* ABA 1: MEDICAMENTOS E INSUMOS */}
        {/* ================================================== */}

        {aba === 'produtos' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">

            {/* FORMULÁRIO */}
            <form
              onSubmit={salvarProduto}
              className={`${CARD} space-y-4 lg:col-span-5`}
            >
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-800">
                  Novo Medicamento / Insumo
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Cadastre os dados do produto no catálogo sanitário.
                </p>
              </div>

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
                  placeholder="Ex: 2MG C/ 30 CPR"
                  value={apresentacao}
                  onChange={(e) => setApresentacao(e.target.value)}
                  className={CAMPO}
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className={LABEL}>
                  Registro MS (13 dígitos)
                  <input
                    maxLength={13}
                    value={registroMs}
                    onChange={(e) => setRegistroMs(e.target.value)}
                    className={CAMPO}
                  />
                </label>

                <label className={LABEL}>
                  Lista Controlada *
                  <select
                    value={listaControlada}
                    onChange={(e) => setListaControlada(e.target.value)}
                    className={CAMPO}
                  >
                    {[
                      'A1',
                      'A2',
                      'A3',
                      'B1',
                      'B2',
                      'C1',
                      'C2',
                      'C5',
                      'AM',
                      'GLP1',
                    ].map((l) => (
                      <option key={l} value={l}>
                        Lista {l}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className={LABEL}>
                Unidade
                <select
                  value={unidadePadrao}
                  onChange={(e) => setUnidadePadrao(e.target.value)}
                  className={CAMPO}
                >
                  <option value="CAIXA">CAIXA</option>
                  <option value="UNIDADE">UNIDADE</option>
                  <option value="FRASCO">FRASCO</option>
                  <option value="AMPOLA">AMPOLA</option>
                  <option value="BLISTER">BLISTER</option>
                  <option value="COMPRIMIDO">COMPRIMIDO</option>
                  <option value="CÁPSULA">CÁPSULA</option>
                  <option value="TUBO">TUBO</option>
                </select>
              </label>

              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isInsumo}
                  onChange={(e) => setIsInsumo(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                Cadastrar como insumo
              </label>

              <button
                type="submit"
                disabled={salvando}
                className={`${BOTAO} w-full`}
              >
                {salvando ? 'Salvando...' : 'Cadastrar no Catálogo'}
              </button>
            </form>

            {/* CATÁLOGO */}
            <section className={`${CARD} lg:col-span-7`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Catálogo Sanitário Ativo
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Medicamentos e insumos cadastrados.
                  </p>
                </div>

                <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                  {produtos.length} registros
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-3 font-semibold">Lista</th>
                      <th className="px-3 py-3 font-semibold">
                        Medicamento / Princípio Ativo
                      </th>
                      <th className="px-3 py-3 font-semibold">Reg. MS</th>
                      <th className="px-3 py-3 font-semibold">Unidade</th>
                    </tr>
                  </thead>

                  <tbody>
                    {produtos.map((p) => (
                      <tr
                        key={p.id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-3 py-3">
                          <span className="rounded-md bg-cyan-50 px-2 py-1 font-semibold text-cyan-700">
                            {p.listaControlada}
                          </span>
                        </td>

                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-800">
                            {p.nomeComercial}
                          </p>
                          <p className="mt-1 text-slate-500">
                            {p.principioAtivo} • {p.apresentacao}
                          </p>
                        </td>

                        <td className="px-3 py-3 text-slate-600">
                          {p.registroMs || '-'}
                        </td>

                        <td className="px-3 py-3 text-slate-600">
                          {p.unidadePadrao}
                        </td>
                      </tr>
                    ))}

                    {produtos.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-3 py-8 text-center text-slate-400"
                        >
                          Nenhum produto cadastrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================== */}
        {/* ABA 2: USUÁRIOS */}
        {/* ================================================== */}

        {aba === 'usuarios' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">

            {/* FORMULÁRIO */}
            <form
              onSubmit={salvarUsuario}
              className={`${CARD} space-y-4 lg:col-span-5`}
            >
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-800">
                  Novo Colaborador
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Cadastre o acesso e o perfil sanitário do colaborador.
                </p>
              </div>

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
                  type="text"
                  maxLength={11}
                  value={userCpf}
                  onChange={(e) => setUserCpf(e.target.value)}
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
                    Farmacêutico Responsável Técnico
                  </option>
                  <option value="FARMACEUTICO_SUBSTITUTO">
                    Farmacêutico Substituto
                  </option>
                  <option value="GESTOR">Gestor</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </label>

              {isFarmaceutico && (
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-cyan-100 bg-cyan-50/50 p-3 sm:grid-cols-2">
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
                      {[
                        'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF',
                        'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
                        'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS',
                        'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
                      ].map((estado) => (
                        <option key={estado} value={estado}>
                          {estado}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {farmacias.length > 1 && (
                <label className={LABEL}>
                  Unidade / Filial
                  <select
                    value={userFarmaciaId}
                    onChange={(e) => setUserFarmaciaId(e.target.value)}
                    className={CAMPO}
                  >
                    <option value="">Selecionar unidade</option>
                    {farmacias.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nomeFantasia}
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

            {/* EQUIPE CADASTRADA */}
            <section className={`${CARD} lg:col-span-7`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Equipe Cadastrada
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Colaboradores e respectivos perfis de acesso.
                  </p>
                </div>

                <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                  {usuarios.length} colaboradores
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[550px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-3 font-semibold">
                        Nome / E-mail
                      </th>
                      <th className="px-3 py-3 font-semibold">Perfil</th>
                      <th className="px-3 py-3 font-semibold">CRF</th>
                    </tr>
                  </thead>

                  <tbody>
                    {usuarios.map((u) => (
                      <tr
                        key={u.id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-800">
                            {u.nome}
                          </p>
                          <p className="mt-1 text-slate-500">
                            {u.email}
                          </p>
                        </td>

                        <td className="px-3 py-3 text-slate-600">
                          {u.perfil}
                        </td>

                        <td className="px-3 py-3 text-slate-600">
                          {u.crfNumero
                            ? `${u.crfNumero}/${u.crfUf}`
                            : '—'}
                        </td>
                      </tr>
                    ))}

                    {usuarios.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-8 text-center text-slate-400"
                        >
                          Nenhum colaborador cadastrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================== */}
        {/* ABA 3: FARMÁCIAS */}
        {/* ================================================== */}

        {aba === 'farmacias' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">

            {/* FORMULÁRIO */}
            <form
              onSubmit={salvarFarmacia}
              className={`${CARD} space-y-4 lg:col-span-5`}
            >
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-800">
                  Nova Farmácia / Filial
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Cadastre uma nova unidade vinculada à operação.
                </p>
              </div>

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
                  maxLength={14}
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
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
                    {[
                      'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF',
                      'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
                      'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS',
                      'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
                    ].map((estado) => (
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
                    maxLength={8}
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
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

            {/* UNIDADES CADASTRADAS */}
            <section className={`${CARD} lg:col-span-7`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Unidades Vinculadas
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Farmácias e filiais cadastradas no sistema.
                  </p>
                </div>

                <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
                  {farmacias.length} unidades
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[550px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-3 font-semibold">
                        Unidade / Razão Social
                      </th>
                      <th className="px-3 py-3 font-semibold">CNPJ</th>
                      <th className="px-3 py-3 font-semibold">Cidade/UF</th>
                    </tr>
                  </thead>

                  <tbody>
                    {farmacias.map((f) => (
                      <tr
                        key={f.id}
                        className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                      >
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-800">
                            {f.nomeFantasia}
                          </p>
                          <p className="mt-1 text-slate-500">
                            {f.razaoSocial}
                          </p>
                        </td>

                        <td className="px-3 py-3 text-slate-600">
                          {f.cnpj}
                        </td>

                        <td className="px-3 py-3 text-slate-600">
                          {f.cidade}/{f.uf}
                        </td>
                      </tr>
                    ))}

                    {farmacias.length === 0 && (
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-8 text-center text-slate-400"
                        >
                          Nenhuma unidade cadastrada.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
