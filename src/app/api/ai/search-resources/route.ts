import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma/client';
import { AI_CONFIG, isAIAvailable } from '@/lib/ai-config';

interface ResourceSearchRequest {
  keywords: string[];
  violenceType?: string;
  schoolId?: string;
  caseTitle?: string;
  caseDescription?: string;
}

/**
 * Search for relevant library resources using AI
 */
async function searchLibraryResourcesWithAI(
  keywords: string[],
  violenceType?: string,
  schoolId?: string,
  caseTitle?: string,
  caseDescription?: string
) {
  // Get library items
  const whereClause: Record<string, unknown> = {
    isApproved: true,
  };

  // If schoolId provided, get school-specific (PRIVATE) and public resources
  if (schoolId) {
    whereClause.OR = [
      { visibility: 'PUBLIC' },
      {
        AND: [
          { visibility: 'PRIVATE' },
          { schoolId: schoolId }
        ]
      }
    ];
  } else {
    // Only public resources
    whereClause.visibility = 'PUBLIC';
  }

  const libraryItems = await prisma.libraryItem.findMany({
    where: whereClause,
    select: {
      id: true,
      title: true,
      description: true,
      fileUrl: true,
    },
    take: 50, // Limit to avoid processing too many items
  });

  if (libraryItems.length === 0) {
    return [];
  }

  // Use AI to determine relevance
  if (!isAIAvailable()) {
    // Fallback: simple keyword matching
    return libraryItems
      .filter(item => {
        const searchText = `${item.title} ${item.description || ''}`.toLowerCase();
        return keywords.some(keyword => searchText.includes(keyword.toLowerCase()));
      })
      .slice(0, 5)
      .map(item => ({
        id: item.id,
        title: item.title,
        description: item.description || '',
        fileUrl: item.fileUrl,
        relevanceReason: 'Contiene palabras clave relevantes al caso',
      }));
  }

  try {
    // Build prompt for AI
    const caseContext = [
      caseTitle ? `Título/Resumen del caso: ${caseTitle}` : '',
      caseDescription ? `Descripción completa del caso: ${caseDescription}` : '',
      `Palabras clave extraídas: ${keywords.join(', ')}`,
      violenceType ? `Tipo de violencia: ${violenceType}` : '',
    ].filter(Boolean).join('\n');

    const prompt = `Analiza estos recursos de biblioteca y determina cuáles son más relevantes para un caso con estas características:

INFORMACIÓN DEL CASO:
${caseContext}

RECURSOS DISPONIBLES EN LA BIBLIOTECA:
${libraryItems.map((item, index) => `
${index + 1}. Título del recurso: ${item.title}
   Descripción del recurso: ${item.description || 'Sin descripción'}
`).join('')}

INSTRUCCIONES:
- Analiza el título y descripción de cada recurso de la biblioteca
- Compara con el título y descripción del caso
- Selecciona los 3-5 recursos más relevantes que podrían ayudar al usuario a saber qué hacer en este caso
- Para cada recurso seleccionado, explica brevemente por qué es relevante basándote en el título y descripción del recurso y cómo se relaciona con el caso

Responde en formato JSON:
{
  "resources": [
    {
      "index": 1,
      "relevanceReason": "Explicación breve de por qué este recurso es relevante"
    }
  ]
}`;

    // Call OpenAI API
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${AI_CONFIG.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo', // Use faster model for resource search
        messages: [
          {
            role: "system",
            content: "Eres un asistente que ayuda a encontrar recursos educativos relevantes para casos de violencia escolar. Debes identificar los recursos más útiles basándote en el contenido y contexto del caso.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 500,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      throw new Error('AI search failed');
    }

    const data = await response.json();
    const result = JSON.parse(data.choices[0]?.message?.content || '{}');

    // Map the selected resources
    const recommendedResources = (result.resources || [])
      .filter((r: { index: number }) => r.index && r.index <= libraryItems.length)
      .map((r: { index: number; relevanceReason?: string }) => {
        const item = libraryItems[r.index - 1];
        return {
          id: item.id,
          title: item.title,
          description: item.description || '',
          fileUrl: item.fileUrl,
          relevanceReason: r.relevanceReason || 'Recurso relevante para el caso',
        };
      });

    return recommendedResources;

  } catch (error) {
    console.error('Error in AI resource search:', error);
    // Fallback to simple search
    return libraryItems
      .filter(item => {
        const searchText = `${item.title} ${item.description || ''}`.toLowerCase();
        return keywords.some(keyword => searchText.includes(keyword.toLowerCase()));
      })
      .slice(0, 5)
      .map(item => ({
        id: item.id,
        title: item.title,
        description: item.description || '',
        fileUrl: item.fileUrl,
        relevanceReason: 'Contiene palabras clave relevantes al caso',
      }));
  }
}

/**
 * POST /api/ai/search-resources
 * Search for relevant library resources based on case details
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'No autenticado' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { keywords, violenceType, schoolId, caseTitle, caseDescription }: ResourceSearchRequest = body;

    if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
      return NextResponse.json(
        { error: 'Keywords are required' },
        { status: 400 }
      );
    }

    // Get user's school if not provided
    let effectiveSchoolId = schoolId;
    if (!effectiveSchoolId) {
      const profile = await prisma.profile.findUnique({
        where: { authUserId: session.user.id },
        select: { schoolId: true },
      });
      effectiveSchoolId = profile?.schoolId || undefined;
    }

    const resources = await searchLibraryResourcesWithAI(
      keywords,
      violenceType,
      effectiveSchoolId,
      caseTitle,
      caseDescription
    );

    return NextResponse.json({
      success: true,
      resources,
    });

  } catch (error) {
    console.error('Error searching library resources:', error);
    return NextResponse.json(
      { error: 'Error al buscar recursos' },
      { status: 500 }
    );
  }
}