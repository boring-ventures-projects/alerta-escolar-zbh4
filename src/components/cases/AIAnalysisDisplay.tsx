"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Sparkles,
  AlertTriangle,
  Scale,
  Shield,
  BookOpen,
  ExternalLink,
  CheckCircle2,
  Info,
  Clock,
} from "lucide-react";
import {
  CaseSeverity,
  CasePriority,
  RiskLevel,
  ViolenceType,
} from "@prisma/client";
import {
  translateCaseSeverity,
  translateCasePriority,
  translateRiskLevel,
  translateViolenceType,
  getCaseSeverityBadgeColor,
  getCasePriorityBadgeColor,
  getRiskLevelBadgeColor,
  getViolenceTypeBadgeColor,
} from "@/lib/translations";
import { RouteIndicator } from "./RouteIndicator";
import type { ProtocolRoute, RouteStep } from "@/lib/translations";

interface AIAnalysisData {
  suggestedSeverity?: CaseSeverity;
  suggestedPriority?: CasePriority;
  suggestedRiskLevel?: RiskLevel;
  suggestedViolenceTypes?: ViolenceType[];
  confidence?: number;
  reasoning?: string;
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
  protocolRoute?: ProtocolRoute;
  routeSteps?: RouteStep[];
  currentStep?: number;
  routeStartedAt?: string;
  analyzedAt?: string;
  modelVersion?: string;
}

interface AIAnalysisDisplayProps {
  aiAnalysisData: AIAnalysisData | null | undefined;
}

