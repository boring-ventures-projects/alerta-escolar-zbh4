"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, Shield, FileText, Users, Clock, BarChart3 } from "lucide-react";
import Link from "next/link";
import { translateViolenceType, translateCaseStatus, translateRole, translateEntityType } from "@/lib/translations";
import { ViolenceType, CaseStatus, Gender, CasePriority } from "@prisma/client";
import { MetricsFilterPanel } from "@/components/dashboard/MetricsFilterPanel";
import { CaseMetricsCharts } from "@/components/metrics/CaseMetricsCharts";

interface MetricsFilters {
  violenceType?: ViolenceType;
  status?: CaseStatus;
  priority?: CasePriority;
  victimGender?: Gender;
  aggressorGender?: Gender;
  victimAgeMin?: string;
  victimAgeMax?: string;
  aggressorAgeMin?: string;
  aggressorAgeMax?: string;
  municipality?: string;
  district?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
}


interface DDESupervisorDashboardProps {
  profile: { id: string; name: string; role: string; };
}

interface SupervisorMetrics {
  totalCases: number;
  pendingApprovals: number;
  criticalAlerts: number;
  overdueReferrals: number;
  recentCases: Array<{
    id: string;
    caseNumber: string;
    violenceType: string;
    severity: string;
    status: string;
    schoolName: string;
    createdAt: string;
  }>;
  pendingDeletions: Array<{
    id: string;
    entityType: string;
    entityName: string;
    requestedBy: string;
    requestedAt: string;
  }>;
}

interface MetricsData {
  totalCases: number;
  openCases: number;
  inProgressCases: number;
  resolvedCases: number;
  casesByStatus?: Array<{ status: string; count: number }>;
  casesByViolenceType?: Array<{ type: string; count: number }>;
  casesByPriority?: Array<{ priority: string; count: number }>;
  casesOverTime?: Array<{ date: string; count: number }>;
  casesByVictimGender?: Array<{ gender: string; count: number }>;
  casesByAggressorGender?: Array<{ gender: string; count: number }>;
  casesByVictimAgeGroup?: Array<{ range: string; count: number }>;
  casesByAggressorAgeGroup?: Array<{ range: string; count: number }>;
  casesByMunicipality?: Array<{ municipality: string; count: number }>;
}

