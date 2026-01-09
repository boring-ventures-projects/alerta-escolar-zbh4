import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { ReferralStatus } from "@prisma/client";
import { logUpdate } from "@/lib/audit";

// Validation schema for referral update
const updateReferralSchema = z.object({
  status: z.nativeEnum(ReferralStatus).optional(),
  acknowledgmentAt: z.string().optional(),
  documentUrl: z.string().url().optional(),
});

/**
 * GET /api/referrals/[id]
 * Get a single referral by ID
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

    const referral = await prisma.referral.findUnique({
      where: { id },
      include: {
        case: {
          include: {
            school: {
              select: {
                id: true,
                name: true,
                code: true,
                district: true,
              },
            },
            creator: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        counterReferrals: {
          include: {
            creator: {
              select: {
                id: true,
                name: true,
                role: true,
              },
            },
          },
          orderBy: {
            receivedAt: "desc",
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

    // Check access permission
    const externalRoles = ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"];
    const isExternalRole = externalRoles.includes(profile.role);

    if (isExternalRole) {
      // External roles can only see referrals of their type
      const roleToReferralType: Record<string, string> = {
        DNA_EXTERNAL: "DNA",
        SLIM_EXTERNAL: "SLIM",
        SALUD_EXTERNAL: "SALUD",
        FELCN_EXTERNAL: "FELCN",
      };

      const allowedType = roleToReferralType[profile.role];
      if (referral.referralType !== allowedType) {
        return NextResponse.json(
          { error: "No tiene acceso a esta derivación" },
          { status: 403 }
        );
      }

      // Anonymize sensitive data for external roles
      if (referral.case) {
        referral.case.victimName = referral.case.victimName ? "[CONFIDENCIAL]" : null;
        referral.case.victimRude = null;
        // Anonymize aggressors JSON array if present
        if (referral.case.aggressors && Array.isArray(referral.case.aggressors)) {
          referral.case.aggressors = (referral.case.aggressors as Array<Record<string, unknown>>).map((aggressor) => ({
            ...aggressor,
            name: aggressor.name ? "[CONFIDENCIAL]" : null,
            internalCode: null,
          }));
        }
        // Witnesses is a text field, not an array - no anonymization needed
      }
    } else {
      // Internal roles check school access
      if (
        profile.role !== "SUPER_ADMIN" &&
        profile.role !== "DDE_SUPERVISOR" &&
        profile.role !== "ADMIN" &&
        profile.role !== "DDE_ANALYST" &&
        referral.case.schoolId !== profile.schoolId
      ) {
        return NextResponse.json(
          { error: "No tiene acceso a esta derivación" },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ referral });
  } catch (error) {
    console.error("Error fetching referral:", error);
    return NextResponse.json(
      { error: "Error al obtener la derivación" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/referrals/[id]
 * Update a referral (acknowledgment, status change, etc.)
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
    const validationResult = updateReferralSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    // Get existing referral
    const existingReferral = await prisma.referral.findUnique({
      where: { id },
      include: {
        case: true,
      },
    });

    if (!existingReferral) {
      return NextResponse.json(
        { error: "Derivación no encontrada" },
        { status: 404 }
      );
    }

    // Check permission - only creator or authorized roles can update
    if (
      profile.role !== "SUPER_ADMIN" &&
      profile.role !== "DDE_SUPERVISOR" &&
      existingReferral.createdBy !== profile.id
    ) {
      return NextResponse.json(
        { error: "No tiene permisos para actualizar esta derivación" },
        { status: 403 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = {};

    if (data.status) {
      updateData.status = data.status;

      // Auto-set acknowledgmentAt if status changes to ACKNOWLEDGED
      if (data.status === "ACKNOWLEDGED" && !existingReferral.acknowledgmentAt) {
        updateData.acknowledgmentAt = new Date();
      }
    }

    if (data.acknowledgmentAt) {
      updateData.acknowledgmentAt = new Date(data.acknowledgmentAt);
      if (!data.status) {
        updateData.status = "ACKNOWLEDGED";
      }
    }

    if (data.documentUrl) {
      updateData.documentUrl = data.documentUrl;
    }

    // Update referral
    const updatedReferral = await prisma.referral.update({
      where: { id },
      data: updateData,
    });

    // If status changed to RESPONDED, update case status
    if (data.status === "RESPONDED") {
      await prisma.case.update({
        where: { id: existingReferral.caseId },
        data: {
          status: "AWAITING_COUNTER_REFERRAL",
        },
      });
    }

    // Audit log
    await logUpdate(
      "Referral",
      id,
      `Referral ${id}`,
      profile.id,
      {
        before: {
          status: existingReferral.status,
          acknowledgmentAt: existingReferral.acknowledgmentAt,
        },
        after: updateData,
      }
    );

    return NextResponse.json({
      message: "Derivación actualizada exitosamente",
      referral: updatedReferral,
    });
  } catch (error) {
    console.error("Error updating referral:", error);
    return NextResponse.json(
      { error: "Error al actualizar la derivación" },
      { status: 500 }
    );
  }
}
