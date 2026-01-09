import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { prisma } from '@/lib/prisma/client';
import { z } from 'zod';
import { createAuditLog } from '@/lib/audit';
import { CaseAnnexType } from '@prisma/client';
import { CASE_EVIDENCE_BUCKET } from '@/lib/storage';

// Schema for creating an annex
const createAnnexSchema = z.object({
  type: z.enum(['TEXT', 'FILE']),
  title: z.string().min(1, 'El título es requerido').max(200),
  content: z.string().optional(), // For TEXT type
  fileName: z.string().optional(), // For FILE type
  fileUrl: z.string().optional(),
  fileSize: z.number().optional(),
  mimeType: z.string().optional(),
});

/**
 * Check if user can add annexes to a case
 */
async function canAddAnnex(userId: string, caseData: { schoolId: string; createdBy: string }): Promise<boolean> {
  const profile = await prisma.profile.findUnique({
    where: { authUserId: userId },
    include: { school: true }
  });

  if (!profile) return false;

  // Admins can add to any case
  if (profile.role === 'ADMIN' || profile.role === 'SUPER_ADMIN') {
    return true;
  }

  // Must be from the same school
  if (profile.schoolId !== caseData.schoolId) {
    return false;
  }

  // Directors can add to any case in their school
  if (profile.role === 'DIRECTOR') {
    return true;
  }

  // Psychologists can add to any case in their school
  if (profile.role === 'PSICOLOGO_CAP') {
    return true;
  }

  // Case creator can add to their own case
  if (caseData.createdBy === profile.id) {
    return true;
  }

  // Teachers with follow-up permission can add to any case in their school
  if (profile.role === 'PROFESOR' && profile.canFollowUpCases) {
    return true;
  }

  return false;
}