export function AIAnalysisDisplay({ aiAnalysisData }: AIAnalysisDisplayProps) {
  if (!aiAnalysisData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Sparkles className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
            Análisis de IA
          </CardTitle>
          <CardDescription>
            No hay datos de análisis de IA disponibles para este caso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Info className="mr-2 h-5 w-5" />
            <span>Este caso no fue analizado con IA durante su creación.</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const confidencePercentage = aiAnalysisData.confidence
    ? Math.round(aiAnalysisData.confidence * 100)
    : null;

  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-4">
      {/* Main Analysis Card */}
      <Card>
        <CardHeader className="pb-3 sm:pb-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Sparkles className="h-4 w-4 shrink-0 text-purple-500 sm:h-5 sm:w-5" />
              Análisis de IA
            </CardTitle>
            {confidencePercentage !== null && (
              <Badge
                variant="outline"
                className={`${
                  confidencePercentage >= 80
                    ? "border-green-300 bg-green-50 text-green-700"
                    : confidencePercentage >= 60
                      ? "border-yellow-300 bg-yellow-50 text-yellow-700"
                      : "border-red-300 bg-red-50 text-red-700"
                }`}
              >
                Confianza: {confidencePercentage}%
              </Badge>
            )}
          </div>
          {aiAnalysisData.analyzedAt && (
            <CardDescription className="flex items-center gap-1 text-xs sm:text-sm">
              <Clock className="h-3 w-3" />
              Analizado el {formatDate(aiAnalysisData.analyzedAt)}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-6 pt-0">
          {/* Suggested Classifications */}
          <div>
            <h4 className="mb-3 text-sm font-semibold text-muted-foreground">
              Clasificación Sugerida
            </h4>
            <div className="flex flex-wrap gap-2">
              {aiAnalysisData.suggestedSeverity && (
                <Badge
                  className={getCaseSeverityBadgeColor(
                    aiAnalysisData.suggestedSeverity
                  )}
                >
                  Gravedad:{" "}
                  {translateCaseSeverity(aiAnalysisData.suggestedSeverity)}
                </Badge>
              )}
              {aiAnalysisData.suggestedPriority && (
                <Badge
                  className={getCasePriorityBadgeColor(
                    aiAnalysisData.suggestedPriority
                  )}
                >
                  Prioridad:{" "}
                  {translateCasePriority(aiAnalysisData.suggestedPriority)}
                </Badge>
              )}
              {aiAnalysisData.suggestedRiskLevel && (
                <Badge
                  className={getRiskLevelBadgeColor(
                    aiAnalysisData.suggestedRiskLevel
                  )}
                >
                  Riesgo:{" "}
                  {translateRiskLevel(aiAnalysisData.suggestedRiskLevel)}
                </Badge>
              )}
            </div>
          </div>

          {/* Suggested Violence Types */}
          {aiAnalysisData.suggestedViolenceTypes &&
            aiAnalysisData.suggestedViolenceTypes.length > 0 && (
              <div>
                <h4 className="mb-3 text-sm font-semibold text-muted-foreground">
                  Tipos de Violencia Detectados
                </h4>
                <div className="flex flex-wrap gap-2">
                  {aiAnalysisData.suggestedViolenceTypes.map((type) => (
                    <Badge
                      key={type}
                      variant="outline"
                      className={getViolenceTypeBadgeColor(type)}
                    >
                      {translateViolenceType(type)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

          {/* Reasoning */}
          {aiAnalysisData.reasoning && (
            <div>
              <h4 className="mb-2 text-sm font-semibold text-muted-foreground">
                Razonamiento
              </h4>
              <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm leading-relaxed">
                {aiAnalysisData.reasoning}
              </p>
            </div>
          )}

          {/* Protocol Route */}
          {aiAnalysisData.protocolRoute && (
            <div>
              <h4 className="mb-3 text-sm font-semibold text-muted-foreground">
                Ruta de Protocolo Asignada
              </h4>
              <RouteIndicator
                route={aiAnalysisData.protocolRoute}
                steps={aiAnalysisData.routeSteps}
                currentStep={aiAnalysisData.currentStep}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Expandable Sections */}
      <Accordion type="multiple" className="space-y-2">
        {/* Warnings */}
        {aiAnalysisData.warnings && aiAnalysisData.warnings.length > 0 && (
          <AccordionItem value="warnings" className="rounded-lg border">
            <AccordionTrigger className="px-4 hover:no-underline">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <span className="font-semibold">
                  Alertas ({aiAnalysisData.warnings.length})
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <ul className="space-y-2">
                {aiAnalysisData.warnings.map((warning, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>{warning}</span>
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Preventive Actions */}
        {aiAnalysisData.preventiveActions &&
          aiAnalysisData.preventiveActions.length > 0 && (
            <AccordionItem value="preventive" className="rounded-lg border">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-blue-500" />
                  <span className="font-semibold">
                    Acciones Preventivas (
                    {aiAnalysisData.preventiveActions.length})
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <ul className="space-y-2">
                  {aiAnalysisData.preventiveActions.map((action, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}

        {/* Legal Advice */}
        {aiAnalysisData.legalAdvice &&
          aiAnalysisData.legalAdvice.length > 0 && (
            <AccordionItem value="legal" className="rounded-lg border">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex items-center gap-2">
                  <Scale className="h-4 w-4 text-purple-500" />
                  <span className="font-semibold">
                    Asesoría Legal ({aiAnalysisData.legalAdvice.length})
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <ul className="space-y-2">
                  {aiAnalysisData.legalAdvice.map((advice, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm"
                    >
                      <Scale className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" />
                      <span>{advice}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          )}

        {/* Protocol Steps */}
        {aiAnalysisData.protocolSteps &&
          aiAnalysisData.protocolSteps.length > 0 && (
            <AccordionItem value="protocol" className="rounded-lg border">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="font-semibold">
                    Pasos del Protocolo ({aiAnalysisData.protocolSteps.length})
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <ol className="space-y-2">
                  {aiAnalysisData.protocolSteps.map((step, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-sm"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-semibold text-green-700">
                        {index + 1}
                      </span>
                      <span className="pt-0.5">{step}</span>
                    </li>
                  ))}
                </ol>
              </AccordionContent>
            </AccordionItem>
          )}

        {/* Recommended Referrals */}
        {aiAnalysisData.recommendedReferrals &&
          aiAnalysisData.recommendedReferrals.length > 0 && (
            <AccordionItem value="referrals" className="rounded-lg border">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex items-center gap-2">
                  <ExternalLink className="h-4 w-4 text-indigo-500" />
                  <span className="font-semibold">
                    Derivaciones Recomendadas (
                    {aiAnalysisData.recommendedReferrals.length})
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="flex flex-wrap gap-2">
                  {aiAnalysisData.recommendedReferrals.map(
                    (referral, index) => (
                      <Badge
                        key={index}
                        variant="outline"
                        className="border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950"
                      >
                        {referral}
                      </Badge>
                    )
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

        {/* Recommended Resources */}
        {aiAnalysisData.recommendedResources &&
          aiAnalysisData.recommendedResources.length > 0 && (
            <AccordionItem value="resources" className="rounded-lg border">
              <AccordionTrigger className="px-4 hover:no-underline">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-teal-500" />
                  <span className="font-semibold">
                    Recursos Recomendados (
                    {aiAnalysisData.recommendedResources.length})
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-3">
                  {aiAnalysisData.recommendedResources.map((resource) => (
                    <a
                      key={resource.id}
                      href={resource.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-lg border p-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h5 className="font-medium text-sm">
                            {resource.title}
                          </h5>
                          {resource.description && (
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                              {resource.description}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-teal-600">
                            {resource.relevanceReason}
                          </p>
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </div>
                    </a>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}
      </Accordion>
    </div>
  );
}
