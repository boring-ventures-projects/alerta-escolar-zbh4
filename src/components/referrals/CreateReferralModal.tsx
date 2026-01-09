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
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Loader2, Send } from "lucide-react";
import { ReferralType } from "@prisma/client";

interface CreateReferralModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  caseNumber: string;
  onSuccess?: () => void;
  suggestedReferrals?: string[];
}

const REFERRAL_TYPES = [
  {
    value: "DNA",
    label: "DNA - Defensoría de la Niñez y Adolescencia",
    description: "Para víctimas menores de 18 años en casos graves",
  },
  {
    value: "SLIM",
    label: "SLIM - Servicio Legal Integral Municipal",
    description: "Para víctimas mayores de 18 años en casos graves",
  },
  {
    value: "SALUD",
    label: "Salud - Servicios de Salud",
    description: "Para casos que requieren atención médica",
  },
  {
    value: "FELCN",
    label: "FELCN - Fuerza Especial de Lucha Contra el Narcotráfico",
    description: "Para casos relacionados con drogas",
  },
];

export function CreateReferralModal({
  open,
  onOpenChange,
  caseId,
  caseNumber,
  onSuccess,
  suggestedReferrals = [],
}: CreateReferralModalProps) {
  const [loading, setLoading] = useState(false);
  const [referralType, setReferralType] = useState<ReferralType | "">("");
  const [responseDeadlineDays, setResponseDeadlineDays] = useState("5");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!referralType) {
      toast({
        title: "Error",
        description: "Selecciona una institución",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/referrals/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          caseId,
          referralType,
          responseDeadlineDays: parseInt(responseDeadlineDays),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al crear la derivación");
      }

      toast({
        title: "Derivación creada",
        description: `El caso ${caseNumber} ha sido derivado a ${referralType}`,
      });

      onOpenChange(false);
      setReferralType("");
      setResponseDeadlineDays("5");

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
          <DialogTitle>Crear Derivación</DialogTitle>
          <DialogDescription>
            Deriva el caso {caseNumber} a una institución externa especializada
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Suggested Referrals */}
          {suggestedReferrals.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
              <p className="text-sm font-medium text-blue-900 mb-2">
                Derivaciones sugeridas por IA:
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestedReferrals.map((ref) => (
                  <Button
                    key={ref}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setReferralType(ref as ReferralType)}
                    className={
                      referralType === ref
                        ? "bg-blue-100 border-blue-400"
                        : ""
                    }
                  >
                    {ref}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Referral Type */}
          <div className="space-y-2">
            <Label htmlFor="referralType">
              Institución <span className="text-red-500">*</span>
            </Label>
            <Select
              value={referralType}
              onValueChange={(value: ReferralType) => setReferralType(value)}
              disabled={loading}
            >
              <SelectTrigger id="referralType">
                <SelectValue placeholder="Selecciona una institución" />
              </SelectTrigger>
              <SelectContent>
                {REFERRAL_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    <div className="flex flex-col">
                      <span className="font-medium">{type.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {type.description}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Response Deadline */}
          <div className="space-y-2">
            <Label htmlFor="responseDeadlineDays">
              Plazo de respuesta (días hábiles)
            </Label>
            <Input
              id="responseDeadlineDays"
              type="number"
              min="1"
              max="30"
              value={responseDeadlineDays}
              onChange={(e) => setResponseDeadlineDays(e.target.value)}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              La institución deberá responder antes de esta fecha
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
            <Button type="submit" disabled={loading || !referralType}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Send className="mr-2 h-4 w-4" />
              Enviar Derivación
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
