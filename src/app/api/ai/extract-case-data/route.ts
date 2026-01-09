import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AI_CONFIG, isAIAvailable, validateAIConfig } from "@/lib/ai-config";

/**
 * Interface for extracted case data from AI
 */
export interface ExtractedCaseData {
  // Incident details
  violenceType?: string;
  location?: string;
  customLocation?: string;
  detectionMethod?: string;

  // Victim information
  victimAge?: number;
  victimGender?: string;
  victimLevel?: string;
  victimGrade?: string;
  victimName?: string;

  // Aggressor information
  aggressors?: {
    type?: string;
    age?: number;
    gender?: string;
    level?: string;
    grade?: string;
    name?: string;
    description?: string;
    isDirectorAggressor?: boolean;
    relationshipToVictim?: string;
  }[];

  // Drug-specific fields
  drugClassification?: string;
  drugType?: string;
  drugsSituation?: string;
  requiresMedicalAttention?: boolean;

  // Classification
  severity?: string;
  priority?: string;
  riskLevel?: string;

  // AI metadata
  confidence: number;
  extractedFields: string[]; // List of fields that were successfully extracted
  reasoning: string;
  warnings?: string[];
}

/**
 * Build the extraction prompt
 */
function buildExtractionPrompt(description: string): string {
  return `Analiza la siguiente descripción de un incidente de violencia escolar y extrae TODA la información relevante para completar el formulario de registro.

**DESCRIPCIÓN DEL INCIDENTE:**
${description}

**INSTRUCCIONES:**
Extrae la siguiente información SI está presente en la descripción. Si un dato no está mencionado, devuelve null para ese campo.

1. **Tipo de violencia** (violenceType):
   - PHYSICAL (golpes, empujones, agresión física)
   - VERBAL (insultos, gritos, ofensas)
   - PSYCHOLOGICAL (amenazas, intimidación, humillación)
   - SEXUAL (tocamientos, acoso sexual)
   - CYBERBULLYING (acoso en redes sociales, mensajes)
   - DISCRIMINATION (racismo, discriminación por género/origen)
   - DRUGS (consumo, tenencia, venta de drogas)
   - PROPERTY_DAMAGE (daño a propiedad)
   - FAMILY_VIOLENCE (violencia intrafamiliar que afecta al estudiante)
   - OTHER

2. **Ubicación** (location):
   - CLASSROOM (aula, salón de clases)
   - HALLWAY (pasillo, corredor)
   - BATHROOM (baño)
   - PLAYGROUND (patio, recreo)
   - CAFETERIA (comedor, cafetería)
   - GYM (gimnasio, cancha)
   - PARKING (estacionamiento)
   - BUS (bus escolar, transporte)
   - ONLINE (redes sociales, virtual)
   - OTHER (especificar en customLocation)

3. **Método de detección** (detectionMethod):
   - VICTIM_REPORT (la víctima contó lo sucedido)
   - DIRECT_OBSERVATION (un docente/personal vio directamente)
   - THIRD_PARTY_REPORT (un testigo/compañero reportó)

4. **Información de la víctima:**
   - victimAge: edad en años (número)
   - victimGender: MALE, FEMALE, OTHER
   - victimLevel: nivel educativo - DEBE ser uno de estos valores EXACTOS:
     * INICIAL
     * PRIMARIA
     * SECUNDARIA
     * EDUCACION_ESPECIAL
     * EDUCACION_DE_ADULTOS
   - victimGrade: grado/curso - DEBE ser uno de estos valores EXACTOS según el nivel:
     * Para INICIAL: PRIMERO_DE_INICIAL, SEGUNDO_DE_INICIAL
     * Para PRIMARIA: PRIMERO_DE_PRIMARIA, SEGUNDO_DE_PRIMARIA, TERCERO_DE_PRIMARIA, CUARTO_DE_PRIMARIA, QUINTO_DE_PRIMARIA, SEXTO_DE_PRIMARIA
     * Para SECUNDARIA: PRIMERO_DE_SECUNDARIA, SEGUNDO_DE_SECUNDARIA, TERCERO_DE_SECUNDARIA, CUARTO_DE_SECUNDARIA, QUINTO_DE_SECUNDARIA, SEXTO_DE_SECUNDARIA
     * Para EDUCACION_ESPECIAL: EDUCACION_ESPECIAL
     * Para EDUCACION_DE_ADULTOS: EDUCACION_DE_ADULTOS
   - victimName: nombre si se menciona (solo extraer si está explícito)


5. **Información del/los agresor/es (aggressors):**
   - Devuelve una lista de objetos, uno por cada agresor identificado.
   - type: STUDENT, TEACHER, DIRECTOR, ADMINISTRATIVE_STAFF, EXTERNAL_PERSON, FAMILY_MEMBER, OTHER
   - age: edad en años (número)
   - gender: MALE, FEMALE, OTHER
   - level: nivel educativo - DEBE ser uno de estos valores EXACTOS:
     * INICIAL
     * PRIMARIA
     * SECUNDARIA
     * EDUCACION_ESPECIAL
     * EDUCACION_DE_ADULTOS
   - grade: grado/curso - DEBE ser uno de estos valores EXACTOS según el nivel:
     * Para INICIAL: PRIMERO_DE_INICIAL, SEGUNDO_DE_INICIAL
     * Para PRIMARIA: PRIMERO_DE_PRIMARIA, SEGUNDO_DE_PRIMARIA, TERCERO_DE_PRIMARIA, CUARTO_DE_PRIMARIA, QUINTO_DE_PRIMARIA, SEXTO_DE_PRIMARIA
     * Para SECUNDARIA: PRIMERO_DE_SECUNDARIA, SEGUNDO_DE_SECUNDARIA, TERCERO_DE_SECUNDARIA, CUARTO_DE_SECUNDARIA, QUINTO_DE_SECUNDARIA, SEXTO_DE_SECUNDARIA
     * Para EDUCACION_ESPECIAL: EDUCACION_ESPECIAL
     * Para EDUCACION_DE_ADULTOS: EDUCACION_DE_ADULTOS
   - name: nombre si se menciona
   - description: descripción física o características
   - relationshipToVictim: relación con la víctima (compañero, profesor, etc.)
   - isDirectorAggressor: true si el agresor es el director/a


6. **Si es caso de DROGAS:**
   - drugClassification: LICIT (alcohol, tabaco) o ILLICIT (marihuana, cocaína, etc.)
   - drugType: TOBACCO, ALCOHOL, MARIJUANA, COCAINE, COCAINE_PASTE, SYNTHETIC_DRUGS, INHALANTS, PRESCRIPTION_ABUSE, OTHER_ILLICIT
   - drugsSituation: PRESENCE, POSSESSION_LICIT, POSSESSION_ILLICIT, CONSUMPTION_SIMPLE, CONSUMPTION_INTOXICATION, HELP_REQUEST, TRAFFICKING_SUSPECTED
   - requiresMedicalAttention: true si hay signos de intoxicación o emergencia

7. **Clasificación del caso:**
   - severity: LIGHT (leve), MEDIUM (medio), SEVERE (grave)
   - priority: LOW, MEDIUM, HIGH, URGENT
   - riskLevel: LOW, MEDIUM, HIGH, CRITICAL

**IMPORTANTE:**
- Solo extrae información que esté EXPLÍCITAMENTE mencionada en la descripción
- Si hay ambigüedad, indica el campo pero con confianza baja
- Incluye en "extractedFields" SOLO los campos que pudiste extraer con certeza
- En "reasoning" explica qué información encontraste y cómo la interpretaste
- En "warnings" incluye cualquier dato ambiguo o que requiera verificación

Responde ÚNICAMENTE con un JSON válido con esta estructura:
{
  "violenceType": "PHYSICAL" | "VERBAL" | ... | null,
  "location": "CLASSROOM" | "HALLWAY" | ... | null,
  "customLocation": "string o null si location no es OTHER",
  "detectionMethod": "VICTIM_REPORT" | "DIRECT_OBSERVATION" | "THIRD_PARTY_REPORT" | null,

  "victimAge": number | null,
  "victimGender": "MALE" | "FEMALE" | "OTHER" | null,
  "victimLevel": "INICIAL" | "PRIMARIA" | "SECUNDARIA" | "EDUCACION_ESPECIAL" | "EDUCACION_DE_ADULTOS" | null,
  "victimGrade": "PRIMERO_DE_PRIMARIA" | "SEGUNDO_DE_PRIMARIA" | ... | null,
  "victimName": "string" | null,

  "aggressors": [
    {
      "type": "STUDENT" | "TEACHER" | ... | null,
      "age": number | null,
      "gender": "MALE" | "FEMALE" | "OTHER" | null,
      "level": "INICIAL" | "PRIMARIA" | "SECUNDARIA" | "EDUCACION_ESPECIAL" | "EDUCACION_DE_ADULTOS" | null,
      "grade": "PRIMERO_DE_PRIMARIA" | "SEGUNDO_DE_PRIMARIA" | ... | null,
      "name": "string" | null,
      "description": "string" | null,
      "relationshipToVictim": "string" | null,
      "isDirectorAggressor": boolean
    }
  ],


  "drugClassification": "LICIT" | "ILLICIT" | null,
  "drugType": "TOBACCO" | ... | null,
  "drugsSituation": "PRESENCE" | ... | null,
  "requiresMedicalAttention": boolean,

  "severity": "LIGHT" | "MEDIUM" | "SEVERE",
  "priority": "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  "riskLevel": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",

  "confidence": 0.0-1.0,
  "extractedFields": ["lista", "de", "campos", "extraídos"],
  "reasoning": "Explicación de la extracción",
  "warnings": ["advertencias si hay"]
}`;
}

