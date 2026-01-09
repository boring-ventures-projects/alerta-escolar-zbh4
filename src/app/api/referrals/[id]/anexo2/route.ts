import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { generateAnexo2, type Anexo2Data } from "@/lib/templates";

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

    // Get referral data
    const referral = await prisma.referral.findUnique({
      where: { id },
      include: {
        case: {
          include: {
            school: true,
          },
        },
        creator: true,
      },
    });

    if (!referral) {
      return NextResponse.json(
        { error: "Referencia no encontrada" },
        { status: 404 }
      );
    }

    // Check permissions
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
      userProfile.schoolId === referral.case.schoolId;

    if (!canAccess) {
      return NextResponse.json(
        { error: "No tiene permisos para acceder a esta referencia" },
        { status: 403 }
      );
    }

    // Get institution details based on referral type
    const institutionDetails = getInstitutionDetails(referral.referralType);

    // Prepare Anexo 2 data
    const anexo2Data: Anexo2Data = {
      referralNumber: `REF-${referral.id.substring(0, 8).toUpperCase()}`,
      caseNumber: referral.case.caseNumber,
      schoolName: referral.case.school.name,
      schoolCode: referral.case.school.code,
      schoolAddress: referral.case.school.address || "No especificada",
      schoolPhone: referral.case.school.phone ?? undefined,

      referralType: referral.referralType,
      referralInstitution: institutionDetails.name,
      referralAddress: institutionDetails.address,

      incidentDate: referral.case.incidentDate || new Date(),
      violenceType: referral.case.violenceType || "PEER_VIOLENCE",
      severity: referral.case.severity || "MEDIUM",
      briefDescription: (referral.case.description || "Sin descripción").substring(0, 500) + "...",

      victimAge: referral.case.victimAge ?? undefined,
      victimGrade: referral.case.victimGrade ?? undefined,
      victimGender: referral.case.victimGender ?? undefined,

      referralReason: referral.reason,
      urgency: mapSlaToUrgency(referral.slaViolated, referral.responseDeadline),

      referredBy: referral.creator.name,
      referredByRole: referral.creator.role,
      referralDate: referral.sentAt,
      deadline: referral.responseDeadline ?? undefined,
    };

    // Generate template
    const templateText = generateAnexo2(anexo2Data);

    // Return as downloadable text file
    return new NextResponse(templateText, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="Anexo2_Referencia_${anexo2Data.referralNumber}.txt"`,
      },
    });
  } catch (error) {
    console.error("Error generating Anexo 2:", error);
    return NextResponse.json(
      { error: "Error al generar el documento" },
      { status: 500 }
    );
  }
}

// Helper function to get institution details
function getInstitutionDetails(referralType: string): {
  name: string;
  address?: string;
} {
  const institutions: Record<string, { name: string; address?: string }> = {
    DNA: {
      name: "Defensoría de la Niñez y Adolescencia (DNA)",
      address: "Av. Ayacucho esq. Heroínas - Cochabamba - Tel: 4258030",
    },
    SLIM: {
      name: "Servicio Legal Integral Municipal (SLIM)",
      address: "Calle Baptista entre Colombia y Ecuador - Tel: 4259880",
    },
    MP: {
      name: "Ministerio Público",
      address: "Plaza 14 de Septiembre - Cochabamba - Tel: 4501270",
    },
    SALUD: {
      name: "Servicios de Salud / Hospital Viedma",
      address: "Av. Aniceto Arce - Cochabamba - Tel: 4231014",
    },
    DDE: {
      name: "Dirección Departamental de Educación (DDE)",
      address: "Cochabamba",
    },
    FELCN: {
      name: "Fuerza Especial de Lucha Contra el Narcotráfico (FELCN)",
      address: "Av. Blanco Galindo - Cochabamba - Tel: 4481144",
    },
    PROTECTION_SERVICES: {
      name: "Servicios de Protección",
    },
    CAP_INTERNAL: {
      name: "Comisión de Convivencia Pacífica (CAP) - Interno",
    },
  };

  return institutions[referralType] || { name: referralType };
}

// Helper function to map SLA to urgency
function mapSlaToUrgency(
  slaViolated: boolean,
  deadline?: Date | null
): "IMMEDIATE" | "URGENT" | "NORMAL" {
  if (slaViolated) {
    return "IMMEDIATE";
  }

  if (deadline) {
    const hoursUntilDeadline =
      (deadline.getTime() - new Date().getTime()) / (1000 * 60 * 60);
    if (hoursUntilDeadline <= 24) {
      return "URGENT";
    }
  }

  return "NORMAL";
}
