"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, AlertTriangle, CheckCircle2, Loader2, Info, BookOpen, ExternalLink } from "lucide-react";
import { CaseSeverity } from "@prisma/client";
import {
  translateCasePriority,
  translateRiskLevel,
  translateViolenceType,
} from "@/lib/translations";

interface LibraryResourceRecommendation {
  id: string;
  title: string;
  description: string;
  fileUrl: string;
  relevanceReason: string;
}

export interface AIClassificationResult {
  suggestedSeverity: CaseSeverity;
  suggestedPriority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  suggestedRiskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  suggestedViolenceType?: "PHYSICAL" | "PSYCHOLOGICAL" | "SEXUAL" | "CYBERBULLYING" | "VERBAL" | "DISCRIMINATION" | "NEGLECT" | "OTHER";
  confidence: number;
  reasoning: string;
  preventiveActions: string[];
  legalAdvice: string[];
  protocolSteps: string[];
  warnings?: string[];
  recommendedReferrals?: string[];
  recommendedResources?: LibraryResourceRecommendation[];
}

interface AIClassificationPanelProps {
  description: string;
  violenceType: string;
  victimAge?: number;
  hasPhysicalInjuries?: boolean;
  isRecurring?: boolean;
  onAccept: (severity: CaseSeverity, result: AIClassificationResult) => void;
  onReject: () => void;
  disabled?: boolean;
}

