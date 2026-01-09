import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { logUpdate } from "@/lib/audit";
import { canUserManageCase } from "@/lib/alternate-role";
import { CaseSeverity, CasePriority, RiskLevel } from "@prisma/client";

// Validation schema
const riskAssessmentSchema = z.object({
  isRepeated: z.boolean(),
  hasPhysicalInjuries: z.boolean(),
  involvesSexualViolence: z.boolean(),
  hasImmediateRisk: z.boolean(),
  severity: z.nativeEnum(CaseSeverity),
  priority: z.nativeEnum(CasePriority),
  riskLevel: z.nativeEnum(RiskLevel),
});

/**
 * POST /api/cases/[id]/risk-assessment
 * Save risk assessment and update case classification
 */
export async function POST(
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

    // Check if user can manage this case (including alternate role logic)
    const accessCheck = await canUserManageCase({
      userId: profile.id,
      caseId: id,
    });

    if (!accessCheck.canManage) {
      return NextResponse.json(
        { error: accessCheck.reason },
        { status: 403 }
      );
    }

    // Get the case
    const existingCase = await prisma.case.findUnique({
      where: { id },
      select: {
        id: true,
        caseNumber: true,
        status: true,
        severity: true,
        priority: true,
        riskLevel: true,
      },
    });

    if (!existingCase) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const validationResult = riskAssessmentSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const {
      isRepeated,
      hasPhysicalInjuries,
      involvesSexualViolence,
      hasImmediateRisk,
      severity,
      priority,
      riskLevel,
    } = validationResult.data;

    // Update case with risk assessment
    const updatedCase = await prisma.case.update({
      where: { id },
      data: {
        severity,
        priority,
        riskLevel,
        status: "RISK_ASSESSED",
      },
    });

    // Create audit log
    await logUpdate(
      "Case",
      id,
      `Valoración de riesgo completada para caso ${existingCase.caseNumber}`,
      profile.id,
      {
        severity: existingCase.severity,
        priority: existingCase.priority,
        riskLevel: existingCase.riskLevel,
        status: existingCase.status,
      },
      {
        severity,
        priority,
        riskLevel,
        status: "RISK_ASSESSED",
        riskAssessment: {
          isRepeated,
          hasPhysicalInjuries,
          involvesSexualViolence,
          hasImmediateRisk,
        },
      }
    );

    // If case is SEVERE, create SLA alert for 24h deadline
    if (severity === "SEVERE") {
      // Check if director (or alternate role user)
      const isDirector = profile.role === "DIRECTOR" ||
                         profile.role === "ADMIN" ||
                         profile.role === "SUPER_ADMIN" ||
                         accessCheck.isAlternateRole;

      if (isDirector) {
        // Find director to assign alert
        let assignedUserId = profile.id;

        if (profile.role !== "DIRECTOR" && !accessCheck.isAlternateRole) {
          // Find the director of the school
          const director = await prisma.profile.findFirst({
            where: {
              schoolId: existingCase.id,
              role: "DIRECTOR",
              isDeleted: false,
            },
          });
          if (director) {
            assignedUserId = director.id;
          }
        }

        // Create alert for 24h SLA
        const deadline24h = new Date();
        deadline24h.setHours(deadline24h.getHours() + 24);

        await prisma.alert.create({
          data: {
            alertType: "SEVERE_CASE_NO_REFERRAL",
            rule: "SEVERE_CASE_24H_SLA",
            severity: "CRITICAL",
            title: `Caso grave requiere derivación obligatoria en 24 horas`,
            description: `El caso ${existingCase.caseNumber} ha sido clasificado como GRAVE y debe ser derivado a las autoridades competentes dentro de las 24 horas.`,
            status: "OPEN",
            caseId: id,
            assignedTo: assignedUserId,
            metadata: {
              deadline: deadline24h.toISOString(),
              caseSeverity: severity,
              riskLevel,
            },
          },
        });
      }
    }

    return NextResponse.json({
      message: "Valoración de riesgo guardada exitosamente",
      case: updatedCase,
    });
  } catch (error) {
    console.error("Error saving risk assessment:", error);
    return NextResponse.json(
      { error: "Error al guardar la valoración de riesgo" },
      { status: 500 }
    );
  }
}
