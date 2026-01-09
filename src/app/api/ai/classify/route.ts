import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  classifyCaseSeverity,
  AIClassificationInput,
} from "@/lib/ai-classification";
import { isAIAvailable, validateAIConfig } from "@/lib/ai-config";
import { prisma } from "@/lib/prisma/client";
import {
  determineProtocolRoute,
  initializeRouteSteps,
} from "@/lib/translations";

/**
 * Extract relevant keywords from case description
 */
function extractKeywords(description: string): string[] {
  // Common Spanish stop words to exclude
  const stopWords = new Set([
    "el",
    "la",
    "de",
    "en",
    "y",
    "a",
    "los",
    "del",
    "se",
    "las",
    "por",
    "un",
    "para",
    "con",
    "no",
    "una",
    "su",
    "al",
    "lo",
    "como",
    "más",
    "pero",
    "sus",
    "le",
    "ya",
    "o",
    "este",
    "sí",
    "porque",
    "esta",
    "entre",
    "cuando",
    "muy",
    "sin",
    "sobre",
    "también",
    "me",
    "hasta",
    "hay",
    "donde",
    "quien",
    "desde",
    "todo",
    "nos",
    "durante",
    "todos",
    "uno",
    "les",
    "ni",
    "contra",
    "otros",
    "ese",
    "eso",
    "ante",
    "ellos",
    "e",
    "esto",
    "mí",
    "antes",
    "algunos",
    "qué",
    "unos",
    "yo",
    "otro",
    "otras",
    "otra",
    "él",
    "tanto",
    "esa",
    "estos",
    "mucho",
    "quienes",
    "nada",
    "muchos",
    "cual",
    "poco",
    "ella",
    "estar",
    "estas",
    "algunas",
    "algo",
    "nosotros",
    "mi",
    "mis",
    "tú",
    "te",
    "ti",
    "tu",
    "tus",
    "fue",
    "sido",
    "están",
    "estaba",
    "ha",
    "han",
    "había",
    "era",
    "son",
    "es",
    "ser",
    "tiene",
  ]);

  // Violence-related keywords to prioritize
  const violenceKeywords = [
    "golpe",
    "golpes",
    "golpear",
    "golpeado",
    "golpeada",
    "acoso",
    "acosar",
    "acosado",
    "acosada",
    "bullying",
    "bulling",
    "matoneo",
    "amenaza",
    "amenazas",
    "amenazar",
    "amenazado",
    "insulto",
    "insultos",
    "insultar",
    "insultado",
    "burla",
    "burlas",
    "burlarse",
    "burlado",
    "agresión",
    "agresivo",
    "agresiva",
    "agredir",
    "pelea",
    "peleas",
    "pelear",
    "peleando",
    "violencia",
    "violento",
    "violenta",
    "maltrato",
    "maltratar",
    "maltratado",
    "abuso",
    "abusar",
    "abusado",
    "abusiva",
    "discriminación",
    "discriminar",
    "discriminado",
    "racismo",
    "racista",
    "xenofobia",
    "humillación",
    "humillar",
    "humillado",
    "intimidación",
    "intimidar",
    "intimidado",
    "ciberbullying",
    "ciberacoso",
    "redes sociales",
    "drogas",
    "droga",
    "sustancias",
    "alcohol",
    "sexual",
    "sexuales",
    "tocamiento",
    "tocamientos",
    "arma",
    "armas",
    "cuchillo",
    "navaja",
    "pandilla",
    "pandillas",
    "banda",
  ];

  // Clean and split the description
  const words = description
    .toLowerCase()
    .replace(/[^\w\sáéíóúñ]/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word));

  // Find violence-related keywords
  const foundViolenceKeywords = violenceKeywords.filter(keyword =>
    description.toLowerCase().includes(keyword)
  );

  // Get unique important words (prioritize violence keywords)
  const importantWords = [
    ...new Set([...foundViolenceKeywords, ...words]),
  ].slice(0, 10); // Limit to 10 keywords

  return importantWords;
}

