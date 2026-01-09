import { Role, SchoolType, ViolenceType, CaseStatus, CasePriority, CaseSeverity, RiskLevel, LibraryVisibility, Gender } from '@prisma/client';

// ============================================
// Protocol Route Types
// ============================================

export type ProtocolRoute = 'RUTA_1' | 'RUTA_2' | 'RUTA_3';

export type RouteStepStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';

export interface RouteStep {
  step: number;
  name: string;
  description: string;
  status: RouteStepStatus;
  completedAt?: string;
  notes?: string;
}

export interface AIAnalysisData {
  // Classification results
  suggestedSeverity?: CaseSeverity;
  suggestedPriority?: CasePriority;
  suggestedRiskLevel?: RiskLevel;
  suggestedViolenceTypes?: ViolenceType[];
  confidence?: number;
  reasoning?: string;

  // Protocol route
  protocolRoute?: ProtocolRoute;
  routeSteps?: RouteStep[];
  currentStep?: number;
  routeStartedAt?: string;
  routeCompletedAt?: string;

  // Recommendations
  preventiveActions?: string[];
  legalAdvice?: string[];
  protocolSteps?: string[];
  warnings?: string[];
  recommendedReferrals?: string[];
  recommendedResources?: Array<{
    id: string;
    title: string;
    description?: string;
    fileUrl: string;
    relevanceReason: string;
  }>;

  // Override tracking
  severityOverridden?: boolean;
  overrideReason?: string;

  // Acceptance status - indicates if user accepted, rejected, or partially accepted the analysis
  acceptanceStatus?: 'accepted' | 'rejected' | 'partially_accepted';
  acceptedAt?: string;
  rejectedAt?: string;

  // Metadata
  analyzedAt?: string;
  modelVersion?: string;
}

// Route step definitions for each protocol route
export const ROUTE_STEPS: Record<ProtocolRoute, Omit<RouteStep, 'status'>[]> = {
  RUTA_1: [
    { step: 1, name: 'Comunicación', description: 'Comunicación inicial con la familia y autoridades pertinentes' },
    { step: 2, name: 'Intervención', description: 'Intervención psicológica y pedagógica' },
    { step: 3, name: 'Derivación', description: 'Derivación a instituciones especializadas si es necesario' },
    { step: 4, name: 'Seguimiento', description: 'Seguimiento del caso y evaluación de medidas' },
  ],
  RUTA_2: [
    { step: 1, name: 'Comunicación', description: 'Comunicación inicial con la familia y autoridades pertinentes' },
    { step: 2, name: 'Intervención', description: 'Intervención especializada en casos de violencia sexual' },
    { step: 3, name: 'Derivación', description: 'Derivación obligatoria a DNA/SLIM/Ministerio Público' },
    { step: 4, name: 'Seguimiento', description: 'Seguimiento del caso y coordinación interinstitucional' },
  ],
  RUTA_3: [
    { step: 1, name: 'Comunicación', description: 'Comunicación a DDE y autoridades competentes' },
    { step: 2, name: 'Intervención', description: 'Proceso administrativo interno' },
    { step: 3, name: 'Derivación', description: 'Derivación a instancias legales correspondientes' },
    { step: 4, name: 'Seguimiento', description: 'Seguimiento del proceso administrativo y legal' },
  ],
};

/**
 * Traduce los roles del sistema al español para mostrar en la interfaz
 */
export function translateRole(role: Role | string): string {
  const roleTranslations: Record<string, string> = {
    SUPER_ADMIN: 'Super Administrador',
    ADMIN: 'Administrador',
    DDE_SUPERVISOR: 'Supervisor DDE',
    DDE_ANALYST: 'Analista DDE',
    DIRECTOR: 'Director',
    PSICOLOGO_CAP: 'Psicólogo/CAP',
    PROFESOR: 'Profesor',
    DNA_EXTERNAL: 'DNA (Externo)',
    SLIM_EXTERNAL: 'SLIM (Externo)',
    SALUD_EXTERNAL: 'Salud (Externo)',
    FELCN_EXTERNAL: 'FELCN (Externo)',
    USER: 'Usuario',
  };

  return roleTranslations[role] || role;
}

/**
 * Traduce los tipos de colegio al español para mostrar en la interfaz
 */
export function translateSchoolType(type: SchoolType | string): string {
  const typeTranslations: Record<string, string> = {
    PUBLIC: 'Público',
    PRIVATE: 'Privado',
    SUBSIDIZED: 'Convenio',
  };

  return typeTranslations[type] || type;
}

/**
 * Traduce los géneros al español para mostrar en la interfaz
 */
export function translateGender(gender: Gender | string): string {
  const genderTranslations: Record<string, string> = {
    MALE: 'Masculino',
    FEMALE: 'Femenino',
    OTHER: 'Otro',
    PREFER_NOT_TO_SAY: 'Prefiero no decir',
  };

  return genderTranslations[gender] || gender;
}

/**
 * Obtiene el badge color para cada rol
 */
