"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { CaseStatus } from "@prisma/client";
import { translateCaseStatus } from "@/lib/translations";

interface ChangeCaseStatusModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  currentStatus: CaseStatus;
  onSuccess: () => void;
}

// Estados finales permitidos (resueltos o cerrados)
const FINAL_STATUSES: CaseStatus[] = [
  CaseStatus.RESOLVED,
  CaseStatus.CLOSED,
];

export function ChangeCaseStatusModal({
  open,
  onOpenChange,
  caseId,
  currentStatus,
  onSuccess,
}: ChangeCaseStatusModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<CaseStatus | "">("");
  const [reason, setReason] = useState("");

  const handleSubmit = async () => {
    // Validate
    if (!selectedStatus) {
      toast({
        title: "Error",
        description: "Debe seleccionar un estado",
        variant: "destructive",
      });
      return;
    }

    if (!reason.trim() || reason.trim().length < 10) {
      toast({
        title: "Error",
        description: "Debe proporcionar una razón de al menos 10 caracteres",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/cases/${caseId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: selectedStatus,
          reason: reason.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al cambiar el estado del caso");
      }

      toast({
        title: "Estado actualizado",
        description: "El estado del caso ha sido actualizado exitosamente",
      });

      // Reset form
      setSelectedStatus("");
      setReason("");

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error("Error changing case status:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al cambiar el estado del caso",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Cambiar Estado del Caso</DialogTitle>
          <DialogDescription>
            Puedes cambiar el estado del caso a RESUELTO o CERRADO. Proporciona una razón clara para el cambio.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Current Status */}
          <div className="space-y-2">
            <Label>Estado Actual</Label>
            <div className="px-3 py-2 bg-muted rounded-md">
              <p className="text-sm font-medium">{translateCaseStatus(currentStatus)}</p>
            </div>
          </div>

          {/* New Status */}
          <div className="space-y-2">
            <Label htmlFor="status">
              Nuevo Estado <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedStatus}
              onValueChange={(value) => setSelectedStatus(value as CaseStatus)}
              disabled={loading}
            >
              <SelectTrigger id="status">
                <SelectValue placeholder="Selecciona un estado" />
              </SelectTrigger>
              <SelectContent>
                {FINAL_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {translateCaseStatus(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Solo puedes cambiar el caso a estados finales (Resuelto o Cerrado)
            </p>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              Razón del Cambio <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              placeholder="Explica por qué estás cambiando el estado del caso. Por ejemplo: 'El caso fue resuelto dentro de la escuela mediante mediación entre las partes involucradas.'"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={loading}
              rows={6}
              className="resize-none"
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground">
              Mínimo 10 caracteres, máximo 1000 caracteres. {reason.length}/1000
            </p>
          </div>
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
          <Button
            onClick={handleSubmit}
            disabled={loading || !selectedStatus || reason.trim().length < 10}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              "Cambiar Estado"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

