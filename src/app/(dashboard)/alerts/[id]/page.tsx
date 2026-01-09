"use client";

import { useEffect, useState, use } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, ArrowLeft, CheckCircle, TrendingUp } from "lucide-react";
import Link from "next/link";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AlertData {
  id: string;
  alertType: string;
  rule: string;
  severity: string;
  title: string;
  description: string;
  status: string;
  triggeredAt: string;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  resolutionNotes?: string | null;
  escalated: boolean;
  escalatedAt?: string | null;
  escalatedTo?: string | null;
  assignedTo?: string | null;
  assignee?: {
    id: string;
    name: string;
    role: string;
    email: string;
  };
  case?: {
    id: string;
    caseNumber: string;
    violenceType: string;
    severity: string;
    status: string;
    description: string;
    schoolId: string;
    school: {
      id: string;
      name: string;
      code: string;
    };
  };
}

export default function AlertDetailPage({ params }: { params: Promise<{ id: string }> }) {
  // Unwrap params Promise immediately to avoid React DevTools serialization issues
  const { id } = use(params);
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [alertData, setAlertData] = useState<AlertData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog states
  const [showResolveDialog, setShowResolveDialog] = useState(false);
  // const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showEscalateDialog, setShowEscalateDialog] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [escalateTo, setEscalateTo] = useState("");
  // const [assignTo, setAssignTo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !profile) {
      router.push("/sign-in");
    }
  }, [profile, authLoading, router]);

  useEffect(() => {
    if (!profile) return;

    const fetchAlert = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/alerts/${id}`);
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Alerta no encontrada");
          }
          if (response.status === 403) {
            throw new Error("No tienes acceso a esta alerta");
          }
          throw new Error("Error al cargar la alerta");
        }

        const data = await response.json();
        setAlertData(data.alert);
      } catch (err) {
        console.error("Error fetching alert:", err);
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    };

    fetchAlert();
  }, [id, profile]);

  const handleAcknowledge = async () => {
    if (!profile) return;

    try {
      setSubmitting(true);
      const response = await fetch(`/api/alerts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACKNOWLEDGED" }),
      });

      if (!response.ok) {
        throw new Error("Error al reconocer la alerta");
      }

      const data = await response.json();
      setAlertData(data.alert);
    } catch (err) {
      console.error("Error acknowledging alert:", err);
      alert(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async () => {
    if (!profile || !resolutionNotes.trim()) {
      alert("Por favor, ingresa notas de resolución");
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`/api/alerts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "RESOLVED",
          resolutionNotes,
        }),
      });

      if (!response.ok) {
        throw new Error("Error al resolver la alerta");
      }

      const data = await response.json();
      setAlertData(data.alert);
      setShowResolveDialog(false);
      setResolutionNotes("");
    } catch (err) {
      console.error("Error resolving alert:", err);
      alert(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEscalate = async () => {
    if (!profile || !escalateTo.trim()) {
      alert("Por favor, especifica a quién escalar");
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`/api/alerts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          escalated: true,
          escalatedTo: escalateTo,
        }),
      });

      if (!response.ok) {
        throw new Error("Error al escalar la alerta");
      }

      const data = await response.json();
      setAlertData(data.alert);
      setShowEscalateDialog(false);
      setEscalateTo("");
    } catch (err) {
      console.error("Error escalating alert:", err);
      alert(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button asChild className="mt-4">
          <Link href="/alerts">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Alertas
          </Link>
        </Button>
      </div>
    );
  }

  if (!alertData) {
    return null;
  }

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

  const translateViolenceType = (violenceType: string): string => {
    const translations: Record<string, string> = {
      PHYSICAL: "Física",
      PSYCHOLOGICAL: "Psicológica",
      SEXUAL: "Sexual",
      DIGITAL: "Digital",
      CYBERBULLYING: "Ciberacoso",
      VERBAL: "Verbal",
      DISCRIMINATION: "Discriminación",
      PROPERTY_DAMAGE: "Daño a Propiedad",
      FAMILY: "Familiar",
      FAMILY_VIOLENCE: "Violencia Familiar",
      TRAFFICKING: "Trata y Tráfico",
      DRUGS: "Drogas",
      OTHER: "Otro",
    };
    return translations[violenceType] || violenceType;
  };

  const translateCaseSeverity = (severity: string): string => {
    const translations: Record<string, string> = {
      LIGHT: "Leve",
      MILD: "Leve", // Mantener compatibilidad con valores legacy
      MEDIUM: "Moderada",
      MODERATE: "Moderada", // Mantener compatibilidad con valores legacy
      SEVERE: "Grave",
    };
    return translations[severity] || severity;
  };

  const translateCaseStatus = (status: string): string => {
    const translations: Record<string, string> = {
      RECEIVED: "Recepción Inicial",
      REGISTERED: "Registrado",
      CLASSIFIED: "Clasificado",
      RISK_ASSESSED: "Valoración de Riesgo",
      REFERRED: "Derivado",
      PROTECTION_PLAN_ACTIVE: "Plan de Protección Activo",
      FOLLOW_UP: "Seguimiento",
      AWAITING_COUNTER_REFERRAL: "Esperando Contrarreferencia",
      RESOLVED: "Resuelto",
      CLOSED: "Cerrado",
      ARCHIVED: "Archivado",
      DELETED_LOGICAL: "Eliminado",
      // Legacy
      OPEN: "Abierto",
      IN_PROGRESS: "En Progreso",
      UNDER_REVIEW: "En Revisión",
    };
    return translations[status] || status;
  };

  const translateRole = (role: string): string => {
    const translations: Record<string, string> = {
      SUPER_ADMIN: "Super Administrador",
      ADMIN: "Administrador",
      DIRECTOR: "Director",
      PROFESOR: "Profesor",
      PSICOLOGO_CAP: "Psicólogo/CAP",
      DDE_SUPERVISOR: "Supervisor DDE",
      DDE_ANALYST: "Analista DDE",
      DNA_EXTERNAL: "DNA Externa",
      SLIM_EXTERNAL: "SLIM Externa",
      SALUD_EXTERNAL: "Salud Externa",
      FELCN_EXTERNAL: "FELCN Externa",
    };
    return translations[role] || role;
  };

  const translateRule = (rule: string): string => {
    const translations: Record<string, string> = {
      AUTO_REFERRAL_CREATED: "Derivación Automática Creada",
      AUTO_REFERRAL_SECONDARY: "Derivación Secundaria Automática",
      AUTO_ALERT_SEVERE_CASE: "Alerta Automática - Caso Grave",
      SLA_CHECK_REFERRAL_OVERDUE: "Verificación SLA - Derivación Vencida",
      SLA_CHECK_PROTECTION_MEASURE_OVERDUE: "Verificación SLA - Medida de Protección Vencida",
      SLA_CHECK_FOLLOW_UP_OVERDUE: "Verificación SLA - Seguimiento Vencido",
      SLA_CHECK_FELCN_NO_SHOW: "Verificación SLA - FELCN No Llegó",
      SLA_CHECK_SEVERE_CASE_NO_REFERRAL: "Verificación SLA - Caso Grave Sin Derivación",
      SLA_CHECK_COUNTER_REFERRAL_MISSING: "Verificación SLA - Contrarreferencia Faltante",
      ALTERNATE_ROLE_ACTIVATED: "Rol Alterno Activado",
      DIRECTOR_AS_AGGRESSOR: "Director como Presunto Agresor",
      NEW_CASE_CREATED: "Nuevo Caso Creado",
      CASE_OVERDUE_ACTION: "Caso Vencido - Acción Requerida",
      CASE_NEEDS_ACTION: "Caso Requiere Acción",
      SEVERE_CASE_24H_SLA: "Caso Grave - SLA 24 Horas",
      "Referral deadline exceeded 24 hours": "Plazo de derivación excedido 24 horas",
      "Referral deadline approaching": "Plazo de derivación próximo a vencer",
      "Referral deadline exceeded by": "Plazo de derivación excedido por",
      "Referral deadline approaching:": "Plazo de derivación próximo a vencer:",
    };
    
    // Handle dynamic rules like SLA_CHECK_*
    if (rule.startsWith("SLA_CHECK_")) {
      const violationType = rule.replace("SLA_CHECK_", "");
      const violationTranslations: Record<string, string> = {
        REFERRAL_OVERDUE: "Verificación SLA - Derivación Vencida",
        PROTECTION_MEASURE_OVERDUE: "Verificación SLA - Medida de Protección Vencida",
        FOLLOW_UP_OVERDUE: "Verificación SLA - Seguimiento Vencido",
        FELCN_NO_SHOW: "Verificación SLA - FELCN No Llegó",
        SEVERE_CASE_NO_REFERRAL: "Verificación SLA - Caso Grave Sin Derivación",
        COUNTER_REFERRAL_MISSING: "Verificación SLA - Contrarreferencia Faltante",
      };
      return violationTranslations[violationType] || `Verificación SLA - ${violationType}`;
    }
    
    // Handle dynamic referral deadline messages
    if (rule.includes("Referral deadline exceeded")) {
      // Extract hours from messages like "Referral deadline exceeded by X hours"
      const hoursMatch = rule.match(/(\d+\.?\d*)\s*hours?/i);
      if (hoursMatch) {
        return `Plazo de derivación excedido por ${hoursMatch[1]} horas`;
      }
      // Fallback for exact match
      return translations[rule] || rule.replace("Referral deadline exceeded", "Plazo de derivación excedido");
    }
    if (rule.includes("Referral deadline approaching")) {
      // Extract hours from messages like "Referral deadline approaching: X hours remaining"
      const hoursMatch = rule.match(/(\d+\.?\d*)\s*hours?\s*remaining/i);
      if (hoursMatch) {
        return `Plazo de derivación próximo a vencer: ${hoursMatch[1]} horas restantes`;
      }
      // Fallback for exact match
      return translations[rule] || rule.replace("Referral deadline approaching", "Plazo de derivación próximo a vencer");
    }
    
    // Si existe traducción exacta, retornarla
    if (translations[rule]) {
      return translations[rule];
    }
    
    // Convertir SNAKE_CASE a texto legible en español
    if (rule.includes("_")) {
      const words = rule.split("_");
      const translatedWords = words.map((word) => {
        const wordLower = word.toLowerCase();
        // Traducciones comunes de palabras individuales
        const wordTranslations: Record<string, string> = {
          case: "Caso",
          overdue: "Vencido",
          action: "Acción",
          needs: "Requiere",
          severe: "Grave",
          referral: "Derivación",
          created: "Creado",
          activated: "Activado",
          director: "Director",
          aggressor: "Agresor",
          alternate: "Alterno",
          role: "Rol",
          check: "Verificación",
          protection: "Protección",
          measure: "Medida",
          follow: "Seguimiento",
          up: "Seguimiento",
          missing: "Faltante",
          counter: "Contrarreferencia",
          show: "Llegó",
          no: "No",
          new: "Nuevo",
          auto: "Automática",
          secondary: "Secundaria",
          alert: "Alerta",
        };
        return wordTranslations[wordLower] || word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      });
      return translatedWords.join(" ");
    }
    
    // Último recurso: retornar el valor original
    return rule;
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

  const canUpdate =
    profile?.role === "SUPER_ADMIN" ||
    profile?.role === "DDE_SUPERVISOR" ||
    alertData.assignedTo === profile?.id ||
    (alertData.case && alertData.case.schoolId === profile?.schoolId);

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button asChild variant="ghost" size="icon">
            <Link href="/alerts">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{alertData.title}</h1>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={getSeverityColor(alertData.severity)}>
                {translateSeverity(alertData.severity)}
              </Badge>
              <Badge variant="outline">{translateAlertType(alertData.alertType)}</Badge>
              <Badge>{translateStatus(alertData.status)}</Badge>
            </div>
          </div>
        </div>
        {canUpdate && alertData.status !== "RESOLVED" && (
          <div className="flex gap-2">
            {alertData.status === "OPEN" && (
              <Button onClick={handleAcknowledge} disabled={submitting}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Reconocer
              </Button>
            )}
            <Button
              onClick={() => setShowResolveDialog(true)}
              variant="default"
              disabled={submitting}
            >
              Resolver
            </Button>
            <Button
              onClick={() => setShowEscalateDialog(true)}
              variant="outline"
              disabled={submitting || alertData.escalated}
            >
              <TrendingUp className="mr-2 h-4 w-4" />
              Escalar
            </Button>
          </div>
        )}
      </div>

      {/* Alert Details */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Descripción</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{alertData.description}</p>
            </CardContent>
          </Card>

          {/* Related Case */}
          {alertData.case && (
            <Card>
              <CardHeader>
                <CardTitle>Caso Relacionado</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{alertData.case.caseNumber}</p>
                    <p className="text-sm text-muted-foreground">
                      {alertData.case.school.name}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/cases/${alertData.case.id}`}>Ver Caso</Link>
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Tipo:</span>
                    <p className="font-medium">{translateViolenceType(alertData.case.violenceType)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Severidad:</span>
                    <p className="font-medium">{translateCaseSeverity(alertData.case.severity)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Estado:</span>
                    <p className="font-medium">{translateCaseStatus(alertData.case.status)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Resolution Notes */}
          {alertData.resolutionNotes && (
            <Card>
              <CardHeader>
                <CardTitle>Notas de Resolución</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{alertData.resolutionNotes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle>Información</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <span className="text-muted-foreground">Generada:</span>
                <p className="font-medium">
                  {new Date(alertData.triggeredAt).toLocaleString("es-BO")}
                </p>
              </div>
              {alertData.acknowledgedAt && (
                <div>
                  <span className="text-muted-foreground">Reconocida:</span>
                  <p className="font-medium">
                    {new Date(alertData.acknowledgedAt).toLocaleString("es-BO")}
                  </p>
                </div>
              )}
              {alertData.resolvedAt && (
                <div>
                  <span className="text-muted-foreground">Resuelta:</span>
                  <p className="font-medium">
                    {new Date(alertData.resolvedAt).toLocaleString("es-BO")}
                  </p>
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Regla:</span>
                <p className="font-medium">{translateRule(alertData.rule)}</p>
              </div>
            </CardContent>
          </Card>

          {/* Assignment */}
          <Card>
            <CardHeader>
              <CardTitle>Asignación</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {alertData.assignee ? (
                <div className="text-sm">
                  <p className="font-medium">{alertData.assignee.name}</p>
                  <p className="text-muted-foreground">{translateRole(alertData.assignee.role)}</p>
                  <p className="text-muted-foreground">{alertData.assignee.email}</p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Sin asignar</p>
              )}
              {/* TODO: Implement assign dialog
              {canUpdate && (
                <Button
                  onClick={() => setShowAssignDialog(true)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={submitting}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  {alertData.assignee ? "Reasignar" : "Asignar"}
                </Button>
              )}
              */}
            </CardContent>
          </Card>

          {/* Escalation */}
          {alertData.escalated && (
            <Card className="border-orange-500">
              <CardHeader>
                <CardTitle>Escalamiento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="text-orange-600 font-medium">
                  Esta alerta ha sido escalada
                </p>
                {alertData.escalatedTo && (
                  <div>
                    <span className="text-muted-foreground">Escalada a:</span>
                    <p className="font-medium">{translateRole(alertData.escalatedTo)}</p>
                  </div>
                )}
                {alertData.escalatedAt && (
                  <div>
                    <span className="text-muted-foreground">Fecha:</span>
                    <p className="font-medium">
                      {new Date(alertData.escalatedAt).toLocaleString("es-BO")}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Resolve Dialog */}
      <Dialog open={showResolveDialog} onOpenChange={setShowResolveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolver Alerta</DialogTitle>
            <DialogDescription>
              Ingresa las notas de resolución para esta alerta.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="resolution-notes">Notas de Resolución</Label>
              <Textarea
                id="resolution-notes"
                placeholder="Describe cómo se resolvió la alerta..."
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                rows={5}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowResolveDialog(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={handleResolve} disabled={submitting || !resolutionNotes.trim()}>
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Resolver
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalate Dialog */}
      <Dialog open={showEscalateDialog} onOpenChange={setShowEscalateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Escalar Alerta</DialogTitle>
            <DialogDescription>
              Escala esta alerta a una autoridad superior.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="escalate-to">Escalar a</Label>
              <Select value={escalateTo} onValueChange={setEscalateTo}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona destinatario" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DDE_SUPERVISOR">Supervisor DDE</SelectItem>
                  <SelectItem value="ADMIN">Administrador</SelectItem>
                  <SelectItem value="SUPER_ADMIN">Super Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowEscalateDialog(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button onClick={handleEscalate} disabled={submitting || !escalateTo}>
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Escalar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