export function getRoleBadgeColor(role: Role): string {
  const roleColors: Record<Role, string> = {
    SUPER_ADMIN: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
    ADMIN: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    DIRECTOR: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    PROFESOR: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    PSICOLOGO_CAP: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300',
    DDE_ANALYST: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    DDE_SUPERVISOR: 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-300',
    DNA_EXTERNAL: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300',
    SLIM_EXTERNAL: 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300',
    SALUD_EXTERNAL: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300',
    FELCN_EXTERNAL: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    USER: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300',
  };

  return roleColors[role] || roleColors.USER;
}

/**
 * Obtiene el badge color para cada tipo de colegio
 */
export function getSchoolTypeBadgeColor(type: SchoolType): string {
  const typeColors: Record<SchoolType, string> = {
    PUBLIC: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    PRIVATE: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
    SUBSIDIZED: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
  };

  return typeColors[type] || typeColors.PUBLIC;
}

/**
 * Categorías de violencia para agrupar los tipos
 */
export type ViolenceSubcategory =
  | 'INTERPERSONAL'
  | 'ACTION_TYPE'
  | 'SELF_INFLICTED'
  | 'DIGITAL'
  | 'ACTION_PHYSICAL'
  | 'ACTION_PSYCHOLOGICAL'
  | 'ACTION_SEXUAL'
  | 'ACTION_LABOR'
  | 'OMISSION'
  | 'RISK'
  | 'TEEN_PREGNANCY';

export interface ViolenceTypeGroup {
  category: string;
  subcategory: ViolenceSubcategory;
  label: string;
  types: ViolenceType[];
}

/**
 * Estructura de tipos de violencia agrupados por categoría
 */
export const VIOLENCE_TYPE_GROUPS: ViolenceTypeGroup[] = [
  // === VIOLENCIA EN EL ÁMBITO ESCOLAR ===
  {
    category: 'SCHOOL',
    subcategory: 'INTERPERSONAL',
    label: 'Interpersonal (Relación)',
    types: ['PEER_VIOLENCE', 'HIERARCHICAL', 'DATING_VIOLENCE', 'DISCRIMINATION'] as ViolenceType[],
  },
  {
    category: 'SCHOOL',
    subcategory: 'ACTION_TYPE',
    label: 'Tipo de Acción',
    types: ['PHYSICAL', 'PSYCHOLOGICAL'] as ViolenceType[],
  },
  {
    category: 'SCHOOL',
    subcategory: 'SELF_INFLICTED',
    label: 'Autoinfligida',
    types: ['DRUG_CONSUMPTION', 'CUTTING', 'SUICIDE', 'SELF_HARM_OTHER'] as ViolenceType[],
  },
  {
    category: 'SCHOOL',
    subcategory: 'DIGITAL',
    label: 'Digital',
    types: ['CYBERBULLYING', 'EXTORTION', 'INTIMATE_DATA_SHARING', 'DIGITAL_TRAFFICKING'] as ViolenceType[],
  },
  // === VIOLENCIA INTRAFAMILIAR ===
  {
    category: 'INTRAFAMILY',
    subcategory: 'ACTION_PHYSICAL',
    label: 'Por Acción - Física',
    types: ['PHYSICAL'] as ViolenceType[],
  },
  {
    category: 'INTRAFAMILY',
    subcategory: 'ACTION_PSYCHOLOGICAL',
    label: 'Por Acción - Psicológica',
    types: ['PSYCHOLOGICAL'] as ViolenceType[],
  },
  {
    category: 'INTRAFAMILY',
    subcategory: 'ACTION_SEXUAL',
    label: 'Por Acción - Sexual',
    types: ['RAPE', 'SEXUAL_ABUSE', 'STATUTORY_RAPE', 'TRAFFICKING'] as ViolenceType[],
  },
  {
    category: 'INTRAFAMILY',
    subcategory: 'ACTION_LABOR',
    label: 'Por Acción - Explotación Laboral',
    types: ['LABOR_EXPLOITATION'] as ViolenceType[],
  },
  {
    category: 'INTRAFAMILY',
    subcategory: 'OMISSION',
    label: 'Por Omisión o Supresión',
    types: ['NEGLECT', 'RESPONSIBILITY_OMISSION'] as ViolenceType[],
  },
  // === EMBARAZO ADOLESCENTE ===
  {
    category: 'TEEN_PREGNANCY',
    subcategory: 'TEEN_PREGNANCY',
    label: 'Embarazo Adolescente',
    types: ['TEEN_PREGNANCY'] as ViolenceType[],
  },
];

/**
 * Traduce las categorías de violencia al español
 */
export function translateViolenceCategory(category: string): string {
  const translations: Record<string, string> = {
    SCHOOL: 'Violencia en el Ámbito Escolar',
    INTRAFAMILY: 'Violencia Intrafamiliar',
    TEEN_PREGNANCY: 'Embarazo Adolescente',
  };
  return translations[category] || category;
}

/**
 * Traduce los tipos de violencia al español para mostrar en la interfaz
 */
