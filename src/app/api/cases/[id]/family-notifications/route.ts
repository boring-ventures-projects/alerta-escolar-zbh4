import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { Prisma } from "@prisma/client";
import {
  addFamilyNotification,
  updateFamilyNotification,
  calculateFamilyNotificationFlags,
} from "@/lib/family-notifications";
import type {
  FamilyNotificationsData,
  CreateFamilyNotificationInput,
  UpdateFamilyNotificationInput,
} from "@/types/family-notification";

/**
 * GET /api/cases/[id]/family-notifications
 * Get all family notifications for a case
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id: caseId } = await params;

    // Get the case with family notifications
    const caseData = await prisma.case.findUnique({
      where: { id: caseId },
      select: {
        id: true,
        caseNumber: true,
        familyNotified: true,
        lastFamilyNotificationAt: true,
        familyAttended: true,
        familyAgreementSigned: true,
        familyNotifications: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        caseId: caseData.id,
        caseNumber: caseData.caseNumber,
        familyNotified: caseData.familyNotified,
        lastFamilyNotificationAt: caseData.lastFamilyNotificationAt,
        familyAttended: caseData.familyAttended,
        familyAgreementSigned: caseData.familyAgreementSigned,
        notifications:
          ((caseData.familyNotifications as unknown) as FamilyNotificationsData)
            ?.notifications || [],
      },
    });
  } catch (error) {
    console.error("Error fetching family notifications:", error);
    return NextResponse.json(
      { error: "Error al obtener notificaciones familiares" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/cases/[id]/family-notifications
 * Add a new family notification
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const user = await prisma.profile.findUnique({
      where: { authUserId: authUser.id },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }

    // Only DIRECTOR, PSICOLOGO_CAP, ADMIN, SUPER_ADMIN can add family notifications
    if (
      !["DIRECTOR", "PSICOLOGO_CAP", "ADMIN", "SUPER_ADMIN"].includes(user.role)
    ) {
      return NextResponse.json(
        {
          error: "No tienes permisos para registrar notificaciones familiares",
        },
        { status: 403 }
      );
    }

    const { id: caseId } = await params;
    const body = await req.json();

    const {
      method,
      contactName,
      contactPhone,
      contactEmail,
      relationshipToVictim,
      notes,
    }: Omit<CreateFamilyNotificationInput, "caseId"> = body;

    // Validation
    if (!method || !contactName || !relationshipToVictim) {
      return NextResponse.json(
        {
          error:
            "Faltan campos requeridos: método, nombre del contacto, relación con víctima",
        },
        { status: 400 }
      );
    }

    // Get the case
    const caseData = await prisma.case.findUnique({
      where: { id: caseId },
      select: {
        id: true,
        familyNotifications: true,
        schoolId: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions (must be from same school or admin)
    if (
      user.role !== "ADMIN" &&
      user.role !== "SUPER_ADMIN" &&
      user.schoolId !== caseData.schoolId
    ) {
      return NextResponse.json(
        { error: "No tienes permisos para este caso" },
        { status: 403 }
      );
    }

    // Create new notification
    const newNotificationData = addFamilyNotification(
      (caseData.familyNotifications as unknown) as FamilyNotificationsData,
      {
        notifiedAt: new Date().toISOString(),
        method,
        contactName,
        contactPhone,
        contactEmail,
        relationshipToVictim,
        notifiedBy: user.id,
        notifiedByName: user.name,
        notifiedByRole: user.role,
        notes,
      }
    );

    // Calculate flags
    const flags = calculateFamilyNotificationFlags(newNotificationData);

    // Update the case
    const updatedCase = await prisma.case.update({
      where: { id: caseId },
      data: {
        familyNotifications: newNotificationData as unknown as Prisma.InputJsonValue,
        familyNotified: flags.familyNotified,
        lastFamilyNotificationAt: flags.lastFamilyNotificationAt,
        familyAttended: flags.familyAttended,
        familyAgreementSigned: flags.familyAgreementSigned,
      },
      select: {
        id: true,
        caseNumber: true,
        familyNotifications: true,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "FAMILY_NOTIFICATION_ADDED",
        entityType: "Case",
        entityId: caseId,
        description: `Notificación a familia registrada: ${contactName} (${relationshipToVictim}) via ${method}`,
        userId: user.id,
        metadata: {
          method,
          contactName,
          relationshipToVictim,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        caseId: updatedCase.id,
        caseNumber: updatedCase.caseNumber,
        notifications:
          ((updatedCase.familyNotifications as unknown) as FamilyNotificationsData)
            ?.notifications || [],
      },
      message: "Notificación a familia registrada exitosamente",
    });
  } catch (error) {
    console.error("Error adding family notification:", error);
    return NextResponse.json(
      { error: "Error al registrar notificación familiar" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/cases/[id]/family-notifications
 * Update an existing family notification (e.g., add attendance or agreement info)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const user = await prisma.profile.findUnique({
      where: { authUserId: authUser.id },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }

    if (
      !["DIRECTOR", "PSICOLOGO_CAP", "ADMIN", "SUPER_ADMIN"].includes(user.role)
    ) {
      return NextResponse.json(
        {
          error: "No tienes permisos para actualizar notificaciones familiares",
        },
        { status: 403 }
      );
    }

    const { id: caseId } = await params;
    const body = await req.json();

    const {
      notificationId,
      attended,
      attendanceDate,
      attendanceNotes,
      agreementSigned,
      agreementDate,
      agreementUrl,
      agreementDetails,
      followUpRequired,
      followUpDate,
      followUpNotes,
    }: Omit<UpdateFamilyNotificationInput, "caseId"> = body;

    if (!notificationId) {
      return NextResponse.json(
        { error: "ID de notificación requerido" },
        { status: 400 }
      );
    }

    // Get the case
    const caseData = await prisma.case.findUnique({
      where: { id: caseId },
      select: {
        id: true,
        familyNotifications: true,
        schoolId: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions
    if (
      user.role !== "ADMIN" &&
      user.role !== "SUPER_ADMIN" &&
      user.schoolId !== caseData.schoolId
    ) {
      return NextResponse.json(
        { error: "No tienes permisos para este caso" },
        { status: 403 }
      );
    }

    // Update notification
    const updatedNotificationData = updateFamilyNotification(
      (caseData.familyNotifications as unknown) as FamilyNotificationsData,
      notificationId,
      {
        attended,
        attendanceDate,
        attendanceNotes,
        agreementSigned,
        agreementDate,
        agreementUrl,
        agreementDetails,
        followUpRequired,
        followUpDate,
        followUpCompleted: followUpDate ? false : undefined,
        followUpNotes,
      }
    );

    // Calculate flags
    const flags = calculateFamilyNotificationFlags(updatedNotificationData);

    // Update the case
    const updatedCase = await prisma.case.update({
      where: { id: caseId },
      data: {
        familyNotifications: updatedNotificationData as unknown as Prisma.InputJsonValue,
        familyNotified: flags.familyNotified,
        lastFamilyNotificationAt: flags.lastFamilyNotificationAt,
        familyAttended: flags.familyAttended,
        familyAgreementSigned: flags.familyAgreementSigned,
      },
      select: {
        id: true,
        caseNumber: true,
        familyNotifications: true,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "FAMILY_NOTIFICATION_UPDATED",
        entityType: "Case",
        entityId: caseId,
        description: `Notificación a familia actualizada`,
        userId: user.id,
        metadata: {
          notificationId,
          attended,
          agreementSigned,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        caseId: updatedCase.id,
        caseNumber: updatedCase.caseNumber,
        notifications:
          ((updatedCase.familyNotifications as unknown) as FamilyNotificationsData)
            ?.notifications || [],
      },
      message: "Notificación actualizada exitosamente",
    });
  } catch (error) {
    console.error("Error updating family notification:", error);
    return NextResponse.json(
      { error: "Error al actualizar notificación familiar" },
      { status: 500 }
    );
  }
}
