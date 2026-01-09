"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Loader2,
  Plus,
  Shield,
  CheckCircle2,
  Clock,
  Trash2,
  AlertCircle,
  BookOpen,
  Home,
  Heart,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { toast } from "@/hooks/use-toast";

interface Measure {
  id?: string;
  description: string;
  responsible: string;
  deadline: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  notes?: string;
}

interface ProtectionPlan {
  id: string;
  academicMeasures: Measure[];
  environmentalMeasures: Measure[];
  psychosocialMeasures: Measure[];
  status: string;
  nextReviewDate: string | null;
  lastReviewDate: string | null;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    name: string;
    role: string;
  };
}

interface ProtectionPlanSectionProps {
  caseId: string;
  canManage: boolean;
}

export function ProtectionPlanSection({ caseId, canManage }: ProtectionPlanSectionProps) {
  const [loading, setLoading] = useState(true);
  const [protectionPlan, setProtectionPlan] = useState<ProtectionPlan | null>(null);
  const [error, setError] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAddMeasureDialog, setShowAddMeasureDialog] = useState(false);
  const [selectedMeasureType, setSelectedMeasureType] = useState<
    "academic" | "environmental" | "psychosocial" | null
  >(null);
  const [submitting, setSubmitting] = useState(false);

  // Form state for new measure
  const [newMeasure, setNewMeasure] = useState<Omit<Measure, "id">>({
    description: "",
    responsible: "",
    deadline: "",
    status: "PENDING",
    notes: "",
  });

  const fetchProtectionPlan = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/cases/${caseId}/protection-plan`);

      if (!response.ok) {
        throw new Error("Error al cargar plan de protección");
      }

      const data = await response.json();
      setProtectionPlan(data.protectionPlan);
    } catch (err) {
      console.error("Error fetching protection plan:", err);
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchProtectionPlan();
  }, [fetchProtectionPlan]);

  const handleCreatePlan = async () => {
    try {
      setSubmitting(true);
      const response = await fetch(`/api/cases/${caseId}/protection-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academicMeasures: [],
          environmentalMeasures: [],
          psychosocialMeasures: [],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al crear plan de protección");
      }

      toast({
        title: "Plan creado",
        description: "El plan de protección ha sido creado exitosamente",
      });

      setShowCreateDialog(false);
      await fetchProtectionPlan();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMeasure = async () => {
    if (
      !newMeasure.description ||
      !newMeasure.responsible ||
      !newMeasure.deadline ||
      !selectedMeasureType
    ) {
      toast({
        title: "Error",
        description: "Completa todos los campos requeridos",
        variant: "destructive",
      });
      return;
    }

    try {
      setSubmitting(true);

      // Ensure measures are arrays (they come from API as JSON)
      const parseJsonArray = (data: unknown): Measure[] => {
        if (Array.isArray(data)) return data as Measure[];
        if (typeof data === 'string') {
          try {
            return JSON.parse(data) as Measure[];
          } catch {
            return [];
          }
        }
        return [];
      };

      const currentMeasures = {
        academicMeasures: parseJsonArray(protectionPlan?.academicMeasures),
        environmentalMeasures: parseJsonArray(protectionPlan?.environmentalMeasures),
        psychosocialMeasures: parseJsonArray(protectionPlan?.psychosocialMeasures),
      };

      // Add new measure to the appropriate array
      const measureTypeKey = `${selectedMeasureType}Measures` as
        | "academicMeasures"
        | "environmentalMeasures"
        | "psychosocialMeasures";

      const updatedMeasures = {
        ...currentMeasures,
        [measureTypeKey]: [
          ...currentMeasures[measureTypeKey],
          { ...newMeasure, id: crypto.randomUUID() },
        ],
      };

      console.log('Sending to API:', JSON.stringify(updatedMeasures, null, 2));

      const response = await fetch(`/api/cases/${caseId}/protection-plan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedMeasures),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al agregar medida");
      }

      toast({
        title: "Medida agregada",
        description: "La medida ha sido agregada al plan de protección",
      });

      setShowAddMeasureDialog(false);
      setNewMeasure({
        description: "",
        responsible: "",
        deadline: "",
        status: "PENDING",
        notes: "",
      });
      setSelectedMeasureType(null);
      await fetchProtectionPlan();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateMeasureStatus = async (
    measureType: "academic" | "environmental" | "psychosocial",
    measureId: string,
    newStatus: "PENDING" | "IN_PROGRESS" | "COMPLETED"
  ) => {
    try {
      const measureTypeKey = `${measureType}Measures` as
        | "academicMeasures"
        | "environmentalMeasures"
        | "psychosocialMeasures";

      const updatedMeasures = (protectionPlan?.[measureTypeKey] || []).map((m: Measure) =>
        m.id === measureId ? { ...m, status: newStatus } : m
      );

      const response = await fetch(`/api/cases/${caseId}/protection-plan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [measureTypeKey]: updatedMeasures,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al actualizar medida");
      }

      toast({
        title: "Estado actualizado",
        description: "El estado de la medida ha sido actualizado",
      });

      await fetchProtectionPlan();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive",
      });
    }
  };

  const handleDeleteMeasure = async (
    measureType: "academic" | "environmental" | "psychosocial",
    measureId: string
  ) => {
    try {
      const measureTypeKey = `${measureType}Measures` as
        | "academicMeasures"
        | "environmentalMeasures"
        | "psychosocialMeasures";

      const updatedMeasures = (protectionPlan?.[measureTypeKey] || []).filter(
        (m: Measure) => m.id !== measureId
      );

      const response = await fetch(`/api/cases/${caseId}/protection-plan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [measureTypeKey]: updatedMeasures,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al eliminar medida");
      }

      toast({
        title: "Medida eliminada",
        description: "La medida ha sido eliminada del plan",
      });

      await fetchProtectionPlan();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completada
          </Badge>
        );
      case "IN_PROGRESS":
        return (
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <Clock className="h-3 w-3 mr-1" />
            En Progreso
          </Badge>
        );
      case "PENDING":
      default:
        return (
          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
            <AlertCircle className="h-3 w-3 mr-1" />
            Pendiente
          </Badge>
        );
    }
  };

  const renderMeasures = (
    measures: Measure[],
    type: "academic" | "environmental" | "psychosocial",
    icon: React.ReactNode,
    title: string,
    emptyMessage: string
  ) => {
    return (
      <div>
        <div className="flex items-center gap-2 mb-3 pb-2 border-b">
          {icon}
          <h3 className="font-semibold">{title}</h3>
          <Badge variant="outline" className="ml-auto">
            {measures.length}
          </Badge>
        </div>

        {measures.length === 0 ? (
          <div className="text-center py-6 bg-muted/30 rounded-md">
            <p className="text-sm text-muted-foreground">{emptyMessage}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {measures.map((measure) => (
              <div
                key={measure.id}
                className="border rounded-md p-4 bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="text-sm font-medium flex-1">{measure.description}</p>
                  {getStatusBadge(measure.status)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
                  <div>
                    <span className="font-medium">Responsable:</span> {measure.responsible}
                  </div>
                  <div>
                    <span className="font-medium">Plazo:</span>{" "}
                    {new Date(measure.deadline).toLocaleDateString("es-BO")}
                  </div>
                </div>

                {measure.notes && (
                  <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded mb-3">
                    <span className="font-medium">Notas:</span> {measure.notes}
                  </div>
                )}

                {canManage && (
                  <div className="flex gap-2">
                    <Select
                      value={measure.status}
                      onValueChange={(value: "PENDING" | "IN_PROGRESS" | "COMPLETED") =>
                        handleUpdateMeasureStatus(type, measure.id!, value)
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PENDING">Pendiente</SelectItem>
                        <SelectItem value="IN_PROGRESS">En Progreso</SelectItem>
                        <SelectItem value="COMPLETED">Completada</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteMeasure(type, measure.id!)}
                      className="h-8"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Plan de Protección
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Plan de Protección
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (!protectionPlan) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Plan de Protección
          </CardTitle>
          <CardDescription>
            No se ha creado un plan de protección para este caso
          </CardDescription>
        </CardHeader>
        <CardContent>
          {canManage ? (
            <>
              <div className="text-center py-8">
                <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-sm text-muted-foreground mb-4">
                  Crea un plan de protección para establecer medidas académicas, ambientales y
                  psicosociales
                </p>
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Crear Plan de Protección
                </Button>
              </div>

              <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Crear Plan de Protección</DialogTitle>
                    <DialogDescription>
                      Se creará un plan de protección vacío. Podrás agregar medidas después de
                      crearlo.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setShowCreateDialog(false)}
                      disabled={submitting}
                    >
                      Cancelar
                    </Button>
                    <Button onClick={handleCreatePlan} disabled={submitting}>
                      {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Crear Plan
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <p className="text-sm text-muted-foreground">
                La dirección de la unidad educativa aún no ha creado un plan de protección
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Plan de Protección
            </CardTitle>
            <CardDescription>
              Creado el {new Date(protectionPlan.createdAt).toLocaleDateString("es-BO")} por{" "}
              {protectionPlan.creator.name}
            </CardDescription>
          </div>
          {canManage && (
            <Button onClick={() => setShowAddMeasureDialog(true)} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Agregar Medida
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Academic Measures */}
        {renderMeasures(
          protectionPlan.academicMeasures,
          "academic",
          <BookOpen className="h-4 w-4 text-blue-600" />,
          "Medidas Académicas",
          "No hay medidas académicas definidas"
        )}

        <Separator />

        {/* Environmental Measures */}
        {renderMeasures(
          protectionPlan.environmentalMeasures,
          "environmental",
          <Home className="h-4 w-4 text-green-600" />,
          "Medidas Ambientales",
          "No hay medidas ambientales definidas"
        )}

        <Separator />

        {/* Psychosocial Measures */}
        {renderMeasures(
          protectionPlan.psychosocialMeasures,
          "psychosocial",
          <Heart className="h-4 w-4 text-purple-600" />,
          "Medidas Psicosociales",
          "No hay medidas psicosociales definidas"
        )}

        {protectionPlan.nextReviewDate && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mt-4">
            <p className="text-sm font-medium text-blue-900">
              Próxima revisión:{" "}
              {new Date(protectionPlan.nextReviewDate).toLocaleDateString("es-BO")}
            </p>
          </div>
        )}
      </CardContent>

      {/* Add Measure Dialog */}
      <Dialog open={showAddMeasureDialog} onOpenChange={setShowAddMeasureDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Agregar Medida</DialogTitle>
            <DialogDescription>
              Agrega una nueva medida al plan de protección
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="measureType">
                Tipo de Medida <span className="text-red-500">*</span>
              </Label>
              <Select
                value={selectedMeasureType || ""}
                onValueChange={(value: "academic" | "environmental" | "psychosocial") => setSelectedMeasureType(value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona el tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="academic">Académica</SelectItem>
                  <SelectItem value="environmental">Ambiental</SelectItem>
                  <SelectItem value="psychosocial">Psicosocial</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">
                Descripción <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="description"
                value={newMeasure.description}
                onChange={(e) =>
                  setNewMeasure({ ...newMeasure, description: e.target.value })
                }
                placeholder="Describe la medida a implementar..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="responsible">
                  Responsable <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="responsible"
                  value={newMeasure.responsible}
                  onChange={(e) =>
                    setNewMeasure({ ...newMeasure, responsible: e.target.value })
                  }
                  placeholder="Nombre del responsable"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="deadline">
                  Plazo <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="deadline"
                  type="date"
                  value={newMeasure.deadline}
                  onChange={(e) =>
                    setNewMeasure({ ...newMeasure, deadline: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notas (opcional)</Label>
              <Textarea
                id="notes"
                value={newMeasure.notes}
                onChange={(e) => setNewMeasure({ ...newMeasure, notes: e.target.value })}
                placeholder="Notas adicionales..."
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAddMeasureDialog(false);
                setNewMeasure({
                  description: "",
                  responsible: "",
                  deadline: "",
                  status: "PENDING",
                  notes: "",
                });
                setSelectedMeasureType(null);
              }}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={handleAddMeasure} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Agregar Medida
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