export function AIClassificationPanel({
  description,
  violenceType,
  victimAge,
  hasPhysicalInjuries,
  isRecurring,
  onAccept,
  onReject,
  disabled = false,
}: AIClassificationPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AIClassificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleClassify = async () => {
    if (!description || description.trim().length < 20) {
      setError("Por favor proporciona una descripción más detallada (mínimo 20 caracteres)");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/ai/classify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description,
          violenceType,
          victimAge,
          hasPhysicalInjuries,
          isRecurring,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al clasificar el caso");
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityBadgeColor = (severity: CaseSeverity) => {
    switch (severity) {
      case "LIGHT":
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case "MEDIUM":
        return "bg-orange-100 text-orange-800 border-orange-300";
      case "SEVERE":
        return "bg-red-100 text-red-800 border-red-300";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300";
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
    if (confidence >= 0.8) return "text-green-600";
    if (confidence >= 0.6) return "text-yellow-600";
    return "text-orange-600";
  };

  // Don't show panel if no description or if already classified
  if (!description || result === null && !error && !isLoading) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-purple-600" />
            Clasificación Automática con IA
          </CardTitle>
          <CardDescription>
            Completa la descripción del caso para obtener una clasificación automática de gravedad
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            onClick={handleClassify}
            disabled={disabled || !description || description.trim().length < 20}
            variant="outline"
            className="w-full"
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Clasificar con IA
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-purple-200 bg-purple-50/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-5 w-5 text-purple-600" />
          Clasificación Automática con IA
        </CardTitle>
        <CardDescription>
          Análisis automático basado en la descripción del caso
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
            <span className="ml-3 text-sm text-muted-foreground">
              Analizando el caso...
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
          <div className="space-y-4">
            {/* All Classifications Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  Gravedad
                </p>
                <Badge
                  className={`${getSeverityBadgeColor(result.suggestedSeverity)} text-sm font-semibold`}
                >
                  {getSeverityLabel(result.suggestedSeverity)}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  Prioridad
                </p>
                <Badge variant="outline" className="text-sm font-semibold">
                  {translateCasePriority(result.suggestedPriority)}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  Nivel de Riesgo
                </p>
                <Badge variant="outline" className="text-sm font-semibold">
                  {translateRiskLevel(result.suggestedRiskLevel)}
                </Badge>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  Confianza
                </p>
                <p className={`text-lg font-bold ${getConfidenceColor(result.confidence)}`}>
                  {(result.confidence * 100).toFixed(0)}%
                </p>
              </div>
            </div>

            {/* Violence Type if suggested */}
            {result.suggestedViolenceType && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  Tipo de Violencia Detectado
                </p>
                <Badge variant="secondary" className="text-sm">
                  {translateViolenceType(result.suggestedViolenceType)}
                </Badge>
              </div>
            )}

            {/* Reasoning */}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">
                Razonamiento
              </p>
              <p className="text-sm text-gray-700 bg-white p-3 rounded-md border">
                {result.reasoning}
              </p>
            </div>

            {/* Warnings */}
            {result.warnings && result.warnings.length > 0 && (
              <Alert variant="default" className="border-orange-200 bg-orange-50">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <AlertTitle className="text-orange-900">Advertencias</AlertTitle>
                <AlertDescription className="text-orange-800">
                  <ul className="list-disc list-inside space-y-1 mt-2">
                    {result.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {/* Recommended Referrals */}
            {result.recommendedReferrals && result.recommendedReferrals.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  Derivaciones Recomendadas
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.recommendedReferrals.map((referral, index) => (
                    <Badge key={index} variant="outline" className="text-sm">
                      {referral}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Legal Advice */}
            {result.legalAdvice && result.legalAdvice.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  📚 Marco Legal y Normativo
                </p>
                <ul className="space-y-2">
                  {result.legalAdvice.map((advice, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm bg-green-50 p-3 rounded-lg border border-green-200"
                    >
                      <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                      <span className="text-green-900">{advice}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Protocol Steps */}
            {result.protocolSteps && result.protocolSteps.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  📋 Protocolo de Actuación
                </p>
                <ul className="space-y-2">
                  {result.protocolSteps.map((step, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm bg-blue-50 p-3 rounded-lg border border-blue-200"
                    >
                      <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                        {index + 1}
                      </div>
                      <span className="text-blue-900">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Preventive Actions */}
            {result.preventiveActions && result.preventiveActions.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  🛡️ Medidas Preventivas Recomendadas
                </p>
                <ul className="space-y-2">
                  {result.preventiveActions.map((action, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm bg-purple-50 p-3 rounded-lg border border-purple-200"
                    >
                      <CheckCircle2 className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                      <span className="text-purple-900">{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Library Resources */}
            {result.recommendedResources && result.recommendedResources.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  📚 Recursos de la Biblioteca
                </p>
                <div className="space-y-2">
                  {result.recommendedResources.map((resource, index) => (
                    <div
                      key={index}
                      className="bg-gradient-to-r from-indigo-50 to-blue-50 p-3 rounded-lg border border-indigo-200"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <BookOpen className="h-4 w-4 text-indigo-600 flex-shrink-0" />
                            <h4 className="font-medium text-sm text-indigo-900">
                              {resource.title}
                            </h4>
                          </div>
                          {resource.description && (
                            <p className="text-xs text-indigo-700 mb-1 line-clamp-2">
                              {resource.description}
                            </p>
                          )}
                          <p className="text-xs text-indigo-600 italic">
                            💡 {resource.relevanceReason}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100"
                          onClick={() => window.open(resource.fileUrl, '_blank')}
                          type="button"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Estos recursos de la biblioteca pueden ayudar en el manejo de este caso
                </p>
              </div>
            )}

            {/* Disclaimer */}
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Esta clasificación es una sugerencia automática. El director o psicólogo puede
                ajustarla manualmente según su criterio profesional.
              </AlertDescription>
            </Alert>

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={() => onAccept(result.suggestedSeverity, result)}
                className="flex-1"
                disabled={disabled}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Aceptar Clasificación
              </Button>
              <Button
                type="button"
                onClick={onReject}
                variant="outline"
                disabled={disabled}
              >
                Rechazar
              </Button>
            </div>
          </div>
        )}

        {/* Reclassify Button */}
        {(result || error) && !isLoading && (
          <Button
            type="button"
            onClick={handleClassify}
            variant="ghost"
            size="sm"
            className="w-full"
            disabled={disabled}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Volver a Clasificar
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
