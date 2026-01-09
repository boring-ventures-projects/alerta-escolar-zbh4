import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma/client';
import { createAuditLog } from '@/lib/audit';

/**
 * DELETE /api/cases/[id]/annexes/[annexId]
 * Delete a specific annex
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; annexId: string }> }
) {
  try {
    const resolvedParams = await params;
    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'No autenticado' },
        { status: 401 }
      );
    }

    // Get the annex
    const annex = await prisma.caseAnnex.findUnique({
      where: {
        id: resolvedParams.annexId,
        caseId: resolvedParams.id
      },
      include: {
        case: {
          include: {
            school: true
          }
        }
      }
    });

    if (!annex) {
      return NextResponse.json(
        { error: 'Anexo no encontrado' },
        { status: 404 }
      );
    }

    // Get user profile
    const profile = await prisma.profile.findUnique({
      where: { authUserId: session.user.id }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Perfil no encontrado' },
        { status: 404 }
      );
    }

    // Check permissions - can delete if:
    // 1. User is the creator of the annex
    // 2. User is admin/super admin
    // 3. User is director of the school
    const canDelete =
      annex.createdById === profile.id ||
      profile.role === 'ADMIN' ||
      profile.role === 'SUPER_ADMIN' ||
      (profile.role === 'DIRECTOR' && profile.schoolId === annex.case.schoolId);

    if (!canDelete) {
      return NextResponse.json(
        { error: 'No tienes permisos para eliminar este anexo' },
        { status: 403 }
      );
    }

    // If it's a file annex, delete the file from storage
    if (annex.type === 'FILE' && annex.fileUrl) {
      try {
        // Extract the file path from the URL
        const urlParts = annex.fileUrl.split('/');
        const bucketName = 'case-evidence'; // Reuse the evidence bucket
        const fileName = urlParts[urlParts.length - 1];

        const { error: deleteError } = await supabase.storage
          .from(bucketName)
          .remove([`annexes/${fileName}`]);

        if (deleteError) {
          console.error('Error deleting file from storage:', deleteError);
          // Continue with annex deletion even if file deletion fails
        }
      } catch (storageError) {
        console.error('Error deleting file from storage:', storageError);
      }
    }

    // Delete the annex
    await prisma.caseAnnex.delete({
      where: {
        id: resolvedParams.annexId
      }
    });

    // Log the activity
    await createAuditLog({
      action: 'DELETE_CASE_ANNEX',
      entityType: 'CASE',
      entityId: resolvedParams.id,
      userId: profile.id,
      description: `Anexo eliminado: ${annex.title} del caso ${annex.case.caseNumber}`,
      metadata: { annexId: annex.id, annexTitle: annex.title }
    });

    return NextResponse.json({
      success: true,
      message: 'Anexo eliminado exitosamente'
    });

  } catch (error) {
    console.error('Error deleting case annex:', error);
    return NextResponse.json(
      { error: 'Error al eliminar el anexo' },
      { status: 500 }
    );
  }
}