"use client";

import { CheckCircle2, Circle, AlertCircle, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CaseStatus } from "@prisma/client";
import { translateCaseStatus } from "@/lib/translations";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface WorkflowStep {
  status: CaseStatus;
  label: string;
  description: string;
  tip: string;
}

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    status: "REGISTERED",
    label: "Caso Registrado",
    description: "El caso ha sido registrado en el sistema",
    tip: "Este es el punto de partida. El caso está documentado y listo para ser procesado.",
  },
  {
    status: "RISK_ASSESSED",
    label: "Riesgo Valorado",
    description: "Se evaluó el nivel de riesgo y severidad",
    tip: "La valoración de riesgo ayuda a decidir las próximas acciones. Puedes crear derivación (si requiere autoridades), plan de protección (si se maneja internamente), o finalizar directamente si ya se resolvió.",
  },
  {
    status: "REFERRED",
    label: "Derivado (Opcional)",
    description: "El caso fue derivado a autoridades externas",
    tip: "OPCIONAL: Solo para casos severos o que requieren intervención especializada de instituciones como DNA, SLIM, MP, etc. No todos los casos requieren derivación.",
  },
  {
    status: "PROTECTION_PLAN_ACTIVE",
    label: "Plan de Protección (Opcional)",
    description: "Se creó un plan de protección para la víctima",
    tip: "OPCIONAL: El plan de protección incluye medidas académicas, ambientales y psicosociales. Solo se crea si el caso lo requiere. Muchos casos pueden resolverse sin plan formal.",
  },
  {
    status: "FOLLOW_UP",
    label: "En Seguimiento",
    description: "Se está monitoreando el progreso del caso",
    tip: "Seguimiento continuo para asegurar que las medidas están funcionando y la víctima está segura.",
  },
  {
    status: "RESOLVED",
    label: "Resuelto",
    description: "El caso fue resuelto satisfactoriamente",
    tip: "El caso se resolvió exitosamente, todas las medidas fueron efectivas y la situación está controlada.",
  },
  {
    status: "CLOSED",
    label: "Cerrado",
    description: "El caso fue cerrado",
    tip: "El caso se cierra cuando no requiere más acciones o seguimiento.",
  },
];

interface CaseWorkflowGuideProps {
  currentStatus: CaseStatus;
  hasRiskAssessment: boolean;
  hasProtectionPlan: boolean;
  hasReferrals: boolean;
  canFinalize: boolean;
}

export function CaseWorkflowGuide({
  currentStatus,
  hasRiskAssessment,
  hasProtectionPlan,
  hasReferrals,
  canFinalize,
}: CaseWorkflowGuideProps) {
  // Determine which steps have been completed
  const completedSteps: CaseStatus[] = ["REGISTERED"];

  if (hasRiskAssessment) {
    completedSteps.push("RISK_ASSESSED");
  }

  if (hasReferrals) {
    completedSteps.push("REFERRED");
  }

  if (hasProtectionPlan) {
    completedSteps.push("PROTECTION_PLAN_ACTIVE");
  }

  if (currentStatus === "FOLLOW_UP") {
    completedSteps.push("FOLLOW_UP");
  }

  if (currentStatus === "RESOLVED" || currentStatus === "CLOSED") {
    completedSteps.push(currentStatus);
  }

  // Determine next possible actions
  const getNextActions = () => {
    if (currentStatus === "RESOLVED" || currentStatus === "CLOSED") {
      return "El caso está finalizado. No se requieren más acciones.";
    }

    if (currentStatus === "REGISTERED" || currentStatus === "OPEN") {
      return "Siguiente paso: Realizar Valoración de Riesgo para determinar la severidad y prioridad del caso.";
    }

    if (currentStatus === "RISK_ASSESSED") {
      return "Tienes 3 opciones: (1) Finalizar el caso si ya se resolvió (no requiere plan ni derivación), (2) Crear Plan de Protección solo si el caso lo requiere, o (3) Crear Derivación solo si necesita intervención de autoridades externas. No es obligatorio crear plan o derivación.";
    }

    if (currentStatus === "REFERRED") {
      return "El caso está esperando respuesta de autoridades externas. Puede finalizar el caso cuando reciba la contrarreferencia o cuando considere apropiado.";
    }

    if (currentStatus === "PROTECTION_PLAN_ACTIVE") {
      return "El plan de protección está en curso. Puede cambiar a Seguimiento para monitorear el progreso, o Finalizar el caso cuando las medidas hayan sido efectivas.";
    }

    if (currentStatus === "FOLLOW_UP") {
      return "Continúe monitoreando el caso. Puede finalizarlo cuando la situación esté controlada y no requiera más acciones.";
    }

    return "Revise las opciones disponibles en la parte superior de la página.";
  };

  const isStepCompleted = (step: WorkflowStep) => {
    return completedSteps.includes(step.status);
  };

  const isStepCurrent = (step: WorkflowStep) => {
    return step.status === currentStatus;
  };

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-background">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Info className="h-5 w-5 text-primary" />
            Guía del Flujo del Caso
          </CardTitle>
          <Badge variant="outline" className="font-mono">
            {translateCaseStatus(currentStatus)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Progress Steps */}
        <div className="space-y-3">
          {WORKFLOW_STEPS.map((step) => {
            const completed = isStepCompleted(step);
            const current = isStepCurrent(step);

            return (
              <div
                key={step.status}
                className={`flex items-start gap-3 ${
                  current
                    ? "rounded-lg bg-primary/10 p-3 -mx-3"
                    : completed
                    ? "opacity-70"
                    : "opacity-40"
                }`}
              >
                <div className="flex-shrink-0 mt-0.5">
                  {completed ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : current ? (
                    <Circle className="h-5 w-5 text-primary fill-primary/20" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p
                      className={`text-sm font-medium ${
                        current
                          ? "text-primary"
                          : completed
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {step.label}
                    </p>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <AlertCircle className="h-4 w-4 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">{step.tip}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Current Status and Next Actions */}
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-2">
                ¿Qué sigue ahora?
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {getNextActions()}
              </p>
              {canFinalize && currentStatus !== "RESOLVED" && currentStatus !== "CLOSED" && (
                <p className="text-sm text-primary font-medium mt-3">
                  💡 Puedes finalizar este caso usando el botón verde
                  &quot;Finalizar Caso&quot; en la parte superior de la página.
                </p>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