export function translateViolenceType(type: ViolenceType | string): string {
  const translations: Record<string, string> = {
    // Escolar - Interpersonal
    PEER_VIOLENCE: 'Entre pares',
    HIERARCHICAL: 'Jerárquica',
    DATING_VIOLENCE: 'En el noviazgo',
    DISCRIMINATION: 'Discriminación',

    // Escolar - Autoinfligida
    DRUG_CONSUMPTION: 'Consumo de drogas',
    CUTTING: 'Cutting',
    SUICIDE: 'Suicidio',
    SELF_HARM_OTHER: 'Otras formas de autolesiones',

    // Escolar - Digital
    CYBERBULLYING: 'Ciberbullying',
    EXTORTION: 'Extorsión',
    INTIMATE_DATA_SHARING: 'Difusión de datos íntimos',
    DIGITAL_TRAFFICKING: 'Trata y tráfico (digital)',

    // Intrafamiliar - Física
    PHYSICAL: 'Física',

    // Intrafamiliar - Psicológica
    PSYCHOLOGICAL: 'Psicológica/Verbal',

    // Intrafamiliar - Sexual
    RAPE: 'Violación',
    SEXUAL_ABUSE: 'Abuso sexual',
    STATUTORY_RAPE: 'Estupro',
    TRAFFICKING: 'Trata y tráfico',

    // Intrafamiliar - Explotación Laboral
    LABOR_EXPLOITATION: 'Explotación laboral',

    // Intrafamiliar - Omisión
    NEGLECT: 'Negligencia',
    RESPONSIBILITY_OMISSION: 'Omisión de responsabilidades',

    // Embarazo Adolescente
    TEEN_PREGNANCY: 'Embarazo adolescente',

    // Legacy types
    VERBAL: 'Verbal',
    SEXUAL: 'Sexual',
    PROPERTY_DAMAGE: 'Daño a Propiedad',
    FAMILY_VIOLENCE: 'Violencia Familiar',
    DRUGS: 'Drogas',
    OTHER: 'Otro',
  };

  return translations[type] || type;
}

/**
 * Obtiene una descripción explicativa para cada tipo de violencia
 */
export function getViolenceTypeDescription(type: ViolenceType | string): string {
  const descriptions: Record<string, string> = {
    // Escolar - Interpersonal
    PEER_VIOLENCE: 'Violencia entre estudiantes del mismo nivel educativo, incluye agresiones físicas, verbales o psicológicas entre pares',
    HIERARCHICAL: 'Violencia ejercida desde una posición de poder o autoridad, como de estudiantes mayores a menores o de personal a estudiantes',
    DATING_VIOLENCE: 'Violencia dentro de relaciones de pareja entre adolescentes, incluye control, celos, agresiones físicas o psicológicas',
    DISCRIMINATION: 'Violencia basada en diferencias (étnicas, religiosas, orientación sexual, género, discapacidad, etc.) que genera exclusión o maltrato',
    
    // Escolar - Autoinfligida
    DRUG_CONSUMPTION: 'Consumo de sustancias psicoactivas por parte de estudiantes, que puede indicar situaciones de riesgo personal o familiar',
    CUTTING: 'Autolesión mediante cortes en el cuerpo, generalmente relacionada con problemas emocionales o psicológicos',
    SUICIDE: 'Ideación, intentos o amenazas de suicidio, requiere intervención inmediata de profesionales de salud mental',
    SELF_HARM_OTHER: 'Otras formas de autolesión (quemaduras, golpes, etc.) que indican problemas de salud mental o emocional',
    
    // Escolar - Digital
    CYBERBULLYING: 'Acoso, hostigamiento o agresión mediante medios digitales (redes sociales, mensajería, etc.)',
    EXTORTION: 'Extorsión mediante amenazas o presión a través de medios digitales para obtener dinero, favores u otros beneficios',
    INTIMATE_DATA_SHARING: 'Difusión no consentida de imágenes, videos o información íntima a través de medios digitales',
    DIGITAL_TRAFFICKING: 'Actividades de trata y tráfico de personas facilitadas o promovidas mediante medios digitales',
    
    // Intrafamiliar - Física
    PHYSICAL: 'Violencia física intrafamiliar que incluye golpes, empujones, heridas o cualquier daño corporal',
    
    // Intrafamiliar - Psicológica
    PSYCHOLOGICAL: 'Violencia psicológica intrafamiliar que incluye amenazas, humillaciones, control, manipulación emocional',
    
    // Intrafamiliar - Sexual
    RAPE: 'Violación, acto sexual forzado sin consentimiento',
    SEXUAL_ABUSE: 'Abuso sexual de cualquier tipo, incluye tocamientos, exposición indebida, acoso sexual',
    STATUTORY_RAPE: 'Estupro, relación sexual con menor de edad aprovechando su condición de vulnerabilidad',
    TRAFFICKING: 'Trata y tráfico de personas, explotación sexual o laboral de menores',
    
    // Intrafamiliar - Explotación Laboral
    LABOR_EXPLOITATION: 'Explotación laboral de menores, trabajo infantil en condiciones peligrosas o que impiden su desarrollo',
    
    // Intrafamiliar - Omisión
    NEGLECT: 'Negligencia familiar, falta de cuidado básico (alimentación, salud, educación, protección)',
    RESPONSIBILITY_OMISSION: 'Omisión de responsabilidades parentales o de cuidado, abandono de deberes como tutores',
    
    // Embarazo Adolescente
    TEEN_PREGNANCY: 'Embarazo en adolescentes, que puede estar relacionado con situaciones de riesgo, abuso o falta de educación sexual',
    
    // Legacy types
    VERBAL: 'Violencia verbal, insultos, amenazas, descalificaciones',
    SEXUAL: 'Violencia sexual de cualquier tipo',
    PROPERTY_DAMAGE: 'Daño a propiedad o pertenencias',
    FAMILY_VIOLENCE: 'Violencia familiar en general',
    DRUGS: 'Relacionado con consumo o tráfico de drogas',
    OTHER: 'Otro tipo de violencia no categorizado',
  };

  return descriptions[type] || 'Tipo de violencia reportado en el caso';
}