/**
 * GET /api/cases/[id]/annexes
 * Get all annexes for a case
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'No autenticado' },
        { status: 401 }
      );
    }

    // Get the case with annexes
    const caseData = await prisma.case.findUnique({
      where: {
        id,
        isDeleted: false
      },
      include: {
        annexes: {
          include: {
            createdBy: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        school: true
      }
    });

    if (!caseData) {
      return NextResponse.json(
        { error: 'Caso no encontrado' },
        { status: 404 }
      );
    }

    // Check if user can view this case (reuse existing case view permissions)
    const profile = await prisma.profile.findUnique({
      where: { authUserId: session.user.id },
      include: { school: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Perfil no encontrado' },
        { status: 404 }
      );
    }

    // Apply same view permissions as cases
    if (profile.role !== 'ADMIN' && profile.role !== 'SUPER_ADMIN') {
      if (profile.schoolId !== caseData.schoolId) {
        return NextResponse.json(
          { error: 'No tienes permisos para ver este caso' },
          { status: 403 }
        );
      }

      // Directors can't see cases where they are the aggressor
      if (profile.role === 'DIRECTOR' && caseData.isDirectorAggressor) {
        return NextResponse.json(
          { error: 'No tienes permisos para ver este caso' },
          { status: 403 }
        );
      }
    }

    // Convert BigInt to string for JSON serialization
    const serializedAnnexes = caseData.annexes.map(annex => ({
      ...annex,
      fileSize: annex.fileSize ? annex.fileSize.toString() : null
    }));

    return NextResponse.json({
      success: true,
      annexes: serializedAnnexes,
      canAddAnnex: await canAddAnnex(session.user.id, caseData)
    });

  } catch (error) {
    console.error('Error fetching case annexes:', error);
    return NextResponse.json(
      { error: 'Error al obtener los anexos' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/cases/[id]/annexes
 * Add a new annex to a case
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'No autenticado' },
        { status: 401 }
      );
    }

    // Get user profile first (needed for both file upload and annex creation)
    const profile = await prisma.profile.findUnique({
      where: { authUserId: session.user.id }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Perfil no encontrado' },
        { status: 404 }
      );
    }

    // Check if request is FormData (file upload) or JSON (text annex)
    const contentType = request.headers.get('content-type') || '';
    let type: 'TEXT' | 'FILE';
    let title: string;
    let content: string | undefined;
    let fileName: string | undefined;
    let fileUrl: string | undefined;
    let fileSize: number | undefined;
    let mimeType: string | undefined;

    if (contentType.includes('multipart/form-data')) {
      // Handle file upload via FormData
      const formData = await request.formData();
      type = (formData.get('type') as 'TEXT' | 'FILE') || 'FILE';
      title = formData.get('title') as string;
      content = formData.get('content') as string | undefined;

      if (type === 'FILE') {
        const file = formData.get('file') as File | null;
        
        if (!file) {
          return NextResponse.json(
            { error: 'El archivo es requerido para anexos de archivo' },
            { status: 400 }
          );
        }

        // Validate file size (10MB limit)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
          return NextResponse.json(
            { error: 'El archivo es demasiado grande. El límite es 10MB.' },
            { status: 400 }
          );
        }

        // Upload file to Supabase Storage using admin client
        const adminSupabase = createAdminClient();
        const timestamp = Date.now();
        const fileExt = file.name.split('.').pop();
        const filePath = `annexes/${id}/${profile.id}/${timestamp}_${Math.random().toString(36).substring(2, 15)}.${fileExt}`;

        // Convert file to buffer
        const fileBuffer = await file.arrayBuffer();
        const bytes = new Uint8Array(fileBuffer);

        const { error: uploadError, data: uploadData } = await adminSupabase.storage
          .from(CASE_EVIDENCE_BUCKET)
          .upload(filePath, bytes, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) {
          console.error('Upload error:', uploadError);
          return NextResponse.json(
            { error: 'Error al subir el archivo' },
            { status: 500 }
          );
        }

        // Get public URL
        const { data: { publicUrl } } = adminSupabase.storage
          .from(CASE_EVIDENCE_BUCKET)
          .getPublicUrl(uploadData.path);

        fileName = file.name;
        fileUrl = publicUrl;
        fileSize = file.size;
        mimeType = file.type;
      }
    } else {
      // Handle JSON request (text annex or legacy format)
      const body = await request.json();
      const validationResult = createAnnexSchema.safeParse(body);

      if (!validationResult.success) {
        return NextResponse.json(
          {
            error: 'Datos inválidos',
            details: validationResult.error.issues
          },
          { status: 400 }
        );
      }

      const validatedData = validationResult.data;
      type = validatedData.type as 'TEXT' | 'FILE';
      title = validatedData.title;
      content = validatedData.content;
      fileName = validatedData.fileName;
      fileUrl = validatedData.fileUrl;
      fileSize = validatedData.fileSize;
      mimeType = validatedData.mimeType;
    }

    // Validate type-specific fields
    if (type === 'TEXT' && !content) {
      return NextResponse.json(
        { error: 'El contenido es requerido para anexos de texto' },
        { status: 400 }
      );
    }

    if (type === 'FILE' && (!fileName || !fileUrl)) {
      return NextResponse.json(
        { error: 'El archivo es requerido para anexos de archivo' },
        { status: 400 }
      );
    }

    // Get the case
    const caseData = await prisma.case.findUnique({
      where: {
        id,
        isDeleted: false
      },
      include: {
        school: true
      }
    });

    if (!caseData) {
      return NextResponse.json(
        { error: 'Caso no encontrado' },
        { status: 404 }
      );
    }

    // Check if user can add annexes
    if (!await canAddAnnex(session.user.id, caseData)) {
      return NextResponse.json(
        { error: 'No tienes permisos para agregar anexos a este caso' },
        { status: 403 }
      );
    }

    // Create the annex
    const annex = await prisma.caseAnnex.create({
      data: {
        caseId: id,
        type: type as CaseAnnexType,
        title,
        content: type === 'TEXT' ? content : null,
        fileName: type === 'FILE' ? fileName : null,
        fileUrl: type === 'FILE' ? fileUrl : null,
        fileSize: type === 'FILE' && fileSize ? BigInt(fileSize) : null,
        mimeType: type === 'FILE' ? mimeType : null,
        createdById: profile.id
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      }
    });

    // Log the activity
    await createAuditLog({
      action: 'ADD_CASE_ANNEX',
      entityType: 'CASE',
      entityId: id,
      userId: profile.id,
      description: `Anexo agregado: ${title} (${type}) al caso ${caseData.caseNumber}`,
      metadata: { annexId: annex.id, annexType: type, annexTitle: title }
    });

    // Convert BigInt to string for JSON serialization
    const serializedAnnex = {
      ...annex,
      fileSize: annex.fileSize ? annex.fileSize.toString() : null
    };

    return NextResponse.json({
      success: true,
      annex: serializedAnnex
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating case annex:', error);
    return NextResponse.json(
      { error: 'Error al agregar el anexo' },
      { status: 500 }
    );
  }
}