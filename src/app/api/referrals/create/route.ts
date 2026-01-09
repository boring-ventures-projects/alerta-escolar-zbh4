import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { ReferralType } from "@prisma/client";

/**
 * POST /api/referrals/create
 * Create a new referral for a case
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Get user profile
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

    // Only certain roles can create referrals
    const allowedRoles = ["DIRECTOR", "PSICOLOGO_CAP", "ADMIN", "SUPER_ADMIN"];
    if (!allowedRoles.includes(profile.role)) {
      return NextResponse.json(
        { error: "No tienes permisos para crear derivaciones" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { caseId, referralType, responseDeadlineDays, reason } = body;

    // Validate input
    if (!caseId || !referralType) {
      return NextResponse.json(
        { error: "Faltan campos requeridos" },
        { status: 400 }
      );
    }

    // Validate referral type
    const validReferralTypes: ReferralType[] = ["DNA", "SLIM", "SALUD", "FELCN"];
    if (!validReferralTypes.includes(referralType as ReferralType)) {
      return NextResponse.json(
        { error: "Tipo de derivación inválido" },
        { status: 400 }
      );
    }

    // Check if case exists
    const caseExists = await prisma.case.findUnique({
      where: { id: caseId },
      select: { id: true, caseNumber: true, schoolId: true },
    });

    if (!caseExists) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check if user has access to this case
    // Directors and psychologists should only access cases from their school
    if (profile.role === "DIRECTOR" || profile.role === "PSICOLOGO_CAP") {
      const userProfile = await prisma.profile.findUnique({
        where: { id: profile.id },
        select: { schoolId: true },
      });

      if (userProfile?.schoolId !== caseExists.schoolId) {
        return NextResponse.json(
          { error: "No tienes acceso a este caso" },
          { status: 403 }
        );
      }
    }

    // Check if referral already exists for this case and type
    const existingReferral = await prisma.referral.findFirst({
      where: {
        caseId,
        referralType: referralType as ReferralType,
        status: { in: ["SENT", "RESPONDED"] },
      },
    });

    if (existingReferral) {
      return NextResponse.json(
        { error: `Ya existe una derivación activa a ${referralType} para este caso` },
        { status: 400 }
      );
    }

    // Calculate response deadline (default 5 business days)
    const days = responseDeadlineDays || 5;
    const responseDeadline = new Date();
    responseDeadline.setDate(responseDeadline.getDate() + days);

    // Create referral
    const referral = await prisma.referral.create({
      data: {
        caseId,
        referralType: referralType as ReferralType,
        destination: referralType, // Institution name (same as type for now)
        reason: reason || "Derivación de caso",
        responseDeadline,
        status: "SENT",
        createdBy: profile.id,
      },
      include: {
        case: {
          select: {
            caseNumber: true,
            violenceType: true,
            severity: true,
            description: true,
            school: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: profile.id,
        action: "REFERRAL_CREATED",
        entityType: "Referral",
        entityId: referral.id,
        description: `Derivación creada a ${referralType} para caso ${caseExists.caseNumber}`,
      },
    });

    return NextResponse.json({
      message: "Derivación creada exitosamente",
      referral: {
        id: referral.id,
        referralType: referral.referralType,
        sentAt: referral.sentAt.toISOString(),
        responseDeadline: referral.responseDeadline?.toISOString(),
        status: referral.status,
        caseNumber: referral.case.caseNumber,
      },
    });
  } catch (error) {
    console.error("Error creating referral:", error);
    return NextResponse.json(
      { error: "Error al crear la derivación" },
      { status: 500 }
    );
  }
}
