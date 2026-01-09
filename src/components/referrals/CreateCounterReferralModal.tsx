"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, FileText, Upload } from "lucide-react";

interface CreateCounterReferralModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  referralId: string;
  caseNumber: string;
  referralType: string;
  onSuccess?: () => void;
}

export function CreateCounterReferralModal({
  open,
  onOpenChange,
  referralId,
  caseNumber,
  referralType,
  onSuccess,
}: CreateCounterReferralModalProps) {
  const [response, setResponse] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!response.trim()) {
      setError("La respuesta es requerida");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/counter-referrals/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referralId,
          response: response.trim(),
          recommendations: recommendations.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al enviar la contra-referencia");
      }

      // Reset form
      setResponse("");
      setRecommendations("");
      onOpenChange(false);

      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al enviar la contra-referencia");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Crear Contra-Referencia
          </DialogTitle>
          <DialogDescription>
            Caso {caseNumber} • Derivación a {referralType}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Alert className="bg-blue-50 border-blue-200">
            <AlertCircle className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-900 text-sm">
              <strong>¿Qué es una contra-referencia?</strong>
              <br />
              Es la respuesta formal que envías al colegio describiendo las acciones que tu institución ha tomado
              respecto al caso y las recomendaciones para el seguimiento.
            </AlertDescription>
          </Alert>

          {/* Response */}
          <div className="space-y-2">
            <Label htmlFor="response" className="text-sm font-medium">
              Respuesta y Acciones Tomadas <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="response"
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              placeholder="Describe las acciones que tu institución ha realizado en relación a este caso..."
              className="min-h-[150px]"
              required
            />
            <p className="text-xs text-muted-foreground">
              Incluye: evaluaciones realizadas, intervenciones ejecutadas, medidas implementadas, etc.
            </p>
          </div>

          {/* Recommendations */}
          <div className="space-y-2">
            <Label htmlFor="recommendations" className="text-sm font-medium">
              Recomendaciones para la Institución Educativa
            </Label>
            <Textarea
              id="recommendations"
              value={recommendations}
              onChange={(e) => setRecommendations(e.target.value)}
              placeholder="Proporciona recomendaciones específicas para el seguimiento del caso..."
              className="min-h-[120px]"
            />
            <p className="text-xs text-muted-foreground">
              Opcional: Indica acciones que el colegio debe tomar, medidas de protección sugeridas, derivaciones adicionales, etc.
            </p>
          </div>

          {/* File Upload Info */}
          <div className="bg-muted/50 border rounded-md p-4">
            <div className="flex items-start gap-3">
              <Upload className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="flex-1 text-sm">
                <p className="font-medium mb-1">Documentos Adjuntos</p>
                <p className="text-xs text-muted-foreground">
                  Si necesitas adjuntar documentos (informes, evaluaciones, certificados), podrás hacerlo después de crear la contra-referencia.
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading || !response.trim()}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enviando...
                </>
              ) : (
                "Enviar Contra-Referencia"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
