import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { ReferralType, ReferralStatus, Prisma } from "@prisma/client";
import { logCreate } from "@/lib/audit";
import { calculate24HourDeadline } from "@/lib/sla-manager";

// Validation schema for referral creation
const createReferralSchema = z.object({
  caseId: z.string().uuid("ID de caso inválido"),
  referralType: z.nativeEnum(ReferralType),
  destination: z.string().min(1, "El destino es requerido"),
  reason: z.string().min(10, "La razón debe tener al menos 10 caracteres"),
  documentUrl: z.string().url().optional().or(z.literal("")).transform(val => val === "" ? undefined : val),
  responseDeadline: z.string().optional(), // ISO date string
  autoAlert: z.boolean().default(false),
});

/**
 * GET /api/referrals
 * Get all referrals (with filters)
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Get user profile to check permissions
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

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const caseId = searchParams.get("caseId");
    const referralType = searchParams.get("referralType") as ReferralType | null;
    const status = searchParams.get("status") as ReferralStatus | null;
    const schoolId = searchParams.get("schoolId");

    // Build where clause based on role
    const where: Prisma.ReferralWhereInput = {};

    if (caseId) {
      where.caseId = caseId;
    }

    if (referralType) {
      where.referralType = referralType;
    }

    if (status) {
      where.status = status;
    }

    // Apply role-based filtering
    if (profile.role === "DIRECTOR" || profile.role === "PROFESOR") {
      // Can only see referrals from their school
      if (profile.schoolId) {
        where.case = {
          schoolId: profile.schoolId,
        };
      }
    } else if (profile.role === "DDE_ANALYST" || profile.role === "DDE_SUPERVISOR") {
      // Can see referrals from specific school if provided
      if (schoolId) {
        where.case = {
          schoolId,
        };
      }
    } else if (
      profile.role === "DNA_EXTERNAL" ||
      profile.role === "SLIM_EXTERNAL" ||
      profile.role === "SALUD_EXTERNAL"
    ) {
      // External users can only see referrals to their institution
      const institutionMap: Record<string, ReferralType[]> = {
        DNA_EXTERNAL: ["DNA"],
        SLIM_EXTERNAL: ["SLIM"],
        SALUD_EXTERNAL: ["SALUD"],
      };
      where.referralType = { in: institutionMap[profile.role] || [] };
    }

    const referrals = await prisma.referral.findMany({
      where,
      include: {
        case: {
          select: {
            id: true,
            caseNumber: true,
            violenceType: true,
            severity: true,
            status: true,
            school: {
              select: {
                id: true,
                name: true,
                code: true,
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
          select: {
            id: true,
            origin: true,
            receivedAt: true,
          },
        },
      },
      orderBy: {
        sentAt: "desc",
      },
    });

    return NextResponse.json({ referrals });
  } catch (error) {
    console.error("Error fetching referrals:", error);
    return NextResponse.json(
      { error: "Error al obtener las derivaciones" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/referrals
 * Create a new referral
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
      select: { id: true, role: true, schoolId: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Only DIRECTOR, PSICOLOGO_CAP, ADMIN, and SUPER_ADMIN can create referrals
    if (
      !["DIRECTOR", "PSICOLOGO_CAP", "ADMIN", "SUPER_ADMIN"].includes(
        profile.role
      )
    ) {
      return NextResponse.json(
        { error: "No tiene permisos para crear derivaciones" },
        { status: 403 }
      );
    }

    const body = await request.json();
    console.log('POST /api/referrals received body:', JSON.stringify(body, null, 2));

    const validationResult = createReferralSchema.safeParse(body);

    if (!validationResult.success) {
      console.error('Validation failed:', validationResult.error.issues);
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    console.log('Validation successful:', validationResult.data);

    const data = validationResult.data;

    // Verify case exists and user has access
    const caseData = await prisma.case.findUnique({
      where: { id: data.caseId },
      include: {
        school: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check access permission
    if (
      profile.role !== "SUPER_ADMIN" &&
      profile.role !== "ADMIN" &&
      caseData.schoolId !== profile.schoolId
    ) {
      return NextResponse.json(
        { error: "No tiene acceso a este caso" },
        { status: 403 }
      );
    }

    // Create referral
    const referral = await prisma.referral.create({
      data: {
        caseId: data.caseId,
        referralType: data.referralType,
        destination: data.destination,
        reason: data.reason,
        documentUrl: data.documentUrl,
        status: "SENT",
        sentAt: new Date(),
        responseDeadline: data.responseDeadline
          ? new Date(data.responseDeadline)
          : calculate24HourDeadline(),
        autoAlertSent: data.autoAlert,
        autoAlertSentAt: data.autoAlert ? new Date() : null,
        createdBy: profile.id,
      },
      include: {
        case: {
          select: {
            caseNumber: true,
            violenceType: true,
            severity: true,
          },
        },
      },
    });

    // Update case status and referredAt timestamp
    await prisma.case.update({
      where: { id: data.caseId },
      data: {
        status: "REFERRED",
        referredAt: new Date(),
      },
    });

    // If auto-alert is enabled, create alert for DDE/DNA
    if (data.autoAlert) {
      await prisma.alert.create({
        data: {
          alertType: "SYSTEM",
          rule: "AUTO_ALERT_SEVERE_CASE",
          severity: "HIGH",
          title: `Derivación Automática a ${data.referralType}`,
          description: `Se ha realizado una derivación automática del caso ${referral.case.caseNumber} a ${data.destination} por ser un caso grave.`,
          status: "OPEN",
          caseId: data.caseId,
          metadata: {
            referralId: referral.id,
            referralType: data.referralType,
            destination: data.destination,
            autoGenerated: true,
          },
        },
      });
    }

    // Audit log
    await logCreate(
      "Referral",
      referral.id,
      `${data.referralType} - ${data.destination}`,
      profile.id,
      {
        caseId: data.caseId,
        referralType: data.referralType,
        destination: data.destination,
      }
    );

    return NextResponse.json(
      {
        message: "Derivación creada exitosamente",
        referral,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating referral:", error);
    return NextResponse.json(
      { error: "Error al crear la derivación" },
      { status: 500 }
    );
  }
}
