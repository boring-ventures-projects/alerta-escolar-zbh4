"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, Inbox, CheckCircle, Clock, FileText } from "lucide-react";
import Link from "next/link";

import { translateRole, translateViolenceType, translateReferralStatus } from "@/lib/translations";
import { ViolenceType } from "@prisma/client";

interface ExternalRoleDashboardProps {
  profile: { id: string; name: string; role: string; };
}

interface ExternalMetrics {
  pendingReferrals: number;
  respondedReferrals: number;
  overdueReferrals: number;
  recentReferrals: Array<{
    id: string;
    caseNumber: string;
    violenceType: string;
    severity: string;
    sentAt: string;
    responseDeadline: string;
    status: string;
    schoolName: string;
  }>;
}

export function ExternalRoleDashboard({ profile }: ExternalRoleDashboardProps) {
  const [metrics, setMetrics] = useState<ExternalMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Map role to institution name
  const getInstitutionInfo = () => {
    const institutionMap: Record<string, { name: string; description: string; color: string }> = {
      DNA_EXTERNAL: {
        name: "Defensoría de la Niñez y Adolescencia",
        description: "Protección de menores de 18 años",
        color: "blue",
      },
      SLIM_EXTERNAL: {
        name: "Servicio Legal Integral Municipal",
        description: "Atención a casos de violencia en adultos",
        color: "purple",
      },
      SALUD_EXTERNAL: {
        name: "Servicios de Salud",
        description: "Atención médica y psicológica",
        color: "green",
      },
      FELCN_EXTERNAL: {
        name: "FELCN",
        description: "Casos relacionados con drogas",
        color: "orange",
      },
    };
    return institutionMap[profile.role] || {
      name: "Institución Externa",
      description: "Colaboración interinstitucional",
      color: "gray",
    };
  };

  const institution = getInstitutionInfo();

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/metrics/external-role`);
        if (!response.ok) {
          throw new Error("Error al cargar derivaciones");
        }

        const data = await response.json();
        setMetrics(data);
      } catch (err) {
        console.error("Error fetching external role metrics:", err);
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

  const isOverdue = (deadline: string) => {
    return new Date(deadline) < new Date();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{institution.name}</h1>
        <p className="text-muted-foreground mt-2">
          Bienvenido/a, {profile.name}
        </p>
        <Badge variant="outline" className="mt-2">
          {translateRole(profile.role)} • {institution.description}
        </Badge>
      </div>

      {/* Overdue Referrals Alert */}
      {metrics.overdueReferrals > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              <strong>¡Atención!</strong> Tienes {metrics.overdueReferrals} derivación{metrics.overdueReferrals > 1 ? "es" : ""} vencida{metrics.overdueReferrals > 1 ? "s" : ""}.
              Los plazos de respuesta han sido excedidos.
            </span>
            <Button asChild variant="outline" size="sm">
              <Link href="/external/referrals?status=SENT">Ver Vencidas</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Derivaciones Pendientes</CardTitle>
            <Inbox className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.pendingReferrals}</div>
            <p className="text-xs text-muted-foreground">
              Requieren tu respuesta
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Respondidas</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.respondedReferrals}</div>
            <p className="text-xs text-muted-foreground">
              Contra-derivaciones enviadas
            </p>
          </CardContent>
        </Card>

        <Card className={`shadow-none ${metrics.overdueReferrals > 0 ? "border-red-500" : ""}`}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vencidas</CardTitle>
            <Clock className={`h-4 w-4 ${metrics.overdueReferrals > 0 ? "text-red-500" : "text-muted-foreground"}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${metrics.overdueReferrals > 0 ? "text-red-500" : ""}`}>
              {metrics.overdueReferrals}
            </div>
            <p className="text-xs text-muted-foreground">
              Plazo excedido
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Info Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Como institución externa, tienes acceso a las derivaciones enviadas a <strong>{institution.name}</strong>.
          Puedes revisar los casos, descargar documentos y enviar contra-derivaciones con tus acciones y recomendaciones.
        </AlertDescription>
      </Alert>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Acciones Rápidas</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Button asChild variant="default" className="w-full">
            <Link href="/external/referrals?status=SENT">
              <Inbox className="mr-2 h-4 w-4" />
              Ver Derivaciones Pendientes
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/external/referrals?status=RESPONDED">
              <CheckCircle className="mr-2 h-4 w-4" />
              Derivaciones Respondidas
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/external/referrals">
              <FileText className="mr-2 h-4 w-4" />
              Ver Todas las Derivaciones
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Recent Referrals */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Derivaciones Recientes</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/external/referrals">Ver todas</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {metrics.recentReferrals.length === 0 ? (
            <div className="text-center py-12">
              <Inbox className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium">No hay derivaciones aún</p>
              <p className="text-sm text-muted-foreground mt-2">
                Las derivaciones enviadas a tu institución aparecerán aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {metrics.recentReferrals.map((referral) => {
                const overdue = isOverdue(referral.responseDeadline);
                return (
                  <Link
                    key={referral.id}
                    href={`/external/referrals/${referral.id}`}
                    className={`flex items-center justify-between p-4 rounded-lg border hover:bg-accent transition-colors ${
                      overdue ? "border-red-300 bg-red-50 dark:bg-red-950/20" : ""
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium">{referral.caseNumber}</span>
                        <Badge variant={
                          referral.severity === "SEVERE" ? "destructive" :
                          referral.severity === "MEDIUM" ? "default" :
                          "secondary"
                        }>
                          {translateViolenceType(referral.violenceType as ViolenceType)}
                        </Badge>
                        {overdue && (
                          <Badge variant="destructive">
                            <Clock className="mr-1 h-3 w-3" />
                            VENCIDA
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {referral.schoolName}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>Recibida: {new Date(referral.sentAt).toLocaleDateString("es-BO")}</span>
                        <span className={overdue ? "text-red-600 font-medium" : ""}>
                          Plazo: {new Date(referral.responseDeadline).toLocaleDateString("es-BO")}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge variant={
                        referral.status === "SENT" ? "default" :
                        referral.status === "RESPONDED" ? "secondary" :
                        "outline"
                      }>
                        {translateReferralStatus(referral.status)}
                      </Badge>
                      {referral.status === "SENT" && (
                        <Button size="sm" variant="outline">
                          Responder
                        </Button>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* How to Respond */}
      <Card>
        <CardHeader>
          <CardTitle>Cómo Responder a una Derivación</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3 text-sm">
            <li className="flex items-start gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">1</span>
              <div>
                <strong>Revisa el caso:</strong> Haz clic en una derivación para ver los detalles completos del caso,
                incluidos documentos adjuntos y descripción del incidente.
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">2</span>
              <div>
                <strong>Toma acción:</strong> Realiza las intervenciones necesarias según las competencias de tu institución.
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">3</span>
              <div>
                <strong>Envía contra-derivación:</strong> Documenta las acciones tomadas y recomendaciones mediante una contra-derivación.
                Puedes adjuntar informes, evaluaciones, y otros documentos relevantes.
              </div>
            </li>
            <li className="flex items-start gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">4</span>
              <div>
                <strong>Seguimiento:</strong> La unidad educativa recibirá tu respuesta y podrá dar seguimiento al caso
                con base en tus recomendaciones.
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle>Información de Contacto</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-2">
            Si tienes dudas sobre el sistema o necesitas soporte técnico, contacta a:
          </p>
          <div className="bg-muted p-4 rounded-lg">
            <p className="font-medium">Dirección Departamental de Educación</p>
            <p className="text-sm text-muted-foreground mt-1">
              Email: soporte-alerta@dde.gob.bo
            </p>
            <p className="text-sm text-muted-foreground">
              Teléfono: 800-10-XXXX
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
