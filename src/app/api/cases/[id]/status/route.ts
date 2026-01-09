import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma/client';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { CaseStatus } from '@prisma/client';
import { logCaseStatusChange } from '@/lib/audit';

// Validation schema for status change
const changeStatusSchema = z.object({
  status: z.nativeEnum(CaseStatus),
  reason: z.string().min(10, 'La razón debe tener al menos 10 caracteres').max(1000, 'La razón no puede exceder 1000 caracteres'),
});

/**
 * PATCH /api/cases/[id]/status
 * Cambia el estado del caso con una razón (solo para creador: psicólogo o director)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: caseId } = await params;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'No autenticado' },
        { status: 401 }
      );
    }

    // Get current user profile
    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Perfil no encontrado' },
        { status: 404 }
      );
    }

    // Get existing case
    const existingCase = await prisma.case.findUnique({
      where: { id: caseId },
    });

    if (!existingCase || existingCase.isDeleted) {
      return NextResponse.json(
        { error: 'Caso no encontrado' },
        { status: 404 }
      );
    }

    // Check permissions to change case status
    const canChangeStatus =
      profile.role === 'SUPER_ADMIN' ||
      profile.role === 'ADMIN' ||
      (
        (profile.role === 'PSICOLOGO_CAP' || profile.role === 'DIRECTOR') &&
        profile.schoolId === existingCase.schoolId
      );

    if (!canChangeStatus) {
      return NextResponse.json(
        { error: 'No tienes permisos para cambiar el estado del caso' },
        { status: 403 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = changeStatusSchema.parse(body);

    // Don't allow changing to the same status
    if (validatedData.status === existingCase.status) {
      return NextResponse.json(
        { error: 'El caso ya está en ese estado' },
        { status: 400 }
      );
    }

    // Update case status
    const updatedCase = await prisma.case.update({
      where: { id: caseId },
      data: {
        status: validatedData.status,
      },
    });

    // Create status history record
    await prisma.caseStatusHistory.create({
      data: {
        caseId: caseId,
        fromStatus: existingCase.status,
        toStatus: validatedData.status,
        changedBy: profile.id,
        reason: validatedData.reason,
      },
    });

    // Log the status change in audit log
    await logCaseStatusChange(
      updatedCase.id,
      updatedCase.caseNumber,
      profile.id,
      existingCase.status,
      validatedData.status
    );

    return NextResponse.json({
      success: true,
      case: updatedCase,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: error.issues },
        { status: 400 }
      );
    }

    console.error('Error changing case status:', error);
    return NextResponse.json(
      { error: 'Error al cambiar el estado del caso' },
      { status: 500 }
    );
  }
}

