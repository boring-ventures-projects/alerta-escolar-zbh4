"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Info,
  BookOpen,
  ExternalLink,
  User,
  MapPin,
  Users,
  FileText,
} from "lucide-react";
import {
  CaseSeverity,
  ViolenceType,
  Gender,
  DetectionMethod,
  CasePriority,
  RiskLevel,
  DrugClassification,
  DrugType,
  DrugsSituation,
  AggressorType,
} from "@prisma/client";
import {
  translateCasePriority,
  translateRiskLevel,
  translateViolenceType,
  translateGender,
  translateSchoolLevel,
  translateGrade,
  ProtocolRoute,
  RouteStep,
} from "@/lib/translations";
import { RouteIndicator } from "./RouteIndicator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface LibraryResourceRecommendation {
  id: string;
  title: string;
  description: string;
  fileUrl: string;
  relevanceReason: string;
}

// Extended result type that includes both extraction and classification
export interface AIAnalysisResult {
  // Classification results
  suggestedSeverity: CaseSeverity;
  suggestedPriority: CasePriority;
  suggestedRiskLevel: RiskLevel;
  suggestedViolenceTypes?: ViolenceType[];
  confidence: number;
  reasoning: string;
  preventiveActions: string[];
  legalAdvice: string[];
  protocolSteps: string[];
  warnings?: string[];
  recommendedReferrals?: string[];
  recommendedResources?: LibraryResourceRecommendation[];

  // Protocol route information
  protocolRoute?: ProtocolRoute;
  routeSteps?: RouteStep[];
  currentStep?: number;
  routeStartedAt?: string;

  // Extraction results
  extractedData?: {
    // Victim info
    victimName?: string;
    victimAge?: number;
    victimGender?: Gender;
    victimLevel?: string;
    victimGrade?: string;

    // Aggressor info
    aggressors?: Array<{
      name?: string;
      age?: number;
      gender?: Gender;
      type?: AggressorType;
      level?: string;
      grade?: string;
      description?: string;
      relationshipToVictim?: string;
      isDirectorAggressor?: boolean;
    }>;

    // Incident info
    location?: string;
    customLocation?: string;
    detectionMethod?: DetectionMethod;

    // Drugs info
    drugClassification?: DrugClassification;
    drugType?: DrugType;
    drugsSituation?: DrugsSituation;
    requiresMedicalAttention?: boolean;
  };
  extractedFields: string[];
}

interface AIAnalysisPanelProps {
  description: string;
  onAcceptAll: (result: AIAnalysisResult) => void;
  onAcceptClassificationOnly: (result: AIAnalysisResult) => void;
  onAcceptExtractionOnly: (result: AIAnalysisResult) => void;
  onReject: (result: AIAnalysisResult) => void;
  disabled?: boolean;
}

