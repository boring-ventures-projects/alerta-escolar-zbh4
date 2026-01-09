"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, TrendingUp, TrendingDown, Minus, Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";
import {
  translateAlertSeverity,
  translateAlertStatus,
  translateAlertType,
} from "@/lib/translations";
interface AlertMetrics {
  totalAlerts: number;
  todayAlerts: number;
  yesterdayAlerts: number;
  weekAlerts: number;
  monthAlerts: number;
  pendingAlerts: number;
  criticalAlerts: number;
  highAlerts: number;
  todayVsYesterday: number;
  todayVsWeekAverage: number;
  recentAlerts: Array<{
    id: string;
    title: string;
    severity: string;
    status: string;
    alertType: string;
    triggeredAt: string;
    case: {
      id: string;
      caseNumber: string;
      violenceType: string;
      severity: string;
      status: string;
      school: {
        id: string;
        name: string;
        code: string;
      };
    } | null;
    assignee: {
      id: string;
      name: string;
      role: string;
    } | null;
  }>;
}

export function AlertsDashboardSection() {
  const [metrics, setMetrics] = useState<AlertMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch("/api/alerts/metrics");
        
        if (!response.ok) {
          throw new Error("Error al cargar métricas de alertas");
        }

        const data = await response.json();
        setMetrics(data);
      } catch (err) {
        console.error("Error fetching alert metrics:", err);
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Alertas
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

  if (error || !metrics) {
    return null; // Silently fail if there's an error - don't show alert section
  }

  const getSeverityBadgeColor = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700";
      case "HIGH":
        return "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-900/50 dark:text-orange-300 dark:border-orange-700";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-900/50 dark:text-gray-300 dark:border-gray-700";
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "OPEN":
        return "bg-red-100 text-red-800 border-red-300 dark:bg-red-900/50 dark:text-red-300 dark:border-red-700";
      case "ACKNOWLEDGED":
        return "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-700";
      case "IN_PROGRESS":
        return "bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-700";
      default:
        return "bg-gray-100 text-gray-800 border-gray-300 dark:bg-gray-900/50 dark:text-gray-300 dark:border-gray-700";
    }
  };

  const formatTrend = (value: number) => {
    if (value > 0) {
      return { icon: TrendingUp, color: "text-red-500", text: `+${value.toFixed(0)}%` };
    } else if (value < 0) {
      return { icon: TrendingDown, color: "text-green-500", text: `${value.toFixed(0)}%` };
    } else {
      return { icon: Minus, color: "text-gray-500", text: "0%" };
    }
  };

  const todayTrend = formatTrend(metrics.todayVsYesterday);
  const TrendIcon = todayTrend.icon;

  return (
    <div className="space-y-4">
      {/* Alert Warning if there are critical/pending alerts */}
      {(metrics.criticalAlerts > 0 || metrics.pendingAlerts > 0) && (
        <Alert variant={metrics.criticalAlerts > 0 ? "destructive" : "default"}>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-2">
            <span>
              {metrics.criticalAlerts > 0 && (
                <strong>{metrics.criticalAlerts} alerta{metrics.criticalAlerts > 1 ? "s" : ""} crítica{metrics.criticalAlerts > 1 ? "s" : ""}</strong>
              )}
              {metrics.criticalAlerts > 0 && metrics.pendingAlerts > 0 && " • "}
              {metrics.pendingAlerts > 0 && (
                <>{metrics.pendingAlerts} alerta{metrics.pendingAlerts > 1 ? "s" : ""} pendiente{metrics.pendingAlerts > 1 ? "s" : ""}</>
              )}
            </span>
            <Button asChild variant="outline" size="sm">
              <Link href="/alerts">Ver Alertas</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Alert Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas Hoy</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.todayAlerts}</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
              <TrendIcon className={`h-3 w-3 ${todayTrend.color}`} />
              <span className={todayTrend.color}>
                {todayTrend.text} vs ayer
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendientes</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.pendingAlerts}</div>
            <p className="text-xs text-muted-foreground">
              Requieren atención
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Críticas</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.criticalAlerts}</div>
            <p className="text-xs text-muted-foreground">
              Alta prioridad
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Activas</CardTitle>
            <AlertCircle className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalAlerts}</div>
            <p className="text-xs text-muted-foreground">
              Últimos 30 días: {metrics.monthAlerts}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Alerts List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Alertas Recientes
            </CardTitle>
            <CardDescription>
              Últimas alertas del sistema
            </CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/alerts">
              Ver todas
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {metrics.recentAlerts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No hay alertas recientes
            </p>
          ) : (
            <div className="space-y-3">
              {metrics.recentAlerts.map((alert) => (
                <Link
                  key={alert.id}
                  href={`/alerts/${alert.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium truncate">{alert.title}</p>
                      <Badge
                        variant="outline"
                        className={`text-xs ${getSeverityBadgeColor(alert.severity)}`}
                      >
                        {translateAlertSeverity(alert.severity)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-xs ${getStatusBadgeColor(alert.status)}`}
                      >
                        {translateAlertStatus(alert.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                      <span>{translateAlertType(alert.alertType)}</span>
                      {alert.case && (
                        <>
                          <span>•</span>
                          <span>Caso: {alert.case.caseNumber}</span>
                          <span>•</span>
                          <span>{alert.case.school.name}</span>
                        </>
                      )}
                      <span>•</span>
                      <span>
                        {new Date(alert.triggeredAt).toLocaleString("es-ES", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground ml-2 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}