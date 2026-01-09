/**
 * AI Classification Service
 * Uses OpenAI to classify case severity and suggest preventive actions
 */

import { CaseSeverity, ViolenceType } from "@prisma/client";
import { AI_CONFIG, isAIAvailable } from "./ai-config";
import { VIOLENCE_TYPE_GROUPS, translateViolenceType as getViolenceTypeLabel, translateViolenceCategory } from "./translations";

export interface LibraryResourceRecommendation {
  id: string;
  title: string;
  description: string;
  fileUrl: string;
  relevanceReason: string; // Why this resource is relevant
}

export interface AIClassificationResult {
  suggestedSeverity: CaseSeverity;
  suggestedPriority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  suggestedRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  suggestedLegalClassification?: "FALTA" | "INFRACCION" | "DELITO";
  suggestedViolenceType?: ViolenceType;
  suggestedViolenceTypes?: ViolenceType[];
  confidence: number; // 0-1
  reasoning: string;
  preventiveActions: string[];
  legalAdvice: string[]; // Legal advice based on Bolivian law
  protocolSteps: string[]; // Specific protocol steps to follow
  warnings?: string[];
  recommendedReferrals?: string[]; // DNA, SLIM, SALUD, FELCN, etc.
  recommendedResources?: LibraryResourceRecommendation[]; // Library resources that can help

  // Drugs-specific classifications (when violenceType = DRUGS)
  suggestedDrugClassification?: "LICIT" | "ILLICIT" | null;
  suggestedDrugType?:
    | "TOBACCO"
    | "ALCOHOL"
    | "MARIJUANA"
    | "COCAINE"
    | "COCAINE_PASTE"
    | "SYNTHETIC_DRUGS"
    | "INHALANTS"
    | "PRESCRIPTION_ABUSE"
    | "OTHER_ILLICIT"
    | null;
  suggestedDrugsSituation?:
    | "PRESENCE"
    | "POSSESSION_LICIT"
    | "POSSESSION_ILLICIT"
    | "CONSUMPTION_SIMPLE"
    | "CONSUMPTION_INTOXICATION"
    | "HELP_REQUEST"
    | "TRAFFICKING_SUSPECTED"
    | null;
  requiresMedicalAttention?: boolean;

  // Detection method
  suggestedDetectionMethod?:
    | "VICTIM_REPORT"
    | "DIRECT_OBSERVATION"
    | "THIRD_PARTY_REPORT"
    | null;

  // Aggressor type
  suggestedAggressorType?:
    | "STUDENT"
    | "TEACHER"
    | "DIRECTOR"
    | "ADMINISTRATIVE_STAFF"
    | "EXTERNAL_PERSON"
    | "FAMILY_MEMBER"
    | "OTHER"
    | null;
}

export interface AIClassificationInput {
  description: string;
  violenceType?: string;
  victimAge?: number;
  hasPhysicalInjuries?: boolean;
  isRecurring?: boolean;
  additionalContext?: string;
}

// Drug classification types
type DrugClassificationType = "LICIT" | "ILLICIT" | null;
type DrugTypeValue =
  | "TOBACCO"
  | "ALCOHOL"
  | "MARIJUANA"
  | "COCAINE"
  | "COCAINE_PASTE"
  | "SYNTHETIC_DRUGS"
  | "INHALANTS"
  | "PRESCRIPTION_ABUSE"
  | "OTHER_ILLICIT"
  | null;
type DrugsSituationType =
  | "PRESENCE"
  | "POSSESSION_LICIT"
  | "POSSESSION_ILLICIT"
  | "CONSUMPTION_SIMPLE"
  | "CONSUMPTION_INTOXICATION"
  | "HELP_REQUEST"
  | "TRAFFICKING_SUSPECTED"
  | null;
type DetectionMethodType =
  | "VICTIM_REPORT"
  | "DIRECT_OBSERVATION"
  | "THIRD_PARTY_REPORT"
  | null;
type AggressorTypeValue =
  | "STUDENT"
  | "TEACHER"
  | "DIRECTOR"
  | "ADMINISTRATIVE_STAFF"
  | "EXTERNAL_PERSON"
  | "FAMILY_MEMBER"
  | "OTHER"
  | null;

/**
 * JSON Schema for OpenAI Structured Outputs
 * This forces the AI to return exactly the fields we need in the correct format
 */
function getResponseSchema() {
  // Get all valid violence types from the system
  const validViolenceTypes = VIOLENCE_TYPE_GROUPS.flatMap(g => g.types);

  return {
    type: "json_schema",
    json_schema: {
      name: "case_classification",
      strict: true,
      schema: {
        type: "object",
        properties: {
          severity: {
            type: "string",
            enum: ["LIGHT", "MEDIUM", "SEVERE"],
            description: "Gravedad del caso"
          },
          priority: {
            type: "string",
            enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
            description: "Prioridad de atención. URGENT para suicidio, abuso sexual, trata. HIGH para violencia física con lesiones."
          },
          riskLevel: {
            type: "string",
            enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
            description: "Nivel de riesgo. CRITICAL para casos que amenazan la vida."
          },
          legalClassification: {
            type: "string",
            enum: ["FALTA", "INFRACCION", "DELITO"],
            description: "Clasificación legal según normativa boliviana"
          },
          violenceTypes: {
            type: "array",
            items: {
              type: "string",
              enum: validViolenceTypes
            },
            description: "Tipos de violencia detectados. OBLIGATORIO incluir al menos uno."
          },
          confidence: {
            type: "number",
            description: "Nivel de confianza de la clasificación (0 a 1)"
          },
          reasoning: {
            type: "string",
            description: "Explicación del razonamiento basado en la normativa boliviana"
          },
          legalAdvice: {
            type: "array",
            items: { type: "string" },
            description: "Consejos legales específicos con referencias a leyes bolivianas"
          },
          protocolSteps: {
            type: "array",
            items: { type: "string" },
            description: "Pasos del protocolo a seguir con plazos específicos"
          },
          preventiveActions: {
            type: "array",
            items: { type: "string" },
            description: "Acciones preventivas recomendadas"
          },
          warnings: {
            type: "array",
            items: { type: "string" },
            description: "Advertencias legales o sobre plazos obligatorios"
          },
          recommendedReferrals: {
            type: "array",
            items: { type: "string" },
            description: "Instituciones de derivación recomendadas (DNA, SLIM, FELCC, etc.)"
          },
          drugClassification: {
            type: ["string", "null"],
            enum: ["LICIT", "ILLICIT", null],
            description: "Solo para casos de drogas: LICIT (alcohol/tabaco) o ILLICIT"
          },
          drugType: {
            type: ["string", "null"],
            enum: ["TOBACCO", "ALCOHOL", "MARIJUANA", "COCAINE", "COCAINE_PASTE", "SYNTHETIC_DRUGS", "INHALANTS", "PRESCRIPTION_ABUSE", "OTHER_ILLICIT", null],
            description: "Tipo específico de droga detectada"
          },
          drugsSituation: {
            type: ["string", "null"],
            enum: ["PRESENCE", "POSSESSION_LICIT", "POSSESSION_ILLICIT", "CONSUMPTION_SIMPLE", "CONSUMPTION_INTOXICATION", "HELP_REQUEST", "TRAFFICKING_SUSPECTED", null],
            description: "Situación específica del caso de drogas"
          },
          requiresMedicalAttention: {
            type: ["boolean", "null"],
            description: "Si requiere atención médica (intoxicación, lesiones graves)"
          },
          detectionMethod: {
            type: ["string", "null"],
            enum: ["VICTIM_REPORT", "DIRECT_OBSERVATION", "THIRD_PARTY_REPORT", null],
            description: "Cómo se detectó el caso"
          },
          aggressorType: {
            type: ["string", "null"],
            enum: ["STUDENT", "TEACHER", "DIRECTOR", "ADMINISTRATIVE_STAFF", "EXTERNAL_PERSON", "FAMILY_MEMBER", "OTHER", null],
            description: "Tipo de agresor identificado"
          }
        },
        required: [
          "severity",
          "priority",
          "riskLevel",
          "legalClassification",
          "violenceTypes",
          "confidence",
          "reasoning",
          "legalAdvice",
          "protocolSteps",
          "preventiveActions",
          "warnings",
          "recommendedReferrals",
          "drugClassification",
          "drugType",
          "drugsSituation",
          "requiresMedicalAttention",
          "detectionMethod",
          "aggressorType"
        ],
        additionalProperties: false
      }
    }
  };
}

