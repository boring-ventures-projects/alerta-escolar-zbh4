"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { CaseSeverity, CasePriority, RiskLevel } from "@prisma/client";
import { toast } from "@/hooks/use-toast";

interface RiskAssessmentFormProps {
  caseId: string;
  currentSeverity?: CaseSeverity | null;
  currentPriority?: CasePriority | null;
  currentRiskLevel?: RiskLevel | null;
  onSuccess: () => void;
}

export function RiskAssessmentForm({
  caseId,
  currentSeverity,
  currentPriority,
  currentRiskLevel,
  onSuccess,
}: RiskAssessmentFormProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Risk assessment questions
  const [isRepeated, setIsRepeated] = useState(false);
  const [hasPhysicalInjuries, setHasPhysicalInjuries] = useState(false);
  const [involvesSexualViolence, setInvolvesSexualViolence] = useState(false);
  const [hasImmediateRisk, setHasImmediateRisk] = useState(false);

  // Case classification
  const [severity, setSeverity] = useState<CaseSeverity | "">(currentSeverity || "");
  const [priority, setPriority] = useState<CasePriority | "">(currentPriority || "");
  const [riskLevel, setRiskLevel] = useState<RiskLevel | "">(currentRiskLevel || "");

  // Auto-calculate recommended severity based on checklist
  const calculateRecommendedSeverity = (): CaseSeverity => {
    if (involvesSexualViolence || hasImmediateRisk || hasPhysicalInjuries) {
      return "SEVERE";
    }
    if (isRepeated) {
      return "MEDIUM";
    }
    return "LIGHT";
  };

  // Auto-calculate recommended risk level
  const calculateRecommendedRiskLevel = (): RiskLevel => {
    if (hasImmediateRisk || involvesSexualViolence) {
      return "CRITICAL";
    }
    if (hasPhysicalInjuries) {
      return "HIGH";
    }
    if (isRepeated) {
      return "MEDIUM";
    }
    return "LOW";
  };

  const handleSubmit = async () => {
    if (!severity || !priority || !riskLevel) {
      toast({
        title: "Campos incompletos",
        description: "Por favor completa todos los campos de clasificación",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(`/api/cases/${caseId}/risk-assessment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isRepeated,
          hasPhysicalInjuries,
          involvesSexualViolence,
          hasImmediateRisk,
          severity,
          priority,
          riskLevel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al guardar la valoración");
      }

      toast({
        title: "Valoración completada",
        description: "La valoración de riesgo ha sido guardada exitosamente",
      });

      setOpen(false);
      onSuccess();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al guardar la valoración",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const recommendedSeverity = calculateRecommendedSeverity();
  const recommendedRiskLevel = calculateRecommendedRiskLevel();

  return (
    <>
      <Button onClick={() => setOpen(true)} size="lg">
        <AlertCircle className="mr-2 h-5 w-5" />
        Realizar Valoración de Riesgo
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Valoración de Riesgo del Caso</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-2">
                <p>La valoración de riesgo determina la <strong>prioridad</strong>, <strong>severidad</strong> y <strong>nivel de riesgo</strong> del caso.</p>
                <p className="text-xs">
                  💡 Esto ayuda a: (1) decidir SI se requiere derivación a autoridades externas (casos severos),
                  (2) determinar SI se necesita un plan de protección (opcional), y (3) establecer la urgencia de la respuesta.
                  También puedes finalizar el caso directamente si se resolvió.
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Checklist de Valoración */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Evaluación de Factores de Riesgo</h3>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isRepeated"
                  checked={isRepeated}
                  onCheckedChange={(checked) => setIsRepeated(checked as boolean)}
                />
                <label
                  htmlFor="isRepeated"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  ¿Es un incidente reiterado o recurrente?
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="hasPhysicalInjuries"
                  checked={hasPhysicalInjuries}
                  onCheckedChange={(checked) => setHasPhysicalInjuries(checked as boolean)}
                />
                <label
                  htmlFor="hasPhysicalInjuries"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  ¿Hay lesiones físicas evidentes?
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="involvesSexualViolence"
                  checked={involvesSexualViolence}
                  onCheckedChange={(checked) => setInvolvesSexualViolence(checked as boolean)}
                />
                <label
                  htmlFor="involvesSexualViolence"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  ¿Involucra violencia sexual?
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="hasImmediateRisk"
                  checked={hasImmediateRisk}
                  onCheckedChange={(checked) => setHasImmediateRisk(checked as boolean)}
                />
                <label
                  htmlFor="hasImmediateRisk"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  ¿Hay riesgo inmediato para la víctima?
                </label>
              </div>
            </div>

            <Separator />

            {/* Recomendaciones del Sistema */}
            <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg space-y-2">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Recomendaciones del Sistema
              </h3>
              <p className="text-sm text-muted-foreground">
                Basado en las respuestas del checklist:
              </p>
              <ul className="text-sm space-y-1 ml-6 list-disc">
                <li>Gravedad recomendada: <strong>{recommendedSeverity === "SEVERE" ? "Grave" : recommendedSeverity === "MEDIUM" ? "Media" : "Leve"}</strong></li>
                <li>Nivel de riesgo recomendado: <strong>{recommendedRiskLevel === "CRITICAL" ? "Crítico" : recommendedRiskLevel === "HIGH" ? "Alto" : recommendedRiskLevel === "MEDIUM" ? "Medio" : "Bajo"}</strong></li>
              </ul>
            </div>

            <Separator />

            {/* Clasificación Manual */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Clasificación del Caso</h3>

              <div className="space-y-2">
                <Label htmlFor="severity">Gravedad *</Label>
                <Select value={severity} onValueChange={(value) => setSeverity(value as CaseSeverity)}>
                  <SelectTrigger id="severity">
                    <SelectValue placeholder="Seleccionar gravedad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LIGHT">Leve</SelectItem>
                    <SelectItem value="MEDIUM">Media</SelectItem>
                    <SelectItem value="SEVERE">Grave</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">Prioridad *</Label>
                <Select value={priority} onValueChange={(value) => setPriority(value as CasePriority)}>
                  <SelectTrigger id="priority">
                    <SelectValue placeholder="Seleccionar prioridad" />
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
                <Label htmlFor="riskLevel">Nivel de Riesgo *</Label>
                <Select value={riskLevel} onValueChange={(value) => setRiskLevel(value as RiskLevel)}>
                  <SelectTrigger id="riskLevel">
                    <SelectValue placeholder="Seleccionar nivel de riesgo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Bajo</SelectItem>
                    <SelectItem value="MEDIUM">Medio</SelectItem>
                    <SelectItem value="HIGH">Alto</SelectItem>
                    <SelectItem value="CRITICAL">Crítico</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {severity === "SEVERE" && (
              <div className="bg-red-50 dark:bg-red-950 p-4 rounded-lg border border-red-200 dark:border-red-800">
                <p className="text-sm font-semibold text-red-900 dark:text-red-100">
                  ⚠️ Caso Grave: Se iniciará un contador de 24 horas para derivación obligatoria
                </p>
                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                  Los casos graves deben ser derivados a las autoridades competentes dentro de las 24 horas.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar Valoración
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
