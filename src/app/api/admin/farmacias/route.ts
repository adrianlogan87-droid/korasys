// src/app/api/admin/farmacias/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessaoAtual } from '@/lib/auth';

export async function GET() {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  const farmaciaAtual = await prisma.farmacia.findUniqueOrThrow({
    where: { id: sessao.farmaciaId },
  });

  const farmacias = await prisma.farmacia.findMany({
    where: farmaciaAtual.redeId
      ? { redeId: farmaciaAtual.redeId }
      : { id: sessao.farmaciaId },
    orderBy: { nomeFantasia: 'asc' },
  });

  return NextResponse.json({ farmacias, redeId: farmaciaAtual.redeId });
}

export async function POST(req: NextRequest) {
  const sessao = await getSessaoAtual();
  if (!sessao) {
    return NextResponse.json({ erro: 'Não autenticado.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      razaoSocial,
      nomeFantasia,
      cnpj,
      inscricaoEstadual,
      autorizacaoFuncionamento,
      endereco,
      cidade,
      uf,
      cep,
    } = body;

    if (!razaoSocial || !nomeFantasia || !cnpj || !endereco || !cidade || !uf || !cep) {
      return NextResponse.json(
        { erro: 'Preencha todos os campos obrigatórios da farmácia.' },
        { status: 400 }
      );
    }

    const cnpjLimpo = cnpj.replace(/\D/g, '');
    if (cnpjLimpo.length !== 14) {
      return NextResponse.json({ erro: 'CNPJ deve conter 14 dígitos.' }, { status: 400 });
    }

    const farmaciaAtual = await prisma.farmacia.findUniqueOrThrow({
      where: { id: sessao.farmaciaId },
    });

    const novaFarmacia = await prisma.farmacia.create({
      data: {
        redeId: farmaciaAtual.redeId,
        razaoSocial: razaoSocial.trim(),
        nomeFantasia: nomeFantasia.trim(),
        cnpj: cnpjLimpo,
        inscricaoEstadual: inscricaoEstadual?.trim() || null,
        autorizacaoFuncionamento: autorizacaoFuncionamento?.trim() || null,
        endereco: endereco.trim(),
        cidade: cidade.trim(),
        uf: uf.trim().toUpperCase(),
        cep: cep.replace(/\D/g, ''),
      },
    });

    return NextResponse.json({ sucesso: true, farmacia: novaFarmacia }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        erro:
          error instanceof Error && error.message.includes('Unique')
            ? 'Este CNPJ já está cadastrado no KoraSys.'
            : 'Erro ao cadastrar farmácia.',
      },
      { status: 422 }
    );
  }
}