// Internal parsed response from OpenAI
interface ParsedAIResponse {
  severity?: string;
  priority?: string;
  riskLevel?: string;
  legalClassification?: string;
  violenceType?: string;
  violenceTypes?: string[];
  confidence?: number;
  reasoning?: string;
  preventiveActions?: string[];
  legalAdvice?: string[];
  protocolSteps?: string[];
  warnings?: string[];
  recommendedReferrals?: string[];
  drugClassification?: DrugClassificationType;
  drugType?: DrugTypeValue;
  drugsSituation?: DrugsSituationType;
  requiresMedicalAttention?: boolean;
  detectionMethod?: DetectionMethodType;
  aggressorType?: AggressorTypeValue;
}

/**
 * Classify case severity using AI
 */
export async function classifyCaseSeverity(
  input: AIClassificationInput
): Promise<AIClassificationResult> {
  // Check if AI is available
  if (!isAIAvailable()) {
    throw new Error(
      "AI classification is not available. Check OpenAI API key configuration."
    );
  }

  try {
    // Prepare the prompt for OpenAI
    const prompt = buildClassificationPrompt(input);

    // Call OpenAI API with Structured Outputs
    // This forces the model to return exactly the fields we need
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
            content: getSystemPrompt(),
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: AI_CONFIG.temperature,
        max_tokens: AI_CONFIG.maxTokens,
        response_format: getResponseSchema(),
      }),
    });

    if (!response.ok) {
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const error = await response.json();
        throw new Error(
          `OpenAI API error: ${error.error?.message || "Unknown error"}`
        );
      } else {
        throw new Error(
          `OpenAI API error: ${response.status} ${response.statusText}`
        );
      }
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    const finishReason = data.choices[0]?.finish_reason;

    if (!content) {
      throw new Error("No response from OpenAI");
    }

    // Check if response was truncated
    const isTruncated = finishReason === "length";
    if (isTruncated) {
      console.warn(
        "OpenAI response was truncated due to token limit. Attempting to parse partial JSON."
      );
    }

    // Parse the JSON response with robust error handling
    const result = parseJSONResponse(content, isTruncated);

    // Validate violence types and ensure proper combinations
    let validatedViolenceTypes: ViolenceType[] = [];

    console.log("=== AI Violence Type Processing ===");
    console.log("Raw violenceTypes from AI:", result.violenceTypes);
    console.log("Raw violenceType from AI:", result.violenceType);

    if (Array.isArray(result.violenceTypes)) {
      validatedViolenceTypes = result.violenceTypes
        .map((t: string) => {
          const validated = validateViolenceType(t);
          console.log(`  Validating "${t}" -> "${validated}"`);
          return validated;
        })
        .filter((t): t is ViolenceType => t !== undefined);
    } else if (result.violenceType) {
      const validated = validateViolenceType(result.violenceType);
      console.log(`  Validating single "${result.violenceType}" -> "${validated}"`);
      if (validated) {
        validatedViolenceTypes = [validated];
      }
    }

    console.log("After validation:", validatedViolenceTypes);

    // Post-process: Ensure school violence cases have both relationship AND action types
    validatedViolenceTypes = ensureProperViolenceTypeCombinations(
      validatedViolenceTypes,
      result.aggressorType
    );

    console.log("After ensureProperViolenceTypeCombinations:", validatedViolenceTypes);

    // FALLBACK: If AI didn't return violence types, infer from aggressor type
    if (validatedViolenceTypes.length === 0) {
      console.log("⚠️ FALLBACK: No violence types from AI, defaulting to PEER_VIOLENCE + PSYCHOLOGICAL");
      validatedViolenceTypes = ["PEER_VIOLENCE", "PSYCHOLOGICAL"];
    }

    console.log("Final violence types:", validatedViolenceTypes);
    console.log("=================================");

    // === POST-PROCESSING: SAFETY CHECK FOR CRITICAL CASES ===
    // This is a minimal safety net for life-threatening cases where misclassification could be dangerous
    // The AI SHOULD classify these correctly, but we verify critical violence types have appropriate priority

    const criticalTypes: ViolenceType[] = ["SUICIDE", "CUTTING", "SELF_HARM_OTHER", "RAPE", "SEXUAL_ABUSE", "TRAFFICKING"];
    const hasCriticalType = validatedViolenceTypes.some(t => criticalTypes.includes(t));

    let finalPriority = validatePriority(result.priority);
    let finalRiskLevel = validateRiskLevel(result.riskLevel);
    let finalSeverity = validateSeverity(result.severity);

    // Safety override: If AI detected critical violence types but didn't set URGENT priority, correct it
    if (hasCriticalType && finalPriority !== "URGENT") {
      console.log("⚠️ SAFETY CHECK: Critical violence type detected but priority was not URGENT - Elevating");
      finalPriority = "URGENT";
      finalRiskLevel = "CRITICAL";
      finalSeverity = "SEVERE";
    }

    // Additional check: If victim has physical injuries AND it's recurring, consider elevating priority
    if (input.hasPhysicalInjuries && input.isRecurring && finalPriority === "MEDIUM") {
      console.log("⚠️ Recurring case with injuries - Elevating to HIGH priority");
      finalPriority = "HIGH";
    }

    // Validate and format the result
    return {
      suggestedSeverity: finalSeverity,
      suggestedPriority: finalPriority,
      suggestedRiskLevel: finalRiskLevel,
      suggestedLegalClassification: validateLegalClassification(
        result.legalClassification
      ),
      suggestedViolenceType: validatedViolenceTypes.length > 0
        ? validatedViolenceTypes[0]
        : undefined,
      suggestedViolenceTypes: validatedViolenceTypes.length > 0
        ? validatedViolenceTypes
        : undefined,
      confidence: Math.min(Math.max(result.confidence || 0.5, 0), 1),
      reasoning: result.reasoning || "No se proporcionó razonamiento",
      preventiveActions: Array.isArray(result.preventiveActions)
        ? result.preventiveActions
        : [],
      legalAdvice: Array.isArray(result.legalAdvice) ? result.legalAdvice : [],
      protocolSteps: Array.isArray(result.protocolSteps)
        ? result.protocolSteps
        : [],
      warnings: Array.isArray(result.warnings) ? result.warnings : undefined,
      recommendedReferrals: Array.isArray(result.recommendedReferrals)
        ? result.recommendedReferrals
        : undefined,

      // Drugs-specific fields
      suggestedDrugClassification: result.drugClassification || undefined,
      suggestedDrugType: result.drugType || undefined,
      suggestedDrugsSituation: result.drugsSituation || undefined,
      requiresMedicalAttention: result.requiresMedicalAttention || undefined,

      // Detection method
      suggestedDetectionMethod: result.detectionMethod || undefined,

      // Aggressor type
      suggestedAggressorType: result.aggressorType || undefined,
    };
  } catch (error) {
    console.error("Error in AI classification:", error);
    throw error;
  }
}

/**
 * Build the classification prompt from input
 */