/**
 * Traduce el nivel de riesgo intrafamiliar al español
 */
export function translateIntrafamilyRiskLevel(level: string | null | undefined): string {
  if (!level) return 'No especificado';
  const translations: Record<string, string> = {
    LOW: 'Bajo',
    MEDIUM: 'Medio',
    HIGH: 'Alto',
  };
  return translations[level] || level;
}

/**
 * Traduce los estados de caso al español para mostrar en la interfaz
 */
export function translateCaseStatus(status: CaseStatus): string {
  const translations: Record<CaseStatus, string> = {
    DRAFT: 'Borrador',
    RECEIVED: 'Recepción Inicial',
    REGISTERED: 'Registrado',
    CLASSIFIED: 'Clasificado',
    RISK_ASSESSED: 'Valoración de Riesgo',
    REFERRED: 'Derivado',
    PROTECTION_PLAN_ACTIVE: 'Plan de Protección Activo',
    FOLLOW_UP: 'Seguimiento',
    AWAITING_COUNTER_REFERRAL: 'Esperando Contrarreferencia',
    RESOLVED: 'Resuelto',
    CLOSED: 'Cerrado',
    ARCHIVED: 'Archivado',
    DELETED_LOGICAL: 'Eliminado',
    // Legacy
    OPEN: 'Abierto',
    IN_PROGRESS: 'En Progreso',
    UNDER_REVIEW: 'En Revisión',
  };

  return translations[status] || status;
}

/**
 * Traduce las prioridades de caso al español para mostrar en la interfaz
 */
export function translateCasePriority(priority: CasePriority | string): string {
  const translations: Record<string, string> = {
    LOW: 'Baja',
    MEDIUM: 'Media',
    HIGH: 'Alta',
    URGENT: 'Urgente',
  };

  return translations[priority] || priority;
}

/**
 * Traduce la gravedad de caso al español para mostrar en la interfaz
 */
export function translateCaseSeverity(severity: CaseSeverity | null | undefined): string {
  if (!severity) return 'No especificada';
  
  const translations: Record<CaseSeverity, string> = {
    LIGHT: 'Leve',
    MEDIUM: 'Medio',
    SEVERE: 'Grave',
  };

  return translations[severity] || severity;
}

/**
 * Obtiene una descripción explicativa para cada estado de caso
 */
export function getCaseStatusDescription(status: CaseStatus): string {
  const descriptions: Record<CaseStatus, string> = {
    DRAFT: 'Caso en proceso de creación, aún no ha sido registrado oficialmente',
    RECEIVED: 'Caso recibido inicialmente, pendiente de registro formal en el sistema',
    REGISTERED: 'Caso registrado oficialmente en el sistema y asignado un número de caso',
    CLASSIFIED: 'Caso ha sido clasificado según el tipo de violencia y categoría correspondiente',
    RISK_ASSESSED: 'Se ha realizado una valoración de riesgo para determinar el nivel de peligro',
    REFERRED: 'Caso ha sido derivado a autoridades o instituciones especializadas',
    PROTECTION_PLAN_ACTIVE: 'Plan de protección está activo y se están aplicando medidas de seguridad',
    FOLLOW_UP: 'Caso en fase de seguimiento para monitorear el progreso y evolución',
    AWAITING_COUNTER_REFERRAL: 'Esperando respuesta o contrarreferencia de la institución derivada',
    RESOLVED: 'Caso ha sido resuelto y se han aplicado las medidas necesarias',
    CLOSED: 'Caso cerrado administrativamente, todas las acciones han finalizado',
    ARCHIVED: 'Caso archivado para referencia histórica, sin acciones pendientes',
    DELETED_LOGICAL: 'Caso eliminado lógicamente del sistema (soft delete)',
    // Legacy
    OPEN: 'Caso abierto y en proceso de atención',
    IN_PROGRESS: 'Caso en progreso activo, se están llevando a cabo acciones',
    UNDER_REVIEW: 'Caso bajo revisión por autoridades competentes',
  };

  return descriptions[status] || 'Estado del caso';
}

/**
 * Obtiene una descripción explicativa para cada prioridad de caso
 */
