import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { AlertStatus } from "@prisma/client";
import { logUpdate } from "@/lib/audit";

// Validation schema for alert update
const updateAlertSchema = z.object({
  status: z.nativeEnum(AlertStatus).optional(),
  assignedTo: z.string().uuid().optional(),
  resolutionNotes: z.string().optional(),
  escalated: z.boolean().optional(),
  escalatedTo: z.string().optional(),
});

/**
 * GET /api/alerts/[id]
 * Get a single alert by ID
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true, schoolId: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    const alert = await prisma.alert.findUnique({
      where: { id },
      include: {
        case: {
          select: {
            id: true,
            caseNumber: true,
            violenceType: true,
            severity: true,
            status: true,
            description: true,
            schoolId: true,
            school: {
              select: {
                id: true,
                name: true,
                code: true,
              },
            },
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            role: true,
            email: true,
          },
        },
      },
    });

    if (!alert) {
      return NextResponse.json(
        { error: "Alerta no encontrada" },
        { status: 404 }
      );
    }

    // Check access permission
    const hasAccess =
      profile.role === "SUPER_ADMIN" ||
      profile.role === "DDE_SUPERVISOR" ||
      alert.assignedTo === profile.id ||
      (alert.case && alert.case.schoolId === profile.schoolId);

    if (!hasAccess) {
      return NextResponse.json(
        { error: "No tiene acceso a esta alerta" },
        { status: 403 }
      );
    }

    return NextResponse.json({ alert });
  } catch (error) {
    console.error("Error fetching alert:", error);
    return NextResponse.json(
      { error: "Error al obtener la alerta" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/alerts/[id]
 * Update an alert (acknowledge, resolve, escalate, etc.)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true, schoolId: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const validationResult = updateAlertSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    // Get existing alert
    const existingAlert = await prisma.alert.findUnique({
      where: { id },
      include: {
        case: {
          select: {
            schoolId: true,
          },
        },
      },
    });

    if (!existingAlert) {
      return NextResponse.json(
        { error: "Alerta no encontrada" },
        { status: 404 }
      );
    }

    // Check permission
    const canUpdate =
      profile.role === "SUPER_ADMIN" ||
      profile.role === "DDE_SUPERVISOR" ||
      existingAlert.assignedTo === profile.id ||
      (existingAlert.case && existingAlert.case.schoolId === profile.schoolId);

    if (!canUpdate) {
      return NextResponse.json(
        { error: "No tiene permisos para actualizar esta alerta" },
        { status: 403 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = {};

    if (data.status) {
      updateData.status = data.status;

      // Handle status-specific timestamps
      if (data.status === "ACKNOWLEDGED" && existingAlert.status === "OPEN") {
        updateData.acknowledgedAt = new Date();
      }

      // Auto-set resolvedAt if status changes to RESOLVED or DISMISSED
      if (
        (data.status === "RESOLVED" || data.status === "DISMISSED") &&
        !existingAlert.resolvedAt
      ) {
        updateData.resolvedAt = new Date();
      }
    }

    if (data.assignedTo !== undefined) {
      updateData.assignedTo = data.assignedTo;
      // If assigning to someone and status is OPEN, change to ACKNOWLEDGED
      if (data.assignedTo && existingAlert.status === "OPEN" && !data.status) {
        updateData.status = "ACKNOWLEDGED";
        updateData.acknowledgedAt = new Date();
      }
    }

    if (data.resolutionNotes !== undefined) {
      updateData.resolutionNotes = data.resolutionNotes;
    }

    if (data.escalated !== undefined) {
      updateData.escalated = data.escalated;
      if (data.escalated && !existingAlert.escalatedAt) {
        updateData.escalatedAt = new Date();
      }
    }

    if (data.escalatedTo !== undefined) {
      updateData.escalatedTo = data.escalatedTo;
    }

    // Update alert
    const updatedAlert = await prisma.alert.update({
      where: { id },
      data: updateData,
      include: {
        case: {
          select: {
            id: true,
            caseNumber: true,
            violenceType: true,
            severity: true,
            status: true,
            description: true,
            schoolId: true,
            school: {
              select: {
                id: true,
                name: true,
                code: true,
              },
            },
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            role: true,
            email: true,
          },
        },
      },
    });

    // Audit log
    await logUpdate(
      "Alert",
      id,
      `Alert ${id}`,
      profile.id,
      {
        before: {
          status: existingAlert.status,
          assignedTo: existingAlert.assignedTo,
          escalated: existingAlert.escalated,
        },
        after: updateData,
      }
    );

    return NextResponse.json({
      message: "Alerta actualizada exitosamente",
      alert: updatedAlert,
    });
  } catch (error) {
    console.error("Error updating alert:", error);
    return NextResponse.json(
      { error: "Error al actualizar la alerta" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/alerts/[id]
 * Dismiss an alert (soft delete)
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Only SUPER_ADMIN and DDE_SUPERVISOR can delete alerts
    if (profile.role !== "SUPER_ADMIN" && profile.role !== "DDE_SUPERVISOR") {
      return NextResponse.json(
        { error: "No tiene permisos para eliminar alertas" },
        { status: 403 }
      );
    }

    const alert = await prisma.alert.update({
      where: { id },
      data: {
        status: "DISMISSED",
        resolvedAt: new Date(),
        resolutionNotes: "Alert dismissed by administrator",
      },
    });

    // Audit log
    await logUpdate(
      "Alert",
      id,
      `Alert ${id}`,
      profile.id,
      {
        before: { status: alert.status },
        after: { status: "DISMISSED" },
      }
    );

    return NextResponse.json({
      message: "Alerta descartada exitosamente",
    });
  } catch (error) {
    console.error("Error dismissing alert:", error);
    return NextResponse.json(
      { error: "Error al descartar la alerta" },
      { status: 500 }
    );
  }
}