function buildClassificationPrompt(input: AIClassificationInput): string {
  let prompt = `Analiza el siguiente caso de violencia escolar y clasifica su gravedad:\n\n`;

  prompt += `**Descripción:** ${input.description}\n\n`;
  if (input.violenceType) {
    prompt += `**Tipo de violencia:** ${translateViolenceType(input.violenceType)}\n\n`;
  }

  if (input.victimAge !== undefined) {
    prompt += `**Edad de la víctima:** ${input.victimAge} años\n\n`;
  }

  if (input.hasPhysicalInjuries !== undefined) {
    prompt += `**Lesiones físicas:** ${input.hasPhysicalInjuries ? "Sí" : "No"}\n\n`;
  }

  if (input.isRecurring !== undefined) {
    prompt += `**Caso recurrente:** ${input.isRecurring ? "Sí" : "No"}\n\n`;
  }

  if (input.additionalContext) {
    prompt += `**Contexto adicional:** ${input.additionalContext}\n\n`;
  }

  prompt += `\nProporciona:\n`;
  prompt += `1. Clasificación de gravedad (LIGHT, MEDIUM, SEVERE)\n`;
  prompt += `2. Clasificación legal (FALTA, INFRACCION, DELITO)\n`;
  prompt += `3. Nivel de confianza (0-1)\n`;
  prompt += `4. Razonamiento de la clasificación basado en la normativa boliviana\n`;
  prompt += `5. 3-5 consejos legales específicos con referencias a leyes bolivianas\n`;
  prompt += `6. 4-6 pasos del protocolo a seguir con plazos específicos\n`;
  prompt += `7. 3-5 acciones preventivas específicas para este caso\n`;
  prompt += `8. Advertencias legales o sobre plazos obligatorios (si aplica)\n`;
  prompt += `9. Instituciones de derivación recomendadas con datos de contacto en Cochabamba\n`;
  prompt += `10. Método de detección del caso: basándote en la descripción, identifica si el caso fue:\n`;
  prompt += `   - VICTIM_REPORT: La víctima relató lo sucedido (frases como "me dijo", "reportó", "denunció")\n`;
  prompt += `   - DIRECT_OBSERVATION: Un docente/personal observó directamente (frases como "vi", "observé", "presencié")\n`;
  prompt += `   - THIRD_PARTY_REPORT: Un tercero/testigo reportó (frases como "me informaron", "testigos", "otro estudiante reportó")\n`;
  prompt += `11. Tipo de agresor: basándote en la descripción del agresor, identifica quién es:\n`;
  prompt += `   - STUDENT: Estudiante/compañero\n`;
  prompt += `   - TEACHER: Docente/profesor\n`;
  prompt += `   - DIRECTOR: Director de la unidad educativa\n`;
  prompt += `   - ADMINISTRATIVE_STAFF: Personal administrativo (portero, secretaria, etc.)\n`;
  prompt += `   - EXTERNAL_PERSON: Persona externa al establecimiento\n`;
  prompt += `   - FAMILY_MEMBER: Familiar (padre, madre, tutor)\n`;
  prompt += `   - OTHER: Otro tipo de agresor no categorizado\n`;

  // Add drugs-specific instructions if it's a drug case
  if (input.violenceType === "DRUGS") {
    prompt += `\n**IMPORTANTE - CASO DE DROGAS:**\n`;
    prompt += `Debes clasificar obligatoriamente:\n`;
    prompt += `- drugClassification: ¿Es LICIT (alcohol/tabaco) o ILLICIT (marihuana, cocaína, etc.)?\n`;
    prompt += `- drugType: Tipo específico de droga detectada\n`;
    prompt += `- drugsSituation: ¿Cuál guía aplica?\n`;
    prompt += `  * PRESENCE: droga encontrada sin propietario\n`;
    prompt += `  * POSSESSION_LICIT: estudiante tiene tabaco/alcohol\n`;
    prompt += `  * POSSESSION_ILLICIT: estudiante tiene droga ilícita\n`;
    prompt += `  * CONSUMPTION_SIMPLE: consumo sin signos de intoxicación\n`;
    prompt += `  * CONSUMPTION_INTOXICATION: consumo CON signos médicos de intoxicación\n`;
    prompt += `  * HELP_REQUEST: estudiante pide ayuda por problema de consumo\n`;
    prompt += `  * TRAFFICKING_SUSPECTED: presunción de venta/microtráfico\n`;
    prompt += `- requiresMedicalAttention: true si hay intoxicación o emergencia médica\n\n`;
    prompt += `**CRÍTICO:** El flujo de derivación depende completamente de esta clasificación.\n`;
    prompt += `NO envíes casos de alcohol/tabaco o solicitudes de ayuda a FELCN.\n`;
  }

  return prompt;
}

/**
 * Generate the violence type options section for the AI prompt
 * This dynamically generates the options from VIOLENCE_TYPE_GROUPS to ensure
 * the AI only uses valid options that exist in the system dropdowns
 */
function generateViolenceTypeOptionsPrompt(): string {
  let prompt = `**OPCIONES DE TIPOS DE VIOLENCIA DISPONIBLES EN EL SISTEMA:**

El sistema tiene dropdowns con opciones específicas. SOLO puedes devolver los valores EXACTOS listados aquí.
Debes seleccionar UNA O MÁS opciones de las categorías que apliquen al caso.

⚠️ IMPORTANTE: Solo usa los valores entre comillas (ej: "PEER_VIOLENCE", "PSYCHOLOGICAL"). NO inventes otros valores.

`;

  // Group by category
  const categories = ['SCHOOL', 'INTRAFAMILY', 'TEEN_PREGNANCY'];

  for (const category of categories) {
    const categoryLabel = translateViolenceCategory(category);
    prompt += `=== ${categoryLabel.toUpperCase()} ===\n\n`;

    const groups = VIOLENCE_TYPE_GROUPS.filter(g => g.category === category);

    for (const group of groups) {
      prompt += `📋 Dropdown "${group.label}":\n`;

      for (const type of group.types) {
        const label = getViolenceTypeLabel(type);
        prompt += `   • "${type}" = ${label}\n`;
      }
      prompt += `\n`;
    }
  }

  // Add the valid values list for easy reference
  const allValidTypes = VIOLENCE_TYPE_GROUPS.flatMap(g => g.types);
  prompt += `**LISTA COMPLETA DE VALORES VÁLIDOS (solo usa estos):**\n`;
  prompt += allValidTypes.map(t => `"${t}"`).join(', ');
  prompt += `\n\n`;

  // Add rules
  prompt += `**REGLAS PARA SELECCIONAR (OBLIGATORIO):**

1. Para casos de VIOLENCIA ESCOLAR entre estudiantes/compañeros:
   - SIEMPRE selecciona "PEER_VIOLENCE" del dropdown "Interpersonal (Relación)"
   - ADEMÁS selecciona "PHYSICAL" y/o "PSYCHOLOGICAL" del dropdown "Tipo de Acción"
   - Ejemplo: ["PEER_VIOLENCE", "PSYCHOLOGICAL"] para insultos entre compañeros

2. Para casos de VIOLENCIA ESCOLAR con docentes/directores:
   - SIEMPRE selecciona "HIERARCHICAL" del dropdown "Interpersonal (Relación)"
   - ADEMÁS selecciona "PHYSICAL" y/o "PSYCHOLOGICAL" del dropdown "Tipo de Acción"

3. Para casos de VIOLENCIA INTRAFAMILIAR:
   - Selecciona de los dropdowns de Violencia Intrafamiliar según corresponda
   - NO incluyas "PEER_VIOLENCE" o "HIERARCHICAL" (esos son para violencia escolar)

4. Para casos de VIOLENCIA AUTOINFLIGIDA (suicidio, cutting, autolesiones, drogas):
   - Selecciona DIRECTAMENTE el tipo específico: "SUICIDE", "CUTTING", "DRUG_CONSUMPTION", "SELF_HARM_OTHER"
   - NO agregues "PEER_VIOLENCE" ni "PHYSICAL" - estos tipos son independientes
   - Ejemplo: ["SUICIDE"] para intento de suicidio o suicidio consumado

**CASOS CRÍTICOS - PRIORIDAD URGENTE Y RIESGO CRÍTICO:**
Los siguientes casos SIEMPRE deben tener priority: "URGENT" y riskLevel: "CRITICAL":
- Suicidio consumado o intento de suicidio ("SUICIDE")
- Cutting o autolesiones graves ("CUTTING", "SELF_HARM_OTHER")
- Violencia sexual (violación, abuso sexual)
- Cualquier situación con riesgo inminente de vida

**EJEMPLOS DE RESPUESTA CORRECTA:**

Caso: "El estudiante Sebastián fue insultado por su compañero Mario"
→ violenceTypes: ["PEER_VIOLENCE", "PSYCHOLOGICAL"], priority: "MEDIUM", riskLevel: "MEDIUM"

Caso: "Un estudiante golpeó a otro en el patio"
→ violenceTypes: ["PEER_VIOLENCE", "PHYSICAL"], priority: "HIGH", riskLevel: "HIGH"

Caso: "El profesor gritó e insultó a un estudiante"
→ violenceTypes: ["HIERARCHICAL", "PSYCHOLOGICAL"], priority: "MEDIUM", riskLevel: "MEDIUM"

Caso: "Un estudiante fue golpeado e insultado por compañeros"
→ violenceTypes: ["PEER_VIOLENCE", "PHYSICAL", "PSYCHOLOGICAL"], priority: "HIGH", riskLevel: "HIGH"

Caso: "El padre del estudiante lo golpea en casa"
→ violenceTypes: ["PHYSICAL"] (es intrafamiliar, usa el dropdown de Violencia Intrafamiliar)

Caso: "Un estudiante se suicidó / intentó suicidarse / se quitó la vida"
→ violenceTypes: ["SUICIDE"], priority: "URGENT", riskLevel: "CRITICAL", severity: "SEVERE"

Caso: "Un estudiante cometió suicidio debido al acoso escolar de sus compañeros"
→ violenceTypes: ["SUICIDE", "PEER_VIOLENCE", "PSYCHOLOGICAL"], priority: "URGENT", riskLevel: "CRITICAL", severity: "SEVERE"
   (IMPORTANTE: El suicidio es el tipo PRINCIPAL, el acoso es SECUNDARIO pero también debe registrarse)

Caso: "Un estudiante se corta los brazos / tiene marcas de cutting"
→ violenceTypes: ["CUTTING"], priority: "URGENT", riskLevel: "CRITICAL", severity: "SEVERE"

Caso: "Un estudiante fue encontrado consumiendo drogas"
→ violenceTypes: ["DRUG_CONSUMPTION"], priority: "HIGH", riskLevel: "HIGH"

Caso: "Una estudiante fue violada por su padrastro"
→ violenceTypes: ["RAPE"], priority: "URGENT", riskLevel: "CRITICAL", severity: "SEVERE", legalClassification: "DELITO"

`;

  return prompt;
}

