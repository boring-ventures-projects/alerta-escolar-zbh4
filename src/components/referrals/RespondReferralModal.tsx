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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Loader2, CheckCircle2 } from "lucide-react";

interface RespondReferralModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  referralId: string;
  caseNumber: string;
  referralType: string;
  onSuccess?: () => void;
}

export function RespondReferralModal({
  open,
  onOpenChange,
  referralId,
  caseNumber,
  referralType,
  onSuccess,
}: RespondReferralModalProps) {
  const [loading, setLoading] = useState(false);
  const [responseDetails, setResponseDetails] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!responseDetails.trim()) {
      toast({
        title: "Error",
        description: "Debes proporcionar detalles de la respuesta",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/referrals/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          referralId,
          responseDetails,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al responder la derivación");
      }

      toast({
        title: "Respuesta registrada",
        description: `Tu respuesta para el caso ${caseNumber} ha sido registrada`,
      });

      onOpenChange(false);
      setResponseDetails("");

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Responder Derivación</DialogTitle>
          <DialogDescription>
            Registra tu respuesta para el caso {caseNumber} derivado a {referralType}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Response Details */}
          <div className="space-y-2">
            <Label htmlFor="responseDetails">
              Detalles de la Respuesta <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="responseDetails"
              value={responseDetails}
              onChange={(e) => setResponseDetails(e.target.value)}
              placeholder="Describe las acciones tomadas, intervenciones realizadas, seguimientos programados, etc."
              rows={8}
              disabled={loading}
              required
            />
            <p className="text-xs text-muted-foreground">
              Proporciona información detallada sobre las acciones realizadas y el estado del caso
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading || !responseDetails.trim()}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Enviar Respuesta
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