export function getCasePriorityDescription(priority: CasePriority | string): string {
  const descriptions: Record<string, string> = {
    LOW: 'Prioridad baja: el caso puede atenderse en el tiempo normal establecido',
    MEDIUM: 'Prioridad media: el caso requiere atención dentro del plazo estándar',
    HIGH: 'Prioridad alta: el caso requiere atención prioritaria y respuesta rápida',
    URGENT: 'Prioridad urgente: el caso requiere atención inmediata debido a su gravedad',
  };

  return descriptions[priority] || 'Prioridad del caso';
}

/**
 * Obtiene una descripción explicativa para cada gravedad de caso
 */
export function getCaseSeverityDescription(severity: CaseSeverity | null | undefined): string {
  if (!severity) return 'La gravedad del caso aún no ha sido evaluada';
  
  const descriptions: Record<CaseSeverity, string> = {
    LIGHT: 'Gravedad leve: incidente con consecuencias menores que pueden resolverse con intervención básica',
    MEDIUM: 'Gravedad media: incidente con consecuencias moderadas que requieren atención especializada',
    SEVERE: 'Gravedad grave: incidente con consecuencias serias que requieren intervención inmediata y medidas de protección',
  };

  return descriptions[severity] || 'Gravedad del caso';
}

/**
 * Traduce el nivel de riesgo al español para mostrar en la interfaz
 */
export function translateRiskLevel(riskLevel: RiskLevel | string | null | undefined): string {
  if (!riskLevel) return 'No especificado';
  
  const translations: Record<string, string> = {
    LOW: 'Bajo',
    MEDIUM: 'Medio',
    HIGH: 'Alto',
    CRITICAL: 'Crítico',
  };

  return translations[riskLevel] || riskLevel;
}

/**
 * Obtiene una descripción explicativa para cada nivel de riesgo
 */
export function getRiskLevelDescription(riskLevel: RiskLevel | string | null | undefined): string {
  if (!riskLevel) return 'El nivel de riesgo aún no ha sido evaluado';
  
  const descriptions: Record<string, string> = {
    LOW: 'Riesgo bajo: situación controlada con probabilidad reducida de recidiva o escalada',
    MEDIUM: 'Riesgo medio: situación que requiere monitoreo y medidas preventivas moderadas',
    HIGH: 'Riesgo alto: situación de preocupación significativa que requiere medidas de protección activas',
    CRITICAL: 'Riesgo crítico: situación de peligro inminente que requiere intervención inmediata y medidas de protección urgentes',
  };

  return descriptions[riskLevel] || 'Nivel de riesgo del caso';
}

/**
 * Traduce las ubicaciones de casos al español para mostrar en la interfaz
 */
export function translateLocation(location: string): string {
  const translations: Record<string, string> = {
    CLASSROOM: 'Sala de clases',
    HALLWAY: 'Pasillo',
    BATHROOM: 'Baño',
    PLAYGROUND: 'Patio de recreo',
    CAFETERIA: 'Cafetería',
    GYM: 'Gimnasio',
    PARKING: 'Estacionamiento',
    BUS: 'Bus escolar',
    ONLINE: 'En línea/Virtual',
    OTHER: 'Otro',
  };

  return translations[location] || location;
}

/**
 * Traduce la clasificación de drogas al español
 */
export function translateDrugClassification(classification: string): string {
  const translations: Record<string, string> = {
    LICIT: 'Lícita',
    ILLICIT: 'Ilícita',
  };
  return translations[classification] || classification;
}

/**
 * Traduce el tipo de droga al español
 */
export function translateDrugType(drugType: string): string {
  const translations: Record<string, string> = {
    TOBACCO: 'Tabaco',
    ALCOHOL: 'Alcohol',
    MARIJUANA: 'Marihuana',
    COCAINE: 'Cocaína',
    COCAINE_PASTE: 'Pasta base (PBC)',
    SYNTHETIC_DRUGS: 'Drogas sintéticas',
    INHALANTS: 'Inhalantes',
    PRESCRIPTION_ABUSE: 'Abuso de medicamentos',
    OTHER_ILLICIT: 'Otra droga ilícita',
  };
  return translations[drugType] || drugType;
}

/**
 * Traduce la situación de drogas al español
 */
export function translateDrugsSituation(situation: string): string {
  const translations: Record<string, string> = {
    PRESENCE: 'Presencia de droga (sin propietario)',
    POSSESSION_LICIT: 'Posesión de droga lícita',
    POSSESSION_ILLICIT: 'Posesión de droga ilícita',
    CONSUMPTION_SIMPLE: 'Consumo detectado (sin intoxicación)',
    CONSUMPTION_INTOXICATION: 'Consumo con intoxicación',
    HELP_REQUEST: 'Solicitud de ayuda por consumo',
    TRAFFICKING_SUSPECTED: 'Presunción de venta/microtráfico',
  };
  return translations[situation] || situation;
}

/**
 * Traduce el método de detección al español
 */
export function translateDetectionMethod(method: string): string {
  const translations: Record<string, string> = {
    VICTIM_REPORT: 'Relato de la víctima',
    DIRECT_OBSERVATION: 'Observación directa',
    THIRD_PARTY_REPORT: 'Relato de terceros',
  };
  return translations[method] || method;
}