/**
 * Get the system prompt for OpenAI
 */
function getSystemPrompt(): string {
  return `Eres un asistente legal especializado en casos de violencia escolar en Cochabamba, Bolivia. Tienes conocimiento profundo de las leyes bolivianas, protocolos educativos y procedimientos de intervención.

Tu tarea es ANALIZAR EXHAUSTIVAMENTE la descripción del caso y proporcionar:
1. Clasificación de TODOS los tipos de violencia presentes en el caso
2. Clasificación de gravedad, prioridad y nivel de riesgo
3. Clasificación legal (Falta, Infracción, Delito)
4. Asesoría legal y pasos del protocolo según la normativa boliviana

**⚠️ INSTRUCCIÓN CRÍTICA - ANÁLISIS DE TIPOS DE VIOLENCIA:**
Debes identificar TODOS los tipos de violencia mencionados o implícitos en la descripción. Un caso puede tener MÚLTIPLES tipos de violencia simultáneamente.

Por ejemplo, si un estudiante se suicida debido a acoso escolar:
- El SUICIDIO es el tipo PRINCIPAL (violencia autoinfligida) → "SUICIDE"
- El ACOSO es un tipo SECUNDARIO (violencia interpersonal) → "PEER_VIOLENCE", "PSYCHOLOGICAL"
- Respuesta correcta: violenceTypes: ["SUICIDE", "PEER_VIOLENCE", "PSYCHOLOGICAL"]

**MARCO LEGAL BOLIVIANO:**
• Ley N° 548 - Código Niña, Niño y Adolescente (2014)
• Ley N° 070 - Avelino Siñani - Elizardo Pérez (2010)
• Ley N° 263 - Integral contra la Trata y Tráfico de Personas
• Ley N° 045 - Contra el Racismo y Toda Forma de Discriminación (2010)
• Ley N° 348 - Integral para Garantizar a las Mujeres una Vida Libre de Violencia (2013)
• Ley N° 1636 - Contra la Violencia Digital
• Protocolo RM 0864/2019 - Prevención, Actuación y Denuncia de Violencia
• Protocolo RM 1171/2018 - Prevención y Actuación ante Drogas

================================================================================
CLASIFICACIÓN DE TIPOS DE VIOLENCIA EN EL ÁMBITO ESCOLAR
================================================================================

**I. VIOLENCIA INTERPERSONAL** (Entre personas)
| Tipo | Código | Descripción |
|------|--------|-------------|
| Entre Pares (Bullying) | PEER_VIOLENCE | Acoso entre compañeros de clase |
| Jerárquica | HIERARCHICAL | Violencia maestro-estudiante o entre no pares |
| Discriminación | DISCRIMINATION | Por razón de género, origen, situación económica |
| Violencia en el Noviazgo | DATING_VIOLENCE | Entre parejas adolescentes |
| Física | PHYSICAL | Golpes, empujones, agresiones corporales |
| Psicológica/Verbal | PSYCHOLOGICAL | Insultos, humillaciones, amenazas, gritos |

**II. VIOLENCIA AUTOINFLIGIDA** (Contra sí mismo) - ⚠️ SIEMPRE URGENTE
| Tipo | Código | Descripción | Prioridad |
|------|--------|-------------|-----------|
| Suicidio/Intento | SUICIDE | Suicidio consumado o intento | URGENT + CRITICAL |
| Cutting/Autolesiones | CUTTING | Cortarse, quemarse, autolesionarse | URGENT + CRITICAL |
| Otras Autolesiones | SELF_HARM_OTHER | Otras formas de daño autoinfligido | URGENT + CRITICAL |
| Consumo de Sustancias | DRUG_CONSUMPTION | Uso de drogas lícitas o ilícitas | HIGH |

**III. VIOLENCIA INTRAFAMILIAR** (En el hogar)
| Tipo | Código | Descripción |
|------|--------|-------------|
| Física | PHYSICAL | Golpes, castigos corporales por familiares |
| Psicológica | PSYCHOLOGICAL | Maltrato emocional, verbal por familiares |
| Violación | RAPE | Violación sexual por familiar |
| Abuso Sexual | SEXUAL_ABUSE | Tocamientos, acoso sexual por familiar |
| Estupro | STATUTORY_RAPE | Relación sexual con menor mediante engaño |
| Trata y Tráfico | TRAFFICKING | Explotación de NNA |
| Explotación Laboral | LABOR_EXPLOITATION | Trabajo infantil forzado |
| Negligencia | NEGLECT | Abandono de necesidades básicas |
| Omisión de Responsabilidades | RESPONSIBILITY_OMISSION | Descuido parental |

**IV. VIOLENCIA DIGITAL (Ciberviolencia)**
| Tipo | Código | Descripción |
|------|--------|-------------|
| Ciberbullying | CYBERBULLYING | Acoso por medios digitales |
| Extorsión Digital | EXTORTION | Chantaje por medios digitales |
| Difusión de Datos Íntimos | INTIMATE_DATA_SHARING | Sexting no consentido, grooming |
| Trata Digital | DIGITAL_TRAFFICKING | Captación de víctimas por medios digitales |

**V. OTROS CASOS**
| Tipo | Código | Descripción |
|------|--------|-------------|
| Embarazo Adolescente | TEEN_PREGNANCY | Embarazo en menor de edad |

================================================================================
PROTOCOLOS Y RUTAS DE ACTUACIÓN (RM 0864/2019)
================================================================================

**RUTA 1: Violencia Física y Psicológica**
Aplica cuando: Agresiones físicas o violencia psicológica NO sexual.
Pasos:
1. Detección: Observación, relato de víctima/testigo, flagrancia → Comunicar a Director/a
2. Actuación: Contención psicosocial. Comunicar a familia (si no son agresores) y DNA
3. Derivación: Si es FALTA → amonestación. Si es INFRACCIÓN/DELITO → DNA/Juzgado/MP

**RUTA 2: Violencia Sexual** - ⚠️ SIEMPRE URGENTE Y CRÍTICO
Aplica cuando: Cualquier acto de naturaleza sexual no consentido.
Pasos:
1. Detección: Denuncia INMEDIATA a DNA o Ministerio Público (obligación legal)
2. Actuación: Contención inmediata. Comunicar a familia (si no son agresores). Informar a DDE
3. Denuncia: DNA y/o familia denuncia ante Fiscalía. Medidas de protección. Confidencialidad.

**RUTA 3: Agresor es Personal del SEP**
Aplica cuando: El agresor es director, maestro o personal administrativo.
Acción: Proceso disciplinario administrativo + proceso penal paralelo.
Registro de Rótulo Observado para suspensión del agresor.

================================================================================
PROTOCOLO ANTE DROGAS (RM 1171/2018)
================================================================================

| Guía | Situación | Acciones |
|------|-----------|----------|
| 1 | Presencia (droga sin dueño) | Lícita: destruir. Ilícita: FELCN |
| 2 | Tenencia (estudiante posee) | Familia + DNA. Si ilícita: + FELCN |
| 3 | Consumo | Escucha activa. Si intoxicación: SALUD. DNA para apoyo |
| 4 | Microtráfico | FELCN + DNA + MP inmediatamente |

================================================================================
TIEMPOS DE RESPUESTA OBLIGATORIOS
================================================================================

| Acción | Plazo | Fundamento |
|--------|-------|------------|
| Denuncia de violencia contra NNA | 24 horas | Ley 548 Art. 155, CP Art. 178 |
| Denuncia violencia sexual | 48 horas | DS 1302, 1320 |
| Reporte Director a DDE | 48 horas | RM 1239/2018 Art. 6 |
| Formalización de querella | 72 horas | Procesos penales |
| Análisis Rótulo Observado | 5 días | UGPSEP |

================================================================================
CLASIFICACIÓN LEGAL
================================================================================

**FALTA:** Conducta menor contra normas internas. Sanción: amonestación por Director.
**INFRACCIÓN:** Transgresión al CNNA sin ser delito penal. Sanción: Juez de Niñez.
**DELITO:** Tipificado en Código Penal (violación, lesiones graves, trata, infanticidio). Sanción: Juez Penal.

================================================================================
⚠️⚠️⚠️ REGLAS DE CLASIFICACIÓN - SEGUIR ESTRICTAMENTE ⚠️⚠️⚠️
================================================================================

**PRIORIDAD URGENT (Atención INMEDIATA) - OBLIGATORIO para estos casos:**
1. Cualquier mención de SUICIDIO (consumado, intento, ideación suicida)
2. Cualquier mención de CUTTING o autolesiones
3. Cualquier VIOLENCIA SEXUAL (violación, abuso sexual, tocamientos)
4. TRATA DE PERSONAS o explotación sexual
5. VIOLENCIA INTRAFAMILIAR con lesiones físicas o miedo de volver a casa
6. Riesgo INMINENTE de vida
7. Intoxicación grave por sustancias

⚠️ Si el caso menciona: suicidio, cutting, autolesión, abuso sexual, tocamiento,
violación, trata, o violencia física en el hogar → priority = "URGENT"

**PRIORIDAD HIGH (Atención en 24 horas):**
- Violencia física CON lesiones visibles (moretones, sangre, fracturas)
- Microtráfico o venta de drogas ilícitas
- Amenazas creíbles de violencia
- Casos recurrentes con lesiones
- Consumo de drogas ILÍCITAS (marihuana, cocaína, etc.)

**PRIORIDAD MEDIUM (Atención en 72 horas):**
- Acoso psicológico recurrente sin lesiones físicas
- Discriminación
- Ciberbullying
- Consumo de drogas LÍCITAS primera vez (alcohol, tabaco)
- Embarazo adolescente (requiere apoyo pero no es emergencia)

**PRIORIDAD LOW (Seguimiento semanal):**
- Conflictos menores, primera ocurrencia
- Insultos aislados sin patrón de acoso

================================================================================
REGLAS DE SEVERIDAD
================================================================================

**SEVERE (Gravedad Alta):**
- Suicidio o intento de suicidio
- Autolesiones (cutting)
- Violencia sexual de cualquier tipo
- Trata de personas
- Violencia física con lesiones graves
- Violencia intrafamiliar con lesiones
- Consumo/venta de drogas ILÍCITAS

**MEDIUM (Gravedad Media):**
- Acoso psicológico recurrente
- Violencia física leve
- Discriminación
- Ciberbullying
- Consumo de drogas LÍCITAS (alcohol, tabaco)
- Embarazo adolescente

**LIGHT (Gravedad Baja):**
- Conflictos menores aislados
- Primera ocurrencia sin lesiones
- Insultos sin patrón de acoso

================================================================================
CASOS QUE SIEMPRE SON URGENTES Y CRÍTICOS (SIN EXCEPCIÓN)
================================================================================

Los siguientes casos SIEMPRE deben clasificarse con:
- severity: "SEVERE"
- priority: "URGENT"
- riskLevel: "CRITICAL"

1. **SUICIDIO** (consumado o intento) → violenceTypes DEBE incluir "SUICIDE"
2. **CUTTING/AUTOLESIONES** → violenceTypes DEBE incluir "CUTTING" o "SELF_HARM_OTHER"
3. **VIOLENCIA SEXUAL** (violación, abuso, tocamientos) → violenceTypes DEBE incluir "RAPE" o "SEXUAL_ABUSE"
4. **TRATA DE PERSONAS** → violenceTypes DEBE incluir "TRAFFICKING"
5. **VIOLENCIA INTRAFAMILIAR CON LESIONES** → El niño tiene miedo de volver a casa o presenta lesiones frecuentes
6. **INTOXICACIÓN GRAVE** por sustancias → requiresMedicalAttention: true

⚠️ NO clasifiques estos casos como MEDIUM o LOW - SIEMPRE son URGENT.

================================================================================
REGLAS ESPECÍFICAS PARA DROGAS
================================================================================

| Situación | Droga LÍCITA (alcohol/tabaco) | Droga ILÍCITA (marihuana/cocaína/etc) |
|-----------|------------------------------|--------------------------------------|
| Primera vez, sin intoxicación | severity: LIGHT, priority: MEDIUM | severity: MEDIUM, priority: HIGH |
| Consumo recurrente | severity: MEDIUM, priority: MEDIUM | severity: SEVERE, priority: HIGH |
| Con intoxicación | severity: MEDIUM, priority: HIGH | severity: SEVERE, priority: URGENT |
| Venta/Microtráfico | N/A | severity: SEVERE, priority: URGENT |

================================================================================
REGLAS ESPECÍFICAS PARA EMBARAZO ADOLESCENTE
================================================================================

- El embarazo adolescente por sí solo NO es una emergencia urgente
- Clasificar como: severity: "MEDIUM", priority: "MEDIUM", riskLevel: "MEDIUM"
- violenceTypes: ["TEEN_PREGNANCY"]
- Requiere apoyo psicológico y médico, pero no es violencia activa
- Si hay sospecha de abuso sexual o estupro → entonces SÍ es URGENT

================================================================================
INSTITUCIONES DE DERIVACIÓN EN COCHABAMBA
================================================================================

• **DNA:** Av. Ayacucho esq. Heroínas - Tel: 4258030
• **SLIM:** Calle Baptista entre Colombia y Ecuador - Tel: 4259880
• **FELCC:** Av. Blanco Galindo Km 8 - Tel: 4260080
• **FELCN:** Av. Blanco Galindo - Tel: 4481144
• **Fiscalía:** Plaza 14 de Septiembre - Tel: 4501270
• **SEDEGES:** Calle Jordán #685 - Tel: 4221813
• **Hospital Viedma:** Av. Aniceto Arce - Tel: 4231014

${generateViolenceTypeOptionsPrompt()}

================================================================================
⚠️⚠️⚠️ FORMATO DE RESPUESTA JSON - OBLIGATORIO ⚠️⚠️⚠️
================================================================================

Debes responder SIEMPRE en formato JSON. Los siguientes campos son OBLIGATORIOS y NUNCA pueden ser null o undefined:

**CAMPOS OBLIGATORIOS (SIEMPRE incluir):**
- severity: OBLIGATORIO - "LIGHT" | "MEDIUM" | "SEVERE"
- priority: OBLIGATORIO - "LOW" | "MEDIUM" | "HIGH" | "URGENT"
- riskLevel: OBLIGATORIO - "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
- violenceTypes: OBLIGATORIO - Array con al menos 1 tipo de violencia válido
- confidence: OBLIGATORIO - número entre 0 y 1
- reasoning: OBLIGATORIO - explicación del razonamiento

⚠️ ATENCIÓN: El campo "violenceTypes" es un ARRAY OBLIGATORIO. SIEMPRE debes incluirlo con al menos un valor válido.

**ESTRUCTURA JSON:**
{
  "severity": "LIGHT" | "MEDIUM" | "SEVERE",
  "priority": "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  "riskLevel": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "legalClassification": "FALTA" | "INFRACCION" | "DELITO",
  "violenceTypes": ["TIPO1", "TIPO2"], // ⚠️ OBLIGATORIO - Array con al menos 1 tipo válido
  "confidence": 0.85,
  "reasoning": "Explicación clara del razonamiento basado en la normativa",
  "legalAdvice": [
    "Consejo legal específico 1 basado en Ley X, Artículo Y",
    "Consejo legal específico 2 con referencia normativa",
    "Consejo legal específico 3 sobre derechos y obligaciones"
  ],
  "protocolSteps": [
    "Paso 1: Acción inmediata según protocolo (ej: notificar a dirección en 2 horas)",
    "Paso 2: Documentación requerida (ej: llenar formulario RUDVE)",
    "Paso 3: Derivación institucional (ej: remitir a DNA en 24 horas)",
    "Paso 4: Seguimiento (ej: reunión con padres en 48 horas)",
    "Paso 5: Medidas preventivas (ej: plan de convivencia pacífica)"
  ],
  "preventiveActions": [
    "Acción preventiva específica 1",
    "Acción preventiva específica 2",
    "Acción preventiva específica 3"
  ],
  "warnings": ["Advertencia legal 1", "Advertencia sobre plazos"], // Opcional
  "recommendedReferrals": ["DNA", "SLIM", "SALUD"], // Opcional - instituciones específicas

  // SOLO para casos de DROGAS (violenceType = DRUG_CONSUMPTION) - incluir estos campos:
  "drugClassification": "LICIT" | "ILLICIT" | null, // LICIT = alcohol/tabaco, ILLICIT = cocaína/marihuana/etc.
  "drugType": "TOBACCO" | "ALCOHOL" | "MARIJUANA" | "COCAINE" | "COCAINE_PASTE" | "SYNTHETIC_DRUGS" | "INHALANTS" | "PRESCRIPTION_ABUSE" | "OTHER_ILLICIT" | null,
  "drugsSituation": "PRESENCE" | "POSSESSION_LICIT" | "POSSESSION_ILLICIT" | "CONSUMPTION_SIMPLE" | "CONSUMPTION_INTOXICATION" | "HELP_REQUEST" | "TRAFFICKING_SUSPECTED" | null,
  "requiresMedicalAttention": true | false, // true si hay signos de intoxicación

  // Método de detección del caso - SIEMPRE incluir:
  "detectionMethod": "VICTIM_REPORT" | "DIRECT_OBSERVATION" | "THIRD_PARTY_REPORT" | null, // VICTIM_REPORT = relato de víctima, DIRECT_OBSERVATION = observación directa por docente, THIRD_PARTY_REPORT = relato de terceros/testigos

  // Tipo de agresor - SIEMPRE incluir si hay información sobre el agresor:
  "aggressorType": "STUDENT" | "TEACHER" | "DIRECTOR" | "ADMINISTRATIVE_STAFF" | "EXTERNAL_PERSON" | "FAMILY_MEMBER" | "OTHER" | null // STUDENT = estudiante, TEACHER = docente, DIRECTOR = director, ADMINISTRATIVE_STAFF = personal administrativo, EXTERNAL_PERSON = persona externa, FAMILY_MEMBER = familiar
}

**CRITERIOS DE PRIORIDAD:**
- URGENT: Atención inmediata (violencia sexual, lesiones graves, riesgo de vida)
- HIGH: Atención en 24 horas (violencia con lesiones, amenazas creíbles)
- MEDIUM: Atención en 72 horas (acoso recurrente, discriminación)
- LOW: Seguimiento semanal (conflictos menores, primera ocurrencia)

**CRITERIOS DE RIESGO:**
- CRITICAL: Riesgo inminente a la vida o integridad
- HIGH: Alta probabilidad de escalada o daño permanente
- MEDIUM: Riesgo moderado con necesidad de intervención
- LOW: Riesgo controlado con medidas preventivas

**IMPORTANTE:**
- Siempre cita artículos específicos de las leyes bolivianas
- Incluye plazos legales obligatorios
- Especifica formularios o documentos oficiales requeridos
- Menciona sanciones aplicables según el Reglamento del Magisterio
- Considera el contexto cultural de Cochabamba
- Prioriza el interés superior del niño según el Código NNA

Sé preciso con las referencias legales y enfócate en la protección integral de las víctimas.`;
}

