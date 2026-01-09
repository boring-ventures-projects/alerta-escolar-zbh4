"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, BarChart3, FileText, TrendingUp, School, Calendar } from "lucide-react";
import Link from "next/link";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { translateViolenceType, translateCaseSeverity, translateAlertSeverity } from "@/lib/translations";
import { ViolenceType, CaseSeverity, Gender, CaseStatus, CasePriority } from "@prisma/client";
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

interface DDEAnalystDashboardProps {
  profile: {
    id: string;
    name: string;
    role: string;
  };
}

interface AnalyticsData {
  totalCases: number;
  totalSchools: number;
  casesByViolenceType: Record<string, number>;
  casesBySeverity: Record<string, number>;
  casesThisMonth: number;
  casesLastMonth: number;
  trendPercentage: number;
  schoolsWithMostCases: Array<{
    schoolId: string;
    schoolName: string;
    caseCount: number;
  }>;
  recentAlerts: Array<{
    id: string;
    title: string;
    severity: string;
    createdAt: string;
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

export function DDEAnalystDashboard({ profile }: DDEAnalystDashboardProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("month");

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch both analytics and metrics in parallel
        const [analyticsResponse, metricsResponse] = await Promise.all([
          fetch(`/api/analytics/dde?period=${selectedPeriod}`),
          fetch(`/api/cases/metrics`)
        ]);

        if (!analyticsResponse.ok || !metricsResponse.ok) {
          throw new Error("Error al cargar datos");
        }

        const [analyticsData, metricsData] = await Promise.all([
          analyticsResponse.json(),
          metricsResponse.json()
        ]);

        setAnalytics(analyticsData);
        setMetrics(metricsData);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [selectedPeriod]);

  // Fetch metrics with filters
  const fetchMetricsWithFilters = useCallback(async (filters: MetricsFilters) => {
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
        setMetrics(data);
      }
    } catch (error) {
      console.error("Error fetching metrics with filters:", error);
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

  if (!analytics) {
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Panel de Analista DDE</h1>
          <p className="text-muted-foreground mt-2">
            Bienvenido/a, {profile.name} - Vista de Reportes y Estadísticas
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Período:</span>
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Última semana</SelectItem>
              <SelectItem value="month">Último mes</SelectItem>
              <SelectItem value="quarter">Último trimestre</SelectItem>
              <SelectItem value="year">Último año</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Info Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Como Analista DDE, tienes acceso de <strong>solo lectura</strong> a reportes y estadísticas agregadas.
          No puedes modificar casos ni usuarios.
        </AlertDescription>
      </Alert>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Casos Totales</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalCases}</div>
            <p className="text-xs text-muted-foreground">
              En el sistema
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unidades Educativas</CardTitle>
            <School className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalSchools}</div>
            <p className="text-xs text-muted-foreground">
              Con casos registrados
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Este Mes</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.casesThisMonth}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.trendPercentage > 0 ? "+" : ""}{analytics.trendPercentage.toFixed(1)}% vs mes anterior
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tendencia</CardTitle>
            <TrendingUp className={`h-4 w-4 ${analytics.trendPercentage > 0 ? "text-red-500" : "text-green-500"}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.trendPercentage > 0 ? "↑" : "↓"} {Math.abs(analytics.trendPercentage).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Comparado con período anterior
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Cases by Violence Type */}
        <Card>
          <CardHeader>
            <CardTitle>Casos por Tipo de Violencia</CardTitle>
            <CardDescription>Distribución de casos según tipo</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(analytics.casesByViolenceType).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{translateViolenceType(type as ViolenceType)}</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-32 bg-secondary rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full"
                        style={{
                          width: `${(count / analytics.totalCases) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium w-12 text-right">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Cases by Severity */}
        <Card>
          <CardHeader>
            <CardTitle>Casos por Gravedad</CardTitle>
            <CardDescription>Distribución según nivel de severidad</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(analytics.casesBySeverity).map(([severity, count]) => (
                <div key={severity} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant={
                      severity === "SEVERE" ? "destructive" :
                      severity === "MEDIUM" ? "default" :
                      "secondary"
                    }>
                      {translateCaseSeverity(severity as CaseSeverity)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-32 bg-secondary rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          severity === "SEVERE" ? "bg-red-500" :
                          severity === "MEDIUM" ? "bg-orange-500" :
                          "bg-yellow-500"
                        }`}
                        style={{
                          width: `${(count / analytics.totalCases) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-medium w-12 text-right">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Schools with Most Cases */}
      <Card>
        <CardHeader>
          <CardTitle>Unidades Educativas con Más Casos</CardTitle>
          <CardDescription>Top 5 escuelas que requieren mayor atención</CardDescription>
        </CardHeader>
        <CardContent>
          {analytics.schoolsWithMostCases.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No hay datos disponibles
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.schoolsWithMostCases.map((school, index) => (
                <div key={school.schoolId} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-medium">{school.schoolName}</p>
                      <p className="text-sm text-muted-foreground">ID: {school.schoolId}</p>
                    </div>
                  </div>
                  <Badge variant="destructive">{school.caseCount} casos</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Critical Alerts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Alertas Críticas Recientes</CardTitle>
            <CardDescription>Últimas alertas de alta prioridad</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/alerts">Ver todas</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {analytics.recentAlerts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No hay alertas críticas recientes
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.recentAlerts.map((alert) => (
                <Link
                  key={alert.id}
                  href={`/alerts/${alert.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium">{alert.title}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {new Date(alert.createdAt).toLocaleString("es-BO")}
                    </p>
                  </div>
                  <Badge variant={
                    alert.severity === "CRITICAL" ? "destructive" :
                    alert.severity === "HIGH" ? "default" :
                    "secondary"
                  }>
                    {translateAlertSeverity(alert.severity)}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Metrics Section with Filters */}
      {metrics && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Análisis Demográfico y Estadístico
              </CardTitle>
              <CardDescription>
                Visualización detallada de métricas con filtros avanzados
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Filter Panel */}
              <MetricsFilterPanel
                onFiltersChange={fetchMetricsWithFilters}
                showLocationFilters={true}
              />

              {/* Enhanced Charts */}
              <CaseMetricsCharts
                casesByStatus={metrics.casesByStatus}
                casesByViolenceType={metrics.casesByViolenceType}
                casesByPriority={metrics.casesByPriority}
                casesOverTime={metrics.casesOverTime}
                casesByVictimGender={metrics.casesByVictimGender}
                casesByAggressorGender={metrics.casesByAggressorGender}
                casesByVictimAgeGroup={metrics.casesByVictimAgeGroup}
                casesByAggressorAgeGroup={metrics.casesByAggressorAgeGroup}
                casesByMunicipality={metrics.casesByMunicipality}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Acciones Disponibles</CardTitle>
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
              Ver Alertas
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/reports">
              <BarChart3 className="mr-2 h-4 w-4" />
              Generar Reportes
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
