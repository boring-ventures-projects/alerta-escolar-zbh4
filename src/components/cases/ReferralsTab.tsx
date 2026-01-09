"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, FileText, Clock, CheckCircle, XCircle, AlertCircle, FileDown } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CounterReferralsSection } from "@/components/referrals/CounterReferralsSection";
import { translateReferralStatus } from "@/lib/translations";

interface Referral {
  id: string;
  referralType: string;
  destination: string;
  reason: string;
  status: string;
  sentAt: string;
  responseDeadline: string;
  resolvedAt?: string | null;
  documentUrl?: string | null;
  autoAlertSent: boolean;
  creator: {
    id: string;
    name: string;
    role: string;
  };
  counterReferrals: Array<{
    id: string;
    origin: string;
    receivedAt: string;
  }>;
}

interface ReferralsTabProps {
  caseId: string;
  canCreateReferrals: boolean;
}

export function ReferralsTab({ caseId, canCreateReferrals }: ReferralsTabProps) {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    referralType: "",
    destination: "",
    reason: "",
    documentUrl: "",
    autoAlert: false,
  });

  const fetchReferrals = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/referrals?caseId=${caseId}`);
      if (!response.ok) {
        throw new Error("Error al cargar derivaciones");
      }
      const data = await response.json();
      setReferrals(data.referrals || []);
    } catch (error) {
      console.error("Error fetching referrals:", error);
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  const handleCreateReferral = async () => {
    if (!formData.referralType || !formData.destination || !formData.reason) {
      alert("Por favor, completa todos los campos requeridos");
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch("/api/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          caseId,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Error al crear derivación");
      }

      // Reset form and close dialog
      setFormData({
        referralType: "",
        destination: "",
        reason: "",
        documentUrl: "",
        autoAlert: false,
      });
      setShowCreateDialog(false);

      // Refresh referrals list
      await fetchReferrals();
    } catch (error) {
      console.error("Error creating referral:", error);
      alert(error instanceof Error ? error.message : "Error al crear derivación");
    } finally {
      setSubmitting(false);
    }
  };

  const isOverdue = (deadline: string) => {
    return new Date(deadline) < new Date();
  };

  const handleDownloadAnexo2 = async (referralId: string) => {
    try {
      const response = await fetch(`/api/referrals/${referralId}/anexo2`);

      if (!response.ok) {
        throw new Error("Error al generar el documento");
      }

      // Get the blob from the response
      const blob = await response.blob();

      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Anexo2_Referencia_${referralId.substring(0, 8).toUpperCase()}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error downloading Anexo 2:", error);
      alert(error instanceof Error ? error.message : "Error al descargar el documento");
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "SENT":
        return <Clock className="h-4 w-4 text-orange-500" />;
      case "RESPONDED":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "REJECTED":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Derivaciones ({referrals.length})</h3>
          <p className="text-sm text-muted-foreground">
            Derivaciones enviadas a instituciones externas
          </p>
        </div>
        {canCreateReferrals && (
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva Derivación
          </Button>
        )}
      </div>

      {/* Referrals List */}
      {referrals.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium">No hay derivaciones</p>
            <p className="text-sm text-muted-foreground mt-2">
              {canCreateReferrals
                ? "Crea la primera derivación para este caso"
                : "Este caso no tiene derivaciones registradas"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {referrals.map((referral) => {
            const overdue = referral.status === "SENT" && isOverdue(referral.responseDeadline);
            return (
              <Card key={referral.id} className={overdue ? "border-red-500" : ""}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(referral.status)}
                        <CardTitle className="text-base">
                          {referral.referralType} - {referral.destination}
                        </CardTitle>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Creada por {referral.creator.name} el{" "}
                        {new Date(referral.sentAt).toLocaleDateString("es-BO")}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge
                        variant={
                          referral.status === "RESPONDED"
                            ? "outline"
                            : referral.status === "SENT"
                            ? "default"
                            : "destructive"
                        }
                      >
                        {translateReferralStatus(referral.status)}
                      </Badge>
                      {overdue && (
                        <Badge variant="destructive">
                          <Clock className="mr-1 h-3 w-3" />
                          VENCIDA
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <span className="text-sm font-medium">Razón:</span>
                    <p className="text-sm text-muted-foreground mt-1">{referral.reason}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Plazo de respuesta:</span>
                      <p className={`font-medium ${overdue ? "text-red-600" : ""}`}>
                        {new Date(referral.responseDeadline).toLocaleDateString("es-BO")}
                      </p>
                    </div>
                    {referral.resolvedAt && (
                      <div>
                        <span className="text-muted-foreground">Resuelta:</span>
                        <p className="font-medium">
                          {new Date(referral.resolvedAt).toLocaleDateString("es-BO")}
                        </p>
                      </div>
                    )}
                  </div>

                  {referral.documentUrl && (
                    <div>
                      <Button asChild variant="outline" size="sm">
                        <a href={referral.documentUrl} target="_blank" rel="noopener noreferrer">
                          <FileText className="mr-2 h-4 w-4" />
                          Ver Documento
                        </a>
                      </Button>
                    </div>
                  )}

                  {/* Download Anexo 2 button */}
                  <div>
                    <Button
                      onClick={() => handleDownloadAnexo2(referral.id)}
                      variant="outline"
                      size="sm"
                      className="border-blue-500 text-blue-600 hover:bg-blue-50"
                    >
                      <FileDown className="mr-2 h-4 w-4" />
                      Anexo 2 (Formulario de Referencia)
                    </Button>
                  </div>

                  {referral.autoAlertSent && (
                    <div className="flex items-center gap-2 text-sm text-orange-600">
                      <AlertCircle className="h-4 w-4" />
                      <span>Alerta automática enviada</span>
                    </div>
                  )}

                  {/* Counter-referrals count */}
                  {referral.counterReferrals.length > 0 && (
                    <div className="border-t pt-3">
                      <div className="flex items-center gap-2 text-sm text-green-700">
                        <CheckCircle className="h-4 w-4" />
                        <span className="font-medium">
                          {referral.counterReferrals.length} contra-referencia{referral.counterReferrals.length > 1 ? "s" : ""} recibida{referral.counterReferrals.length > 1 ? "s" : ""}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Ver detalles completos en la sección de Contra-Referencias abajo
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Referral Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nueva Derivación</DialogTitle>
            <DialogDescription>
              Crea una derivación a una institución externa para este caso.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="referralType">Tipo de Derivación*</Label>
                <Select
                  value={formData.referralType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, referralType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DNA">DNA - Defensoría de la Niñez y Adolescencia</SelectItem>
                    <SelectItem value="SLIM">SLIM - Servicio Legal Integral Municipal</SelectItem>
                    <SelectItem value="DDE">DDE - Dirección Departamental de Educación</SelectItem>
                    <SelectItem value="MP">MP - Ministerio Público</SelectItem>
                    <SelectItem value="SALUD">Servicios de Salud</SelectItem>
                    <SelectItem value="FELCN">FELCN - Fuerza Contra el Narcotráfico</SelectItem>
                    <SelectItem value="POLICIA">Policía Boliviana</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="destination">Destino*</Label>
                <Input
                  id="destination"
                  placeholder="Ej: DNA La Paz - Zona Sur"
                  value={formData.destination}
                  onChange={(e) =>
                    setFormData({ ...formData, destination: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Razón de la Derivación*</Label>
              <Textarea
                id="reason"
                placeholder="Describe el motivo de la derivación y las acciones solicitadas..."
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="documentUrl">URL del Documento (opcional)</Label>
              <Input
                id="documentUrl"
                type="url"
                placeholder="https://..."
                value={formData.documentUrl}
                onChange={(e) =>
                  setFormData({ ...formData, documentUrl: e.target.value })
                }
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="autoAlert"
                checked={formData.autoAlert}
                onChange={(e) =>
                  setFormData({ ...formData, autoAlert: e.target.checked })
                }
              />
              <Label htmlFor="autoAlert" className="font-normal cursor-pointer">
                Enviar alerta automática (casos graves)
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreateReferral} disabled={submitting}>
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Crear Derivación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Counter-Referrals Section */}
      {referrals.length > 0 && <CounterReferralsSection caseId={caseId} />}
    </div>
  );
}