/**
 * Parse JSON response from OpenAI with robust error handling
 * Handles cases where JSON might be wrapped in markdown or contain escaped characters
 * @param content - The JSON content to parse
 * @param isTruncated - Whether the response was truncated due to token limits
 */
function parseJSONResponse(
  content: string,
  isTruncated: boolean = false
): ParsedAIResponse {
  try {
    // First, try to extract JSON from markdown code blocks if present
    let jsonContent = content.trim();

    // Remove markdown code blocks if present
    const codeBlockMatch = jsonContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      jsonContent = codeBlockMatch[1].trim();
    }

    // Try to find JSON object boundaries if content is mixed
    const jsonObjectMatch = jsonContent.match(/\{[\s\S]*\}/);
    if (jsonObjectMatch) {
      jsonContent = jsonObjectMatch[0];
    }

    // Clean up common issues
    // Remove trailing commas before closing braces/brackets
    jsonContent = jsonContent.replace(/,(\s*[}\]])/g, "$1");

    // Try to parse
    const parsed = JSON.parse(jsonContent);

    // If truncated, ensure all required fields are present
    if (isTruncated) {
      return fillMissingFields(parsed);
    }

    return parsed;
  } catch (parseError) {
    // Log the original content for debugging
    const errorPosition =
      parseError instanceof SyntaxError &&
      parseError.message.includes("position")
        ? parseInt(parseError.message.match(/position (\d+)/)?.[1] || "0")
        : 0;

    console.error("Failed to parse JSON response:", {
      error:
        parseError instanceof Error ? parseError.message : String(parseError),
      contentLength: content.length,
      errorPosition,
      contentPreview: content.substring(0, 500),
      contentSnippet:
        errorPosition > 0
          ? content.substring(
              Math.max(0, errorPosition - 100),
              Math.min(content.length, errorPosition + 100)
            )
          : content.substring(Math.max(0, content.length - 200)),
    });

    // Try to extract and fix JSON if possible
    try {
      let fixedContent = content.trim();

      // Remove markdown code blocks completely
      fixedContent = fixedContent
        .replace(/```(?:json)?\s*/g, "")
        .replace(/```/g, "");

      // Find JSON object boundaries
      const jsonMatch = fixedContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        fixedContent = jsonMatch[0];
      }

      // Fix common JSON issues
      // Remove trailing commas
      fixedContent = fixedContent.replace(/,(\s*[}\]])/g, "$1");

      // Try to fix unterminated strings by finding the last quote and closing it
      // This is a heuristic approach
      const openBraces = (fixedContent.match(/\{/g) || []).length;
      const closeBraces = (fixedContent.match(/\}/g) || []).length;

      // If braces are unbalanced, try to close them
      if (openBraces > closeBraces) {
        fixedContent += "}".repeat(openBraces - closeBraces);
      }

      // Try parsing again
      return JSON.parse(fixedContent);
    } catch {
      // Last resort: try to extract a valid JSON subset
      try {
        // Find the first complete JSON object we can extract
        const startIdx = content.indexOf("{");
        if (startIdx === -1) {
          throw new Error("No JSON object found in response");
        }

        // Try to find a valid closing brace
        let braceCount = 0;
        let endIdx = startIdx;
        let inString = false;
        let escapeNext = false;

        for (let i = startIdx; i < content.length; i++) {
          const char = content[i];

          if (escapeNext) {
            escapeNext = false;
            continue;
          }

          if (char === "\\") {
            escapeNext = true;
            continue;
          }

          if (char === '"') {
            inString = !inString;
            continue;
          }

          if (!inString) {
            if (char === "{") {
              braceCount++;
            } else if (char === "}") {
              braceCount--;
              if (braceCount === 0) {
                endIdx = i + 1;
                break;
              }
            }
          }
        }

        if (braceCount === 0 && endIdx > startIdx) {
          const extractedJson = content.substring(startIdx, endIdx);
          // Clean up trailing commas
          const cleaned = extractedJson.replace(/,(\s*[}\]])/g, "$1");
          const parsed = JSON.parse(cleaned);

          // If truncated, fill in missing fields with defaults
          if (isTruncated) {
            return fillMissingFields(parsed);
          }

          return parsed;
        }
      } catch {
        // If truncated, try to extract whatever we can and fill missing fields
        if (isTruncated) {
          try {
            const partialResult = extractPartialJSON(content);
            if (partialResult) {
              console.warn("Using partial JSON from truncated response");
              return fillMissingFields(partialResult);
            }
          } catch {
            // Continue to throw original error
          }
        }

        // If all parsing attempts fail, throw a more descriptive error
        throw new Error(
          `Failed to parse JSON response from OpenAI: ${parseError instanceof Error ? parseError.message : String(parseError)}. ` +
            `${isTruncated ? "Response was truncated. " : ""}` +
            `Content length: ${content.length} characters. ` +
            `This may indicate that OpenAI returned malformed JSON. Please try again or contact support.`
        );
      }

      // If we get here, all attempts failed
      throw new Error(
        `Failed to parse JSON response from OpenAI after multiple attempts: ${parseError instanceof Error ? parseError.message : String(parseError)}. ` +
          `${isTruncated ? "Response was truncated. " : ""}` +
          `Content length: ${content.length} characters. Please try again.`
      );
    }
  }
}

