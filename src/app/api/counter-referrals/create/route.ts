import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { logCreate } from "@/lib/audit";

// Validation schema
const createCounterReferralSchema = z.object({
  referralId: z.string().uuid(),
  response: z.string().min(10, "La respuesta debe tener al menos 10 caracteres"),
  recommendations: z.string().optional(),
  attachments: z.array(z.object({
    url: z.string().url(),
    name: z.string(),
    type: z.string(),
    size: z.number(),
  })).optional(),
});

/**
 * POST /api/counter-referrals/create
 * Create a counter-referral response from an external institution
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

    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true, name: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Check if user has external role
    const externalRoles = ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"];
    if (!externalRoles.includes(profile.role)) {
      return NextResponse.json(
        { error: "Solo instituciones externas pueden crear contra-referencias" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validationResult = createCounterReferralSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const { referralId, response, recommendations, attachments } = validationResult.data;

    // Get the referral
    const referral = await prisma.referral.findUnique({
      where: { id: referralId },
      include: {
        case: {
          select: {
            id: true,
            caseNumber: true,
            schoolId: true,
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

    // Verify that the external role matches the referral type
    const roleToReferralType: Record<string, string> = {
      DNA_EXTERNAL: "DNA",
      SLIM_EXTERNAL: "SLIM",
      SALUD_EXTERNAL: "SALUD",
      FELCN_EXTERNAL: "FELCN",
    };

    const allowedType = roleToReferralType[profile.role];
    if (referral.referralType !== allowedType) {
      return NextResponse.json(
        { error: "No tiene autorización para responder esta derivación" },
        { status: 403 }
      );
    }

    // Create counter-referral
    const counterReferral = await prisma.counterReferral.create({
      data: {
        caseId: referral.caseId,
        referralId: referral.id,
        origin: allowedType, // The institution type
        response,
        recommendations: recommendations || null,
        attachments: attachments ? attachments : undefined,
        createdBy: profile.id,
      },
    });

    // Update referral status to RESPONDED
    await prisma.referral.update({
      where: { id: referralId },
      data: {
        status: "RESPONDED",
      },
    });

    // Update case status
    await prisma.case.update({
      where: { id: referral.caseId },
      data: {
        status: "AWAITING_COUNTER_REFERRAL",
        updatedAt: new Date(),
      },
    });

    // Audit log
    await logCreate(
      "CounterReferral",
      counterReferral.id,
      `Contra-referencia para caso ${referral.case.caseNumber}`,
      profile.id,
      {
        referralId,
        origin: allowedType,
        caseNumber: referral.case.caseNumber,
      }
    );

    return NextResponse.json({
      message: "Contra-referencia enviada exitosamente",
      counterReferral: {
        id: counterReferral.id,
        caseNumber: referral.case.caseNumber,
      },
    });
  } catch (error) {
    console.error("Error creating counter-referral:", error);
    return NextResponse.json(
      { error: "Error al crear la contra-referencia" },
      { status: 500 }
    );
  }
}