/**
 * Traduce el tipo de agresor al español
 */
export function translateAggressorType(type: string): string {
  const translations: Record<string, string> = {
    STUDENT: 'Estudiante',
    TEACHER: 'Docente',
    DIRECTOR: 'Director',
    ADMINISTRATIVE_STAFF: 'Personal administrativo',
    EXTERNAL_PERSON: 'Persona externa',
    FAMILY_MEMBER: 'Familiar',
    OTHER: 'Otro',
  };
  return translations[type] || type;
}

/**
 * Traduce el nivel educativo al español
 */
export function translateSchoolLevel(level: string): string {
  const translations: Record<string, string> = {
    INICIAL: 'Inicial',
    PRIMARIA: 'Primaria',
    SECUNDARIA: 'Secundaria',
    EDUCACION_ESPECIAL: 'Educación Especial',
    EDUCACION_DE_ADULTOS: 'Educación de Personas Jóvenes y Adultas',
  };
  return translations[level] || level;
}

/**
 * Traduce el grado/curso al español
 */
export function translateGrade(grade: string): string {
  const translations: Record<string, string> = {
    // Inicial
    PRIMERO_DE_INICIAL: '1ro de Inicial',
    SEGUNDO_DE_INICIAL: '2do de Inicial',
    // Primaria
    PRIMERO_DE_PRIMARIA: '1ro de Primaria',
    SEGUNDO_DE_PRIMARIA: '2do de Primaria',
    TERCERO_DE_PRIMARIA: '3ro de Primaria',
    CUARTO_DE_PRIMARIA: '4to de Primaria',
    QUINTO_DE_PRIMARIA: '5to de Primaria',
    SEXTO_DE_PRIMARIA: '6to de Primaria',
    // Secundaria
    PRIMERO_DE_SECUNDARIA: '1ro de Secundaria',
    SEGUNDO_DE_SECUNDARIA: '2do de Secundaria',
    TERCERO_DE_SECUNDARIA: '3ro de Secundaria',
    CUARTO_DE_SECUNDARIA: '4to de Secundaria',
    QUINTO_DE_SECUNDARIA: '5to de Secundaria',
    SEXTO_DE_SECUNDARIA: '6to de Secundaria',
    // Educación Especial
    EDUCACION_ESPECIAL: 'Educación Especial',
    // Educación de Adultos
    EDUCACION_DE_ADULTOS: 'Educación de Personas Jóvenes y Adultas',
  };
  return translations[grade] || grade;
}

/**
 * Obtiene el badge color para cada tipo de violencia
 */
export function getViolenceTypeBadgeColor(type: ViolenceType | string): string {
  const colors: Record<string, string> = {
    // Escolar - Interpersonal (tonos azules/verdes)
    PEER_VIOLENCE: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    HIERARCHICAL: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300',
    DATING_VIOLENCE: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300',
    DISCRIMINATION: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',

    // Escolar - Autoinfligida (tonos morados/índigo)
    DRUG_CONSUMPTION: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    CUTTING: 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-300',
    SUICIDE: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
    SELF_HARM_OTHER: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900 dark:text-fuchsia-300',

    // Escolar - Digital (tonos azul oscuro)
    CYBERBULLYING: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300',
    EXTORTION: 'bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-300',
    INTIMATE_DATA_SHARING: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
    DIGITAL_TRAFFICKING: 'bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-300',

    // Intrafamiliar - Física (rojo)
    PHYSICAL: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',

    // Intrafamiliar - Psicológica (morado)
    PSYCHOLOGICAL: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',

    // Intrafamiliar - Sexual (rosa/rojo)
    RAPE: 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300',
    SEXUAL_ABUSE: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300',
    STATUTORY_RAPE: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    TRAFFICKING: 'bg-red-200 text-red-900 dark:bg-red-800 dark:text-red-200',

    // Intrafamiliar - Explotación Laboral (naranja)
    LABOR_EXPLOITATION: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',

    // Intrafamiliar - Omisión (ámbar)
    NEGLECT: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300',
    RESPONSIBILITY_OMISSION: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',

    // Embarazo Adolescente (esmeralda)
    TEEN_PREGNANCY: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300',

    // Legacy types
    VERBAL: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    SEXUAL: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-300',
    PROPERTY_DAMAGE: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300',
    FAMILY_VIOLENCE: 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300',
    DRUGS: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    OTHER: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300',
  };

  return colors[type] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
}

/**
 * Obtiene el badge color para cada estado de caso
 */
export function getCaseStatusBadgeColor(status: CaseStatus): string {
  const colors: Record<CaseStatus, string> = {
    DRAFT: 'bg-stone-100 text-stone-800 dark:bg-stone-900 dark:text-stone-300',
    RECEIVED: 'bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-300',
    REGISTERED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    CLASSIFIED: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-300',
    RISK_ASSESSED: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300',
    REFERRED: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    PROTECTION_PLAN_ACTIVE: 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-300',
    FOLLOW_UP: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    AWAITING_COUNTER_REFERRAL: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
    RESOLVED: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    CLOSED: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300',
    ARCHIVED: 'bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-300',
    DELETED_LOGICAL: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    // Legacy
    OPEN: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    IN_PROGRESS: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    UNDER_REVIEW: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  };

  return colors[status] || colors.OPEN;
}