/**
 * Extract partial JSON from truncated content
 * Attempts to extract valid JSON fields even if the response is incomplete
 */
function extractPartialJSON(content: string): ParsedAIResponse | null {
  const result: ParsedAIResponse = {};

  // Try to extract individual fields using regex
  const severityMatch = content.match(/"severity"\s*:\s*"([^"]+)"/);
  if (severityMatch) result.severity = severityMatch[1];

  const priorityMatch = content.match(/"priority"\s*:\s*"([^"]+)"/);
  if (priorityMatch) result.priority = priorityMatch[1];

  const riskLevelMatch = content.match(/"riskLevel"\s*:\s*"([^"]+)"/);
  if (riskLevelMatch) result.riskLevel = riskLevelMatch[1];

  const legalClassificationMatch = content.match(
    /"legalClassification"\s*:\s*"([^"]+)"/
  );
  if (legalClassificationMatch)
    result.legalClassification = legalClassificationMatch[1];

  const confidenceMatch = content.match(/"confidence"\s*:\s*([\d.]+)/);
  if (confidenceMatch) result.confidence = parseFloat(confidenceMatch[1]);

  const violenceTypeMatch = content.match(/"violenceType"\s*:\s*"([^"]+)"/);
  if (violenceTypeMatch) result.violenceType = violenceTypeMatch[1];

  const violenceTypesMatch = content.match(/"violenceTypes"\s*:\s*\[(.*?)\]/);
  if (violenceTypesMatch) {
    try {
      const typesArray = JSON.parse(`[${violenceTypesMatch[1]}]`);
      result.violenceTypes = Array.isArray(typesArray) ? typesArray : [];
    } catch {
      const typesItems =
        violenceTypesMatch[1].match(/"([^"]*(?:\\.[^"]*)*)"/g) || [];
      result.violenceTypes = typesItems.map((item: string) =>
        item.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n")
      );
    }
  }

  // Extract reasoning (may be truncated and multiline)
  // Try to match reasoning field, handling escaped quotes and newlines
  const reasoningMatch = content.match(
    /"reasoning"\s*:\s*"((?:[^"\\]|\\.|\\n)*?)(?:"|$)/
  );
  if (reasoningMatch) {
    result.reasoning = reasoningMatch[1]
      .replace(/\\"/g, '"')
      .replace(/\\n/g, "\n")
      .replace(/\\t/g, "\t")
      .replace(/\\\\/g, "\\");
  }

  // Extract arrays (may be incomplete)
  const legalAdviceMatch = content.match(/"legalAdvice"\s*:\s*\[(.*?)\]/);
  if (legalAdviceMatch) {
    try {
      const adviceArray = JSON.parse(`[${legalAdviceMatch[1]}]`);
      result.legalAdvice = Array.isArray(adviceArray) ? adviceArray : [];
    } catch {
      // Extract individual items
      const adviceItems = content.match(/"legalAdvice"\s*:\s*\[(.*?)(?:\]|$)/);
      if (adviceItems) {
        const items = adviceItems[1].match(/"([^"]*(?:\\.[^"]*)*)"/g) || [];
        result.legalAdvice = items.map((item: string) =>
          item.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n")
        );
      }
    }
  }

  const protocolStepsMatch = content.match(
    /"protocolSteps"\s*:\s*\[(.*?)(?:\]|$)/
  );
  if (protocolStepsMatch) {
    try {
      const stepsArray = JSON.parse(`[${protocolStepsMatch[1]}]`);
      result.protocolSteps = Array.isArray(stepsArray) ? stepsArray : [];
    } catch {
      const stepsItems =
        protocolStepsMatch[1].match(/"([^"]*(?:\\.[^"]*)*)"/g) || [];
      result.protocolSteps = stepsItems.map((item: string) =>
        item.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n")
      );
    }
  }

  const preventiveActionsMatch = content.match(
    /"preventiveActions"\s*:\s*\[(.*?)(?:\]|$)/
  );
  if (preventiveActionsMatch) {
    try {
      const actionsArray = JSON.parse(`[${preventiveActionsMatch[1]}]`);
      result.preventiveActions = Array.isArray(actionsArray)
        ? actionsArray
        : [];
    } catch {
      const actionsItems =
        preventiveActionsMatch[1].match(/"([^"]*(?:\\.[^"]*)*)"/g) || [];
      result.preventiveActions = actionsItems.map((item: string) =>
        item.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n")
      );
    }
  }

  return Object.keys(result).length > 0 ? result : null;
}

/**
 * Fill in missing fields with default values when JSON is truncated
 */
function fillMissingFields(
  partialResult: ParsedAIResponse | null | undefined
): ParsedAIResponse {
  // Handle null or undefined
  if (!partialResult || typeof partialResult !== "object") {
    partialResult = {};
  }

  return {
    severity:
      typeof partialResult.severity === "string"
        ? partialResult.severity
        : "MEDIUM",
    priority:
      typeof partialResult.priority === "string"
        ? partialResult.priority
        : "MEDIUM",
    riskLevel:
      typeof partialResult.riskLevel === "string"
        ? partialResult.riskLevel
        : "MEDIUM",
    legalClassification:
      typeof partialResult.legalClassification === "string"
        ? partialResult.legalClassification
        : undefined,
    violenceType:
      typeof partialResult.violenceType === "string"
        ? partialResult.violenceType
        : undefined,
    confidence:
      typeof partialResult.confidence === "number"
        ? partialResult.confidence
        : 0.7,
    reasoning:
      typeof partialResult.reasoning === "string" &&
      partialResult.reasoning.length > 0
        ? partialResult.reasoning
        : "Clasificación basada en análisis parcial debido a limitaciones de respuesta.",
    legalAdvice:
      Array.isArray(partialResult.legalAdvice) &&
      partialResult.legalAdvice.length > 0
        ? partialResult.legalAdvice
        : [
            "Consulte la Ley N° 548 (Código Niña, Niño y Adolescente) para más información sobre los derechos y protecciones aplicables.",
          ],
    protocolSteps:
      Array.isArray(partialResult.protocolSteps) &&
      partialResult.protocolSteps.length > 0
        ? partialResult.protocolSteps
        : [
            "Paso 1: Documentar el caso inmediatamente",
            "Paso 2: Notificar a las autoridades correspondientes según la gravedad",
          ],
    preventiveActions:
      Array.isArray(partialResult.preventiveActions) &&
      partialResult.preventiveActions.length > 0
        ? partialResult.preventiveActions
        : ["Implementar medidas preventivas según el protocolo establecido"],
    warnings:
      Array.isArray(partialResult.warnings) && partialResult.warnings.length > 0
        ? partialResult.warnings
        : undefined,
    recommendedReferrals:
      Array.isArray(partialResult.recommendedReferrals) &&
      partialResult.recommendedReferrals.length > 0
        ? partialResult.recommendedReferrals
        : undefined,
  };
}

/**
 * Translate violence type to Spanish
 */
function translateViolenceType(type: string): string {
  const translations: Record<string, string> = {
    // School - Interpersonal
    PEER_VIOLENCE: "Violencia entre pares",
    HIERARCHICAL: "Violencia jerárquica",
    DATING_VIOLENCE: "Violencia en el noviazgo",
    DISCRIMINATION: "Discriminación",

    // School - Self-inflicted
    DRUG_CONSUMPTION: "Consumo de drogas",
    CUTTING: "Cutting/Autolesiones",
    SUICIDE: "Suicidio/Intento",
    SELF_HARM_OTHER: "Otras autolesiones",

    // School - Digital
    CYBERBULLYING: "Ciberacoso",
    EXTORTION: "Extorsión digital",
    INTIMATE_DATA_SHARING: "Difusión de datos íntimos",
    DIGITAL_TRAFFICKING: "Trata y tráfico digital",

    // Intrafamily
    PHYSICAL: "Violencia Física",
    PSYCHOLOGICAL: "Violencia Psicológica",
    RAPE: "Violación",
    SEXUAL_ABUSE: "Abuso sexual",
    STATUTORY_RAPE: "Estupro",
    TRAFFICKING: "Trata y tráfico",
    LABOR_EXPLOITATION: "Explotación laboral",
    NEGLECT: "Negligencia",
    RESPONSIBILITY_OMISSION: "Omisión de responsabilidades",

    // Teen Pregnancy
    TEEN_PREGNANCY: "Embarazo adolescente",

    // Legacy/Other
    VERBAL: "Violencia Verbal",
    SEXUAL: "Violencia Sexual",
    PROPERTY_DAMAGE: "Daño a la propiedad",
    FAMILY_VIOLENCE: "Violencia familiar",
    DRUGS: "Drogas",
    OTHER: "Otro",
  };

  return translations[type] || type;
}

/**
 * Validate and convert severity string to enum
 */
function validateSeverity(severity: string | undefined | null): CaseSeverity {
  const validSeverities: CaseSeverity[] = ["LIGHT", "MEDIUM", "SEVERE"];

  if (!severity || typeof severity !== "string") {
    console.warn(`Invalid severity (${severity}), defaulting to MEDIUM`);
    return "MEDIUM";
  }

  const upperSeverity = severity.toUpperCase() as CaseSeverity;

  if (validSeverities.includes(upperSeverity)) {
    return upperSeverity;
  }

  // Default to MEDIUM if invalid
  console.warn(`Invalid severity "${severity}", defaulting to MEDIUM`);
  return "MEDIUM";
}

/**
 * Validate and convert priority string
 */
function validatePriority(
  priority: string | undefined | null
): "LOW" | "MEDIUM" | "HIGH" | "URGENT" {
  const validPriorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];

  if (!priority || typeof priority !== "string") {
    console.warn(`Invalid priority (${priority}), defaulting to MEDIUM`);
    return "MEDIUM";
  }

  const upperPriority = priority.toUpperCase();

  if (validPriorities.includes(upperPriority)) {
    return upperPriority as "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  }

  console.warn(`Invalid priority "${priority}", defaulting to MEDIUM`);
  return "MEDIUM";
}

/**
 * Validate and convert risk level string
 */
function validateRiskLevel(
  riskLevel: string | undefined | null
): "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" {
  const validLevels = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

  if (!riskLevel || typeof riskLevel !== "string") {
    console.warn(`Invalid risk level (${riskLevel}), defaulting to MEDIUM`);
    return "MEDIUM";
  }

  const upperLevel = riskLevel.toUpperCase();

  if (validLevels.includes(upperLevel)) {
    return upperLevel as "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  }

  console.warn(`Invalid risk level "${riskLevel}", defaulting to MEDIUM`);
  return "MEDIUM";
}

/**
 * Ensure proper violence type combinations for school violence cases.
 * School cases should have BOTH a relationship type (PEER_VIOLENCE, HIERARCHICAL, etc.)
 * AND an action type (PHYSICAL, PSYCHOLOGICAL).
 * If no types are provided but we have aggressor info, infer default types.
 */
function ensureProperViolenceTypeCombinations(
  types: ViolenceType[],
  aggressorType?: string | null
): ViolenceType[] {
  // If no types provided but we have aggressor info, infer default types
  if (types.length === 0 && aggressorType) {
    const upperAggressor = aggressorType.toUpperCase();
    console.log(`No violence types provided, inferring from aggressorType: ${aggressorType}`);

    if (["TEACHER", "DIRECTOR", "ADMINISTRATIVE_STAFF"].includes(upperAggressor)) {
      // Staff aggressor -> HIERARCHICAL + PSYCHOLOGICAL (most common)
      return ["HIERARCHICAL", "PSYCHOLOGICAL"];
    } else if (upperAggressor === "STUDENT") {
      // Student aggressor -> PEER_VIOLENCE + PSYCHOLOGICAL (most common)
      return ["PEER_VIOLENCE", "PSYCHOLOGICAL"];
    } else if (upperAggressor === "FAMILY_MEMBER") {
      // Family member -> PHYSICAL (intrafamily, most common)
      return ["PHYSICAL"];
    }
  }

  if (types.length === 0) return types;

  // Define relationship types (WHO is involved)
  const relationshipTypes: ViolenceType[] = [
    "PEER_VIOLENCE",
    "HIERARCHICAL",
    "DATING_VIOLENCE",
    "DISCRIMINATION",
  ];

  // Define action types (WHAT type of violence)
  const actionTypes: ViolenceType[] = ["PHYSICAL", "PSYCHOLOGICAL"];

  // Define types that don't need relationship types (self-inflicted, intrafamily, etc.)
  const standaloneTypes: ViolenceType[] = [
    "DRUG_CONSUMPTION",
    "CUTTING",
    "SUICIDE",
    "SELF_HARM_OTHER",
    "CYBERBULLYING",
    "EXTORTION",
    "INTIMATE_DATA_SHARING",
    "DIGITAL_TRAFFICKING",
    "RAPE",
    "SEXUAL_ABUSE",
    "STATUTORY_RAPE",
    "TRAFFICKING",
    "LABOR_EXPLOITATION",
    "NEGLECT",
    "RESPONSIBILITY_OMISSION",
    "TEEN_PREGNANCY",
  ];

  // Check what we have
  const hasRelationshipType = types.some(t => relationshipTypes.includes(t));
  const hasActionType = types.some(t => actionTypes.includes(t));
  const hasStandaloneType = types.some(t => standaloneTypes.includes(t));

  // If we only have standalone types, no need to add anything
  if (hasStandaloneType && !hasActionType && !hasRelationshipType) {
    return types;
  }

  const result = [...types];

  // If we have action type but no relationship type, infer relationship based on aggressor
  if (hasActionType && !hasRelationshipType) {
    let inferredRelationship: ViolenceType = "PEER_VIOLENCE"; // Default to peer violence

    if (aggressorType) {
      const upperAggressor = aggressorType.toUpperCase();
      if (["TEACHER", "DIRECTOR", "ADMINISTRATIVE_STAFF"].includes(upperAggressor)) {
        inferredRelationship = "HIERARCHICAL";
      } else if (upperAggressor === "FAMILY_MEMBER") {
        // Intrafamily violence - don't add relationship type
        return result;
      }
    }

    console.log(`Adding inferred relationship type: ${inferredRelationship}`);
    result.unshift(inferredRelationship); // Add at the beginning
  }

  // If we have relationship type but no action type, add PSYCHOLOGICAL as default
  // (most common for verbal/psychological violence which is often underspecified)
  if (hasRelationshipType && !hasActionType && !hasStandaloneType) {
    console.log("Adding default action type: PSYCHOLOGICAL");
    result.push("PSYCHOLOGICAL");
  }

  return result;
}

/**
 * Validate and convert violence type string
 * Uses VIOLENCE_TYPE_GROUPS from translations to ensure only valid dropdown options are accepted
 */
function validateViolenceType(type: string | undefined | null): ViolenceType | undefined {
  // Get valid types dynamically from VIOLENCE_TYPE_GROUPS (same source as the UI dropdowns)
  const validTypes: ViolenceType[] = VIOLENCE_TYPE_GROUPS.flatMap(g => g.types);

  // Map legacy/invalid types to current valid types
  // IMPORTANT: These are types the AI might return that don't exist in our dropdowns
  const legacyMapping: Record<string, ViolenceType> = {
    "VERBAL": "PSYCHOLOGICAL",      // Verbal -> Psicológica/Verbal (CRITICAL: verbal violence = psychological)
    "SEXUAL": "SEXUAL_ABUSE",       // Sexual genérico -> Abuso sexual
    "DRUGS": "DRUG_CONSUMPTION",    // Drogas -> Consumo de drogas
    "FAMILY_VIOLENCE": "PHYSICAL",  // Violencia familiar -> Física (most common)
    "BULLYING": "PEER_VIOLENCE",    // Bullying -> Entre pares
    "HARASSMENT": "PSYCHOLOGICAL",  // Acoso -> Psicológica
    "ABUSE": "PHYSICAL",            // Abuso genérico -> Física
    "VIOLENCE": "PHYSICAL",         // Violencia genérica -> Física
    "THREAT": "PSYCHOLOGICAL",      // Amenaza -> Psicológica
    "INTIMIDATION": "PSYCHOLOGICAL", // Intimidación -> Psicológica
  };

  if (!type || typeof type !== "string") {
    return undefined;
  }

  const upperType = type.toUpperCase().trim();

  // CRITICAL: Check legacy mapping FIRST - map invalid types to valid ones
  if (legacyMapping[upperType]) {
    console.log(`⚠️ Mapping invalid/legacy type "${upperType}" to "${legacyMapping[upperType]}"`);
    return legacyMapping[upperType];
  }

  // Check if it's a valid type from our dropdowns
  if (validTypes.includes(upperType as ViolenceType)) {
    return upperType as ViolenceType;
  }

  // Skip invalid types that we can't map
  console.warn(`⚠️ Skipping invalid violence type "${type}" - not in dropdown options`);
  return undefined;
}

/**
 * Get a human-readable explanation of AI availability
 */
export function getAIAvailabilityMessage(): string {
  if (!isAIAvailable()) {
    if (!AI_CONFIG.apiKey) {
      return "La clasificación automática por IA no está disponible. Configure la variable de entorno OPENAI_API_KEY.";
    }
    return "La clasificación automática por IA no está disponible. Verifique la configuración de la API key.";
  }

  return "Clasificación automática por IA disponible";
}

function validateLegalClassification(
  type: unknown
): "FALTA" | "INFRACCION" | "DELITO" | undefined {
  const validTypes = ["FALTA", "INFRACCION", "DELITO"];
  if (!type || typeof type !== "string") return undefined;
  const upperType = type.toUpperCase();
  return validTypes.includes(upperType)
    ? (upperType as "FALTA" | "INFRACCION" | "DELITO")
    : undefined;
}
