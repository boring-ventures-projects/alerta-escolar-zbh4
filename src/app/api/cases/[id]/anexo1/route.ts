import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { generateAnexo1, type Anexo1Data } from "@/lib/templates";

export async function GET(
  _request: NextRequest,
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

    const { id } = await params;

    // Get case data
    const caseData = await prisma.case.findUnique({
      where: { id },
      include: {
        school: true,
        creator: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions - user must be from the same school or be admin
    const userProfile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!userProfile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    const canAccess =
      userProfile.role === "SUPER_ADMIN" ||
      userProfile.role === "ADMIN" ||
      userProfile.role === "DDE_SUPERVISOR" ||
      userProfile.schoolId === caseData.schoolId;

    if (!canAccess) {
      return NextResponse.json(
        { error: "No tiene permisos para acceder a este caso" },
        { status: 403 }
      );
    }

    // Generate immediate actions list
    const immediateActions: string[] = [
      "Se registró el caso en el sistema de monitoreo de violencia escolar",
    ];

    if (caseData.severity === "SEVERE") {
      immediateActions.push(
        "Se activaron protocolos de emergencia por gravedad del caso"
      );
    }

    if (caseData.requiresReferral) {
      immediateActions.push(
        "Se inició proceso de derivación a institución externa"
      );
    }

    if (caseData.isDirectorAggressor && caseData.alternateRoleActivated) {
      immediateActions.push(
        "Se activó rol alterno (psicólogo/CAP) debido a que el director es el presunto agresor"
      );
    }

    // Check if case has required data for Anexo1
    if (!caseData.incidentDate || !caseData.violenceType || !caseData.description || !caseData.location) {
      return NextResponse.json(
        { error: "El caso no tiene los datos requeridos para generar el Anexo 1. Complete los datos del caso primero." },
        { status: 400 }
      );
    }

    // Prepare Anexo 1 data
    const anexo1Data: Anexo1Data = {
      caseNumber: caseData.caseNumber,
      schoolName: caseData.school.name,
      schoolCode: caseData.school.code,
      schoolAddress: caseData.school.address || "No especificada",
      incidentDate: caseData.incidentDate,
      incidentTime: caseData.incidentTime || "No especificada",
      incidentLocation: caseData.location,

      violenceType: caseData.violenceType,
      severity: caseData.severity || "MEDIUM",
      description: caseData.description,

      victimAge: caseData.victimAge ?? undefined,
      victimGrade: caseData.victimGrade ?? undefined,
      victimGender: caseData.victimGender ?? undefined,
      victimInternalCode: caseData.victimInternalCode ?? undefined,

      // Get aggressor data from JSON array (use first aggressor for Anexo1)
      ...((() => {
        const firstAggressor = (caseData.aggressors as Array<Record<string, unknown>>)?.[0];
        return {
          aggressorAge: firstAggressor?.age as number | undefined,
          aggressorGrade: firstAggressor?.grade as string | undefined,
          aggressorGender: firstAggressor?.gender as "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY" | undefined,
          aggressorInternalCode: firstAggressor?.internalCode as string | undefined,
          aggressorDescription: firstAggressor?.description as string | undefined,
        };
      })()),

      witnesses: caseData.witnesses ?? undefined,
      immediateActions,

      registeredBy: caseData.creator.name,
      registeredByRole: caseData.creator.role,
      registrationDate: caseData.createdAt,
    };

    // Generate template
    const templateText = generateAnexo1(anexo1Data);

    // Return as downloadable text file
    return new NextResponse(templateText, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="Anexo1_Caso_${caseData.caseNumber}.txt"`,
      },
    });
  } catch (error) {
    console.error("Error generating Anexo 1:", error);
    return NextResponse.json(
      { error: "Error al generar el documento" },
      { status: 500 }
    );
  }
}
