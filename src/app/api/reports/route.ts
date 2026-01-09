import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { ViolenceType, Gender, Prisma } from "@prisma/client";

/**
 * GET /api/reports
 * Get report data based on user role and filters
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
    const reportType = searchParams.get("type") || "general";
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const schoolId = searchParams.get("schoolId");
    
    // Advanced filters for cases
    const violenceType = searchParams.get("violenceType") as ViolenceType | null;
    const victimGender = searchParams.get("victimGender") as Gender | null;
    const victimAgeMin = searchParams.get("victimAgeMin");
    const victimAgeMax = searchParams.get("victimAgeMax");
    const victimGrade = searchParams.get("victimGrade");
    const victimLevel = searchParams.get("victimLevel");
    const aggressorAgeMin = searchParams.get("aggressorAgeMin");
    const aggressorAgeMax = searchParams.get("aggressorAgeMax");
    const aggressorGrade = searchParams.get("aggressorGrade");
    const aggressorLevel = searchParams.get("aggressorLevel");
    const aggressorGender = searchParams.get("aggressorGender") as Gender | null;

    // Build date filter
    const dateFilter: { gte?: Date; lte?: Date } = {};
    if (startDate) {
      dateFilter.gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }

    // Build school filter based on role
    let schoolFilter: { schoolId?: string } = {};
    if (profile.role === "DIRECTOR" || profile.role === "PROFESOR" || profile.role === "PSICOLOGO_CAP") {
      // School staff can only see their school's data
      if (profile.schoolId) {
        schoolFilter = { schoolId: profile.schoolId };
      }
    } else if (profile.role === "DDE_ANALYST" || profile.role === "DDE_SUPERVISOR") {
      // DDE can filter by school or see all
      if (schoolId) {
        schoolFilter = { schoolId };
      }
    }
    // ADMIN and SUPER_ADMIN can see all schools

    // Build where clause with advanced filters
    const whereClause: Prisma.CaseWhereInput = {
      ...schoolFilter,
      isDeleted: false,
      ...(Object.keys(dateFilter).length > 0 ? { incidentDate: dateFilter } : {}),
    };

    // Apply advanced filters for cases
    if (violenceType) {
      whereClause.violenceType = violenceType;
    }

    if (victimGender) {
      whereClause.victimGender = victimGender;
    }

    if (victimAgeMin || victimAgeMax) {
      whereClause.victimAge = {};
      if (victimAgeMin) {
        whereClause.victimAge.gte = parseInt(victimAgeMin);
      }
      if (victimAgeMax) {
        whereClause.victimAge.lte = parseInt(victimAgeMax);
      }
    }

    if (victimGrade) {
      whereClause.victimGrade = victimGrade;
    }

    if (victimLevel) {
      whereClause.victimLevel = victimLevel;
    }

    // Fetch data based on report type
    const reportData: Record<string, unknown> = {};

    if (reportType === "general" || reportType === "cases") {
      // Case statistics - fetch all cases that match basic filters
      let cases = await prisma.case.findMany({
        where: whereClause,
        include: {
          school: {
            select: {
              id: true,
              name: true,
              code: true,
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
        orderBy: {
          createdAt: "desc",
        },
      });

      // Filter by aggressor properties (stored in JSON, so we filter in memory)
      if (aggressorAgeMin || aggressorAgeMax || aggressorGrade || aggressorLevel || aggressorGender) {
        cases = cases.filter((caseItem) => {
          if (!caseItem.aggressors || !Array.isArray(caseItem.aggressors)) {
            return false;
          }

          return caseItem.aggressors.some((aggressor: any) => {
            // Age filter
            if (aggressorAgeMin || aggressorAgeMax) {
              const age = aggressor.age;
              if (!age) return false;
              if (aggressorAgeMin && age < parseInt(aggressorAgeMin)) return false;
              if (aggressorAgeMax && age > parseInt(aggressorAgeMax)) return false;
            }

            // Grade filter
            if (aggressorGrade && aggressor.grade !== aggressorGrade) {
              return false;
            }

            // Level filter
            if (aggressorLevel && aggressor.level !== aggressorLevel) {
              return false;
            }

            // Gender filter
            if (aggressorGender && aggressor.gender !== aggressorGender) {
              return false;
            }

            return true;
          });
        });
      }

      reportData.cases = cases;
      reportData.caseStats = {
        total: cases.length,
        byStatus: cases.reduce((acc, c) => {
          acc[c.status] = (acc[c.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        bySeverity: cases.reduce((acc, c) => {
          if (c.severity) {
            acc[c.severity] = (acc[c.severity] || 0) + 1;
          }
          return acc;
        }, {} as Record<string, number>),
        byViolenceType: cases.reduce((acc, c) => {
          if (c.violenceType) {
            acc[c.violenceType] = (acc[c.violenceType] || 0) + 1;
          }
          return acc;
        }, {} as Record<string, number>),
        byRiskLevel: cases.reduce((acc, c) => {
          if (c.riskLevel) {
            acc[c.riskLevel] = (acc[c.riskLevel] || 0) + 1;
          }
          return acc;
        }, {} as Record<string, number>),
      };
    }

    if (reportType === "general" || reportType === "alerts") {
      // Alert statistics
      const alertWhere: Record<string, unknown> = {
        ...(Object.keys(dateFilter).length > 0 ? { triggeredAt: dateFilter } : {}),
      };

      // Add school filter if needed
      if (schoolFilter.schoolId) {
        alertWhere.case = {
          is: {
            schoolId: schoolFilter.schoolId,
          },
        };
      }

      const alerts = await prisma.alert.findMany({
        where: alertWhere,
        include: {
          case: {
            select: {
              id: true,
              caseNumber: true,
              schoolId: true,
            },
          },
          assignee: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
        orderBy: {
          triggeredAt: "desc",
        },
      });

      reportData.alerts = alerts;
      reportData.alertStats = {
        total: alerts.length,
        byStatus: alerts.reduce((acc, a) => {
          acc[a.status] = (acc[a.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        bySeverity: alerts.reduce((acc, a) => {
          acc[a.severity] = (acc[a.severity] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        byType: alerts.reduce((acc, a) => {
          acc[a.alertType] = (acc[a.alertType] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
      };
    }

    if (reportType === "general" || reportType === "referrals") {
      // Referral statistics
      const referralWhere: Record<string, unknown> = {
        ...(Object.keys(dateFilter).length > 0 ? { sentAt: dateFilter } : {}),
      };

      // Add school filter if needed
      if (schoolFilter.schoolId) {
        referralWhere.case = {
          is: {
            schoolId: schoolFilter.schoolId,
          },
        };
      }

      const referrals = await prisma.referral.findMany({
        where: referralWhere,
        include: {
          case: {
            select: {
              id: true,
              caseNumber: true,
              severity: true,
              schoolId: true,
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
              receivedAt: true,
            },
          },
        },
        orderBy: {
          sentAt: "desc",
        },
      });

      reportData.referrals = referrals;
      reportData.referralStats = {
        total: referrals.length,
        byStatus: referrals.reduce((acc, r) => {
          acc[r.status] = (acc[r.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        byType: referrals.reduce((acc, r) => {
          acc[r.referralType] = (acc[r.referralType] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        withResponse: referrals.filter((r) => r.counterReferrals.length > 0).length,
        pending: referrals.filter((r) => r.status === "SENT").length,
      };
    }

    if (reportType === "general" || reportType === "protectionPlans") {
      // Protection Plan statistics
      const protectionPlans = await prisma.protectionPlan.findMany({
        where: {
          ...(Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {}),
          ...schoolFilter,
        },
        include: {
          case: {
            select: {
              id: true,
              caseNumber: true,
              severity: true,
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
        orderBy: {
          createdAt: "desc",
        },
      });

      reportData.protectionPlans = protectionPlans;
      reportData.protectionPlanStats = {
        total: protectionPlans.length,
        byStatus: protectionPlans.reduce((acc, p) => {
          acc[p.status] = (acc[p.status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        active: protectionPlans.filter((p) => p.status === "ACTIVE").length,
        completed: protectionPlans.filter((p) => p.status === "COMPLETED").length,
      };
    }

    // Get schools for filtering (if applicable)
    let schools: Array<{ id: string; name: string; code: string }> = [];
    if (
      profile.role === "ADMIN" ||
      profile.role === "SUPER_ADMIN" ||
      profile.role === "DDE_ANALYST" ||
      profile.role === "DDE_SUPERVISOR"
    ) {
      schools = await prisma.school.findMany({
        select: {
          id: true,
          name: true,
          code: true,
        },
        orderBy: {
          name: "asc",
        },
      });
    }

    return NextResponse.json({
      success: true,
      reportType,
      dateRange: {
        startDate: startDate || null,
        endDate: endDate || null,
      },
      userRole: profile.role,
      schools,
      data: reportData,
    });
  } catch (error) {
    console.error("Error fetching report data:", error);
    return NextResponse.json(
      {
        error: "Error al obtener datos del reporte",
        details: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
