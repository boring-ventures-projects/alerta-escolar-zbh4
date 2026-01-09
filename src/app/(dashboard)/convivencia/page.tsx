"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, FileText, CheckCircle, Calendar, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface Plan {
  id: string;
  title: string;
  academicYear: string;
  status: string;
  stage1Completed: boolean;
  stage2Completed: boolean;
  stage3Completed: boolean;
  stage4Completed: boolean;
  stage5Completed: boolean;
  createdAt: string;
  creator: {
    name: string;
    role: string;
  };
  activityStats?: {
    total: number;
    completed: number;
    pending: number;
  };
}

export default function ConvivenciaPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [creating, setCreating] = useState(false);

  const [newPlan, setNewPlan] = useState({
    title: "",
    academicYear: new Date().getFullYear().toString(),
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/convivencia");
      if (!response.ok) throw new Error("Error al cargar planes");

      const data = await response.json();
      setPlans(data.plans || []);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Error al cargar planes",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePlan = async () => {
    if (!newPlan.title || !newPlan.academicYear) {
      toast({
        title: "Complete todos los campos",
        variant: "destructive",
      });
      return;
    }

    try {
      setCreating(true);
      const response = await fetch("/api/convivencia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPlan),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Error al crear plan");
      }

      const data = await response.json();

      toast({
        title: "Plan creado exitosamente",
      });

      setShowCreateDialog(false);
      setNewPlan({
        title: "",
        academicYear: new Date().getFullYear().toString(),
      });

      // Navigate to the new plan
      router.push(`/convivencia/${data.plan.id}`);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: error instanceof Error ? error.message : "Error al crear plan",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      DRAFT: "bg-gray-100 text-gray-700",
      IN_PROGRESS: "bg-blue-100 text-blue-700",
      ACTIVE: "bg-green-100 text-green-700",
      COMPLETED: "bg-purple-100 text-purple-700",
      SUBMITTED_TO_DDE: "bg-orange-100 text-orange-700",
      APPROVED: "bg-emerald-100 text-emerald-700",
      ARCHIVED: "bg-slate-100 text-slate-700",
    };

    const labels: Record<string, string> = {
      DRAFT: "Borrador",
      IN_PROGRESS: "En Progreso",
      ACTIVE: "Activo",
      COMPLETED: "Completado",
      SUBMITTED_TO_DDE: "Enviado a DDE",
      APPROVED: "Aprobado",
      ARCHIVED: "Archivado",
    };

    return (
      <Badge className={styles[status] || "bg-gray-100 text-gray-700"}>
        {labels[status] || status}
      </Badge>
    );
  };

  const getCompletedStages = (plan: Plan) => {
    return [
      plan.stage1Completed,
      plan.stage2Completed,
      plan.stage3Completed,
      plan.stage4Completed,
      plan.stage5Completed,
    ].filter(Boolean).length;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Plan de Convivencia Pacífica</h1>
          <p className="mt-1 text-muted-foreground">
            Gestión del plan institucional de convivencia armónica
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Plan
        </Button>
      </div>

      {/* Plans Grid */}
      {plans.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">No hay planes de convivencia</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Crea el primer plan de convivencia para tu unidad educativa
            </p>
            <Button onClick={() => setShowCreateDialog(true)} className="mt-4">
              <Plus className="mr-2 h-4 w-4" />
              Crear Primer Plan
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map(plan => {
            const completedStages = getCompletedStages(plan);
            return (
              <Card
                key={plan.id}
                className="cursor-pointer transition-shadow hover:shadow-md"
                onClick={() => router.push(`/convivencia/${plan.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{plan.title}</CardTitle>
                      <CardDescription className="mt-1">
                        Año Académico: {plan.academicYear}
                      </CardDescription>
                    </div>
                    {getStatusBadge(plan.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progreso</span>
                      <span className="font-medium">
                        {completedStages}/5 etapas
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-gray-200">
                      <div
                        className="h-2 rounded-full bg-primary transition-all"
                        style={{ width: `${(completedStages / 5) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Activities */}
                  {plan.activityStats && (
                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>{plan.activityStats.total} actividades</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>{plan.activityStats.completed}</span>
                      </div>
                    </div>
                  )}

                  {/* Creator */}
                  <div className="flex items-center gap-2 border-t pt-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>Creado por {plan.creator.name}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo Plan de Convivencia</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Título del Plan</Label>
              <Input
                id="title"
                placeholder="Ej: Plan de Convivencia Pacífica 2024"
                value={newPlan.title}
                onChange={e =>
                  setNewPlan({ ...newPlan, title: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="year">Año Académico</Label>
              <Input
                id="year"
                placeholder="2024"
                value={newPlan.academicYear}
                onChange={e =>
                  setNewPlan({ ...newPlan, academicYear: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateDialog(false)}
              disabled={creating}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreatePlan} disabled={creating}>
              {creating ? "Creando..." : "Crear Plan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