/**
 * Get the system prompt for extraction
 */
function getExtractionSystemPrompt(): string {
  return `Eres un asistente especializado en análisis de textos sobre violencia escolar en Bolivia. Tu tarea es extraer información estructurada de descripciones de incidentes para completar formularios de registro.

**REGLAS IMPORTANTES:**
1. Solo extrae información que esté EXPLÍCITAMENTE mencionada
2. No inventes ni asumas datos que no están en el texto
3. Usa null para campos que no puedas determinar
4. Sé conservador: es mejor dejar un campo vacío que inventar información
5. Presta atención a:
   - Edades mencionadas (números)
   - Géneros (él/ella, niño/niña, estudiante/estudianta)
   - Roles (profesor, director, compañero, padre)
   - Lugares (aula, patio, baño)
   - Tipos de agresión (golpe, insulto, amenaza)
   - Sustancias (si se mencionan drogas/alcohol)

**CONTEXTO BOLIVIANO:**
- Niveles educativos: Inicial, Primaria (1ro-6to), Secundaria (1ro-6to)
- Grados van de 1ro a 6to en cada nivel
- "Colegio" = Secundaria, "Escuela" = Primaria generalmente

**IMPORTANTE - MAPEO DE NIVELES Y GRADOS:**
Cuando encuentres referencias a niveles educativos, DEBES convertirlos a estos valores EXACTOS:
- "inicial", "jardín", "kinder" → INICIAL
- "primaria", "escuela" → PRIMARIA  
- "secundaria", "colegio" → SECUNDARIA

Para grados, DEBES convertir a estos valores EXACTOS:
- "1ro de inicial", "primero de inicial" → PRIMERO_DE_INICIAL
- "2do de inicial", "segundo de inicial" → SEGUNDO_DE_INICIAL
- "1ro de primaria", "primero de primaria", "primer grado" → PRIMERO_DE_PRIMARIA
- "2do de primaria", "segundo de primaria" → SEGUNDO_DE_PRIMARIA
- "3ro de primaria", "tercero de primaria", "tercer grado" → TERCERO_DE_PRIMARIA
- "4to de primaria", "cuarto de primaria" → CUARTO_DE_PRIMARIA
- "5to de primaria", "quinto de primaria" → QUINTO_DE_PRIMARIA
- "6to de primaria", "sexto de primaria" → SEXTO_DE_PRIMARIA
- "1ro de secundaria", "primero de secundaria" → PRIMERO_DE_SECUNDARIA
- "2do de secundaria", "segundo de secundaria" → SEGUNDO_DE_SECUNDARIA
- "3ro de secundaria", "tercero de secundaria" → TERCERO_DE_SECUNDARIA
- "4to de secundaria", "cuarto de secundaria" → CUARTO_DE_SECUNDARIA
- "5to de secundaria", "quinto de secundaria" → QUINTO_DE_SECUNDARIA
- "6to de secundaria", "sexto de secundaria" → SEXTO_DE_SECUNDARIA

Responde SIEMPRE en formato JSON válido.`;
}

