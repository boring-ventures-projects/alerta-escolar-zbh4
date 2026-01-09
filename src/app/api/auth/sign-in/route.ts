import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { signInSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma/client";
import { ZodError } from "zod";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validatedData = signInSchema.parse(body);

    // Create Supabase client for API route
    const supabase = await createClient();

    // Sign in user
    const { data, error } = await supabase.auth.signInWithPassword({
      email: validatedData.email,
      password: validatedData.password,
    });

    if (error) {
      // Handle specific Supabase auth errors
      const errorMessage = error.message.toLowerCase();
      
      if (
        errorMessage.includes("invalid login credentials") ||
        errorMessage.includes("invalid email or password") ||
        errorMessage.includes("email not confirmed")
      ) {
        return NextResponse.json(
          {
            error: "Email o contraseña incorrectos",
          },
          { status: 401 }
        );
      }

      // Log unexpected errors for debugging
      console.error("Supabase auth error:", error);
      
      return NextResponse.json(
        {
          error: "Error al iniciar sesión. Por favor, intenta nuevamente.",
        },
        { status: 500 }
      );
    }

    if (!data.user || !data.session) {
      return NextResponse.json(
        {
          error: "No se pudo crear la sesión. Por favor, intenta nuevamente.",
        },
        { status: 500 }
      );
    }

    // Get user profile
    const profile = await prisma.profile.findUnique({
      where: {
        authUserId: data.user.id,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        forcePasswordChange: true,
      },
    });

    if (!profile) {
      return NextResponse.json(
        {
          error: "Perfil de usuario no encontrado",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Inicio de sesión exitoso",
        user: {
          id: data.user.id,
          email: data.user.email,
          name: profile.name,
          role: profile.role,
        },
        requiresPasswordChange: profile.forcePasswordChange,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Sign in error:", error);

    // Handle validation errors
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Datos de inicio de sesión inválidos",
        },
        { status: 400 }
      );
    }

    // Handle unexpected errors
    return NextResponse.json(
      {
        error: "Error al iniciar sesión. Por favor, intenta nuevamente.",
      },
      { status: 500 }
    );
  }
}

