"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  ViolenceType,
  CaseStatus,
  CasePriority,
  CaseSeverity,
  RiskLevel,
  Gender,
  DrugClassification,
  DrugType,
  DrugsSituation,
  DetectionMethod,
  AggressorType,
} from "@prisma/client";

// Define constants for Dropdowns to avoid "Cannot convert undefined or null to object" errors
// if Prisma Enums are not correctly loaded in the client bundle.
const DRUG_CLASSIFICATION_OPTIONS = ["LICIT", "ILLICIT"];

const DRUG_TYPE_OPTIONS = [
  "TOBACCO",
  "ALCOHOL",
  "MARIJUANA",
  "COCAINE",
  "COCAINE_PASTE",
  "SYNTHETIC_DRUGS",
  "INHALANTS",
  "PRESCRIPTION_ABUSE",
  "OTHER_ILLICIT",
];

const DRUG_SITUATION_OPTIONS = [
  "PRESENCE",
  "POSSESSION_LICIT",
  "POSSESSION_ILLICIT",
  "CONSUMPTION_SIMPLE",
  "CONSUMPTION_INTOXICATION",
  "HELP_REQUEST",
  "TRAFFICKING_SUSPECTED",
];

const AGGRESSOR_TYPE_OPTIONS = [
  "STUDENT",
  "TEACHER",
  "DIRECTOR",
  "ADMINISTRATIVE_STAFF",
  "EXTERNAL_PERSON",
  "FAMILY_MEMBER",
  "OTHER",
];
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import {
  Loader2,
  Wand2,
  X,
  Upload,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Save,
  Sparkles,
  CheckCircle2,
  Cloud,
  CloudOff,
} from "lucide-react";
import {
  translateCaseStatus,
  translateCasePriority,
  translateRiskLevel,
  translateDrugClassification,
  translateDrugType,
  translateDrugsSituation,
  translateAggressorType,
  VIOLENCE_TYPE_GROUPS,
} from "@/lib/translations";
import { ViolenceTypeDropdowns } from "@/components/cases/ViolenceTypeDropdowns";
import {
  validateEvidenceFile,
  formatFileSize,
  getFileIcon,
  type UploadedFile,
} from "@/lib/storage";
import {
  AIAnalysisPanel,
  type AIAnalysisResult,
} from "@/components/cases/AIAnalysisPanel";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface AggressorData {
  name: string;
  rude: string;
  internalCode: string;
  level: string;
  section: string;
  age: string;
  grade: string;
  gender: Gender | "";
  description: string;
  relationshipToVictim: string;
  type: AggressorType | undefined;
  isDirectorAggressor: boolean;
}

// Type for case data when editing
interface CaseDataType {
  id: string;
  incidentDate?: string | Date | null;
  incidentTime?: string | null;
  violenceType?: ViolenceType | null;
  violenceTypes?: ViolenceType[] | null;
  intrafamilyRiskLevel?: string | null;
  description?: string | null;
  location?: string | null;
  customLocation?: string | null;
  victimName?: string | null;
  victimRude?: string | null;
  victimInternalCode?: string | null;
  victimLevel?: string | null;
  victimSection?: string | null;
  victimAge?: number | null;
  victimGrade?: string | null;
  victimGender?: Gender | null;

  // Aggressors list
  aggressors?:
    | {
        name?: string | null;
        rude?: string | null;
        internalCode?: string | null;
        level?: string | null;
        section?: string | null;
        age?: number | null;
        grade?: string | null;
        gender?: Gender | null;
        description?: string | null;
        relationshipToVictim?: string | null;
        type?: AggressorType | null;
        isDirectorAggressor?: boolean | null;
      }[]
    | null;

  drugClassification?: DrugClassification | null;
  drugType?: DrugType | null;
  drugsSituation?: DrugsSituation | null;
  substanceCustodyDetails?: string | null;
  isLicitDrugDestroyed?: boolean | null;
  licitDrugDestructionDate?: string | Date | null;
  requiresMedicalAttention?: boolean | null;
  felcnArrivalTime?: string | null;
  felcnNoShow?: boolean | null;
  detectionMethod?: DetectionMethod | null;
  witnesses?: string | null;
  status?: CaseStatus | null;
  priority?: CasePriority | null;
  severity?: CaseSeverity | null;
  riskLevel?: RiskLevel | null;
  evidenceFiles?: UploadedFile[] | null;
  aiAnalysisData?: any | null; // AI analysis data from saved draft
}

// Type for Zod validation issue
interface ZodIssue {
  path: (string | number)[];
  message: string;
}

interface CaseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseData?: CaseDataType | null;
  schoolId?: string;
  onSuccess?: () => void;
}

const LOCATION_OPTIONS = [
  { value: "CLASSROOM", label: "Sala de clases" },
  { value: "HALLWAY", label: "Pasillo" },
  { value: "BATHROOM", label: "Baño" },
  { value: "PLAYGROUND", label: "Patio de recreo" },
  { value: "CAFETERIA", label: "Cafetería" },
  { value: "GYM", label: "Gimnasio" },
  { value: "PARKING", label: "Estacionamiento" },
  { value: "BUS", label: "Bus escolar" },
  { value: "ONLINE", label: "En línea/Virtual" },
  { value: "OTHER", label: "Otro" },
];

const WIZARD_STEPS = [
  { id: 1, name: "Incidente", description: "Detalles del incidente" },
  { id: 2, name: "Víctima", description: "Datos de la víctima" },
  { id: 3, name: "Agresor", description: "Datos del agresor" },
  { id: 4, name: "Evidencia", description: "Testigos y archivos" },
];

// School level and grade options for selects (stored as plain text in DB)
const SCHOOL_LEVEL_OPTIONS = [
  { value: "INICIAL", label: "Inicial" },
  { value: "PRIMARIA", label: "Primaria" },
  { value: "SECUNDARIA", label: "Secundaria" },
  { value: "EDUCACION_ESPECIAL", label: "Educación Especial" },
  {
    value: "EDUCACION_DE_ADULTOS",
    label: "Educación de Personas Jóvenes y Adultas",
  },
];

const GRADE_OPTIONS_BY_LEVEL: Record<
  string,
  { value: string; label: string }[]
> = {
  INICIAL: [
    { value: "PRIMERO_DE_INICIAL", label: "1ro de Inicial" },
    { value: "SEGUNDO_DE_INICIAL", label: "2do de Inicial" },
  ],
  PRIMARIA: [
    { value: "PRIMERO_DE_PRIMARIA", label: "1ro de Primaria" },
    { value: "SEGUNDO_DE_PRIMARIA", label: "2do de Primaria" },
    { value: "TERCERO_DE_PRIMARIA", label: "3ro de Primaria" },
    { value: "CUARTO_DE_PRIMARIA", label: "4to de Primaria" },
    { value: "QUINTO_DE_PRIMARIA", label: "5to de Primaria" },
    { value: "SEXTO_DE_PRIMARIA", label: "6to de Primaria" },
  ],
  SECUNDARIA: [
    { value: "PRIMERO_DE_SECUNDARIA", label: "1ro de Secundaria" },
    { value: "SEGUNDO_DE_SECUNDARIA", label: "2do de Secundaria" },
    { value: "TERCERO_DE_SECUNDARIA", label: "3ro de Secundaria" },
    { value: "CUARTO_DE_SECUNDARIA", label: "4to de Secundaria" },
    { value: "QUINTO_DE_SECUNDARIA", label: "5to de Secundaria" },
    { value: "SEXTO_DE_SECUNDARIA", label: "6to de Secundaria" },
  ],
  EDUCACION_ESPECIAL: [
    { value: "EDUCACION_ESPECIAL", label: "Educación Especial" },
  ],
  EDUCACION_DE_ADULTOS: [
    {
      value: "EDUCACION_DE_ADULTOS",
      label: "Educación de Personas Jóvenes y Adultas",
    },
  ],
};