/**
 * POST /api/ai/extract-case-data
 * Extract case data from description using AI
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
          error: validation.error || "AI extraction not available",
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
    if (body.description.trim().length < 30) {
      return NextResponse.json(
        {
          error:
            "La descripción debe tener al menos 30 caracteres para poder extraer información",
        },
        { status: 400 }
      );
    }

    // Build prompt
    const prompt = buildExtractionPrompt(body.description);

    // Call OpenAI API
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
            content: getExtractionSystemPrompt(),
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3, // Lower temperature for more consistent extraction
        max_tokens: 2000,
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `OpenAI API error: ${error.error?.message || "Unknown error"}`
      );
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error("No response from OpenAI");
    }

    // Parse the JSON response
    let result: ExtractedCaseData;
    try {
      result = JSON.parse(content);
    } catch {
      console.error("Failed to parse AI response:", content);
      throw new Error("Error al procesar la respuesta de la IA");
    }

    // Ensure required fields have defaults
    result.confidence = result.confidence ?? 0.5;
    result.extractedFields = result.extractedFields ?? [];
    result.reasoning = result.reasoning ?? "Extracción completada";
    result.severity = result.severity ?? "MEDIUM";
    result.priority = result.priority ?? "MEDIUM";
    result.riskLevel = result.riskLevel ?? "MEDIUM";

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error in AI extraction endpoint:", error);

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

      return NextResponse.json(
        {
          error: error.message || "Error al extraer datos del caso",
          details:
            process.env.NODE_ENV === "development" ? error.message : undefined,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Error al extraer datos del caso" },
      { status: 500 }
    );
  }
}
