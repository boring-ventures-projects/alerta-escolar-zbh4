"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle, Circle, Calendar, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface Activity {
  id: string;
  title: string;
  plannedDate: string;
  status: string;
}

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
  commissionMembers: unknown[];
  identifiedProblems: unknown[];
  strengthsIdentified: unknown[];
  planObjectives: unknown[];
  preventiveStrategies: unknown[];
  interventionProtocols: unknown[];
  monitoringActivities: unknown[];
  achievedGoals: unknown[];
  creator: {
    name: string;
    role: string;
  };
  school: {
    name: string;
    code: string;
  };
  activities: Activity[];
  createdAt: string;
}

export default function ConvivenciaPlanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Unwrap params Promise immediately to avoid React DevTools serialization issues
  const resolvedParams = use(params);
  const router = useRouter();
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPlan = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/convivencia/${resolvedParams.id}`);
      if (!response.ok) throw new Error("Error al cargar plan");

      const data = await response.json();
      setPlan(data.plan);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Error al cargar el plan",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [resolvedParams.id]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleMarkStageComplete = async (stage: number) => {
    if (!plan) return;

    const fieldName = `stage${stage}Completed` as keyof Plan;
    const newValue = !plan[fieldName];

    try {
      const response = await fetch(`/api/convivencia/${resolvedParams.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [fieldName]: newValue }),
      });

      if (!response.ok) throw new Error("Error al actualizar");

      toast({
        title: newValue
          ? `Etapa ${stage} completada`
          : `Etapa ${stage} marcada como pendiente`,
      });

      fetchPlan();
    } catch {
      toast({
        title: "Error al actualizar etapa",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="py-12 text-center">
        <p>Plan no encontrado</p>
        <Button onClick={() => router.push("/convivencia")} className="mt-4">
          Volver a Planes
        </Button>
      </div>
    );
  }

  const stages = [
    {
      number: 1,
      title: "Conformación de la Comisión",
      description:
        "Formar la Comisión de Convivencia Pacífica con representantes de todos los estamentos",
      completed: plan.stage1Completed,
      data: plan.commissionMembers,
    },
    {
      number: 2,
      title: "Diagnóstico Institucional",
      description:
        "Realizar diagnóstico participativo identificando problemas y fortalezas",
      completed: plan.stage2Completed,
      data: {
        problems: plan.identifiedProblems,
        strengths: plan.strengthsIdentified,
      },
    },
    {
      number: 3,
      title: "Elaboración del Plan",
      description:
        "Definir objetivos, estrategias preventivas y protocolos de intervención",
      completed: plan.stage3Completed,
      data: {
        objectives: plan.planObjectives,
        strategies: plan.preventiveStrategies,
        protocols: plan.interventionProtocols,
      },
    },
    {
      number: 4,
      title: "Implementación y Seguimiento",
      description:
        "Ejecutar actividades planificadas y realizar monitoreo continuo",
      completed: plan.stage4Completed,
      data: plan.monitoringActivities,
    },
    {
      number: 5,
      title: "Evaluación",
      description:
        "Evaluar resultados, identificar lecciones aprendidas y proponer mejoras",
      completed: plan.stage5Completed,
      data: plan.achievedGoals,
    },
  ];

  const completedStages = stages.filter(s => s.completed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/convivencia")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{plan.title}</h1>
            <p className="mt-1 text-muted-foreground">
              {plan.school.name} - Año Académico {plan.academicYear}
            </p>
          </div>
        </div>
      </div>

      {/* Progress Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Progreso General</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-lg font-medium">
                {completedStages} de 5 etapas completadas
              </span>
              <span className="text-3xl font-bold text-primary">
                {Math.round((completedStages / 5) * 100)}%
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-gray-200">
              <div
                className="h-3 rounded-full bg-primary transition-all"
                style={{ width: `${(completedStages / 5) * 100}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stages */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Etapas del Plan</h2>

        {stages.map(stage => (
          <Card key={stage.number}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  {stage.completed ? (
                    <CheckCircle className="mt-1 h-6 w-6 text-green-600" />
                  ) : (
                    <Circle className="mt-1 h-6 w-6 text-gray-400" />
                  )}
                  <div>
                    <CardTitle>
                      Etapa {stage.number}: {stage.title}
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {stage.description}
                    </p>
                  </div>
                </div>
                <Button
                  variant={stage.completed ? "outline" : "default"}
                  size="sm"
                  onClick={() => handleMarkStageComplete(stage.number)}
                >
                  {stage.completed ? "Marcar Pendiente" : "Marcar Completada"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground">
                {stage.number === 1 && (
                  <p>
                    {(plan.commissionMembers as unknown[]).length || 0} miembros
                    de la comisión registrados
                  </p>
                )}
                {stage.number === 2 && (
                  <div className="space-y-1">
                    <p>
                      {(plan.identifiedProblems as unknown[]).length || 0}{" "}
                      problemas identificados
                    </p>
                    <p>
                      {(plan.strengthsIdentified as unknown[]).length || 0}{" "}
                      fortalezas identificadas
                    </p>
                  </div>
                )}
                {stage.number === 3 && (
                  <div className="space-y-1">
                    <p>
                      {(plan.planObjectives as unknown[]).length || 0} objetivos
                      definidos
                    </p>
                    <p>
                      {(plan.preventiveStrategies as unknown[]).length || 0}{" "}
                      estrategias preventivas
                    </p>
                    <p>
                      {(plan.interventionProtocols as unknown[]).length || 0}{" "}
                      protocolos de intervención
                    </p>
                  </div>
                )}
                {stage.number === 4 && (
                  <p>{plan.activities?.length || 0} actividades programadas</p>
                )}
                {stage.number === 5 && (
                  <p>
                    {(plan.achievedGoals as unknown[]).length || 0} logros
                    registrados
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Activities Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Actividades ({plan.activities?.length || 0})</CardTitle>
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Nueva Actividad
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!plan.activities || plan.activities.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              <Calendar className="mx-auto mb-3 h-12 w-12 opacity-50" />
              <p>No hay actividades programadas</p>
            </div>
          ) : (
            <div className="space-y-2">
              {plan.activities.map((activity: Activity) => (
                <div
                  key={activity.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(activity.plannedDate).toLocaleDateString(
                        "es-BO"
                      )}
                    </p>
                  </div>
                  <Badge>
                    {activity.status === "COMPLETED"
                      ? "Completada"
                      : activity.status === "IN_PROGRESS"
                        ? "En Progreso"
                        : "Pendiente"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