export function CaseModal({
  open,
  onOpenChange,
  caseData,
  schoolId,
  onSuccess,
}: CaseModalProps) {
  const [loading, setLoading] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [improvingText, setImprovingText] = useState(false);
  const [aiExtractedFields, setAiExtractedFields] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [aiAnalysisResult, setAiAnalysisResult] =
    useState<AIAnalysisResult | null>(null);
  // Store the original AI analysis even if rejected, to save it with rejection status
  const [originalAiAnalysis, setOriginalAiAnalysis] =
    useState<AIAnalysisResult | null>(null);
  // Track how the analysis was accepted: 'accepted', 'partially_accepted', or 'rejected'
  const [aiAcceptanceType, setAiAcceptanceType] = useState<'accepted' | 'partially_accepted' | 'rejected' | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [showDirectorAggressorWarning, setShowDirectorAggressorWarning] =
    useState(false);
  const [allowSubmit, setAllowSubmit] = useState(false);
  
  // Auto-save states
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const draftCaseIdRef = useRef<string | null>(null); // Store the ID of the draft case once saved
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Debug logging for step changes
  useEffect(() => {
    console.log(`🔄 Step changed to: ${currentStep}`);
    if (currentStep === 4) {
      console.log(
        `📋 Reached step 4 (Evidence). Button should show "Crear Caso"`
      );
      // Reset submit flag when entering step 4
      setAllowSubmit(false);
    }
  }, [currentStep]);

  const [formData, setFormData] = useState({
    incidentDate: "",
    incidentTime: "",
    violenceType: "PEER_VIOLENCE" as ViolenceType, // Primary violence type for backwards compatibility
    violenceTypes: [] as ViolenceType[], // Multiple violence types
    intrafamilyRiskLevel: "" as string, // Risk level for intrafamily violence
    description: "",
    location: "CLASSROOM",
    customLocation: "",

    // Victim information - anonymized
    victimName: "",
    victimRude: "",
    victimInternalCode: "",
    victimLevel: "",
    victimSection: "",
    victimAge: "",
    victimGrade: "",
    victimGender: "" as Gender | "",

    // Aggressor information - array
    aggressors: [] as AggressorData[],

    // Drugs-specific fields
    drugClassification: undefined as DrugClassification | undefined,
    drugType: undefined as DrugType | undefined,
    drugsSituation: undefined as DrugsSituation | undefined,
    substanceCustodyDetails: "",
    isLicitDrugDestroyed: false,
    licitDrugDestructionDate: "",
    requiresMedicalAttention: false,
    felcnArrivalTime: "",
    felcnNoShow: false,

    // Detection method
    detectionMethod: undefined as DetectionMethod | undefined,

    witnesses: "",
    status: "OPEN" as CaseStatus,
    priority: "MEDIUM" as CasePriority,
    severity: undefined as CaseSeverity | undefined,
    riskLevel: undefined as RiskLevel | undefined,
  });

  // Reset step and AI-extracted fields when modal opens/closes
  useEffect(() => {
    if (!open) {
      setCurrentStep(1);
      setAiExtractedFields([]);
    }
  }, [open]);

  // Load case data when editing
  useEffect(() => {
    if (caseData) {
      setFormData({
        incidentDate: caseData.incidentDate
          ? new Date(caseData.incidentDate).toISOString().split("T")[0]
          : "",
        incidentTime: caseData.incidentTime || "",
        violenceType:
          caseData.violenceType || ("PEER_VIOLENCE" as ViolenceType),
        violenceTypes:
          (caseData.violenceTypes as ViolenceType[]) ||
          (caseData.violenceType ? [caseData.violenceType] : []),
        intrafamilyRiskLevel: caseData.intrafamilyRiskLevel || "",
        description: caseData.description || "",
        location: caseData.location || "CLASSROOM",
        customLocation: caseData.customLocation || "",

        // Victim information
        victimName: caseData.victimName || "",
        victimRude: caseData.victimRude || "",
        victimInternalCode: caseData.victimInternalCode || "",
        victimLevel: caseData.victimLevel || "",
        victimSection: caseData.victimSection || "",
        victimAge: caseData.victimAge?.toString() || "",
        victimGrade: caseData.victimGrade || "",
        victimGender: caseData.victimGender || "",

        // Aggressor information
        aggressors: caseData.aggressors?.map(a => ({
          name: a.name || "",
          rude: a.rude || "",
          internalCode: a.internalCode || "",
          level: a.level || "",
          section: a.section || "",
          age: a.age?.toString() || "",
          grade: a.grade || "",
          gender: a.gender || ("" as Gender | ""),
          description: a.description || "",
          relationshipToVictim: a.relationshipToVictim || "",
          type: a.type || undefined,
          isDirectorAggressor: a.isDirectorAggressor || false,
        })) || [
          {
            name: "",
            rude: "",
            internalCode: "",
            level: "",
            section: "",
            age: "",
            grade: "",
            gender: "" as Gender | "",
            description: "",
            relationshipToVictim: "",
            type: undefined,
            isDirectorAggressor: false,
          },
        ],

        // Drugs-specific fields
        drugClassification: caseData.drugClassification || undefined,
        drugType: caseData.drugType || undefined,
        drugsSituation: caseData.drugsSituation || undefined,
        substanceCustodyDetails: caseData.substanceCustodyDetails || "",
        isLicitDrugDestroyed: caseData.isLicitDrugDestroyed || false,
        licitDrugDestructionDate: caseData.licitDrugDestructionDate
          ? new Date(caseData.licitDrugDestructionDate)
              .toISOString()
              .split("T")[0]
          : "",
        requiresMedicalAttention: caseData.requiresMedicalAttention || false,
        felcnArrivalTime: caseData.felcnArrivalTime || "",
        felcnNoShow: caseData.felcnNoShow || false,

        // Detection method
        detectionMethod: caseData.detectionMethod || undefined,

        witnesses: caseData.witnesses || "",
        status: caseData.status || "OPEN",
        priority: caseData.priority || "MEDIUM",
        severity: caseData.severity || undefined,
        riskLevel: caseData.riskLevel || undefined,
      });
      setUploadedFiles(caseData.evidenceFiles || []);
      setSelectedFiles([]);

      // Restore AI analysis data if it exists (from draft or previous analysis)
      if (caseData.aiAnalysisData) {
        console.log(
          "📊 Restoring AI analysis from saved case:",
          caseData.aiAnalysisData
        );
        const savedAnalysis = caseData.aiAnalysisData as AIAnalysisResult;
        // Restore original analysis for potential re-use
        setOriginalAiAnalysis(savedAnalysis);
        // Restore acceptance type from saved data
        const savedAcceptanceStatus = (savedAnalysis as any).acceptanceStatus;
        if (savedAcceptanceStatus) {
          setAiAcceptanceType(savedAcceptanceStatus as 'accepted' | 'partially_accepted' | 'rejected');
        }
        // Only set as active if it was accepted or partially accepted
        if (savedAcceptanceStatus !== 'rejected') {
          setAiAnalysisResult(savedAnalysis);
        }
        if (savedAnalysis.extractedFields) {
          setAiExtractedFields(savedAnalysis.extractedFields);
        }
      }
    } else {
      // Reset form when creating new
      const now = new Date();
      // Use local date to avoid timezone issues
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      setFormData({
        incidentDate: `${year}-${month}-${day}`,
        incidentTime: now.toTimeString().slice(0, 5),
        violenceType: "PEER_VIOLENCE" as ViolenceType,
        violenceTypes: [] as ViolenceType[],
        intrafamilyRiskLevel: "",
        description: "",
        location: "CLASSROOM",
        customLocation: "",

        // Victim information
        victimName: "",
        victimRude: "",
        victimInternalCode: "",
        victimLevel: "",
        victimSection: "",
        victimAge: "",
        victimGrade: "",
        victimGender: "",

        // Aggressor information
        aggressors: [
          {
            name: "",
            rude: "",
            internalCode: "",
            level: "",
            section: "",
            age: "",
            grade: "",
            gender: "" as Gender | "",
            description: "",
            relationshipToVictim: "",
            type: undefined,
            isDirectorAggressor: false,
          },
        ],

        // Drugs-specific fields
        drugClassification: undefined,
        drugType: undefined,
        drugsSituation: undefined,
        substanceCustodyDetails: "",
        isLicitDrugDestroyed: false,
        licitDrugDestructionDate: "",
        requiresMedicalAttention: false,
        felcnArrivalTime: "",
        felcnNoShow: false,

        // Detection method
        detectionMethod: undefined,

        witnesses: "",
        status: "OPEN",
        priority: "MEDIUM",
        severity: undefined,
        riskLevel: undefined,
      });
      setUploadedFiles([]);
      setSelectedFiles([]);
    }
  }, [caseData, open]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    // Validate each file
    const validFiles: File[] = [];
    for (const file of files) {
      const validation = validateEvidenceFile(file);
      if (!validation.valid) {
        toast({
          title: `Error con ${file.name}`,
          description: validation.error,
          variant: "destructive",
        });
      } else {
        validFiles.push(file);
      }
    }

    setSelectedFiles(prev => [...prev, ...validFiles]);
    // Reset input
    e.target.value = "";
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeUploadedFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Handle accepting all AI analysis results (classification + extraction)
  const handleAcceptAllAIAnalysis = (result: AIAnalysisResult) => {
    console.log("🤖 Applying AI Analysis:", result);
    // Store the original analysis - will be marked as 'accepted' when saved
    setOriginalAiAnalysis(result);
    const updatedFormData = { ...formData };

    // Apply classification results
    updatedFormData.severity = result.suggestedSeverity;
    updatedFormData.priority = result.suggestedPriority;
    updatedFormData.riskLevel = result.suggestedRiskLevel;

    if (
      result.suggestedViolenceTypes &&
      result.suggestedViolenceTypes.length > 0
    ) {
      updatedFormData.violenceTypes = result.suggestedViolenceTypes;
      updatedFormData.violenceType = result.suggestedViolenceTypes[0];
    }

    // Apply extraction results if available
    if (result.extractedData) {
      const data = result.extractedData;
      console.log("📊 Extracted Data:", data);

      // Victim information
      if (data.victimName) {
        updatedFormData.victimName = data.victimName;
        console.log("✅ Set victimName:", data.victimName);
      }
      if (data.victimAge) {
        updatedFormData.victimAge = String(data.victimAge);
        console.log("✅ Set victimAge:", data.victimAge);
      }
      if (data.victimGender) {
        updatedFormData.victimGender = data.victimGender;
        console.log("✅ Set victimGender:", data.victimGender);
      }
      if (data.victimLevel) {
        updatedFormData.victimLevel = data.victimLevel;
        console.log("✅ Set victimLevel:", data.victimLevel);
      }
      if (data.victimGrade) {
        updatedFormData.victimGrade = data.victimGrade;
        console.log("✅ Set victimGrade:", data.victimGrade);
      }

      // Location
      if (data.location) {
        updatedFormData.location = data.location;
        console.log("✅ Set location:", data.location);
      }
      if (data.customLocation) {
        updatedFormData.customLocation = data.customLocation;
        console.log("✅ Set customLocation:", data.customLocation);
      }
      if (data.detectionMethod) {
        updatedFormData.detectionMethod = data.detectionMethod;
        console.log("✅ Set detectionMethod:", data.detectionMethod);
      }

      // Drugs info
      if (data.drugClassification) {
        updatedFormData.drugClassification = data.drugClassification;
        console.log("✅ Set drugClassification:", data.drugClassification);
      }
      if (data.drugType) {
        updatedFormData.drugType = data.drugType;
        console.log("✅ Set drugType:", data.drugType);
      }
      if (data.drugsSituation) {
        updatedFormData.drugsSituation = data.drugsSituation;
        console.log("✅ Set drugsSituation:", data.drugsSituation);
      }
      if (data.requiresMedicalAttention !== undefined) {
        updatedFormData.requiresMedicalAttention =
          data.requiresMedicalAttention;
        console.log(
          "✅ Set requiresMedicalAttention:",
          data.requiresMedicalAttention
        );
      }

      // Aggressors
      if (data.aggressors && data.aggressors.length > 0) {
        console.log("👥 Processing aggressors:", data.aggressors);
        updatedFormData.aggressors = data.aggressors.map((a, idx) => {
          const mapped = {
            name: a.name || "",
            rude: "",
            internalCode: "",
            level: a.level || "",
            section: "",
            age: a.age ? String(a.age) : "",
            grade: a.grade || "",
            gender: a.gender || ("" as Gender | ""),
            description: a.description || "",
            relationshipToVictim: a.relationshipToVictim || "",
            type: a.type || undefined,
            isDirectorAggressor: a.isDirectorAggressor || false,
          };
          console.log(`✅ Aggressor ${idx + 1}:`, mapped);
          return mapped;
        });
      }
    }

    console.log("📝 Final Form Data:", updatedFormData);
    setFormData(updatedFormData);
    setAiAnalysisResult(result);
    setAiExtractedFields(result.extractedFields || []);
    setAiAcceptanceType('accepted');

    toast({
      title: "Análisis aplicado",
      description: `Se aplicaron clasificación y ${result.extractedFields?.length || 0} campos extraídos. Navega a los siguientes pasos para ver los datos.`,
    });
  };

  // Handle accepting only classification results
  const handleAcceptClassificationOnly = (result: AIAnalysisResult) => {
    // Store the original analysis - will be marked as 'partially_accepted' when saved
    setOriginalAiAnalysis(result);
    setFormData(prev => ({
      ...prev,
      severity: result.suggestedSeverity,
      priority: result.suggestedPriority,
      riskLevel: result.suggestedRiskLevel,
      ...(result.suggestedViolenceTypes &&
        result.suggestedViolenceTypes.length > 0 && {
          violenceTypes: result.suggestedViolenceTypes,
          violenceType: result.suggestedViolenceTypes[0],
        }),
    }));
    setAiAnalysisResult(result);

    // Mark classification fields as AI-extracted for blue highlighting
    setAiExtractedFields(prev => [
      ...prev,
      "severity",
      "priority",
      "riskLevel",
      ...(result.suggestedViolenceTypes &&
      result.suggestedViolenceTypes.length > 0
        ? ["violenceType"]
        : []),
    ]);

    setAiAcceptanceType('partially_accepted');
    toast({
      title: "Clasificación aplicada",
      description: "Se aplicó solo la clasificación del caso",
    });
  };

  // Handle accepting only extraction results
  const handleAcceptExtractionOnly = (result: AIAnalysisResult) => {
    if (!result.extractedData) return;

    // Store the original analysis - will be marked as 'partially_accepted' when saved
    setOriginalAiAnalysis(result);
    console.log("📊 Applying Extraction Only:", result.extractedData);
    const updatedFormData = { ...formData };
    const data = result.extractedData;

    if (data.victimName) updatedFormData.victimName = data.victimName;
    if (data.victimAge) updatedFormData.victimAge = String(data.victimAge);
    if (data.victimGender) updatedFormData.victimGender = data.victimGender;
    if (data.victimLevel) updatedFormData.victimLevel = data.victimLevel;
    if (data.victimGrade) updatedFormData.victimGrade = data.victimGrade;
    if (data.location) updatedFormData.location = data.location;
    if (data.customLocation)
      updatedFormData.customLocation = data.customLocation;
    if (data.detectionMethod)
      updatedFormData.detectionMethod = data.detectionMethod;

    // Drugs info
    if (data.drugClassification)
      updatedFormData.drugClassification = data.drugClassification;
    if (data.drugType) updatedFormData.drugType = data.drugType;
    if (data.drugsSituation)
      updatedFormData.drugsSituation = data.drugsSituation;
    if (data.requiresMedicalAttention)
      updatedFormData.requiresMedicalAttention = data.requiresMedicalAttention;

    // Aggressors
    if (data.aggressors && data.aggressors.length > 0) {
      console.log("👥 Setting aggressors:", data.aggressors);
      updatedFormData.aggressors = data.aggressors.map(a => ({
        name: a.name || "",
        rude: "",
        internalCode: "",
        level: a.level || "",
        section: "",
        age: a.age ? String(a.age) : "",
        grade: a.grade || "",
        gender: a.gender || ("" as Gender | ""),
        description: a.description || "",
        relationshipToVictim: a.relationshipToVictim || "",
        type: a.type || undefined,
        isDirectorAggressor: a.isDirectorAggressor || false,
      }));
    }

    console.log("📝 Updated Form Data:", updatedFormData);
    setFormData(updatedFormData);
    setAiExtractedFields(result.extractedFields || []);

    setAiAcceptanceType('partially_accepted');
    toast({
      title: "Datos extraídos aplicados",
      description: `Se aplicaron ${result.extractedFields?.length || 0} campos. Navega a los siguientes pasos para ver los datos.`,
    });
  };

  const handleRejectAIAnalysis = (result: AIAnalysisResult) => {
    // Store the original analysis with rejected status so we can save it later
    setOriginalAiAnalysis(result);
    setAiAnalysisResult(null);
    setAiExtractedFields([]);
    setAiAcceptanceType('rejected');
    toast({
      title: "Análisis rechazado",
      description: "Puedes completar el caso manualmente. El análisis se guardará para referencia futura.",
    });
  };

  const handleImproveDescription = async () => {
    if (!formData.description || formData.description.length < 10) {
      toast({
        title: "Texto insuficiente",
        description: "Escribe al menos 10 caracteres para mejorar el texto",
        variant: "destructive",
      });
      return;
    }

    setImprovingText(true);
    try {
      const response = await fetch("/api/ai/improve-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: formData.description,
          context: "descripción de un incidente de violencia escolar",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al mejorar el texto");
      }

      // Update the description with the improved text
      setFormData(prev => ({
        ...prev,
        description: data.improvedText,
      }));

      toast({
        title: "Texto mejorado exitosamente",
        description: "La descripción ha sido clarificada y mejorada",
      });
    } catch (error) {
      console.error("Error improving text:", error);
      toast({
        title: "Error al mejorar el texto",
        description:
          error instanceof Error
            ? error.message
            : "No se pudo mejorar el texto. Intenta nuevamente.",
        variant: "destructive",
      });
    } finally {
      setImprovingText(false);
    }
  };

  // Helper function to check if a field was AI-extracted
  const isAIExtracted = (fieldName: string): boolean => {
    return aiExtractedFields.includes(fieldName);
  };

  // Step validation functions
  const validateStep1 = (): boolean => {
    if (!formData.incidentDate) {
      toast({
        title: "Campo requerido",
        description: "La fecha del incidente es requerida",
        variant: "destructive",
      });
      return false;
    }

    if (
      !formData.incidentTime ||
      !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(formData.incidentTime)
    ) {
      toast({
        title: "Campo requerido",
        description: "La hora del incidente es requerida (formato HH:MM)",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.description.trim() || formData.description.length < 10) {
      toast({
        title: "Campo requerido",
        description: "La descripción debe tener al menos 10 caracteres",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.location) {
      toast({
        title: "Campo requerido",
        description: "La ubicación es requerida",
        variant: "destructive",
      });
      return false;
    }

    if (formData.location === "OTHER" && !formData.customLocation?.trim()) {
      toast({
        title: "Campo requerido",
        description: "Debe especificar la ubicación personalizada",
        variant: "destructive",
      });
      return false;
    }

    // Validate drugs-specific fields when violence type is DRUGS
    if (formData.violenceType === "DRUGS") {
      if (!formData.drugClassification) {
        toast({
          title: "Campo requerido",
          description:
            "La clasificación de droga es requerida para casos de drogas",
          variant: "destructive",
        });
        return false;
      }
      if (!formData.drugType) {
        toast({
          title: "Campo requerido",
          description: "El tipo de droga es requerido para casos de drogas",
          variant: "destructive",
        });
        return false;
      }
      if (!formData.drugsSituation) {
        toast({
          title: "Campo requerido",
          description: "La situación es requerida para casos de drogas",
          variant: "destructive",
        });
        return false;
      }
    }

    return true;
  };

  const validateStep2 = (): boolean => {
    // Validate that at least one victim identifier is provided
    const hasVictimIdentifier = !!(
      formData.victimName?.trim() ||
      formData.victimRude?.trim() ||
      formData.victimInternalCode?.trim() ||
      formData.victimLevel?.trim() ||
      formData.victimSection?.trim()
    );

    if (!hasVictimIdentifier) {
      toast({
        title: "Identificación requerida",
        description:
          "Debe proporcionar al menos una forma de identificación para la víctima (RUDE, código interno, nivel/sección, o nombre completo)",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.victimAge) {
      toast({
        title: "Campo requerido",
        description: "La edad de la víctima es requerida",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.victimGender) {
      toast({
        title: "Campo requerido",
        description: "El género de la víctima es requerido",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const validateStep3 = (): boolean => {
    // Check if violence type is self-inflicted
    const selfInflictedTypes =
      VIOLENCE_TYPE_GROUPS.find(g => g.subcategory === "SELF_INFLICTED")
        ?.types || [];

    const isSelfInflicted =
      selfInflictedTypes.includes(formData.violenceType) ||
      (formData.violenceTypes &&
        formData.violenceTypes.some(t => selfInflictedTypes.includes(t)));

    // Validate each aggressor
    if (!formData.aggressors || formData.aggressors.length === 0) {
      if (isSelfInflicted) {
        return true;
      }

      toast({
        title: "Error",
        description: "Debe registrar al menos un agresor",
        variant: "destructive",
      });
      return false;
    }

    for (let i = 0; i < formData.aggressors.length; i++) {
      const aggressor = formData.aggressors[i];
      const index = i + 1;

      // Validation depends on aggressor type
      // Default to STUDENT validation if type is not selected yet (or enforce type selection)
      const isStudent = !aggressor.type || aggressor.type === "STUDENT";

      let hasIdentifier = false;

      if (isStudent) {
        // Students need academic identifiers
        hasIdentifier = !!(
          (aggressor.name && aggressor.name.trim()) ||
          (aggressor.rude && aggressor.rude.trim()) ||
          (aggressor.internalCode && aggressor.internalCode.trim()) ||
          (aggressor.level && aggressor.level.trim()) ||
          (aggressor.section && aggressor.section.trim())
        );

        if (!hasIdentifier) {
          toast({
            title: `Datos incompletos (Agresor ${index})`,
            description:
              "Para estudiantes, debe proporcionar al menos una forma de identificación (Nombre, RUDE, Código, o Nivel/Curso)",
            variant: "destructive",
          });
          return false;
        }
      } else {
        // Non-students (Teachers, Directors, etc.) need Name or Description
        hasIdentifier = !!(
          (aggressor.name && aggressor.name.trim()) ||
          (aggressor.description && aggressor.description.trim())
        );

        if (!hasIdentifier) {
          toast({
            title: `Datos incompletos (Agresor ${index})`,
            description:
              "Para agresores no estudiantes, debe proporcionar al menos el Nombre o una Descripción",
            variant: "destructive",
          });
          return false;
        }
      }

      if (aggressor.age && isNaN(Number(aggressor.age))) {
        toast({
          title: `Error en edad (Agresor ${index})`,
          description: "La edad debe ser un número válido",
          variant: "destructive",
        });
        return false;
      }
    }

    return true;
  };

  const validateCurrentStep = (): boolean => {
    switch (currentStep) {
      case 1:
        return validateStep1();
      case 2:
        return validateStep2();
      case 3:
        return validateStep3();
      default:
        return true;
    }
  };

  const handleNextStep = () => {
    console.log(
      `📍 Current step: ${currentStep}, Total steps: ${WIZARD_STEPS.length}`
    );
    console.log(`🔍 Validating step ${currentStep}...`);
    if (validateCurrentStep()) {
      console.log(
        `✅ Step ${currentStep} validated, moving to step ${currentStep + 1}`
      );
      setCurrentStep(currentStep + 1);
    } else {
      console.log(`❌ Step ${currentStep} validation failed`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log(`🚀 Form submitted from step ${currentStep}`);

    // Prevent submission if not on the final step
    if (currentStep !== WIZARD_STEPS.length) {
      console.log(
        `⚠️ Blocking submission - not on final step (current: ${currentStep}, total: ${WIZARD_STEPS.length})`
      );
      return;
    }

    // Check if user explicitly clicked the submit button
    if (!allowSubmit) {
      console.log(
        `⚠️ Blocking submission - user did not explicitly click submit button`
      );
      return;
    }

    console.log(`✅ Proceeding with form submission`);
    setLoading(true);

    try {
      // Validate required fields before submission
      if (formData.violenceTypes.length === 0) {
        toast({
          title: "Error de validación",
          description: "Debe seleccionar al menos un tipo de violencia",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      if (!formData.description.trim() || formData.description.length < 10) {
        toast({
          title: "Error de validación",
          description: "La descripción debe tener al menos 10 caracteres",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Validate required fields: age and gender for victim
      if (!formData.victimAge) {
        toast({
          title: "Error de validación",
          description: "La edad de la víctima es requerida",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      if (!formData.victimGender) {
        toast({
          title: "Error de validación",
          description: "El género de la víctima es requerido",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Validate that at least one victim identifier is provided
      const hasVictimIdentifier = !!(
        formData.victimName?.trim() ||
        formData.victimRude?.trim() ||
        formData.victimInternalCode?.trim() ||
        formData.victimLevel?.trim() ||
        formData.victimSection?.trim()
      );

      if (!hasVictimIdentifier) {
        toast({
          title: "Error de validación",
          description:
            "Debe proporcionar al menos una forma de identificación para la víctima (RUDE, código interno, nivel/sección, o nombre completo)",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Validate aggressors
      if (!validateStep3()) {
        setLoading(false);
        return;
      }

      if (
        !formData.incidentTime ||
        !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(formData.incidentTime)
      ) {
        toast({
          title: "Error de validación",
          description: "La hora del incidente debe tener formato HH:MM",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Prepare data (without evidenceFiles initially)
      const submitData: Record<string, unknown> = {
        incidentDate: formData.incidentDate,
        incidentTime: formData.incidentTime,
        violenceType: formData.violenceType,
        violenceTypes:
          formData.violenceTypes.length > 0
            ? formData.violenceTypes
            : [formData.violenceType],
        intrafamilyRiskLevel: formData.intrafamilyRiskLevel || null,
        description: formData.description.trim(),
        location: formData.location,
        customLocation:
          formData.location === "OTHER"
            ? formData.customLocation?.trim() || null
            : null,

        // Victim information
        victimName: formData.victimName?.trim() || null,
        victimRude: formData.victimRude?.trim() || null,
        victimInternalCode: formData.victimInternalCode?.trim() || null,
        victimLevel: formData.victimLevel?.trim() || null,
        victimSection: formData.victimSection?.trim() || null,
        victimAge: formData.victimAge ? parseInt(formData.victimAge) : null,
        victimGrade: formData.victimGrade?.trim() || null,
        victimGender: formData.victimGender || null,

        // Aggressor information
        aggressors: formData.aggressors.map(a => ({
          name: a.name || null,
          rude: a.rude || null,
          internalCode: a.internalCode || null,
          level: a.level || null,
          section: a.section || null,
          age: a.age ? parseInt(a.age) : null,
          grade: a.grade || null,
          gender: a.gender || null,
          description: a.description || null,
          relationshipToVictim: a.relationshipToVictim || null,
          type: a.type || null,
          isDirectorAggressor: a.isDirectorAggressor,
        })),

        // Drugs-specific fields (only include if violenceType is DRUGS)
        drugClassification:
          formData.violenceType === "DRUGS"
            ? formData.drugClassification || null
            : null,
        drugType:
          formData.violenceType === "DRUGS" ? formData.drugType || null : null,
        drugsSituation:
          formData.violenceType === "DRUGS"
            ? formData.drugsSituation || null
            : null,
        substanceCustodyDetails:
          formData.violenceType === "DRUGS"
            ? formData.substanceCustodyDetails?.trim() || null
            : null,
        isLicitDrugDestroyed:
          formData.violenceType === "DRUGS"
            ? formData.isLicitDrugDestroyed
            : false,
        licitDrugDestructionDate:
          formData.violenceType === "DRUGS" && formData.licitDrugDestructionDate
            ? formData.licitDrugDestructionDate
            : null,
        requiresMedicalAttention:
          formData.violenceType === "DRUGS"
            ? formData.requiresMedicalAttention
            : false,
        felcnArrivalTime:
          formData.violenceType === "DRUGS" && formData.felcnArrivalTime
            ? formData.felcnArrivalTime
            : null,
        felcnNoShow:
          formData.violenceType === "DRUGS" ? formData.felcnNoShow : false,

        // Detection method
        detectionMethod: formData.detectionMethod || null,

        witnesses: formData.witnesses?.trim() || null,
        status: formData.status,
        priority: formData.priority,
        severity: formData.severity || null,
        riskLevel: formData.riskLevel || null,
        evidenceFiles: uploadedFiles, // Include already uploaded files if editing
        aiAnalysisData: (() => {
          // If we have an analysis result (accepted), save it with accepted status
          if (aiAnalysisResult && originalAiAnalysis) {
            const analysisData = {
              // Classification results
              suggestedSeverity: originalAiAnalysis.suggestedSeverity,
              suggestedPriority: originalAiAnalysis.suggestedPriority,
              suggestedRiskLevel: originalAiAnalysis.suggestedRiskLevel,
              suggestedViolenceTypes: originalAiAnalysis.suggestedViolenceTypes,
              confidence: originalAiAnalysis.confidence,
              reasoning: originalAiAnalysis.reasoning,
              preventiveActions: originalAiAnalysis.preventiveActions,
              legalAdvice: originalAiAnalysis.legalAdvice,
              protocolSteps: originalAiAnalysis.protocolSteps,
              warnings: originalAiAnalysis.warnings,
              recommendedReferrals: originalAiAnalysis.recommendedReferrals,
              recommendedResources: originalAiAnalysis.recommendedResources,
              // Protocol route
              protocolRoute: originalAiAnalysis.protocolRoute,
              routeSteps: originalAiAnalysis.routeSteps,
              currentStep: originalAiAnalysis.currentStep || 1,
              routeStartedAt: originalAiAnalysis.routeStartedAt,
              // Use the tracked acceptance type
              acceptanceStatus: (aiAcceptanceType || 'accepted') as 'accepted' | 'partially_accepted' | 'rejected',
              acceptedAt: new Date().toISOString(),
              // Metadata
              analyzedAt: originalAiAnalysis.routeStartedAt || new Date().toISOString(),
            };
            return analysisData;
          }
          // If analysis was rejected (originalAiAnalysis exists but aiAnalysisResult is null)
          else if (originalAiAnalysis && !aiAnalysisResult) {
            return {
              // Classification results
              suggestedSeverity: originalAiAnalysis.suggestedSeverity,
              suggestedPriority: originalAiAnalysis.suggestedPriority,
              suggestedRiskLevel: originalAiAnalysis.suggestedRiskLevel,
              suggestedViolenceTypes: originalAiAnalysis.suggestedViolenceTypes,
              confidence: originalAiAnalysis.confidence,
              reasoning: originalAiAnalysis.reasoning,
              preventiveActions: originalAiAnalysis.preventiveActions,
              legalAdvice: originalAiAnalysis.legalAdvice,
              protocolSteps: originalAiAnalysis.protocolSteps,
              warnings: originalAiAnalysis.warnings,
              recommendedReferrals: originalAiAnalysis.recommendedReferrals,
              recommendedResources: originalAiAnalysis.recommendedResources,
              // Protocol route
              protocolRoute: originalAiAnalysis.protocolRoute,
              routeSteps: originalAiAnalysis.routeSteps,
              currentStep: originalAiAnalysis.currentStep || 1,
              routeStartedAt: originalAiAnalysis.routeStartedAt,
              // Rejected status
              acceptanceStatus: 'rejected' as const,
              rejectedAt: new Date().toISOString(),
              // Metadata
              analyzedAt: originalAiAnalysis.routeStartedAt || new Date().toISOString(),
            };
          }
          return null;
        })(),
      };

      if (!caseData && schoolId) {
        submitData.schoolId = schoolId;
      }

      // Only include customLocation if location is "OTHER"
      if (formData.location !== "OTHER") {
        delete submitData.customLocation;
      }

      const url = caseData ? `/api/cases/${caseData.id}` : "/api/cases";
      const method = caseData ? "PATCH" : "POST";

      // Step 1: Create or update the case
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      });

      const data = await response.json();

      if (!response.ok) {
        // Format validation errors in a user-friendly way
        if (data.details && Array.isArray(data.details)) {
          // Map technical field names to user-friendly names
          const fieldNameMap: Record<string, string> = {
            'incidentDate': 'Fecha del incidente',
            'incidentTime': 'Hora del incidente',
            'description': 'Descripción',
            'violenceType': 'Tipo de violencia',
            'violenceTypes': 'Tipo de violencia',
            'victimAge': 'Edad de la víctima',
            'victimGender': 'Género de la víctima',
            'victimName': 'Nombre de la víctima',
            'location': 'Lugar del hecho',
            'severity': 'Severidad',
            'priority': 'Prioridad',
            'riskLevel': 'Nivel de riesgo',
          };

          const userFriendlyMessages = data.details
            .map((issue: ZodIssue) => {
              const fieldPath = issue.path.join(".");
              const fieldName = fieldNameMap[fieldPath] || fieldPath;
              
              // Make error messages more user-friendly
              let message = issue.message;
              if (message.includes('Required')) {
                message = 'es un campo requerido';
              } else if (message.includes('Invalid')) {
                message = 'tiene un valor inválido';
              } else if (message.includes('enum')) {
                message = 'debe ser uno de los valores permitidos';
              }
              
              return `• ${fieldName}: ${message}`;
            });

          throw new Error(
            `Por favor corrige los siguientes errores antes de crear el caso:\n\n${userFriendlyMessages.join('\n')}`
          );
        }
        
        // Handle common error messages with user-friendly text
        let errorMessage = data.error || "Error al guardar el caso";
        if (errorMessage.includes('validation') || errorMessage.includes('Validation')) {
          errorMessage = "Por favor completa todos los campos requeridos antes de crear el caso";
        } else if (errorMessage.includes('required') || errorMessage.includes('Required')) {
          errorMessage = "Faltan algunos campos requeridos. Por favor revisa el formulario";
        }
        
        throw new Error(errorMessage);
      }

      // Step 2: If there are new files to upload and this is a new case, upload them
      if (!caseData && selectedFiles.length > 0 && data.id) {
        const formDataForUpload = new FormData();
        selectedFiles.forEach(file => {
          formDataForUpload.append("files", file);
        });

        const uploadResponse = await fetch(`/api/cases/${data.id}/evidence`, {
          method: "POST",
          body: formDataForUpload,
        });

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          // Update the case with the uploaded file URLs
          const updatedEvidenceFiles = [...uploadedFiles, ...uploadData.files];

          const updateResponse = await fetch(`/api/cases/${data.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ evidenceFiles: updatedEvidenceFiles }),
          });

          if (!updateResponse.ok) {
            console.error("Error updating case with evidence files");
            // Don't fail the whole operation if file update fails
          }
        } else {
          console.error("Error uploading evidence files");
          // Don't fail the whole operation if file upload fails
        }
      }

      // Step 3: If editing and there are new files, upload them
      if (caseData && selectedFiles.length > 0) {
        const formDataForUpload = new FormData();
        selectedFiles.forEach(file => {
          formDataForUpload.append("files", file);
        });

        const uploadResponse = await fetch(
          `/api/cases/${caseData.id}/evidence`,
          {
            method: "POST",
            body: formDataForUpload,
          }
        );

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          // Update the case with the uploaded file URLs
          const updatedEvidenceFiles = [...uploadedFiles, ...uploadData.files];

          const updateResponse = await fetch(`/api/cases/${caseData.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ evidenceFiles: updatedEvidenceFiles }),
          });

          if (!updateResponse.ok) {
            console.error("Error updating case with evidence files");
          }
        } else {
          console.error("Error uploading evidence files");
        }
      }

      toast({
        title: caseData
          ? "Caso actualizado exitosamente"
          : "Caso creado exitosamente",
      });
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast({
        title:
          error instanceof Error ? error.message : "Error al guardar el caso",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Auto-save function (silent, runs in background)
  const handleAutoSave = useCallback(async () => {
    // Only auto-save for new cases (not when editing)
    if (caseData || !open) return;

    // Don't auto-save if schoolId is not available (required for creating cases)
    // Exception: if we already have a draft case ID, we can update it without schoolId
    if (!schoolId && !draftCaseIdRef.current) {
      return;
    }

    // Don't auto-save if form is completely empty
    if (!formData.description?.trim() && !formData.incidentDate && !formData.victimName?.trim()) {
      return;
    }

    setAutoSaveStatus('saving');

    try {
      // Prepare draft data (same logic as handleSaveAsDraft)
      const draftData: Record<string, unknown> = {
        status: "DRAFT",
        incidentDate: formData.incidentDate || undefined,
        incidentTime: formData.incidentTime || undefined,
        violenceType: formData.violenceType || undefined,
        violenceTypes:
          formData.violenceTypes.length > 0
            ? formData.violenceTypes
            : undefined,
        intrafamilyRiskLevel: formData.intrafamilyRiskLevel || undefined,
        description: formData.description.trim() || undefined,
        location: formData.location || undefined,
        customLocation:
          formData.location === "OTHER"
            ? formData.customLocation?.trim() || undefined
            : undefined,

        // Victim information
        victimName: formData.victimName?.trim() || undefined,
        victimRude: formData.victimRude?.trim() || undefined,
        victimInternalCode: formData.victimInternalCode?.trim() || undefined,
        victimLevel: formData.victimLevel?.trim() || undefined,
        victimSection: formData.victimSection?.trim() || undefined,
        victimAge: formData.victimAge
          ? parseInt(formData.victimAge)
          : undefined,
        victimGrade: formData.victimGrade?.trim() || undefined,
        victimGender: formData.victimGender || undefined,

        // Aggressor information
        aggressors: formData.aggressors
          .filter(
            a => a.name || a.rude || a.internalCode || a.level || a.description
          )
          .map(a => ({
            name: a.name || null,
            rude: a.rude || null,
            internalCode: a.internalCode || null,
            level: a.level || null,
            section: a.section || null,
            age: a.age ? parseInt(a.age) : null,
            grade: a.grade || null,
            gender: a.gender || null,
            description: a.description || null,
            relationshipToVictim: a.relationshipToVictim || null,
            type: a.type || null,
            isDirectorAggressor: a.isDirectorAggressor,
          })),

        // Drugs-specific fields
        drugClassification: formData.drugClassification || undefined,
        drugType: formData.drugType || undefined,
        drugsSituation: formData.drugsSituation || undefined,
        substanceCustodyDetails:
          formData.substanceCustodyDetails?.trim() || undefined,
        isLicitDrugDestroyed: formData.isLicitDrugDestroyed,
        licitDrugDestructionDate:
          formData.licitDrugDestructionDate || undefined,
        requiresMedicalAttention: formData.requiresMedicalAttention,
        felcnArrivalTime: formData.felcnArrivalTime || undefined,
        felcnNoShow: formData.felcnNoShow,

        // Detection method
        detectionMethod: formData.detectionMethod || undefined,

        witnesses: formData.witnesses?.trim() || undefined,
        priority: formData.priority,
        severity: formData.severity || undefined,
        riskLevel: formData.riskLevel || undefined,
        evidenceFiles: uploadedFiles,

        // AI Analysis data if available
        aiAnalysisData: (() => {
          if (aiAnalysisResult && originalAiAnalysis) {
            return {
              suggestedSeverity: originalAiAnalysis.suggestedSeverity,
              suggestedPriority: originalAiAnalysis.suggestedPriority,
              suggestedRiskLevel: originalAiAnalysis.suggestedRiskLevel,
              suggestedViolenceTypes: originalAiAnalysis.suggestedViolenceTypes,
              confidence: originalAiAnalysis.confidence,
              reasoning: originalAiAnalysis.reasoning,
              preventiveActions: originalAiAnalysis.preventiveActions,
              legalAdvice: originalAiAnalysis.legalAdvice,
              protocolSteps: originalAiAnalysis.protocolSteps,
              warnings: originalAiAnalysis.warnings,
              recommendedReferrals: originalAiAnalysis.recommendedReferrals,
              recommendedResources: originalAiAnalysis.recommendedResources,
              protocolRoute: originalAiAnalysis.protocolRoute,
              routeSteps: originalAiAnalysis.routeSteps,
              currentStep: originalAiAnalysis.currentStep || 1,
              routeStartedAt: originalAiAnalysis.routeStartedAt,
              acceptanceStatus: (aiAcceptanceType || 'partially_accepted') as 'accepted' | 'partially_accepted' | 'rejected',
              analyzedAt: originalAiAnalysis.routeStartedAt || new Date().toISOString(),
            };
          } else if (originalAiAnalysis && !aiAnalysisResult) {
            return {
              suggestedSeverity: originalAiAnalysis.suggestedSeverity,
              suggestedPriority: originalAiAnalysis.suggestedPriority,
              suggestedRiskLevel: originalAiAnalysis.suggestedRiskLevel,
              suggestedViolenceTypes: originalAiAnalysis.suggestedViolenceTypes,
              confidence: originalAiAnalysis.confidence,
              reasoning: originalAiAnalysis.reasoning,
              preventiveActions: originalAiAnalysis.preventiveActions,
              legalAdvice: originalAiAnalysis.legalAdvice,
              protocolSteps: originalAiAnalysis.protocolSteps,
              warnings: originalAiAnalysis.warnings,
              recommendedReferrals: originalAiAnalysis.recommendedReferrals,
              recommendedResources: originalAiAnalysis.recommendedResources,
              protocolRoute: originalAiAnalysis.protocolRoute,
              routeSteps: originalAiAnalysis.routeSteps,
              currentStep: originalAiAnalysis.currentStep || 1,
              routeStartedAt: originalAiAnalysis.routeStartedAt,
              acceptanceStatus: 'rejected' as const,
              rejectedAt: new Date().toISOString(),
              analyzedAt: originalAiAnalysis.routeStartedAt || new Date().toISOString(),
            };
          }
          return undefined;
        })(),
      };

      // Add schoolId if creating new case (required for first save)
      // For updates, we can skip this if schoolId is not available
      if (schoolId && !draftCaseIdRef.current) {
        draftData.schoolId = schoolId;
      } else if (schoolId) {
        // Include schoolId in updates if available
        draftData.schoolId = schoolId;
      }

      // Use PATCH if we already have a draft case ID, otherwise POST
      const url = draftCaseIdRef.current 
        ? `/api/cases/${draftCaseIdRef.current}` 
        : "/api/cases";
      const method = draftCaseIdRef.current ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draftData),
      });

      const data = await response.json();

      if (!response.ok) {
        // Don't show error state for validation errors like missing schoolId
        // Just silently fail - user can still save manually when ready
        if (data.error?.includes("colegio") || data.error?.includes("school")) {
          setAutoSaveStatus('idle');
          return;
        }
        throw new Error(data.error || "Error al auto-guardar");
      }

      // Store the case ID if it's the first save
      if (!draftCaseIdRef.current && data.id) {
        draftCaseIdRef.current = data.id;
      }

      setAutoSaveStatus('saved');
      
      // Reset to idle after 2 seconds
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 2000);
    } catch (error) {
      console.error("Auto-save error:", error);
      setAutoSaveStatus('error');
      
      // Reset to idle after 3 seconds on error
      setTimeout(() => {
        setAutoSaveStatus('idle');
      }, 3000);
    }
  }, [
    caseData,
    open,
    schoolId,
    uploadedFiles,
    aiAnalysisResult,
    originalAiAnalysis,
    aiAcceptanceType,
    // Only include specific formData fields that matter for auto-save
    formData.description,
    formData.incidentDate,
    formData.incidentTime,
    formData.victimName,
    formData.victimAge,
    formData.victimGender,
    formData.victimLevel,
    formData.victimGrade,
    formData.location,
    formData.violenceType,
    formData.violenceTypes,
    formData.aggressors,
    formData.priority,
    formData.severity,
    formData.riskLevel,
  ]);

  // Auto-save effect with debounce
  useEffect(() => {
    // Only auto-save for new cases
    if (caseData || !open) {
      // Clear any pending auto-save when closing or editing
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      return;
    }

    // Don't auto-save if schoolId is not available and we don't have a draft yet
    if (!schoolId && !draftCaseIdRef.current) {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      return;
    }

    // Clear previous timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    // Set new timeout for auto-save (3 seconds after user stops typing)
    autoSaveTimeoutRef.current = setTimeout(() => {
      handleAutoSave();
    }, 3000);

    // Cleanup function
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [
    // Only watch specific formData fields that matter for auto-save
    // This prevents unnecessary re-runs when unrelated fields change
    formData.description,
    formData.incidentDate,
    formData.incidentTime,
    formData.victimName,
    formData.victimAge,
    formData.victimGender,
    formData.victimLevel,
    formData.victimGrade,
    formData.location,
    formData.customLocation,
    formData.violenceType,
    formData.violenceTypes,
    formData.aggressors,
    formData.priority,
    formData.severity,
    formData.riskLevel,
    formData.drugClassification,
    formData.drugType,
    formData.drugsSituation,
    formData.detectionMethod,
    caseData,
    open,
    schoolId,
    handleAutoSave,
  ]);

  // Reset draft case ID when modal opens/closes or when editing
  useEffect(() => {
    if (!open || caseData) {
      draftCaseIdRef.current = null;
      setAutoSaveStatus('idle');
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    }
  }, [open, caseData]);

  // Handle saving as draft (minimal validation)
  const handleSaveAsDraft = async () => {
    setSavingDraft(true);

    try {
      // Prepare draft data with minimal requirements
      const draftData: Record<string, unknown> = {
        status: "DRAFT",
        incidentDate: formData.incidentDate || undefined,
        incidentTime: formData.incidentTime || undefined,
        violenceType: formData.violenceType || undefined,
        violenceTypes:
          formData.violenceTypes.length > 0
            ? formData.violenceTypes
            : undefined,
        intrafamilyRiskLevel: formData.intrafamilyRiskLevel || undefined,
        description: formData.description.trim() || undefined,
        location: formData.location || undefined,
        customLocation:
          formData.location === "OTHER"
            ? formData.customLocation?.trim() || undefined
            : undefined,

        // Victim information
        victimName: formData.victimName?.trim() || undefined,
        victimRude: formData.victimRude?.trim() || undefined,
        victimInternalCode: formData.victimInternalCode?.trim() || undefined,
        victimLevel: formData.victimLevel?.trim() || undefined,
        victimSection: formData.victimSection?.trim() || undefined,
        victimAge: formData.victimAge
          ? parseInt(formData.victimAge)
          : undefined,
        victimGrade: formData.victimGrade?.trim() || undefined,
        victimGender: formData.victimGender || undefined,

        // Aggressor information
        aggressors: formData.aggressors
          .filter(
            a => a.name || a.rude || a.internalCode || a.level || a.description
          )
          .map(a => ({
            name: a.name || null,
            rude: a.rude || null,
            internalCode: a.internalCode || null,
            level: a.level || null,
            section: a.section || null,
            age: a.age ? parseInt(a.age) : null,
            grade: a.grade || null,
            gender: a.gender || null,
            description: a.description || null,
            relationshipToVictim: a.relationshipToVictim || null,
            type: a.type || null,
            isDirectorAggressor: a.isDirectorAggressor,
          })),

        // Drugs-specific fields
        drugClassification: formData.drugClassification || undefined,
        drugType: formData.drugType || undefined,
        drugsSituation: formData.drugsSituation || undefined,
        substanceCustodyDetails:
          formData.substanceCustodyDetails?.trim() || undefined,
        isLicitDrugDestroyed: formData.isLicitDrugDestroyed,
        licitDrugDestructionDate:
          formData.licitDrugDestructionDate || undefined,
        requiresMedicalAttention: formData.requiresMedicalAttention,
        felcnArrivalTime: formData.felcnArrivalTime || undefined,
        felcnNoShow: formData.felcnNoShow,

        // Detection method
        detectionMethod: formData.detectionMethod || undefined,

        witnesses: formData.witnesses?.trim() || undefined,
        priority: formData.priority,
        severity: formData.severity || undefined,
        riskLevel: formData.riskLevel || undefined,
        evidenceFiles: uploadedFiles,

        // AI Analysis data if available (same logic as in handleSubmit)
        aiAnalysisData: (() => {
          if (aiAnalysisResult && originalAiAnalysis) {
            return {
              suggestedSeverity: originalAiAnalysis.suggestedSeverity,
              suggestedPriority: originalAiAnalysis.suggestedPriority,
              suggestedRiskLevel: originalAiAnalysis.suggestedRiskLevel,
              suggestedViolenceTypes: originalAiAnalysis.suggestedViolenceTypes,
              confidence: originalAiAnalysis.confidence,
              reasoning: originalAiAnalysis.reasoning,
              preventiveActions: originalAiAnalysis.preventiveActions,
              legalAdvice: originalAiAnalysis.legalAdvice,
              protocolSteps: originalAiAnalysis.protocolSteps,
              warnings: originalAiAnalysis.warnings,
              recommendedReferrals: originalAiAnalysis.recommendedReferrals,
              recommendedResources: originalAiAnalysis.recommendedResources,
              protocolRoute: originalAiAnalysis.protocolRoute,
              routeSteps: originalAiAnalysis.routeSteps,
              currentStep: originalAiAnalysis.currentStep || 1,
              routeStartedAt: originalAiAnalysis.routeStartedAt,
              acceptanceStatus: (aiAcceptanceType || 'partially_accepted') as 'accepted' | 'partially_accepted' | 'rejected', // Drafts keep their acceptance status
              analyzedAt: originalAiAnalysis.routeStartedAt || new Date().toISOString(),
            };
          } else if (originalAiAnalysis && !aiAnalysisResult) {
            return {
              suggestedSeverity: originalAiAnalysis.suggestedSeverity,
              suggestedPriority: originalAiAnalysis.suggestedPriority,
              suggestedRiskLevel: originalAiAnalysis.suggestedRiskLevel,
              suggestedViolenceTypes: originalAiAnalysis.suggestedViolenceTypes,
              confidence: originalAiAnalysis.confidence,
              reasoning: originalAiAnalysis.reasoning,
              preventiveActions: originalAiAnalysis.preventiveActions,
              legalAdvice: originalAiAnalysis.legalAdvice,
              protocolSteps: originalAiAnalysis.protocolSteps,
              warnings: originalAiAnalysis.warnings,
              recommendedReferrals: originalAiAnalysis.recommendedReferrals,
              recommendedResources: originalAiAnalysis.recommendedResources,
              protocolRoute: originalAiAnalysis.protocolRoute,
              routeSteps: originalAiAnalysis.routeSteps,
              currentStep: originalAiAnalysis.currentStep || 1,
              routeStartedAt: originalAiAnalysis.routeStartedAt,
              acceptanceStatus: 'rejected' as const,
              rejectedAt: new Date().toISOString(),
              analyzedAt: originalAiAnalysis.routeStartedAt || new Date().toISOString(),
            };
          }
          return undefined;
        })(),
      };

      // Add schoolId if creating new case
      if (!caseData && schoolId) {
        draftData.schoolId = schoolId;
      }

      const url = caseData ? `/api/cases/${caseData.id}` : "/api/cases";
      const method = caseData ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draftData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al guardar el borrador");
      }

      // Upload files if there are new ones
      if (selectedFiles.length > 0 && data.id) {
        const formDataForUpload = new FormData();
        selectedFiles.forEach(file => {
          formDataForUpload.append("files", file);
        });

        const uploadResponse = await fetch(`/api/cases/${data.id}/evidence`, {
          method: "POST",
          body: formDataForUpload,
        });

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          const updatedEvidenceFiles = [...uploadedFiles, ...uploadData.files];

          await fetch(`/api/cases/${data.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ evidenceFiles: updatedEvidenceFiles }),
          });
        }
      }

      // Store the case ID for auto-save
      if (!caseData && data.id) {
        draftCaseIdRef.current = data.id;
      }

      toast({
        title: "Borrador guardado",
        description: `El caso ${data.caseNumber} se guardó como borrador. Puedes continuar editándolo más tarde.`,
      });
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast({
        title:
          error instanceof Error
            ? error.message
            : "Error al guardar el borrador",
        variant: "destructive",
      });
    } finally {
      setSavingDraft(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-4xl w-full overflow-hidden flex flex-col">
          <div className="overflow-y-auto overflow-x-hidden flex-1 min-w-0 pr-2 [scrollbar-gutter:stable]">
            <DialogHeader className="min-w-0">
              <div className="flex items-center justify-between min-w-0">
                <div className="min-w-0 flex-1">
                  <DialogTitle className="break-words min-w-0">
                    {caseData ? "Editar Caso" : "Registrar Nuevo Caso"}
                  </DialogTitle>
                  <DialogDescription className="break-words min-w-0">
                    Complete la información del caso. Paso {currentStep} de{" "}
                    {WIZARD_STEPS.length}: {WIZARD_STEPS[currentStep - 1].description}
                  </DialogDescription>
                </div>
              {/* Auto-save indicator - only show for new cases */}
              {!caseData && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {autoSaveStatus === 'saving' && (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                            <span className="hidden sm:inline">Guardando...</span>
                          </>
                        )}
                        {autoSaveStatus === 'saved' && (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                            <span className="hidden sm:inline">Guardado</span>
                          </>
                        )}
                        {autoSaveStatus === 'error' && (
                          <>
                            <CloudOff className="h-3.5 w-3.5 text-red-600" />
                            <span className="hidden sm:inline">Error</span>
                          </>
                        )}
                        {(autoSaveStatus === 'idle' || (!formData.description?.trim() && !formData.incidentDate)) && (
                          <>
                            <Cloud className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Auto-guardado</span>
                          </>
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-xs">
                      <p className="text-xs">
                        {autoSaveStatus === 'saving' && 
                          'Guardando tu progreso automáticamente...'
                        }
                        {autoSaveStatus === 'saved' && 
                          'Tu progreso se guardó automáticamente como borrador. Puedes continuar sin preocuparte por perder información.'
                        }
                        {autoSaveStatus === 'error' && 
                          'Hubo un error al auto-guardar. Tu información se guardará cuando continúes o uses "Guardar Borrador".'
                        }
                        {(autoSaveStatus === 'idle' || (!formData.description?.trim() && !formData.incidentDate)) && 
                          'Tu progreso se guarda automáticamente cada pocos segundos como borrador. No perderás información si cierras la página.'
                        }
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </DialogHeader>

            {/* Progress Bar */}
            <div className="mb-4 min-w-0">
              <Progress value={(currentStep / WIZARD_STEPS.length) * 100} />
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 min-w-0 w-full">
            {/* Step 1: Incident Details */}
            {currentStep === 1 && (
              <div className="space-y-4 min-w-0 w-full">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 min-w-0">
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="incidentDate">
                      Fecha del Incidente{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="incidentDate"
                      type="date"
                      value={formData.incidentDate}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          incidentDate: e.target.value,
                        })
                      }
                      disabled={loading}
                      className={cn(
                        isAIExtracted("incidentDate") &&
                          "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                      )}
                    />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="incidentTime">
                      Hora del Incidente <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="incidentTime"
                      type="time"
                      value={formData.incidentTime}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          incidentTime: e.target.value,
                        })
                      }
                      disabled={loading}
                      className={cn(
                        isAIExtracted("incidentTime") &&
                          "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-2 min-w-0 w-full">
                  <div className="flex items-center justify-between min-w-0">
                    <Label htmlFor="description" className="min-w-0 break-words">
                      Descripción de los Hechos{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleImproveDescription}
                      disabled={loading || improvingText}
                      className="h-7 text-xs"
                    >
                      {improvingText ? (
                        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                      ) : (
                        <Wand2 className="mr-1 h-3 w-3" />
                      )}
                      Mejorar redacción
                    </Button>
                  </div>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={e =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Describa detalladamente lo sucedido..."
                    className="min-h-[150px]"
                    disabled={loading}
                  />
                  <p className="text-xs text-muted-foreground">
                    Mínimo 10 caracteres. Use el panel de IA abajo para extraer
                    datos y clasificar automáticamente.
                  </p>
                </div>

                {/* AI Analysis Panel (combined extraction + classification) */}
                <AIAnalysisPanel
                  description={formData.description}
                  onAcceptAll={handleAcceptAllAIAnalysis}
                  onAcceptClassificationOnly={handleAcceptClassificationOnly}
                  onAcceptExtractionOnly={handleAcceptExtractionOnly}
                  onReject={handleRejectAIAnalysis}
                  disabled={loading}
                />

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>
                      Tipo(s) de Violencia{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <ViolenceTypeDropdowns
                      value={formData.violenceTypes}
                      onChange={types => {
                        setFormData({
                          ...formData,
                          violenceTypes: types,
                          // Set primary violence type to first selected for backwards compatibility
                          violenceType:
                            types[0] || ("PEER_VIOLENCE" as ViolenceType),
                        });
                      }}
                      disabled={loading}
                      intrafamilyRiskLevel={formData.intrafamilyRiskLevel}
                      onIntrafamilyRiskLevelChange={level =>
                        setFormData({
                          ...formData,
                          intrafamilyRiskLevel: level,
                        })
                      }
                      className={
                        isAIExtracted("violenceType")
                          ? "rounded-lg border-blue-400 bg-blue-50/50 dark:bg-blue-950/30"
                          : ""
                      }
                    />
                  </div>
                </div>

                {/* Case Classification - Manual Override of AI Suggestions */}
                <div className="bg-muted/30 space-y-4 rounded-lg border p-4">
                  <h4 className="text-sm font-semibold">
                    Clasificación del Caso
                  </h4>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor="severity">Severidad</Label>
                      <Select
                        value={formData.severity || ""}
                        onValueChange={(value: CaseSeverity) =>
                          setFormData({ ...formData, severity: value })
                        }
                        disabled={loading}
                      >
                        <SelectTrigger
                          id="severity"
                          className={
                            isAIExtracted("severity")
                              ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                              : ""
                          }
                        >
                          <SelectValue placeholder="Seleccione..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="LIGHT">Leve</SelectItem>
                          <SelectItem value="MEDIUM">Moderado</SelectItem>
                          <SelectItem value="SEVERE">Grave</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="priority">Prioridad</Label>
                      <Select
                        value={formData.priority}
                        onValueChange={(value: CasePriority) =>
                          setFormData({ ...formData, priority: value })
                        }
                        disabled={loading}
                      >
                        <SelectTrigger
                          id="priority"
                          className={
                            isAIExtracted("priority")
                              ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                              : ""
                          }
                        >
                          <SelectValue placeholder="Seleccione..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="LOW">Baja</SelectItem>
                          <SelectItem value="MEDIUM">Media</SelectItem>
                          <SelectItem value="HIGH">Alta</SelectItem>
                          <SelectItem value="URGENT">Urgente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="riskLevel">Nivel de Riesgo</Label>
                      <Select
                        value={formData.riskLevel || ""}
                        onValueChange={(value: RiskLevel) =>
                          setFormData({ ...formData, riskLevel: value })
                        }
                        disabled={loading}
                      >
                        <SelectTrigger
                          id="riskLevel"
                          className={
                            isAIExtracted("riskLevel")
                              ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                              : ""
                          }
                        >
                          <SelectValue placeholder="Seleccione..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="LOW">Bajo</SelectItem>
                          <SelectItem value="MEDIUM">Medio</SelectItem>
                          <SelectItem value="HIGH">Alto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    💡 Estos valores pueden ser sugeridos por la IA, pero puedes
                    ajustarlos manualmente.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="location">
                      Lugar del Hecho <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.location}
                      onValueChange={value =>
                        setFormData({ ...formData, location: value })
                      }
                      disabled={loading}
                    >
                      <SelectTrigger
                        id="location"
                        className={
                          isAIExtracted("location")
                            ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                            : ""
                        }
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LOCATION_OPTIONS.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {formData.location === "OTHER" && (
                  <div className="space-y-2">
                    <Label htmlFor="customLocation">
                      Especifique el lugar{" "}
                      <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="customLocation"
                      value={formData.customLocation || ""}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          customLocation: e.target.value,
                        })
                      }
                      disabled={loading}
                      className={
                        isAIExtracted("customLocation")
                          ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                          : ""
                      }
                    />
                  </div>
                )}

                {/* Drugs specific fields */}
                {formData.violenceType === "DRUGS" && (
                  <div className="rounded-md border border-orange-200 bg-orange-50 p-4">
                    <h4 className="mb-4 font-medium text-orange-800">
                      Detalles de Sustancias Controladas
                    </h4>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="drugClassification">
                          Clasificación <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={formData.drugClassification || ""}
                          onValueChange={(value: DrugClassification) =>
                            setFormData({
                              ...formData,
                              drugClassification: value,
                            })
                          }
                          disabled={loading}
                        >
                          <SelectTrigger
                            id="drugClassification"
                            className={
                              isAIExtracted("drugClassification")
                                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                                : ""
                            }
                          >
                            <SelectValue placeholder="Seleccione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {DRUG_CLASSIFICATION_OPTIONS.map(type => (
                              <SelectItem key={type} value={type}>
                                {translateDrugClassification(type)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="drugType">
                          Tipo de Droga <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={formData.drugType || ""}
                          onValueChange={(value: DrugType) =>
                            setFormData({ ...formData, drugType: value })
                          }
                          disabled={loading}
                        >
                          <SelectTrigger
                            id="drugType"
                            className={
                              isAIExtracted("drugType")
                                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                                : ""
                            }
                          >
                            <SelectValue placeholder="Seleccione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {DRUG_TYPE_OPTIONS.map(type => (
                              <SelectItem key={type} value={type}>
                                {translateDrugType(type)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="drugsSituation">
                          Situación <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          value={formData.drugsSituation || ""}
                          onValueChange={(value: DrugsSituation) =>
                            setFormData({ ...formData, drugsSituation: value })
                          }
                          disabled={loading}
                        >
                          <SelectTrigger
                            id="drugsSituation"
                            className={
                              isAIExtracted("drugsSituation")
                                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                                : ""
                            }
                          >
                            <SelectValue placeholder="Seleccione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {DRUG_SITUATION_OPTIONS.map(type => (
                              <SelectItem key={type} value={type}>
                                {translateDrugsSituation(type)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Show AI Analysis if it exists (when editing a draft with AI data) */}
                {aiAnalysisResult && caseData && (
                  <Card className="mt-6 border-blue-200 bg-blue-50/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-blue-600" />
                        Análisis de IA Guardado
                      </CardTitle>
                      <CardDescription>
                        Este caso fue analizado con IA. Los datos ya están
                        aplicados al formulario.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">
                            Severidad
                          </p>
                          <p className="text-lg font-semibold">
                            {aiAnalysisResult.suggestedSeverity}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">
                            Prioridad
                          </p>
                          <p className="text-lg font-semibold">
                            {translateCasePriority(
                              aiAnalysisResult.suggestedPriority
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">
                            Nivel de Riesgo
                          </p>
                          <p className="text-lg font-semibold">
                            {translateRiskLevel(
                              aiAnalysisResult.suggestedRiskLevel
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">
                            Confianza IA
                          </p>
                          <p className="text-lg font-semibold">
                            {(aiAnalysisResult.confidence * 100).toFixed(0)}%
                          </p>
                        </div>
                      </div>
                      {aiAnalysisResult.reasoning && (
                        <div>
                          <p className="mb-1 text-sm font-medium text-muted-foreground">
                            Razonamiento
                          </p>
                          <p className="text-sm">
                            {aiAnalysisResult.reasoning}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Step 2: Victim Information */}
            {currentStep === 2 && (
              <div className="space-y-4 min-w-0 w-full">
                <h3 className="text-lg font-semibold">Datos de la Víctima</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="victimName">Nombre Completo</Label>
                    <Input
                      id="victimName"
                      value={formData.victimName}
                      onChange={e =>
                        setFormData({ ...formData, victimName: e.target.value })
                      }
                      disabled={loading}
                      className={
                        isAIExtracted("victimName")
                          ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                          : ""
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="victimRude">RUDE</Label>
                    <Input
                      id="victimRude"
                      value={formData.victimRude}
                      onChange={e =>
                        setFormData({ ...formData, victimRude: e.target.value })
                      }
                      disabled={loading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="victimAge">
                      Edad <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="victimAge"
                      type="number"
                      value={formData.victimAge}
                      onChange={e =>
                        setFormData({ ...formData, victimAge: e.target.value })
                      }
                      disabled={loading}
                      className={
                        isAIExtracted("victimAge")
                          ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                          : ""
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="victimGender">
                      Género <span className="text-red-500">*</span>
                    </Label>
                    <Select
                      value={formData.victimGender}
                      onValueChange={(value: Gender) =>
                        setFormData({ ...formData, victimGender: value })
                      }
                      disabled={loading}
                    >
                      <SelectTrigger
                        id="victimGender"
                        className={
                          isAIExtracted("victimGender")
                            ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                            : ""
                        }
                      >
                        <SelectValue placeholder="Seleccione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MALE">Masculino</SelectItem>
                        <SelectItem value="FEMALE">Femenino</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="victimLevel">Nivel</Label>
                    <Select
                      value={formData.victimLevel}
                      onValueChange={value =>
                        setFormData({
                          ...formData,
                          victimLevel: value,
                          victimGrade: "", // Reset grade when level changes
                        })
                      }
                      disabled={loading}
                    >
                      <SelectTrigger
                        id="victimLevel"
                        className={
                          isAIExtracted("victimLevel")
                            ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                            : ""
                        }
                      >
                        <SelectValue placeholder="Seleccione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {SCHOOL_LEVEL_OPTIONS.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="victimGrade">Grado/Curso</Label>
                    <Select
                      value={formData.victimGrade}
                      onValueChange={value =>
                        setFormData({ ...formData, victimGrade: value })
                      }
                      disabled={loading || !formData.victimLevel}
                    >
                      <SelectTrigger
                        id="victimGrade"
                        className={
                          isAIExtracted("victimGrade")
                            ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                            : ""
                        }
                      >
                        <SelectValue placeholder="Seleccione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {formData.victimLevel &&
                          GRADE_OPTIONS_BY_LEVEL[formData.victimLevel]?.map(
                            option => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </SelectItem>
                            )
                          )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="victimSection">Paralelo/Sección</Label>
                    <Input
                      id="victimSection"
                      value={formData.victimSection}
                      onChange={e =>
                        setFormData({
                          ...formData,
                          victimSection: e.target.value,
                        })
                      }
                      disabled={loading}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Aggressor Information (Multiple) */}
            {currentStep === 3 && (
              <div className="space-y-6 min-w-0 w-full">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">
                    Datos del Agresor(es)
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFormData({
                        ...formData,
                        aggressors: [
                          ...formData.aggressors,
                          {
                            name: "",
                            rude: "",
                            internalCode: "",
                            level: "",
                            section: "",
                            age: "",
                            grade: "",
                            gender: "" as Gender | "",
                            description: "",
                            relationshipToVictim: "",
                            type: undefined,
                            isDirectorAggressor: false,
                          },
                        ],
                      });
                    }}
                    disabled={loading}
                  >
                    + Agregar Agresor
                  </Button>
                </div>

                {formData.aggressors.map((aggressor, index) => (
                  <div
                    key={index}
                    className="relative rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50"
                  >
                    <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-2 dark:border-gray-700">
                      <h4 className="font-medium text-gray-700 dark:text-gray-200">
                        Agresor #{index + 1}
                      </h4>
                      {formData.aggressors.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-500 hover:bg-red-50 hover:text-red-600"
                          onClick={() => {
                            const newAggressors = [...formData.aggressors];
                            newAggressors.splice(index, 1);
                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });
                          }}
                          disabled={loading}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Nombre Completo</Label>
                        <Input
                          value={aggressor.name}
                          onChange={e => {
                            const newAggressors = [...formData.aggressors];
                            newAggressors[index].name = e.target.value;
                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });
                          }}
                          disabled={loading}
                          className={
                            isAIExtracted("aggressors")
                              ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                              : ""
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Tipo de Agresor</Label>
                        <Select
                          value={aggressor.type || ""}
                          onValueChange={(value: AggressorType) => {
                            const newAggressors = [...formData.aggressors];
                            newAggressors[index].type = value;

                            // Director logic
                            if (value === "DIRECTOR") {
                              newAggressors[index].isDirectorAggressor = true;
                              setShowDirectorAggressorWarning(true);
                            } else {
                              newAggressors[index].isDirectorAggressor = false;
                            }

                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });
                          }}
                          disabled={loading}
                        >
                          <SelectTrigger
                            className={cn(
                              isAIExtracted("aggressors")
                                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                                : ""
                            )}
                          >
                            <SelectValue placeholder="Seleccione..." />
                          </SelectTrigger>
                          <SelectContent>
                            {AGGRESSOR_TYPE_OPTIONS.map(type => (
                              <SelectItem key={type} value={type}>
                                {translateAggressorType(type)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Student-specific fields */}
                      {(!aggressor.type || aggressor.type === "STUDENT") && (
                        <>
                          <div className="space-y-2">
                            <Label>RUDE</Label>
                            <Input
                              value={aggressor.rude}
                              onChange={e => {
                                const newAggressors = [...formData.aggressors];
                                newAggressors[index].rude = e.target.value;
                                setFormData({
                                  ...formData,
                                  aggressors: newAggressors,
                                });
                              }}
                              disabled={loading}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Nivel</Label>
                            <Select
                              value={aggressor.level}
                              onValueChange={value => {
                                const newAggressors = [...formData.aggressors];
                                newAggressors[index].level = value;
                                newAggressors[index].grade = ""; // Reset grade
                                setFormData({
                                  ...formData,
                                  aggressors: newAggressors,
                                });
                              }}
                              disabled={loading}
                            >
                              <SelectTrigger
                                className={cn(
                                  isAIExtracted("aggressors")
                                    ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                                    : ""
                                )}
                              >
                                <SelectValue placeholder="Seleccione..." />
                              </SelectTrigger>
                              <SelectContent>
                                {SCHOOL_LEVEL_OPTIONS.map(option => (
                                  <SelectItem
                                    key={option.value}
                                    value={option.value}
                                  >
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Grado/Curso</Label>
                            <Select
                              value={aggressor.grade}
                              onValueChange={value => {
                                const newAggressors = [...formData.aggressors];
                                newAggressors[index].grade = value;
                                setFormData({
                                  ...formData,
                                  aggressors: newAggressors,
                                });
                              }}
                              disabled={loading || !aggressor.level}
                            >
                              <SelectTrigger
                                className={cn(
                                  isAIExtracted("aggressors")
                                    ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                                    : ""
                                )}
                              >
                                <SelectValue placeholder="Seleccione..." />
                              </SelectTrigger>
                              <SelectContent>
                                {aggressor.level &&
                                  GRADE_OPTIONS_BY_LEVEL[aggressor.level]?.map(
                                    option => (
                                      <SelectItem
                                        key={option.value}
                                        value={option.value}
                                      >
                                        {option.label}
                                      </SelectItem>
                                    )
                                  )}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>Sección/Paralelo</Label>
                            <Input
                              value={aggressor.section}
                              onChange={e => {
                                const newAggressors = [...formData.aggressors];
                                newAggressors[index].section = e.target.value;
                                setFormData({
                                  ...formData,
                                  aggressors: newAggressors,
                                });
                              }}
                              disabled={loading}
                            />
                          </div>
                        </>
                      )}

                      <div className="space-y-2">
                        <Label>Edad</Label>
                        <Input
                          type="number"
                          value={aggressor.age}
                          onChange={e => {
                            const newAggressors = [...formData.aggressors];
                            newAggressors[index].age = e.target.value;
                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });
                          }}
                          disabled={loading}
                          className={
                            isAIExtracted("aggressors")
                              ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                              : ""
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Género</Label>
                        <Select
                          value={aggressor.gender}
                          onValueChange={(value: Gender) => {
                            const newAggressors = [...formData.aggressors];
                            newAggressors[index].gender = value;
                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });
                          }}
                          disabled={loading}
                        >
                          <SelectTrigger
                            className={cn(
                              isAIExtracted("aggressors")
                                ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                                : ""
                            )}
                          >
                            <SelectValue placeholder="Seleccione..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MALE">Masculino</SelectItem>
                            <SelectItem value="FEMALE">Femenino</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="col-span-1 space-y-2 md:col-span-2">
                        <Label>Descripción Física/Señas Particulares</Label>
                        <Textarea
                          value={aggressor.description}
                          onChange={e => {
                            const newAggressors = [...formData.aggressors];
                            newAggressors[index].description = e.target.value;
                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });
                          }}
                          disabled={loading}
                          rows={2}
                          className={
                            isAIExtracted("aggressors")
                              ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                              : ""
                          }
                        />
                      </div>
                      <div className="col-span-1 space-y-2 md:col-span-2">
                        <Label>Relación con la Víctima</Label>
                        <Input
                          value={aggressor.relationshipToVictim}
                          onChange={e => {
                            const newAggressors = [...formData.aggressors];
                            newAggressors[index].relationshipToVictim =
                              e.target.value;
                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });
                          }}
                          disabled={loading}
                          placeholder="Ej: Compañero de curso, Profesor, etc."
                          className={
                            isAIExtracted("aggressors")
                              ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 dark:border-blue-600"
                              : ""
                          }
                        />
                      </div>
                    </div>

                    {/* Director Aggressor Checkbox - Only show if type is NOT Director (as it's redundant) or keep as confirmation? 
                        Decision: Keep it but disable it if type is DIRECTOR to show it's forced. 
                        Actually, let's just hide it if type is DIRECTOR because it's implied. 
                        Or better, keep it visible but disabled and checked to reinforce the message.
                    */}
                    <div className="mt-4 flex items-start space-x-2 rounded-md border border-amber-200 bg-amber-50 p-3">
                      <div className="flex h-5 items-center">
                        <input
                          id={`director-aggressor-${index}`}
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                          checked={aggressor.isDirectorAggressor}
                          onChange={e => {
                            const isChecked = e.target.checked;
                            const newAggressors = [...formData.aggressors];
                            newAggressors[index].isDirectorAggressor =
                              isChecked;
                            setFormData({
                              ...formData,
                              aggressors: newAggressors,
                            });

                            if (isChecked) {
                              setShowDirectorAggressorWarning(true);
                            }
                          }}
                          disabled={loading || aggressor.type === "DIRECTOR"}
                        />
                      </div>
                      <div className="ml-2 text-sm">
                        <Label
                          htmlFor={`director-aggressor-${index}`}
                          className="cursor-pointer font-medium text-amber-900"
                        >
                          El presunto agresor es el Director/a de la Unidad
                          Educativa
                        </Label>
                        <p className="mt-1 text-xs text-amber-700">
                          Al marcar esta opción, se activará automáticamente un
                          protocolo especial donde un profesional alterno
                          (psicólogo o miembro CAP) gestionará este caso para
                          evitar conflictos de interés. La DDE será notificada
                          inmediatamente.
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Step 4: Witnesses and Evidence */}
            {currentStep === 4 && (
              <div className="space-y-4 min-w-0 w-full">
                <h3 className="text-lg font-semibold">Testigos y Evidencia</h3>

                <div className="space-y-2">
                  <Label htmlFor="witnesses">Testigos</Label>
                  <Textarea
                    id="witnesses"
                    value={formData.witnesses}
                    onChange={e =>
                      setFormData({ ...formData, witnesses: e.target.value })
                    }
                    placeholder="Nombres de testigos y sus declaraciones..."
                    disabled={loading}
                    rows={3}
                  />
                </div>

                {/* File Upload */}
                <div className="space-y-2">
                  <Label>Archivos de Evidencia</Label>
                  <div className="rounded-lg border-2 border-dashed border-gray-300 p-4">
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="h-8 w-8 text-gray-400" />
                      <p className="text-center text-sm text-gray-600">
                        Arrastra archivos aquí o haz clic para seleccionar
                      </p>
                      <p className="text-center text-xs text-gray-500">
                        Imágenes, PDF, Audio, Video (máx. 10MB cada uno)
                      </p>
                      <input
                        type="file"
                        multiple
                        accept="image/*,.pdf,audio/*,video/*"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="file-upload"
                        disabled={loading}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          document.getElementById("file-upload")?.click()
                        }
                        disabled={loading}
                      >
                        Seleccionar Archivos
                      </Button>
                    </div>

                    {/* Selected files (not yet uploaded) */}
                    {selectedFiles.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-sm font-medium">
                          Archivos seleccionados:
                        </p>
                        {selectedFiles.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between rounded bg-gray-50 p-2"
                          >
                            <div className="flex items-center gap-2">
                              <span>{getFileIcon(file.type)}</span>
                              <span className="text-sm">{file.name}</span>
                              <span className="text-xs text-gray-500">
                                ({formatFileSize(file.size)})
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeSelectedFile(index)}
                              disabled={loading}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Uploaded files */}
                    {uploadedFiles.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-sm font-medium">Archivos subidos:</p>
                        {uploadedFiles.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between rounded bg-green-50 p-2"
                          >
                            <div className="flex items-center gap-2">
                              <span>{getFileIcon(file.type)}</span>
                              <a
                                href={file.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline"
                              >
                                {file.name}
                              </a>
                              <span className="text-xs text-gray-500">
                                ({formatFileSize(file.size)})
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeUploadedFile(index)}
                              disabled={loading}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Status (only for editing) */}
            {caseData && (
              <div className="space-y-2">
                <Label htmlFor="status">
                  Estado del Caso <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: CaseStatus) =>
                    setFormData({ ...formData, status: value })
                  }
                  disabled={loading}
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(CaseStatus).map(status => (
                      <SelectItem key={status} value={status}>
                        {translateCaseStatus(status)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            </form>
          </div>
          <DialogFooter className="flex justify-between gap-2 shrink-0 border-t pt-4 mt-4">
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={loading || savingDraft}
              >
                Cancelar
              </Button>
              {currentStep > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(currentStep - 1)}
                  disabled={loading || savingDraft}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Anterior
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              {/* Save as Draft button - only show when creating new case */}
              {!caseData && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleSaveAsDraft}
                  disabled={loading || savingDraft}
                >
                  {savingDraft ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Guardar Borrador
                </Button>
              )}

              {currentStep < WIZARD_STEPS.length ? (
                <Button
                  type="button"
                  onClick={handleNextStep}
                  disabled={loading || savingDraft}
                >
                  Siguiente
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={loading || savingDraft}
                  onClick={(e) => {
                    e.preventDefault();
                    setAllowSubmit(true);
                    handleSubmit(e as any);
                  }}
                >
                  {loading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {caseData ? "Actualizar" : "Crear"} Caso
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Director as Aggressor Warning Dialog */}
      <AlertDialog
        open={showDirectorAggressorWarning}
        onOpenChange={setShowDirectorAggressorWarning}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-amber-900">
              <AlertCircle className="h-5 w-5" />
              Protocolo Especial Activado
            </AlertDialogTitle>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                Has indicado que el{" "}
                <strong>Director/a de la Unidad Educativa</strong> es el
                presunto agresor en este caso.
              </p>

              <div className="rounded border-l-4 border-blue-400 bg-blue-50 p-3">
                <p className="mb-2 font-semibold text-blue-900">
                  ¿Qué sucederá automáticamente?
                </p>
                <ul className="list-inside list-disc space-y-1 text-sm text-blue-800">
                  <li>
                    Se activará un <strong>gestor alterno</strong> (psicólogo
                    escolar o miembro CAP) quien manejará este caso
                  </li>
                  <li>
                    El director <strong>NO tendrá acceso</strong> a este caso
                    para evitar conflictos de interés
                  </li>
                  <li>
                    La{" "}
                    <strong>DDE (Dirección Departamental de Educación)</strong>{" "}
                    será notificada inmediatamente
                  </li>
                  <li>
                    Se creará una <strong>alerta crítica</strong> con
                    seguimiento especial
                  </li>
                  <li>
                    Todo quedará registrado en <strong>auditoría</strong> para
                    trazabilidad legal
                  </li>
                </ul>
              </div>

              <div className="rounded border-l-4 border-green-400 bg-green-50 p-3">
                <p className="mb-2 font-semibold text-green-900">
                  Tu protección:
                </p>
                <ul className="list-inside list-disc space-y-1 text-sm text-green-800">
                  <li>
                    Tu reporte es <strong>confidencial</strong>
                  </li>
                  <li>
                    El sistema protege tu <strong>anonimato</strong> en lo
                    posible
                  </li>
                  <li>La DDE supervisará el caso de cerca</li>
                  <li>Un profesional imparcial gestionará todo el proceso</li>
                </ul>
              </div>

              <p className="font-medium text-amber-800">
                ¿Estás seguro/a de que deseas proceder con esta marcación?
              </p>
            </div>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                // Uncheck the box if cancelled
                const newAggressors = formData.aggressors.map(a =>
                  a.isDirectorAggressor
                    ? { ...a, isDirectorAggressor: false }
                    : a
                );
                setFormData({ ...formData, aggressors: newAggressors });
              }}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => setShowDirectorAggressorWarning(false)}
            >
              Entendido, Proceder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
