import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { ReferralType } from "@prisma/client";

/**
 * GET /api/referrals/my-referrals
 * Get all referrals for the current external role user
 */
export async function GET() {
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

    // Check if user has external role
    const externalRoles = ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"];
    const isExternalRole = externalRoles.includes(profile.role);

    if (!isExternalRole) {
      return NextResponse.json(
        { error: "Esta ruta es solo para roles externos" },
        { status: 403 }
      );
    }

    // Map role to referral type
    const roleToReferralType: Record<string, ReferralType> = {
      DNA_EXTERNAL: "DNA",
      SLIM_EXTERNAL: "SLIM",
      SALUD_EXTERNAL: "SALUD",
      FELCN_EXTERNAL: "FELCN",
    };

    const referralType = roleToReferralType[profile.role] as ReferralType;

    // Fetch all referrals of this type
    const referrals = await prisma.referral.findMany({
      where: {
        referralType,
      },
      include: {
        case: {
          select: {
            caseNumber: true,
            violenceType: true,
            severity: true,
            school: {
              select: {
                name: true,
                district: true,
              },
            },
          },
        },
      },
      orderBy: {
        sentAt: "desc",
      },
    });

    // Format the response
    const formattedReferrals = referrals.map((ref) => ({
      id: ref.id,
      caseNumber: ref.case.caseNumber,
      violenceType: ref.case.violenceType,
      severity: ref.case.severity,
      sentAt: ref.sentAt,
      responseDeadline: ref.responseDeadline,
      status: ref.status,
      schoolName: ref.case.school.name,
      schoolDistrict: ref.case.school.district,
    }));

    return NextResponse.json({ referrals: formattedReferrals });
  } catch (error) {
    console.error("Error fetching my referrals:", error);
    return NextResponse.json(
      { error: "Error al obtener las derivaciones" },
      { status: 500 }
    );
  }
}