/**
 * Obtiene el badge color para cada prioridad de caso
 */
export function getCasePriorityBadgeColor(priority: CasePriority): string {
  const colors: Record<CasePriority, string> = {
    LOW: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    URGENT: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  };

  return colors[priority] || colors.MEDIUM;
}

/**
 * Obtiene el badge color para cada gravedad de caso
 */
export function getCaseSeverityBadgeColor(severity: CaseSeverity | null | undefined): string {
  if (!severity) return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
  
  const colors: Record<CaseSeverity, string> = {
    LIGHT: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    SEVERE: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  };

  return colors[severity] || colors.MEDIUM;
}

/**
 * Obtiene el badge color para cada nivel de riesgo
 */
export function getRiskLevelBadgeColor(riskLevel: RiskLevel | null | undefined): string {
  if (!riskLevel) return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
  
  const colors: Record<RiskLevel, string> = {
    LOW: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    MEDIUM: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    HIGH: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    CRITICAL: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  };

  return colors[riskLevel] || colors.MEDIUM;
}

/**
 * Traduce la severidad de alertas al español para mostrar en la interfaz
 */
export function translateAlertSeverity(severity: string): string {
  const translations: Record<string, string> = {
    LOW: 'Baja',
    MEDIUM: 'Media',
    HIGH: 'Alta',
    CRITICAL: 'Crítica',
  };
  return translations[severity] || severity;
}

/**
 * Traduce el estado de alertas al español para mostrar en la interfaz
 */
export function translateAlertStatus(status: string): string {
  const translations: Record<string, string> = {
    OPEN: 'Abierta',
    ACKNOWLEDGED: 'Reconocida',
    IN_PROGRESS: 'En Progreso',
    RESOLVED: 'Resuelta',
    ESCALATED: 'Escalada',
    DISMISSED: 'Descartada',
  };
  return translations[status] || status;
}

/**
 * Traduce el tipo de alerta al español para mostrar en la interfaz
 */
export function translateAlertType(alertType: string): string {
  const translations: Record<string, string> = {
    SLA_VIOLATION: 'Violación SLA',
    REFERRAL_OVERDUE: 'Derivación Vencida',
    PROTECTION_MEASURE_OVERDUE: 'Medida de Protección Vencida',
    FOLLOW_UP_OVERDUE: 'Seguimiento Vencido',
    ALTERNATE_ROLE_ACTIVATED: 'Rol Alterno Activado',
    COUNTER_REFERRAL_MISSING: 'Contrarreferencia Faltante',
    FELCN_NO_SHOW: 'FELCN No Llegó',
    SEVERE_CASE_NO_REFERRAL: 'Caso Grave Sin Derivación',
    SYSTEM: 'Alerta del Sistema',
  };
  return translations[alertType] || alertType;
}

/**
 * Traduce el estado de derivación al español para mostrar en la interfaz
 */
export function translateReferralStatus(status: string): string {
  const translations: Record<string, string> = {
    PENDING: 'Pendiente',
    SENT: 'Enviada',
    ACKNOWLEDGED: 'Reconocida',
    IN_PROGRESS: 'En Progreso',
    RESPONDED: 'Respondida',
    CLOSED: 'Cerrada',
  };
  return translations[status] || status;
}

/**
 * Traduce el tipo de derivación al español para mostrar en la interfaz
 */
export function translateReferralType(type: string): string {
  const translations: Record<string, string> = {
    DNA: 'DNA - Defensoría de la Niñez y Adolescencia',
    SLIM: 'SLIM - Servicio Legal Integral Municipal',
    MP: 'MP - Ministerio Público',
    SALUD: 'Salud - Servicios de Salud',
    DDE: 'DDE - Dirección Departamental de Educación',
    FELCN: 'FELCN - Fuerza Especial de Lucha Contra el Narcotráfico',
    PROTECTION_SERVICES: 'Servicios de Protección',
    CAP_INTERNAL: 'CAP - Comisión de Convivencia Pacífica',
  };
  return translations[type] || type;
}

/**
 * Traduce el tipo de entidad al español para mostrar en la interfaz
 */
export function translateEntityType(entityType: string): string {
  const translations: Record<string, string> = {
    Case: 'Caso',
    User: 'Usuario',
    School: 'Colegio',
    Referral: 'Derivación',
    Alert: 'Alerta',
  };
  return translations[entityType] || entityType;
}

/**
 * Traduce la visibilidad de la biblioteca al español
 */
export function translateLibraryVisibility(visibility: LibraryVisibility | string): string {
  const translations: Record<string, string> = {
    PUBLIC: 'Público',
    PRIVATE: 'Privado',
  };
  return translations[visibility] || visibility;
}

/**
 * Obtiene el badge color para la visibilidad de la biblioteca
 */
