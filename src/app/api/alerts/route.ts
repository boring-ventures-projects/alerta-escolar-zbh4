import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { AlertType, AlertSeverity, AlertStatus, Prisma } from "@prisma/client";
import { logCreate } from "@/lib/audit";

// Validation schema for alert creation
const createAlertSchema = z.object({
  alertType: z.nativeEnum(AlertType),
  rule: z.string().min(1, "La regla es requerida"),
  severity: z.nativeEnum(AlertSeverity).default("MEDIUM"),
  title: z.string().min(1, "El título es requerido"),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres"),
  caseId: z.string().uuid().optional(),
  assignedTo: z.string().uuid().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

/**
 * GET /api/alerts
 * Get all alerts (with filters)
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

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const alertType = searchParams.get("alertType") as AlertType | null;
    const statusParam = searchParams.get("status");
    const severity = searchParams.get("severity") as AlertSeverity | null;
    const caseId = searchParams.get("caseId");
    const assignedTo = searchParams.get("assignedTo");
    const schoolId = searchParams.get("schoolId");

    // Build where clause
    let where: Prisma.AlertWhereInput = {};

    if (alertType) {
      where.alertType = alertType;
    }

    // Handle status filter - "active" is a special case that maps to active statuses
    if (statusParam) {
      if (statusParam === "active") {
        // Show only active alerts (not resolved, dismissed, or escalated)
        where.status = {
          in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
        };
      } else {
        // Validate it's a valid AlertStatus enum value
        const validStatuses: AlertStatus[] = ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS", "RESOLVED", "ESCALATED", "DISMISSED"];
        if (validStatuses.includes(statusParam as AlertStatus)) {
          where.status = statusParam as AlertStatus;
        }
        // If invalid, ignore the filter
      }
    } else {
      // Default: only show active alerts
      where.status = {
        in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
      };
    }

    if (severity) {
      where.severity = severity;
    }

    if (caseId) {
      where.caseId = caseId;
    }

    if (assignedTo) {
      where.assignedTo = assignedTo;
    }

    // Apply role-based filtering
    if (profile.role === "DIRECTOR" || profile.role === "PSICOLOGO_CAP") {
      // Can only see alerts from their school
      if (profile.schoolId) {
        where.OR = [
          {
            case: {
              schoolId: profile.schoolId,
              // If alternate role is activated, only show to the assigned alternate user
              OR: [
                { alternateRoleActivated: false },
                {
                  AND: [
                    { alternateRoleActivated: true },
                    { alternateRoleUserId: profile.id },
                  ],
                },
              ],
            },
          },
          {
            assignedTo: profile.id,
          },
        ];
      } else {
        where.assignedTo = profile.id;
      }
    } else if (profile.role === "PROFESOR") {
      // Can only see alerts assigned to them OR alerts from cases they created
      // But NOT if alternate role is activated (unless they are the alternate)
      where.OR = [
        {
          assignedTo: profile.id,
        },
        {
          case: {
            createdBy: profile.id,
            OR: [
              { alternateRoleActivated: false },
              {
                AND: [
                  { alternateRoleActivated: true },
                  { alternateRoleUserId: profile.id },
                ],
              },
            ],
          },
        },
      ];
    } else if (profile.role === "DDE_ANALYST" || profile.role === "DDE_SUPERVISOR") {
      // Can see all alerts, optionally filtered by school
      if (schoolId) {
        // Filter by school: alerts related to cases from that school
        // or alerts assigned to users from that school
        // Combine with existing filters using AND
        const schoolFilter: Prisma.AlertWhereInput = {
          OR: [
            {
              case: {
                schoolId,
              },
            },
            {
              AND: [
                { caseId: null },
                {
                  assignee: {
                    schoolId,
                  },
                },
              ],
            },
          ],
        };
        
        // Combine existing filters with school filter using AND
        const existingFilters = { ...where };
        where = {
          AND: [
            existingFilters,
            schoolFilter,
          ],
        };
      }
      // If no schoolId filter, they can see all alerts (no additional filtering needed)
    } else if (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN") {
      // Admins can see all alerts (no additional filtering needed)
    } else {
      // For other roles not explicitly handled, deny access
      return NextResponse.json(
        { error: "No tienes permisos para ver alertas" },
        { status: 403 }
      );
    }

    const alerts = await prisma.alert.findMany({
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
        assignee: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: [{ severity: "desc" }, { triggeredAt: "desc" }],
      take: 100, // Limit to prevent performance issues
    });

    return NextResponse.json({ alerts });
  } catch (error) {
    console.error("Error fetching alerts:", error);
    return NextResponse.json(
      { error: "Error al obtener las alertas" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/alerts
 * Create a new alert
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

    // Only authorized roles can create alerts manually
    if (
      !["DIRECTOR", "PSICOLOGO_CAP", "ADMIN", "SUPER_ADMIN", "DDE_SUPERVISOR"].includes(
        profile.role
      )
    ) {
      return NextResponse.json(
        { error: "No tiene permisos para crear alertas" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validationResult = createAlertSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    // If caseId is provided, verify access
    if (data.caseId) {
      const caseData = await prisma.case.findUnique({
        where: { id: data.caseId },
        select: { schoolId: true },
      });

      if (!caseData) {
        return NextResponse.json(
          { error: "Caso no encontrado" },
          { status: 404 }
        );
      }

      if (
        profile.role !== "SUPER_ADMIN" &&
        profile.role !== "DDE_SUPERVISOR" &&
        caseData.schoolId !== profile.schoolId
      ) {
        return NextResponse.json(
          { error: "No tiene acceso a este caso" },
          { status: 403 }
        );
      }
    }

    // Create alert
    const alert = await prisma.alert.create({
      data: {
        alertType: data.alertType,
        rule: data.rule,
        severity: data.severity,
        title: data.title,
        description: data.description,
        status: "OPEN",
        caseId: data.caseId,
        assignedTo: data.assignedTo,
        metadata: data.metadata as Prisma.InputJsonValue,
      },
      include: {
        case: {
          select: {
            caseNumber: true,
          },
        },
      },
    });

    // Audit log
    await logCreate(
      "Alert",
      alert.id,
      data.title,
      profile.id,
      {
        alertType: data.alertType,
        severity: data.severity,
        caseId: data.caseId,
      }
    );

    return NextResponse.json(
      {
        message: "Alerta creada exitosamente",
        alert,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating alert:", error);
    return NextResponse.json(
      { error: "Error al crear la alerta" },
      { status: 500 }
    );
  }
}
