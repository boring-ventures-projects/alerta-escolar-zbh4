import { NextRequest, NextResponse } from "next/server";
import { requireAuthAndAdminOrDirector, extractAuthData } from "@/lib/api/permissions";
import { prisma } from "@/lib/prisma/client";
import { createUserSchema } from "@/lib/validations";
import { signUp } from "@/lib/auth";
import crypto from "crypto";
import { Prisma, Role } from "@prisma/client";

// GET - Get all users (Admin, Super Admin, and Directors - Directors only see their school users)
export async function GET(request: NextRequest) {
  try {
    const authResult = await requireAuthAndAdminOrDirector();

    if (!authResult.success) {
      return authResult.response;
    }

    const { profile } = extractAuthData(authResult);

    // Get search params
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    const role = searchParams.get("role") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    // Build where clause
    const where: Prisma.ProfileWhereInput = {
      isDeleted: false, // Only show non-deleted users
    };

    // Directors can only see users from their own school
    if (profile.role === "DIRECTOR" && profile.schoolId) {
      where.schoolId = profile.schoolId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    if (role) {
      where.role = role as Role;
    }

    // Filter by school if provided (only for admins)
    const schoolId = searchParams.get("schoolId");
    if (schoolId && (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN")) {
      where.schoolId = schoolId;
    }

    // Get total count
    const total = await prisma.profile.count({ where });

    // Get users with school relation
    const users = await prisma.profile.findMany({
      where,
      take: limit,
      skip: (page - 1) * limit,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        school: {
          select: {
            id: true,
            name: true,
            code: true,
            type: true,
            isDeleted: true,
          },
        },
      },
    });

    // Clean up the data structure and filter out deleted schools
    const cleanedUsers = users.map((user) => ({
      id: user.id,
      authUserId: user.authUserId,
      email: user.email,
      name: user.name,
      phone: user.phone,
      department: user.department,
      pfpUrl: user.pfpUrl,
      biography: user.biography,
      role: user.role,
      forcePasswordChange: user.forcePasswordChange,
      schoolId: user.schoolId,
      school: user.school && !user.school.isDeleted ? {
        id: user.school.id,
        name: user.school.name,
        code: user.school.code,
        type: user.school.type,
      } : null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }));

    return NextResponse.json(
      {
        success: true,
        users: cleanedUsers,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Get users error:", error);

    return NextResponse.json(
      {
        error: "Error al obtener los usuarios",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

// POST - Create a new user (Admin, Super Admin, and Directors can create users)
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuthAndAdminOrDirector();

    if (!authResult.success) {
      return authResult.response;
    }

    const { profile: currentProfile } = extractAuthData(authResult);

    const body = await request.json();

    // Validate request body
    const validatedData = createUserSchema.parse(body);

    // Check if user can create this role
    const targetRole = validatedData.role;

    // Super Admin can create any role
    if (currentProfile.role === "SUPER_ADMIN") {
      // Can create any role
    } else if (currentProfile.role === "ADMIN") {
      // Admin can create DIRECTOR, PROFESOR, and USER roles
      if (!["DIRECTOR", "PROFESOR", "USER"].includes(targetRole)) {
        return NextResponse.json(
          {
            error: "Solo puedes crear usuarios con rol DIRECTOR, PROFESOR o USER",
          },
          { status: 403 }
        );
      }
    } else if (currentProfile.role === "DIRECTOR") {
      // Director can only create PROFESOR role
      if (targetRole !== "PROFESOR") {
        return NextResponse.json(
          {
            error: "Solo puedes crear usuarios con rol PROFESOR",
          },
          { status: 403 }
        );
      }

      // Director must assign to their own school
      if (validatedData.schoolId !== currentProfile.schoolId) {
        return NextResponse.json(
          {
            error: "Solo puedes crear profesores en tu colegio",
          },
          { status: 403 }
        );
      }
    } else {
      return NextResponse.json(
        {
          error: "No tienes permiso para crear usuarios",
        },
        { status: 403 }
      );
    }

    // Validate school assignment for DIRECTOR and PROFESOR roles
    if (["DIRECTOR", "PROFESOR"].includes(targetRole) && !validatedData.schoolId) {
      return NextResponse.json(
        {
          error: "Debes asignar un colegio para los roles de Director y Profesor",
        },
        { status: 400 }
      );
    }

    // Generate random password
    const randomPassword = crypto.randomBytes(16).toString("hex");

    // Create user in Supabase Auth
    const authData = await signUp({
      email: validatedData.email,
      password: randomPassword,
      name: validatedData.name,
      phone: validatedData.phone,
      department: validatedData.department,
    });

    if (!authData?.user) {
      return NextResponse.json(
        {
          error: "Error al crear el usuario en Supabase",
        },
        { status: 500 }
      );
    }

    // Get created profile
    const profile = await prisma.profile.findUnique({
      where: {
        authUserId: authData.user.id,
      },
    });

    if (!profile) {
      return NextResponse.json(
        {
          error: "Error al obtener el perfil del usuario creado",
        },
        { status: 500 }
      );
    }

    // Update profile with role, schoolId, and forcePasswordChange if needed
    const updatedProfile = await prisma.profile.update({
      where: {
        authUserId: authData.user.id,
      },
      data: {
        role: targetRole,
        forcePasswordChange: validatedData.forcePasswordChange || false,
        schoolId: validatedData.schoolId || null,
      },
      select: {
        id: true,
        authUserId: true,
        email: true,
        name: true,
        phone: true,
        department: true,
        pfpUrl: true,
        biography: true,
        role: true,
        forcePasswordChange: true,
        schoolId: true,
        school: {
          select: {
            id: true,
            name: true,
            code: true,
            type: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Usuario creado exitosamente",
        user: updatedProfile,
        temporaryPassword: randomPassword, // Return for admin to share
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create user error:", error);

    if (error instanceof Error) {
      return NextResponse.json(
        {
          error: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Error al crear el usuario",
      },
      { status: 500 }
    );
  }
}
