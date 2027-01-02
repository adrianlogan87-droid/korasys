// src/app/api/pessoas/buscar/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const termo = (searchParams.get('q') || '').trim();

  if (termo.length < 2) {
    return NextResponse.json({ compradores: [], pacientes: [], prescritores: [] });
  }

  const apenasDigitos = termo.replace(/\D/g, '');

  // 1. Busca Prescritores por nome ou número de registro (CRM, CRO, CRMV, RMS)
  const prescritoresDb = await prisma.prescritor.findMany({
    where: {
      OR: [
        { nome: { contains: termo, mode: 'insensitive' } },
        { numero: { contains: termo, mode: 'insensitive' } },
        ...(apenasDigitos.length >= 2
          ? [{ numero: { contains: apenasDigitos } }]
          : []),
      ],
    },
    orderBy: { nome: 'asc' },
    take: 8,
  });

  if (termo.length < 3) {
    return NextResponse.json({
      compradores: [],
      pacientes: [],
      prescritores: prescritoresDb.map((p) => ({
        id: p.id,
        nome: p.nome,
        conselho: p.conselho,
        numero: p.numero,
        uf: p.uf,
      })),
    });
  }

  // 2. Busca Compradores da unidade
  const receitasComComprador = await prisma.receita.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      comprador: {
        OR: [
          { nome: { contains: termo, mode: 'insensitive' } },
          { numeroDocumento: { contains: termo, mode: 'insensitive' } },
          ...(apenasDigitos.length >= 3
            ? [{ cpf: { contains: apenasDigitos } }]
            : []),
        ],
      },
    },
    include: {
      comprador: true,
      paciente: true,
    },
    orderBy: { criadoEm: 'desc' },
    take: 25,
  });

  const compradoresMap = new Map<
    string,
    {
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
  >();

  for (const r of receitasComComprador) {
    const chave =
      r.comprador.cpf ||
      `${r.comprador.nome.toLowerCase()}-${r.comprador.numeroDocumento}`;
    if (!compradoresMap.has(chave)) {
      compradoresMap.set(chave, {
        id: r.comprador.id,
        nome: r.comprador.nome,
        numeroDocumento: r.comprador.numeroDocumento,
        cpf: r.comprador.cpf,
        telefone: r.comprador.telefone,
        cep: r.comprador.cep,
        endereco: r.comprador.endereco,
        cidade: r.comprador.cidade,
        uf: r.comprador.uf,
        ultimoPaciente: r.paciente
          ? {
              nome: r.paciente.nome,
              dataNascimento: r.paciente.dataNascimento
                ? r.paciente.dataNascimento.toISOString().split('T')[0]
                : null,
              sexo: r.paciente.sexo === 'M' ? 'M' : 'F',
            }
          : null,
      });
    }
  }

  // 3. Busca Pacientes da unidade
  const receitasComPaciente = await prisma.receita.findMany({
    where: {
      farmaciaId: sessao.farmaciaId,
      paciente: {
        nome: {
          contains: termo,
          mode: 'insensitive',
        },
      },
    },
    include: {
      paciente: true,
    },
    orderBy: { criadoEm: 'desc' },
    take: 20,
  });

  const pacientesMap = new Map<
    string,
    {
      nome: string;
      dataNascimento: string | null;
      sexo: 'M' | 'F';
    }
  >();

  for (const r of receitasComPaciente) {
    if (!r.paciente) continue;
    const chave = r.paciente.nome.trim().toLowerCase();
    if (!pacientesMap.has(chave)) {
      pacientesMap.set(chave, {
        nome: r.paciente.nome,
        dataNascimento: r.paciente.dataNascimento
          ? r.paciente.dataNascimento.toISOString().split('T')[0]
          : null,
        sexo: r.paciente.sexo === 'M' ? 'M' : 'F',
      });
    }
  }

  return NextResponse.json({
    compradores: Array.from(compradoresMap.values()).slice(0, 6),
    pacientes: Array.from(pacientesMap.values()).slice(0, 6),
    prescritores: prescritoresDb.map((p) => ({
      id: p.id,
      nome: p.nome,
      conselho: p.conselho,
      numero: p.numero,
      uf: p.uf,
    })),
  });
}
