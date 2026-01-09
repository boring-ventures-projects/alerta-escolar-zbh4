import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { ViolenceType, CaseStatus, CasePriority, Gender, Prisma } from "@prisma/client";

// Type for aggressor data stored in JSON field
interface AggressorData {
  gender?: Gender;
  age?: number;
  type?: string;
  description?: string;
  internalCode?: string;
  grade?: string;
  level?: string;
}

/**
 * GET /api/cases/metrics
 * Get case metrics with optional filters
 * Only accessible by ADMIN and SUPER_ADMIN
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "No autenticado" },
        { status: 401 }
      );
    }

    // Get current user profile
    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Only admins can access general metrics
    if (profile.role !== "ADMIN" && profile.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "No tienes permisos para ver estas métricas" },
        { status: 403 }
      );
    }

    // Parse query parameters for filters
    const searchParams = request.nextUrl.searchParams;
    const schoolId = searchParams.get("schoolId");
    const violenceType = searchParams.get("violenceType") as ViolenceType | null;
    const status = searchParams.get("status") as CaseStatus | null;
    const priority = searchParams.get("priority") as CasePriority | null;
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // New demographic filters
    const victimGender = searchParams.get("victimGender") as Gender | null;
    const victimAgeMin = searchParams.get("victimAgeMin");
    const victimAgeMax = searchParams.get("victimAgeMax");
    const victimGrade = searchParams.get("victimGrade");
    const victimLevel = searchParams.get("victimLevel");
    
    // Aggressor filters (will be filtered in memory after fetching)
    const aggressorAgeMin = searchParams.get("aggressorAgeMin");
    const aggressorAgeMax = searchParams.get("aggressorAgeMax");
    const aggressorGrade = searchParams.get("aggressorGrade");
    const aggressorLevel = searchParams.get("aggressorLevel");
    const aggressorGender = searchParams.get("aggressorGender") as Gender | null;
    const municipality = searchParams.get("municipality");
    const district = searchParams.get("district");
    const province = searchParams.get("province");

    // Build where clause
    const where: Prisma.CaseWhereInput = {
      isDeleted: false,
    };

    if (schoolId) {
      where.schoolId = schoolId;
    }

    if (violenceType) {
      where.violenceType = violenceType;
    }

    if (status) {
      where.status = status;
    }

    if (priority) {
      where.priority = priority;
    }

    if (startDate || endDate) {
      where.incidentDate = {};
      if (startDate) {
        where.incidentDate.gte = new Date(startDate);
      }
      if (endDate) {
        where.incidentDate.lte = new Date(endDate);
      }
    }

    // Apply demographic filters
    if (victimGender) {
      where.victimGender = victimGender;
    }

    // Age range filters for victim
    if (victimAgeMin || victimAgeMax) {
      where.victimAge = {};
      if (victimAgeMin) {
        where.victimAge.gte = parseInt(victimAgeMin);
      }
      if (victimAgeMax) {
        where.victimAge.lte = parseInt(victimAgeMax);
      }
    }

    if (victimGrade) {
      where.victimGrade = victimGrade;
    }

    if (victimLevel) {
      where.victimLevel = victimLevel;
    }

    // Location filters (need to join with school)
    let schoolWhereClause = {};
    if (municipality || district || province) {
      schoolWhereClause = {
        ...(municipality && { municipality }),
        ...(district && { district }),
        ...(province && { province }),
      };

      // Get schools matching location criteria
      const matchingSchools = await prisma.school.findMany({
        where: schoolWhereClause,
        select: { id: true },
      });

      where.schoolId = { in: matchingSchools.map(s => s.id) };
    }

    // Check if we need to filter by aggressor properties (requires fetching cases first)
    const needsAggressorFilter = aggressorAgeMin || aggressorAgeMax || aggressorGrade || aggressorLevel || aggressorGender;
    let filteredCaseIds: string[] | null = null;

    if (needsAggressorFilter) {
      // Fetch all cases matching basic filters first
      const allCases = await prisma.case.findMany({
        where,
        select: {
          id: true,
          aggressors: true,
        },
      });

      // Filter by aggressor properties
      const matchingCases = allCases.filter((caseItem) => {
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

      filteredCaseIds = matchingCases.map(c => c.id);
      
      // Update where clause to only include filtered case IDs
      if (filteredCaseIds.length === 0) {
        // No cases match aggressor filters, return empty results
        where.id = { in: [] };
      } else {
        where.id = { in: filteredCaseIds };
      }
    }

    // Get metrics
    const [
      totalCases,
      openCases,
      inProgressCases,
      resolvedCases,
      closedCases,
      archivedCases,
      casesByViolenceType,
      casesByPriority,
      casesByStatus,
      casesBySchool,
      recentCases,
      casesOverTimeRaw,
      // New demographic metrics
      casesByVictimGender,
      casesWithAggressors,
      casesByVictimAge,
      casesByMunicipality,
    ] = await Promise.all([
      // Total cases
      prisma.case.count({ where }),
      // Open cases
      prisma.case.count({
        where: { ...where, status: "OPEN" },
      }),
      // In progress cases
      prisma.case.count({
        where: { ...where, status: "IN_PROGRESS" },
      }),
      // Resolved cases
      prisma.case.count({
        where: { ...where, status: "RESOLVED" },
      }),
      // Closed cases
      prisma.case.count({
        where: { ...where, status: "CLOSED" },
      }),
      // Archived cases
      prisma.case.count({
        where: { ...where, status: "ARCHIVED" },
      }),
      // Cases by violence type
      prisma.case.groupBy({
        by: ["violenceType"],
        where,
        _count: {
          id: true,
        },
      }),
      // Cases by priority
      prisma.case.groupBy({
        by: ["priority"],
        where,
        _count: {
          id: true,
        },
      }),
      // Cases by status
      prisma.case.groupBy({
        by: ["status"],
        where,
        _count: {
          id: true,
        },
      }),
      // Cases by school
      prisma.case.groupBy({
        by: ["schoolId"],
        where,
        _count: {
          id: true,
        },
      }),
      // Recent cases (last 30 days)
      prisma.case.count({
        where: {
          ...where,
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      // Cases over time (last 12 months)
      prisma.case.findMany({
        where: {
          ...where,
          createdAt: {
            gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
          },
        },
        select: {
          createdAt: true,
        },
      }),
      // Cases by victim gender
      prisma.case.groupBy({
        by: ["victimGender"],
        where: {
          ...where,
          victimGender: { not: null },
        },
        _count: {
          id: true,
        },
      }),
      // Cases with aggressor data (for gender/age extraction from JSON)
      prisma.case.findMany({
        where: {
          ...where,
          aggressors: { not: Prisma.AnyNull },
        },
        select: {
          aggressors: true,
        },
      }),
      // Cases by victim age groups
      prisma.case.findMany({
        where: {
          ...where,
          victimAge: { not: null },
        },
        select: {
          victimAge: true,
        },
      }),
      // Cases by municipality (through school)
      prisma.case.findMany({
        where,
        select: {
          school: {
            select: {
              municipality: true,
            },
          },
        },
      }),
    ]);

    // Get school names for cases by school
    const schoolIds = casesBySchool.map((item) => item.schoolId);
    const schools = await prisma.school.findMany({
      where: {
        id: { in: schoolIds },
      },
      select: {
        id: true,
        name: true,
        code: true,
      },
    });

    const casesBySchoolWithNames = casesBySchool.map((item) => {
      const school = schools.find((s) => s.id === item.schoolId);
      return {
        schoolId: item.schoolId,
        schoolName: school?.name || "Desconocido",
        schoolCode: school?.code || "",
        count: item._count.id,
      };
    });

    // Process cases over time
    const casesOverTimeMap = new Map<string, number>();
    const now = new Date();
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

    // Initialize all months with 0
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      casesOverTimeMap.set(key, 0);
    }

    // Count cases by month
    casesOverTimeRaw.forEach((caseItem: { createdAt: Date }) => {
      const date = new Date(caseItem.createdAt);
      if (date >= twelveMonthsAgo) {
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        casesOverTimeMap.set(key, (casesOverTimeMap.get(key) || 0) + 1);
      }
    });

    // Convert to array and format for chart
    const casesOverTimeData = Array.from(casesOverTimeMap.entries()).map(([date, count]) => ({
      date: new Date(date + "-01").toLocaleDateString("es-ES", {
        month: "short",
        year: "numeric",
      }),
      count,
    }));

    // Process age groups
    const processAgeGroups = (ages: { victimAge?: number | null, aggressorAge?: number | null }[], field: 'victimAge' | 'aggressorAge') => {
      const ageGroups = {
        "0-5": 0,
        "6-10": 0,
        "11-14": 0,
        "15-17": 0,
        "18-25": 0,
        "26-35": 0,
        "36-45": 0,
        "46-60": 0,
        "60+": 0,
      };

      ages.forEach((item) => {
        const age = item[field];
        if (age !== null && age !== undefined) {
          if (age <= 5) ageGroups["0-5"]++;
          else if (age <= 10) ageGroups["6-10"]++;
          else if (age <= 14) ageGroups["11-14"]++;
          else if (age <= 17) ageGroups["15-17"]++;
          else if (age <= 25) ageGroups["18-25"]++;
          else if (age <= 35) ageGroups["26-35"]++;
          else if (age <= 45) ageGroups["36-45"]++;
          else if (age <= 60) ageGroups["46-60"]++;
          else ageGroups["60+"]++;
        }
      });

      return Object.entries(ageGroups)
        .filter(([, count]) => count > 0)
        .map(([range, count]) => ({ range, count }));
    };

    const victimAgeGroups = processAgeGroups(casesByVictimAge as Array<{ victimAge?: number | null }>, 'victimAge');

    // Process aggressor data from JSON field
    const aggressorGenderMap = new Map<string, number>();
    const aggressorAges: Array<{ aggressorAge?: number | null }> = [];

    casesWithAggressors.forEach((caseItem: { aggressors: unknown }) => {
      const aggressors = caseItem.aggressors as AggressorData[] | null;
      if (Array.isArray(aggressors)) {
        aggressors.forEach((aggressor) => {
          if (aggressor.gender) {
            aggressorGenderMap.set(
              aggressor.gender,
              (aggressorGenderMap.get(aggressor.gender) || 0) + 1
            );
          }
          if (aggressor.age !== undefined && aggressor.age !== null) {
            aggressorAges.push({ aggressorAge: aggressor.age });
          }
        });
      }
    });

    const casesByAggressorGenderProcessed = Array.from(aggressorGenderMap.entries())
      .map(([gender, count]) => ({ gender, count }));

    const aggressorAgeGroups = processAgeGroups(aggressorAges, 'aggressorAge');

    // Process municipality data
    const municipalityMap = new Map<string, number>();
    casesByMunicipality.forEach((item: { school?: { municipality?: string | null } }) => {
      const municipality = item.school?.municipality;
      if (municipality) {
        municipalityMap.set(municipality, (municipalityMap.get(municipality) || 0) + 1);
      }
    });

    const municipalityData = Array.from(municipalityMap.entries())
      .map(([municipality, count]) => ({ municipality, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 municipalities

    return NextResponse.json({
      totalCases,
      openCases,
      inProgressCases,
      resolvedCases,
      closedCases,
      archivedCases,
      recentCases,
      casesByViolenceType: casesByViolenceType.map((item) => ({
        type: item.violenceType,
        count: item._count.id,
      })),
      casesByPriority: casesByPriority.map((item) => ({
        priority: item.priority,
        count: item._count.id,
      })),
      casesByStatus: casesByStatus.map((item) => ({
        status: item.status,
        count: item._count.id,
      })),
      casesBySchool: casesBySchoolWithNames,
      casesOverTime: casesOverTimeData,
      // New demographic metrics
      casesByVictimGender: casesByVictimGender.map((item) => ({
        gender: item.victimGender,
        count: item._count.id,
      })),
      casesByAggressorGender: casesByAggressorGenderProcessed,
      casesByVictimAgeGroup: victimAgeGroups,
      casesByAggressorAgeGroup: aggressorAgeGroups,
      casesByMunicipality: municipalityData,
    });
  } catch (error) {
    console.error("Error fetching case metrics:", error);
    return NextResponse.json(
      { error: "Error al obtener las métricas" },
      { status: 500 }
    );
  }
}

