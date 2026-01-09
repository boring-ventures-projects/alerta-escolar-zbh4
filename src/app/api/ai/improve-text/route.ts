import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { AI_CONFIG, isAIAvailable } from "@/lib/ai-config";

// Validation schema
const improveTextSchema = z.object({
  text: z.string().min(10, "El texto debe tener al menos 10 caracteres"),
  context: z.string().optional(), // Optional context about what type of text this is
});

/**
 * POST /api/ai/improve-text
 * Improves and clarifies text using AI
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Parse and validate request body
    const body = await request.json();
    const validationResult = improveTextSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: "Datos inválidos",
          details: validationResult.error.issues,
        },
        { status: 400 }
      );
    }

    const {
      text,
      context = "descripción de un incidente de violencia escolar",
    } = validationResult.data;

    // Check if AI is available
    if (!isAIAvailable()) {
      console.error("AI service not available");
      return NextResponse.json(
        { error: "Servicio de mejora de texto no disponible" },
        { status: 503 }
      );
    }

    // Call OpenAI API directly like in ai-classification.ts
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${AI_CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model: AI_CONFIG.model,
        messages: [
          {
            role: "system",
            content: `Eres un asistente especializado en mejorar y clarificar textos en español, específicamente ${context}. Tu tarea es:
1. Corregir errores ortográficos y gramaticales
2. Mejorar la claridad y coherencia del texto
3. Mantener toda la información importante y los hechos
4. Usar un lenguaje formal y profesional apropiado para reportes oficiales
5. Organizar mejor las ideas si es necesario
6. Mantener el texto conciso pero completo
7. NO inventar información nueva, solo mejorar la presentación de la información existente
8. Preservar nombres, fechas, lugares y otros datos específicos mencionados
9. Si el texto menciona múltiples eventos o situaciones, sepáralos claramente
10. Preservar términos de roles específicos como "profesor", "maestro", "director", "estudiante", etc. NO los cambies por términos genéricos como "individuo".

IMPORTANTE: Devuelve SOLO el texto mejorado, sin explicaciones adicionales ni comentarios.`,
          },
          {
            role: "user",
            content: `Por favor mejora el siguiente texto:\n\n${text}`,
          },
        ],
        temperature: 0.3, // Lower temperature for more consistent/conservative improvements
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("OpenAI API error:", error);
      return NextResponse.json(
        { error: "Error al comunicarse con el servicio de IA" },
        { status: 503 }
      );
    }

    const data = await response.json();
    const improvedText = data.choices[0]?.message?.content?.trim();

    if (!improvedText) {
      return NextResponse.json(
        { error: "No se pudo mejorar el texto" },
        { status: 500 }
      );
    }

    // Log the improvement for audit purposes (optional)
    console.log(`Text improved for user ${session.user.id}`);

    return NextResponse.json({
      success: true,
      originalText: text,
      improvedText,
      charactersSaved: text.length - improvedText.length,
    });
  } catch (error) {
    console.error("Error improving text:", error);

    // Handle API errors specifically
    if (error instanceof Error && error.message.includes("API")) {
      return NextResponse.json(
        { error: "Error al comunicarse con el servicio de IA" },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "Error al mejorar el texto" },
      { status: 500 }
    );
  }
}