/**
 * POST /api/ai/classify
 * Classify case severity using AI
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Check if AI is available
    if (!isAIAvailable()) {
      const validation = validateAIConfig();
      return NextResponse.json(
        {
          error: validation.error || "AI classification not available",
        },
        { status: 503 }
      );
    }

    // Parse request body
    const body = await request.json();

    // Validate required fields
    if (!body.description) {
      return NextResponse.json(
        { error: "La descripción es requerida" },
        { status: 400 }
      );
    }

    // Validate description length
    if (body.description.trim().length < 20) {
      return NextResponse.json(
        { error: "La descripción debe tener al menos 20 caracteres" },
        { status: 400 }
      );
    }

    // Prepare input for AI classification
    const input: AIClassificationInput = {
      description: body.description,
      violenceType: body.violenceType,
      victimAge: body.victimAge,
      hasPhysicalInjuries: body.hasPhysicalInjuries,
      isRecurring: body.isRecurring,
      additionalContext: body.additionalContext,
    };

    // Call AI classification service
    const result = await classifyCaseSeverity(input);

    // Determine protocol route based on violence types and aggressor type
    const violenceTypes =
      body.violenceTypes || (body.violenceType ? [body.violenceType] : []);
    const aggressorIsStaff = !!(
      result.suggestedAggressorType &&
      ["TEACHER", "DIRECTOR", "ADMINISTRATIVE_STAFF"].includes(
        result.suggestedAggressorType
      )
    );

    const protocolRoute = determineProtocolRoute(
      violenceTypes,
      aggressorIsStaff
    );
    const routeSteps = initializeRouteSteps(protocolRoute);

    // Add route information to result
    const resultWithRoute = {
      ...result,
      protocolRoute,
      routeSteps,
      currentStep: 1,
      routeStartedAt: new Date().toISOString(),
    };

    // Get user's school ID for library resource search
    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { schoolId: true },
    });

    // Search for relevant library resources
    try {
      // Extract keywords from the description and violence type
      const keywords = [
        body.violenceType,
        ...extractKeywords(body.description),
      ].filter(Boolean);

      // Create a case title from violence type and key information
      const caseTitle = body.violenceType
        ? `Caso de ${body.violenceType}${body.victimAge ? ` - Víctima de ${body.victimAge} años` : ""}`
        : "Caso de violencia escolar";

      const resourceResponse = await fetch(
        `${request.nextUrl.origin}/api/ai/search-resources`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: request.headers.get("cookie") || "",
          },
          body: JSON.stringify({
            keywords,
            violenceType: body.violenceType,
            schoolId: profile?.schoolId,
            caseTitle: caseTitle,
            caseDescription: body.description,
          }),
        }
      );

      if (resourceResponse.ok) {
        const contentType = resourceResponse.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const resourceData = await resourceResponse.json();
          resultWithRoute.recommendedResources = resourceData.resources;
        }
      }
    } catch (error) {
      console.error("Error fetching library resources:", error);
      // Continue without resources if search fails
    }

    return NextResponse.json(resultWithRoute);
  } catch (error) {
    console.error("Error in AI classification endpoint:", error);

    // Handle specific OpenAI errors
    if (error instanceof Error) {
      if (error.message.includes("API key")) {
        return NextResponse.json(
          {
            error: "Error de configuración de API. Contacte al administrador.",
          },
          { status: 503 }
        );
      }

      if (error.message.includes("rate limit")) {
        return NextResponse.json(
          {
            error:
              "Límite de solicitudes alcanzado. Intente nuevamente en unos minutos.",
          },
          { status: 429 }
        );
      }

      if (error.message.includes("Failed to parse JSON")) {
        return NextResponse.json(
          {
            error:
              "Error al procesar la respuesta de la IA. Por favor, intente nuevamente. Si el problema persiste, contacte al administrador.",
            details:
              process.env.NODE_ENV === "development"
                ? error.message
                : undefined,
          },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          error: error.message || "Error al clasificar el caso",
          details:
            process.env.NODE_ENV === "development" ? error.message : undefined,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Error al clasificar el caso" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/ai/classify
 * Check if AI classification is available
 */
export async function GET() {
  try {
    const available = isAIAvailable();
    const validation = validateAIConfig();

    return NextResponse.json({
      available,
      message: available
        ? "AI classification is available"
        : validation.error || "AI classification not available",
    });
  } catch (error) {
    console.error("Error checking AI availability:", error);
    return NextResponse.json(
      { error: "Error al verificar disponibilidad de IA" },
      { status: 500 }
    );
  }
}
