"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, Plus, Filter } from "lucide-react";
import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface AlertData {
  id: string;
  alertType: string;
  rule: string;
  severity: string;
  title: string;
  description: string;
  status: string;
  triggeredAt: string;
  assignee?: {
    id: string;
    name: string;
    role: string;
  };
  case?: {
    id: string;
    caseNumber: string;
    violenceType: string;
    severity: string;
    school: {
      id: string;
      name: string;
      code: string;
    };
  };
}

export default function AlertsPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!authLoading && !profile) {
      router.push("/sign-in");
    }
  }, [profile, authLoading, router]);

  useEffect(() => {
    if (!profile) return;

    const fetchAlerts = async () => {
      try {
        setLoading(true);
        setError(null);

        // Build query parameters
        const params = new URLSearchParams();
        if (severityFilter !== "all") params.append("severity", severityFilter);
        if (statusFilter !== "all") params.append("status", statusFilter);
        if (typeFilter !== "all") params.append("alertType", typeFilter);

        const response = await fetch(`/api/alerts?${params.toString()}`);
        if (!response.ok) {
          throw new Error("Error al cargar alertas");
        }

        const data = await response.json();
        setAlerts(data.alerts || []);
      } catch (err) {
        console.error("Error fetching alerts:", err);
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, [profile, severityFilter, statusFilter, typeFilter]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  // Check if user can create alerts
  const canCreateAlerts = ["DIRECTOR", "PSICOLOGO_CAP", "ADMIN", "SUPER_ADMIN", "DDE_SUPERVISOR"].includes(
    profile.role
  );

  // Filter alerts by search term
  const filteredAlerts = searchTerm
    ? alerts.filter(
        (alert) =>
          alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          alert.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
          alert.case?.caseNumber.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : alerts;

  // Translation functions
  const translateSeverity = (severity: string): string => {
    const translations: Record<string, string> = {
      CRITICAL: "Crítica",
      HIGH: "Alta",
      MEDIUM: "Media",
      LOW: "Baja",
    };
    return translations[severity] || severity;
  };

  const translateStatus = (status: string): string => {
    const translations: Record<string, string> = {
      OPEN: "Abierta",
      ACKNOWLEDGED: "Reconocida",
      IN_PROGRESS: "En Progreso",
      RESOLVED: "Resuelta",
      ESCALATED: "Escalada",
      DISMISSED: "Descartada",
    };
    return translations[status] || status;
  };

  const translateAlertType = (alertType: string): string => {
    const translations: Record<string, string> = {
      SLA_VIOLATION: "Violación SLA",
      REFERRAL_OVERDUE: "Derivación Vencida",
      PROTECTION_MEASURE_OVERDUE: "Medida de Protección Vencida",
      ALTERNATE_ROLE: "Rol Alterno",
      CASE_STATUS_CHANGE: "Cambio de Estado",
      FELCN_NOT_ARRIVED: "FELCN No Llegó",
      FOLLOW_UP_OVERDUE: "Seguimiento Vencido",
      SYSTEM: "Alerta del Sistema",
      ALTERNATE_ROLE_ACTIVATED: "Rol Alterno Activado",
      COUNTER_REFERRAL_MISSING: "Contrarreferencia Faltante",
      SEVERE_CASE_NO_REFERRAL: "Caso Grave Sin Derivación",
    };
    return translations[alertType] || alertType;
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "destructive";
      case "HIGH":
        return "default";
      case "MEDIUM":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN":
        return "destructive";
      case "ACKNOWLEDGED":
        return "default";
      case "IN_PROGRESS":
        return "secondary";
      case "RESOLVED":
        return "outline";
      default:
        return "outline";
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Alertas</h1>
          <p className="text-muted-foreground mt-2">
            Gestiona y responde a alertas del sistema
          </p>
        </div>
        {canCreateAlerts && (
          <Button asChild>
            <Link href="/alerts/new">
              <Plus className="mr-2 h-4 w-4" />
              Nueva Alerta
            </Link>
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Severidad</label>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="CRITICAL">Crítica</SelectItem>
                <SelectItem value="HIGH">Alta</SelectItem>
                <SelectItem value="MEDIUM">Media</SelectItem>
                <SelectItem value="LOW">Baja</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Estado</label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Activas</SelectItem>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="OPEN">Abiertas</SelectItem>
                <SelectItem value="ACKNOWLEDGED">Reconocidas</SelectItem>
                <SelectItem value="IN_PROGRESS">En Progreso</SelectItem>
                <SelectItem value="RESOLVED">Resueltas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Tipo</label>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="SLA_VIOLATION">Violación SLA</SelectItem>
                <SelectItem value="REFERRAL_OVERDUE">Derivación Vencida</SelectItem>
                <SelectItem value="ALTERNATE_ROLE">Rol Alterno</SelectItem>
                <SelectItem value="CASE_STATUS_CHANGE">Cambio de Estado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Buscar</label>
            <Input
              placeholder="Buscar por título, caso..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Alerts List */}
      <Card>
        <CardHeader>
          <CardTitle>
            {filteredAlerts.length} Alerta{filteredAlerts.length !== 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredAlerts.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium">No hay alertas</p>
              <p className="text-sm text-muted-foreground mt-2">
                {searchTerm || severityFilter !== "all" || statusFilter !== "active" || typeFilter !== "all"
                  ? "No se encontraron alertas con los filtros aplicados"
                  : "No hay alertas pendientes en este momento"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map((alert) => (
                <Link
                  key={alert.id}
                  href={`/alerts/${alert.id}`}
                  className="flex items-start justify-between p-4 rounded-lg border hover:bg-accent transition-colors gap-4"
                >
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={getSeverityColor(alert.severity)}>
                        {translateSeverity(alert.severity)}
                      </Badge>
                      <Badge variant="outline">{translateAlertType(alert.alertType)}</Badge>
                      {alert.case && (
                        <Badge variant="secondary">{alert.case.caseNumber}</Badge>
                      )}
                    </div>
                    <h3 className="font-semibold">{alert.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {alert.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>
                        {new Date(alert.triggeredAt).toLocaleString("es-BO")}
                      </span>
                      {alert.assignee && (
                        <span>Asignado a: {alert.assignee.name}</span>
                      )}
                      {alert.case?.school && (
                        <span>{alert.case.school.name}</span>
                      )}
                    </div>
                  </div>
                  <Badge variant={getStatusColor(alert.status)}>
                    {translateStatus(alert.status)}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
