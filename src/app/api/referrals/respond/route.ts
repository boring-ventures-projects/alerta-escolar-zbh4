import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/referrals/respond
 * Respond to a referral (only for external roles)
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

    // Only external roles can respond to referrals
    const externalRoles = ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"];
    if (!externalRoles.includes(profile.role)) {
      return NextResponse.json(
        { error: "No tienes permisos para responder derivaciones" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { referralId, responseDetails } = body;

    // Validate input
    if (!referralId || !responseDetails) {
      return NextResponse.json(
        { error: "Faltan campos requeridos" },
        { status: 400 }
      );
    }

    // Get referral
    const referral = await prisma.referral.findUnique({
      where: { id: referralId },
      include: {
        case: {
          select: {
            caseNumber: true,
          },
        },
      },
    });

    if (!referral) {
      return NextResponse.json(
        { error: "Derivación no encontrada" },
        { status: 404 }
      );
    }

    // Check if this external role matches the referral type
    const roleToReferralType: Record<string, string> = {
      DNA_EXTERNAL: "DNA",
      SLIM_EXTERNAL: "SLIM",
      SALUD_EXTERNAL: "SALUD",
      FELCN_EXTERNAL: "FELCN",
    };

    const allowedType = roleToReferralType[profile.role];
    if (referral.referralType !== allowedType) {
      return NextResponse.json(
        { error: "No tienes permisos para responder esta derivación" },
        { status: 403 }
      );
    }

    // Check if already responded
    if (referral.status === "RESPONDED") {
      return NextResponse.json(
        { error: "Esta derivación ya ha sido respondida" },
        { status: 400 }
      );
    }

    // Update referral
    const updatedReferral = await prisma.referral.update({
      where: { id: referralId },
      data: {
        status: "RESPONDED",
        // Response details are now in counterReferral, not in referral
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: profile.id,
        action: "REFERRAL_RESPONDED",
        entityType: "Referral",
        entityId: referralId,
        description: `Derivación respondida por ${referral.referralType} para caso ${referral.case.caseNumber}`,
      },
    });

    return NextResponse.json({
      message: "Respuesta registrada exitosamente",
      referral: {
        id: updatedReferral.id,
        status: updatedReferral.status,
      },
    });
  } catch (error) {
    console.error("Error responding to referral:", error);
    return NextResponse.json(
      { error: "Error al responder la derivación" },
      { status: 500 }
    );
  }
}