export function AIAnalysisPanel({
  description,
  onAcceptAll,
  onAcceptClassificationOnly,
  onAcceptExtractionOnly,
  onReject,
  disabled = false,
}: AIAnalysisPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!description || description.trim().length < 30) {
      setError(
        "Por favor proporciona una descripción más detallada (mínimo 30 caracteres)"
      );
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Call both APIs in parallel
      const [classifyResponse, extractResponse] = await Promise.all([
        fetch("/api/ai/classify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description }),
        }),
        fetch("/api/ai/extract-case-data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description }),
        }),
      ]);

      if (!classifyResponse.ok) {
        // Check if response is JSON before parsing
        const contentType = classifyResponse.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await classifyResponse.json();
          throw new Error(errorData.error || "Error al clasificar el caso");
        } else {
          throw new Error(`Error del servidor: ${classifyResponse.status} ${classifyResponse.statusText}`);
        }
      }

      const classifyData = await classifyResponse.json();
      let extractData = null;
      let extractedFields: string[] = [];

      if (extractResponse.ok) {
        extractData = await extractResponse.json();
        extractedFields = extractData.extractedFields || [];
      }

      // Combine results
      const combinedResult: AIAnalysisResult = {
        // Classification data
        suggestedSeverity: classifyData.suggestedSeverity,
        suggestedPriority: classifyData.suggestedPriority,
        suggestedRiskLevel: classifyData.suggestedRiskLevel,
        suggestedViolenceTypes: (() => {
          const types = new Set<ViolenceType>();

          // Add types from classification
          if (classifyData.suggestedViolenceTypes) {
            classifyData.suggestedViolenceTypes.forEach((t: ViolenceType) =>
              types.add(t)
            );
          } else if (classifyData.suggestedViolenceType) {
            types.add(classifyData.suggestedViolenceType);
          }

          // Add type from extraction if available
          if (extractData?.violenceType) {
            types.add(extractData.violenceType as ViolenceType);
          }

          return types.size > 0 ? Array.from(types) : undefined;
        })(),
        confidence: classifyData.confidence,
        reasoning: classifyData.reasoning,
        preventiveActions: classifyData.preventiveActions || [],
        legalAdvice: classifyData.legalAdvice || [],
        protocolSteps: classifyData.protocolSteps || [],
        warnings: classifyData.warnings,
        recommendedReferrals: classifyData.recommendedReferrals,
        recommendedResources: classifyData.recommendedResources,

        // Protocol route data
        protocolRoute: classifyData.protocolRoute,
        routeSteps: classifyData.routeSteps,
        currentStep: classifyData.currentStep || 1,
        routeStartedAt: classifyData.routeStartedAt,

        // Extraction data
        extractedData: extractData
          ? {
              victimName: extractData.victimName,
              victimAge: extractData.victimAge,
              victimGender: extractData.victimGender,
              victimLevel: extractData.victimLevel,
              victimGrade: extractData.victimGrade,
              aggressors: extractData.aggressors,
              location: extractData.location,
              customLocation: extractData.customLocation,
              detectionMethod: extractData.detectionMethod,
              drugClassification: extractData.drugClassification,
              drugType: extractData.drugType,
              drugsSituation: extractData.drugsSituation,
              requiresMedicalAttention: extractData.requiresMedicalAttention,
            }
          : undefined,
        extractedFields,
      };

      setResult(combinedResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityBadgeColor = (severity: CaseSeverity) => {
    switch (severity) {
      case "LIGHT":
        return "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900 dark:text-yellow-200 dark:border-yellow-700";
      case "MEDIUM":
        return "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900 dark:text-orange-200 dark:border-orange-700";
      case "SEVERE":
        return "bg-red-100 text-red-800 border-red-300 dark:bg-red-900 dark:text-red-200 dark:border-red-700";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600";
    }
  };

  const getSeverityLabel = (severity: CaseSeverity) => {
    switch (severity) {
      case "LIGHT":
        return "Leve";
      case "MEDIUM":
        return "Medio";
      case "SEVERE":
        return "Grave";
      default:
        return severity;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "text-green-600 dark:text-green-400";
    if (confidence >= 0.6) return "text-yellow-600 dark:text-yellow-400";
    return "text-orange-600 dark:text-orange-400";
  };

  // Initial state - show analyze button
  if (!result && !error && !isLoading) {
    return (
      <Card className="border-dashed border-purple-300 bg-purple-50/30 dark:border-purple-700 dark:bg-purple-950/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Análisis Inteligente con IA
          </CardTitle>
          <CardDescription className="dark:text-gray-400">
            Extrae datos automáticamente y clasifica el caso con inteligencia
            artificial
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            onClick={handleAnalyze}
            disabled={
              disabled || !description || description.trim().length < 30
            }
            className="w-full bg-purple-600 hover:bg-purple-700"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Analizar con IA
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Escribe al menos 30 caracteres en la descripción para usar esta
            función
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full min-w-0 border-purple-200 bg-purple-50/50 dark:border-purple-800 dark:bg-purple-950/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base min-w-0">
          <Sparkles className="h-5 w-5 shrink-0 text-purple-600 dark:text-purple-400" />
          <span className="min-w-0 break-words">Análisis Inteligente con IA</span>
        </CardTitle>
        <CardDescription className="dark:text-gray-400 break-words">Resultados del análisis automático</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 min-w-0">
        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center gap-3 py-8">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600 dark:text-purple-400" />
            <span className="text-sm text-muted-foreground">
              Analizando el caso y extrayendo información...
            </span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Result State */}
        {result && (
          <div className="space-y-4 min-w-0 w-full">
            {/* Protocol Route Indicator - Show at the top */}
            {result.protocolRoute && (
              <RouteIndicator
                route={result.protocolRoute}
                steps={result.routeSteps}
                currentStep={result.currentStep || 1}
                className="mb-4"
              />
            )}

            <Accordion
              type="multiple"
              defaultValue={["classification", "extraction"]}
              className="w-full min-w-0"
            >
              {/* Classification Section */}
              <AccordionItem
                value="classification"
                className="mb-2 rounded-lg border"
              >
                <AccordionTrigger className="px-4 hover:no-underline">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <span className="font-semibold">
                      Clasificación del Caso
                    </span>
                    <Badge
                      className={`ml-2 ${getSeverityBadgeColor(result.suggestedSeverity)}`}
                    >
                      {getSeverityLabel(result.suggestedSeverity)}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 min-w-0">
                  <div className="space-y-4 min-w-0">
                    {/* Classifications Grid */}
                    <div className="grid grid-cols-2 gap-3 min-w-0">
                      <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Gravedad
                        </p>
                        <Badge
                          className={`${getSeverityBadgeColor(result.suggestedSeverity)} text-sm`}
                        >
                          {getSeverityLabel(result.suggestedSeverity)}
                        </Badge>
                      </div>
                      <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Prioridad
                        </p>
                        <Badge variant="outline" className="text-sm">
                          {translateCasePriority(result.suggestedPriority)}
                        </Badge>
                      </div>
                      <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Nivel de Riesgo
                        </p>
                        <Badge variant="outline" className="text-sm">
                          {translateRiskLevel(result.suggestedRiskLevel)}
                        </Badge>
                      </div>
                      <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                        <p className="mb-1 text-xs font-medium text-muted-foreground">
                          Confianza
                        </p>
                        <p
                          className={`text-lg font-bold ${getConfidenceColor(result.confidence)}`}
                        >
                          {(result.confidence * 100).toFixed(0)}%
                        </p>
                      </div>
                    </div>

                    {/* Violence Types */}
                    {result.suggestedViolenceTypes &&
                      result.suggestedViolenceTypes.length > 0 && (
                        <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                          <p className="mb-2 text-xs font-medium text-muted-foreground">
                            Tipo(s) de Violencia Detectados
                          </p>
                          <div className="flex flex-wrap gap-2 min-w-0">
                            {result.suggestedViolenceTypes.map((type, idx) => (
                              <Badge key={idx} variant="secondary" className="break-words">
                                {translateViolenceType(type)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Reasoning */}
                    <div className="rounded-lg border bg-white p-3 dark:bg-gray-900 dark:border-gray-700 min-w-0">
                      <p className="mb-2 text-xs font-medium text-muted-foreground">
                        Razonamiento
                      </p>
                      <p className="text-sm text-gray-700 dark:text-gray-300 break-words">
                        {result.reasoning}
                      </p>
                    </div>

                    {/* Warnings */}
                    {result.warnings && result.warnings.length > 0 && (
                      <Alert
                        variant="default"
                        className="border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950"
                      >
                        <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                        <AlertTitle className="text-sm text-orange-900 dark:text-orange-200">
                          Advertencias
                        </AlertTitle>
                        <AlertDescription className="text-xs text-orange-800 dark:text-orange-300">
                          <ul className="mt-1 list-inside list-disc space-y-1">
                            {result.warnings.map((warning, index) => (
                              <li key={index}>{warning}</li>
                            ))}
                          </ul>
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Protocol Steps */}
                    {result.protocolSteps &&
                      result.protocolSteps.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-medium text-muted-foreground">
                            Pasos a Seguir
                          </p>
                          <div className="space-y-2">
                            {result.protocolSteps.map((step, index) => (
                              <div
                                key={index}
                                className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-2 text-xs min-w-0 dark:border-blue-800 dark:bg-blue-950"
                              >
                                <div className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white dark:bg-blue-500">
                                  {index + 1}
                                </div>
                                <span className="min-w-0 break-words text-blue-900 dark:text-blue-200">{step}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Preventive Actions */}
                    {result.preventiveActions &&
                      result.preventiveActions.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-medium text-muted-foreground">
                            Medidas Preventivas
                          </p>
                          <ul className="space-y-1">
                            {result.preventiveActions.map((action, index) => (
                              <li
                                key={index}
                                className="flex items-start gap-2 rounded border border-green-200 bg-green-50 p-2 text-xs min-w-0 dark:border-green-800 dark:bg-green-950"
                              >
                                <CheckCircle2 className="mt-0.5 h-3 w-3 flex-shrink-0 text-green-600 dark:text-green-400" />
                                <span className="min-w-0 break-words text-green-900 dark:text-green-200">{action}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Recommended Referrals */}
                    {result.recommendedReferrals &&
                      result.recommendedReferrals.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-medium text-muted-foreground">
                            Derivaciones Recomendadas
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {result.recommendedReferrals.map(
                              (referral, index) => (
                                <Badge
                                  key={index}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {referral}
                                </Badge>
                              )
                            )}
                          </div>
                        </div>
                      )}

                    {/* Library Resources */}
                    {result.recommendedResources &&
                      result.recommendedResources.length > 0 && (
                        <div>
                          <p className="mb-2 text-xs font-medium text-muted-foreground">
                            Recursos Recomendados
                          </p>
                          <div className="space-y-2">
                            {result.recommendedResources.map(
                              (resource, index) => (
                                <div
                                  key={index}
                                  className="flex items-start justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-2 min-w-0 dark:border-indigo-800 dark:bg-indigo-950"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="mb-1 flex items-center gap-1 min-w-0">
                                      <BookOpen className="h-3 w-3 shrink-0 text-indigo-600 dark:text-indigo-400" />
                                      <span className="text-xs font-medium text-indigo-900 dark:text-indigo-200 break-words min-w-0">
                                        {resource.title}
                                      </span>
                                    </div>
                                    <p className="text-xs text-indigo-600 dark:text-indigo-400 break-words min-w-0">
                                      {resource.relevanceReason}
                                    </p>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-200"
                                    onClick={() =>
                                      window.open(resource.fileUrl, "_blank")
                                    }
                                    type="button"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                  </Button>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Extraction Section */}
              {result.extractedData && result.extractedFields.length > 0 && (
                <AccordionItem value="extraction" className="rounded-lg border">
                  <AccordionTrigger className="px-4 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <span className="font-semibold">Datos Extraídos</span>
                      <Badge variant="secondary" className="ml-2">
                        {result.extractedFields.length} campos
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4 min-w-0">
                    <div className="space-y-4 min-w-0">
                      {/* Victim Info */}
                      {(result.extractedData.victimName ||
                        result.extractedData.victimAge ||
                        result.extractedData.victimGender ||
                        result.extractedData.victimLevel) && (
                        <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                          <div className="mb-2 flex items-center gap-2 min-w-0">
                            <User className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                            <p className="text-xs font-semibold text-blue-900 dark:text-blue-200 min-w-0">
                              Víctima
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs min-w-0">
                            {result.extractedData.victimName && (
                              <div className="min-w-0">
                                <span className="text-muted-foreground">
                                  Nombre:{" "}
                                </span>
                                <span className="font-medium break-words">
                                  {result.extractedData.victimName}
                                </span>
                              </div>
                            )}
                            {result.extractedData.victimAge && (
                              <div className="min-w-0">
                                <span className="text-muted-foreground">
                                  Edad:{" "}
                                </span>
                                <span className="font-medium break-words">
                                  {result.extractedData.victimAge} años
                                </span>
                              </div>
                            )}
                            {result.extractedData.victimGender && (
                              <div className="min-w-0">
                                <span className="text-muted-foreground">
                                  Género:{" "}
                                </span>
                                <span className="font-medium break-words">
                                  {translateGender(
                                    result.extractedData.victimGender
                                  )}
                                </span>
                              </div>
                            )}
                            {result.extractedData.victimLevel && (
                              <div className="min-w-0">
                                <span className="text-muted-foreground">
                                  Nivel:{" "}
                                </span>
                                <span className="font-medium break-words">
                                  {translateSchoolLevel(result.extractedData.victimLevel)}
                                </span>
                              </div>
                            )}
                            {result.extractedData.victimGrade && (
                              <div className="min-w-0">
                                <span className="text-muted-foreground">
                                  Grado:{" "}
                                </span>
                                <span className="font-medium break-words">
                                  {translateGrade(result.extractedData.victimGrade)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Aggressor Info */}
                      {result.extractedData.aggressors &&
                        result.extractedData.aggressors.length > 0 && (
                          <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                            <div className="mb-2 flex items-center gap-2 min-w-0">
                              <Users className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                              <p className="text-xs font-semibold text-red-900 dark:text-red-200 min-w-0">
                                Agresor(es) (
                                {result.extractedData.aggressors.length})
                              </p>
                            </div>
                            {result.extractedData.aggressors.map(
                              (aggressor, idx) => (
                                <div
                                  key={idx}
                                  className="mb-2 grid grid-cols-2 gap-2 border-b pb-2 text-xs min-w-0 last:mb-0 last:border-b-0 last:pb-0"
                                >
                                  {aggressor.name && (
                                    <div className="min-w-0">
                                      <span className="text-muted-foreground">
                                        Nombre:{" "}
                                      </span>
                                      <span className="font-medium break-words">
                                        {aggressor.name}
                                      </span>
                                    </div>
                                  )}
                                  {aggressor.age && (
                                    <div className="min-w-0">
                                      <span className="text-muted-foreground">
                                        Edad:{" "}
                                      </span>
                                      <span className="font-medium break-words">
                                        {aggressor.age} años
                                      </span>
                                    </div>
                                  )}
                                  {aggressor.gender && (
                                    <div className="min-w-0">
                                      <span className="text-muted-foreground">
                                        Género:{" "}
                                      </span>
                                      <span className="font-medium break-words">
                                        {translateGender(aggressor.gender)}
                                      </span>
                                    </div>
                                  )}
                                  {aggressor.relationshipToVictim && (
                                    <div className="col-span-2 min-w-0">
                                      <span className="text-muted-foreground">
                                        Relación:{" "}
                                      </span>
                                      <span className="font-medium break-words">
                                        {aggressor.relationshipToVictim}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )
                            )}
                          </div>
                        )}

                      {/* Location Info */}
                      {result.extractedData.location && (
                        <div className="rounded-lg border bg-white p-3 min-w-0 dark:bg-gray-900 dark:border-gray-700">
                          <div className="mb-2 flex items-center gap-2">
                            <MapPin className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                            <p className="text-xs font-semibold text-green-900 dark:text-green-200">
                              Ubicación
                            </p>
                          </div>
                          <p className="text-xs break-words min-w-0">
                            <span className="font-medium">
                              {result.extractedData.location}
                            </span>
                            {result.extractedData.customLocation && (
                              <span className="text-muted-foreground">
                                {" "}
                                - {result.extractedData.customLocation}
                              </span>
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )}
            </Accordion>

            {/* Disclaimer */}
            <Alert className="bg-gray-50 dark:bg-gray-900 dark:border-gray-700">
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs dark:text-gray-300">
                Esta información es generada automáticamente. Revise y ajuste
                según su criterio profesional.
              </AlertDescription>
            </Alert>

            {/* Actions */}
            <div className="space-y-2">
              <Button
                type="button"
                onClick={() => onAcceptAll(result)}
                className="w-full bg-purple-600 hover:bg-purple-700"
                disabled={disabled}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Aplicar Todo (Clasificación + Datos)
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  onClick={() => onAcceptClassificationOnly(result)}
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                >
                  Solo Clasificación
                </Button>
                <Button
                  type="button"
                  onClick={() => onAcceptExtractionOnly(result)}
                  variant="outline"
                  size="sm"
                  disabled={disabled || !result.extractedData}
                >
                  Solo Datos Extraídos
                </Button>
              </div>
              <Button
                type="button"
                onClick={() => result && onReject(result)}
                variant="ghost"
                size="sm"
                className="w-full"
                disabled={disabled}
              >
                Rechazar Todo
              </Button>
            </div>
          </div>
        )}

        {/* Re-analyze Button */}
        {(result || error) && !isLoading && (
          <Button
            type="button"
            onClick={handleAnalyze}
            variant="ghost"
            size="sm"
            className="w-full"
            disabled={disabled}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Volver a Analizar
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
