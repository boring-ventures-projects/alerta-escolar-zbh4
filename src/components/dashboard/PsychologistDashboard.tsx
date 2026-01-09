"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, Users, FileText, Clock, TrendingUp } from "lucide-react";
import Link from "next/link";
import { translateViolenceType, translateCaseStatus } from "@/lib/translations";
import { ViolenceType, CaseStatus } from "@prisma/client";
import { AlertsDashboardSection } from "@/components/dashboard/AlertsDashboardSection";


interface PsychologistDashboardProps {
  profile: {
    id: string;
    name: string;
    role: string;
    schoolId?: string | null;
    school?: { name: string } | null;
  };
}

interface DashboardMetrics {
  totalCases: number;
  assignedCases: number;
  pendingAlerts: number;
  referralsThisMonth: number;
  severeCases: number;
  recentCases: Array<{
    id: string;
    caseNumber: string;
    violenceType: string;
    severity: string;
    status: string;
    createdAt: string;
  }>;
}

export function PsychologistDashboard({ profile }: PsychologistDashboardProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch metrics for psychologist
        const response = await fetch(`/api/metrics/psychologist`);
        if (!response.ok) {
          throw new Error("Error al cargar métricas");
        }

        const data = await response.json();
        setMetrics(data);
      } catch (err) {
        console.error("Error fetching psychologist metrics:", err);
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!metrics) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>No hay datos disponibles</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Panel de Psicólogo/CAP</h1>
        <p className="text-muted-foreground mt-2">
          Bienvenido/a, {profile.name}
        </p>
        {profile.schoolId && (
          <Badge variant="secondary" className="mt-2">
            {profile.school?.name || "Colegio asignado"}
          </Badge>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Casos Totales</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalCases}</div>
            <p className="text-xs text-muted-foreground">
              En tu unidad educativa
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Casos Asignados</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.assignedCases}</div>
            <p className="text-xs text-muted-foreground">
              Requieren tu atención
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas Pendientes</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.pendingAlerts}</div>
            <p className="text-xs text-muted-foreground">
              Requieren acción
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Casos Graves</CardTitle>
            <TrendingUp className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.severeCases}</div>
            <p className="text-xs text-muted-foreground">
              Severidad alta o crítica
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      <AlertsDashboardSection />

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Acciones Rápidas</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Button asChild variant="default" className="w-full">
            <Link href="/cases">
              <FileText className="mr-2 h-4 w-4" />
              Ver Todos los Casos
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/alerts">
              <AlertCircle className="mr-2 h-4 w-4" />
              Revisar Alertas
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/cases?assignedTo=me">
              <Users className="mr-2 h-4 w-4" />
              Mis Casos Asignados
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Recent Cases */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Casos Recientes</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/cases">Ver todos</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {metrics.recentCases.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No hay casos registrados aún
            </p>
          ) : (
            <div className="space-y-3">
              {metrics.recentCases.map((caseItem) => (
                <Link
                  key={caseItem.id}
                  href={`/cases/${caseItem.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{caseItem.caseNumber}</span>
                      <Badge variant={
                        caseItem.severity === "SEVERE" ? "destructive" :
                        caseItem.severity === "MEDIUM" ? "default" :
                        "secondary"
                      }>
                        {translateViolenceType(caseItem.violenceType as ViolenceType)}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {new Date(caseItem.createdAt).toLocaleDateString("es-BO", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <Badge variant={
                    caseItem.status === "OPEN" ? "default" :
                    caseItem.status === "REFERRED" ? "secondary" :
                    caseItem.status === "RESOLVED" ? "outline" :
                    "default"
                  }>
                    {translateCaseStatus(caseItem.status as CaseStatus)}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Role Information */}
      <Card>
        <CardHeader>
          <CardTitle>Información del Rol</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Como Psicólogo/CAP, tienes las siguientes responsabilidades y accesos:
          </p>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <Clock className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span>Puedes actuar como <strong>Rol Alterno</strong> cuando el director es el agresor en un caso</span>
            </li>
            <li className="flex items-start gap-2">
              <FileText className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span>Acceso completo a todos los casos de tu unidad educativa</span>
            </li>
            <li className="flex items-start gap-2">
              <Users className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span>Puedes crear y gestionar derivaciones a instituciones externas</span>
            </li>
            <li className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span>Recibes alertas de casos graves que requieren seguimiento psicológico</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