export function DDESupervisorDashboard({ profile }: DDESupervisorDashboardProps) {
  const [metrics, setMetrics] = useState<SupervisorMetrics | null>(null);
  const [caseMetrics, setCaseMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch both supervisor metrics and case metrics in parallel
        const [supervisorResponse, caseResponse] = await Promise.all([
          fetch(`/api/metrics/dde-supervisor`),
          fetch(`/api/cases/metrics`)
        ]);

        if (!supervisorResponse.ok || !caseResponse.ok) {
          throw new Error("Error al cargar métricas");
        }

        const [supervisorData, caseData] = await Promise.all([
          supervisorResponse.json(),
          caseResponse.json()
        ]);

        setMetrics(supervisorData);
        setCaseMetrics(caseData);
      } catch (err) {
        console.error("Error fetching metrics:", err);
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  // Fetch case metrics with filters
  const fetchCaseMetricsWithFilters = useCallback(async (filters: MetricsFilters) => {
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          queryParams.append(key, value as string);
        }
      });

      const response = await fetch(`/api/cases/metrics?${queryParams.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setCaseMetrics(data);
      }
    } catch (error) {
      console.error("Error fetching case metrics with filters:", error);
    }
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
        <h1 className="text-3xl font-bold tracking-tight">Panel de Supervisor DDE</h1>
        <p className="text-muted-foreground mt-2">
          Bienvenido/a, {profile.name} - Supervisión y Control
        </p>
        <Badge variant="default" className="mt-2">
          <Shield className="mr-1 h-3 w-3" />
          Acceso Administrativo Completo
        </Badge>
      </div>

      {/* Urgent Actions Alert */}
      {(metrics.pendingApprovals > 0 || metrics.criticalAlerts > 0 || metrics.overdueReferrals > 0) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <strong>Acciones urgentes requeridas:</strong>
                <ul className="mt-2 space-y-1 text-sm">
                  {metrics.pendingApprovals > 0 && (
                    <li>• {metrics.pendingApprovals} aprobaciones de eliminación pendientes</li>
                  )}
                  {metrics.criticalAlerts > 0 && (
                    <li>• {metrics.criticalAlerts} alertas críticas sin resolver</li>
                  )}
                  {metrics.overdueReferrals > 0 && (
                    <li>• {metrics.overdueReferrals} derivaciones vencidas</li>
                  )}
                </ul>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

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
              En todo el sistema
            </p>
          </CardContent>
        </Card>

        <Card className="border-orange-500 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aprobaciones Pendientes</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{metrics.pendingApprovals}</div>
            <p className="text-xs text-muted-foreground">
              Eliminaciones por aprobar
            </p>
          </CardContent>
        </Card>

        <Card className="border-red-500 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas Críticas</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{metrics.criticalAlerts}</div>
            <p className="text-xs text-muted-foreground">
              Requieren atención inmediata
            </p>
          </CardContent>
        </Card>

        <Card className="border-yellow-500 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Derivaciones Vencidas</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-500">{metrics.overdueReferrals}</div>
            <p className="text-xs text-muted-foreground">
              Plazos excedidos
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Approvals */}
      {metrics.pendingDeletions.length > 0 && (
        <Card className="border-orange-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-500" />
              Aprobaciones de Eliminación Pendientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {metrics.pendingDeletions.map((deletion) => (
                <div
                  key={deletion.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-orange-50 dark:bg-orange-950/20"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{translateEntityType(deletion.entityType)}</Badge>
                      <span className="font-medium">{deletion.entityName}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Solicitado por {translateRole(deletion.requestedBy)} • {new Date(deletion.requestedAt).toLocaleDateString("es-BO")}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="destructive">
                      Aprobar
                    </Button>
                    <Button size="sm" variant="outline">
                      Rechazar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Acciones de Supervisión</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Button asChild variant="default" className="w-full">
            <Link href="/cases">
              <FileText className="mr-2 h-4 w-4" />
              Supervisar Todos los Casos
            </Link>
          </Button>
          <Button asChild variant="default" className="w-full">
            <Link href="/alerts">
              <AlertCircle className="mr-2 h-4 w-4" />
              Revisar Alertas Críticas
            </Link>
          </Button>
          <Button asChild variant="default" className="w-full">
            <Link href="/users">
              <Users className="mr-2 h-4 w-4" />
              Gestionar Usuarios Externos
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Enhanced Demographic Insights */}
      {caseMetrics && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Análisis Demográfico y Supervisión Integral
              </CardTitle>
              <CardDescription>
                Vista completa de métricas con filtros avanzados para supervisión
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filter Panel */}
              <MetricsFilterPanel
                onFiltersChange={fetchCaseMetricsWithFilters}
                showLocationFilters={true}
              />

              {/* Enhanced Charts */}
              <CaseMetricsCharts
                casesByStatus={caseMetrics.casesByStatus}
                casesByViolenceType={caseMetrics.casesByViolenceType}
                casesByPriority={caseMetrics.casesByPriority}
                casesOverTime={caseMetrics.casesOverTime}
                casesByVictimGender={caseMetrics.casesByVictimGender}
                casesByAggressorGender={caseMetrics.casesByAggressorGender}
                casesByVictimAgeGroup={caseMetrics.casesByVictimAgeGroup}
                casesByAggressorAgeGroup={caseMetrics.casesByAggressorAgeGroup}
                casesByMunicipality={caseMetrics.casesByMunicipality}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Cases */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Casos Recientes del Sistema</CardTitle>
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
                      <Badge variant="outline">{translateViolenceType(caseItem.violenceType as ViolenceType)}</Badge>
                      <span className="font-medium">{caseItem.caseNumber}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {caseItem.schoolName} • {new Date(caseItem.createdAt).toLocaleDateString("es-BO")}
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
          <CardTitle>Permisos de Supervisor DDE</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <Shield className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span><strong>Supervisión total:</strong> Acceso a todos los casos de todas las unidades educativas</span>
            </li>
            <li className="flex items-start gap-2">
              <Users className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span><strong>Gestión de usuarios externos:</strong> Puedes crear y gestionar cuentas de DNA, SLIM, SALUD, FELCN</span>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span><strong>Aprobación de eliminaciones:</strong> Debes aprobar todas las solicitudes de eliminación de casos</span>
            </li>
            <li className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span><strong>Gestión de alertas:</strong> Puedes crear, asignar y resolver alertas manualmente</span>
            </li>
            <li className="flex items-start gap-2">
              <FileText className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <span><strong>Reportes avanzados:</strong> Acceso completo a analíticas y reportes del sistema</span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