export function getLibraryVisibilityBadgeColor(visibility: LibraryVisibility): string {
  const colors: Record<LibraryVisibility, string> = {
    PUBLIC: 'bg-green-500/10 text-green-700 border-green-500/20 dark:bg-green-500/20 dark:text-green-400 dark:border-green-500/30',
    PRIVATE: 'bg-blue-500/10 text-blue-700 border-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-500/30',
  };
  return colors[visibility] || colors.PRIVATE;
}

// ============================================
// Protocol Route Functions
// ============================================

/**
 * Traduce el nombre de la ruta de protocolo al español
 */
export function translateProtocolRoute(route: ProtocolRoute | string | null | undefined): string {
  if (!route) return 'No especificada';

  const translations: Record<string, string> = {
    RUTA_1: 'Ruta 1 - Violencia Física y Psicológica',
    RUTA_2: 'Ruta 2 - Violencia Sexual',
    RUTA_3: 'Ruta 3 - Violencia por Personal del SEP',
  };
  return translations[route] || route;
}

/**
 * Obtiene la descripción corta de la ruta
 */
export function getRouteShortDescription(route: ProtocolRoute | string | null | undefined): string {
  if (!route) return '';

  const descriptions: Record<string, string> = {
    RUTA_1: 'Actuación en casos de violencia física y psicológica contra estudiantes',
    RUTA_2: 'Actuación en casos de violencia sexual contra estudiantes',
    RUTA_3: 'Proceso administrativo por presunta comisión de delitos por personal del SEP',
  };
  return descriptions[route] || '';
}

/**
 * Obtiene el color del badge para cada ruta de protocolo
 */
export function getRouteBadgeColor(route: ProtocolRoute | string | null | undefined): string {
  if (!route) return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';

  const colors: Record<string, string> = {
    RUTA_1: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700',
    RUTA_2: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-900 dark:text-rose-300 dark:border-rose-700',
    RUTA_3: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-700',
  };
  return colors[route] || 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300';
}

/**
 * Obtiene el color del indicador de ruta (para el visual stepper)
 */
export function getRouteColor(route: ProtocolRoute | string | null | undefined): { bg: string; text: string; border: string; accent: string } {
  if (!route) return { bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-800 dark:text-gray-200', border: 'border-gray-300 dark:border-gray-600', accent: 'bg-gray-500' };

  const colors: Record<string, { bg: string; text: string; border: string; accent: string }> = {
    RUTA_1: { bg: 'bg-blue-50 dark:bg-blue-950', text: 'text-blue-800 dark:text-blue-200', border: 'border-blue-300 dark:border-blue-700', accent: 'bg-blue-500' },
    RUTA_2: { bg: 'bg-rose-50 dark:bg-rose-950', text: 'text-rose-800 dark:text-rose-200', border: 'border-rose-300 dark:border-rose-700', accent: 'bg-rose-500' },
    RUTA_3: { bg: 'bg-amber-50 dark:bg-amber-950', text: 'text-amber-800 dark:text-amber-200', border: 'border-amber-300 dark:border-amber-700', accent: 'bg-amber-500' },
  };
  return colors[route] || { bg: 'bg-gray-100 dark:bg-gray-800', text: 'text-gray-800 dark:text-gray-200', border: 'border-gray-300 dark:border-gray-600', accent: 'bg-gray-500' };
}

/**
 * Traduce el estado de un paso de ruta
 */
export function translateRouteStepStatus(status: RouteStepStatus | string): string {
  const translations: Record<string, string> = {
    pending: 'Pendiente',
    in_progress: 'En progreso',
    completed: 'Completado',
    skipped: 'Omitido',
  };
  return translations[status] || status;
}

/**
 * Determina la ruta de protocolo basada en los tipos de violencia
 * RUTA 1: Violencia física y psicológica
 * RUTA 2: Violencia sexual
 * RUTA 3: Violencia cometida por personal del SEP (requires aggressor type check)
 */
export function determineProtocolRoute(
  violenceTypes: (ViolenceType | string)[],
  aggressorIsStaff?: boolean
): ProtocolRoute {
  // RUTA 3: If aggressor is SEP staff (director, teacher, administrative)
  if (aggressorIsStaff) {
    return 'RUTA_3';
  }

  // RUTA 2: Sexual violence types
  const sexualViolenceTypes: string[] = [
    'RAPE',
    'SEXUAL_ABUSE',
    'STATUTORY_RAPE',
    'TRAFFICKING',
    'DIGITAL_TRAFFICKING',
    'INTIMATE_DATA_SHARING',
    'SEXUAL', // legacy
  ];

  if (violenceTypes.some(type => sexualViolenceTypes.includes(type as string))) {
    return 'RUTA_2';
  }

  // RUTA 1: Physical and psychological violence (default)
  return 'RUTA_1';
}

/**
 * Inicializa los pasos de la ruta con estado pendiente
 */
export function initializeRouteSteps(route: ProtocolRoute): RouteStep[] {
  const steps = ROUTE_STEPS[route];
  return steps.map((step, index) => ({
    ...step,
    status: index === 0 ? 'in_progress' : 'pending' as RouteStepStatus,
  }));
}
