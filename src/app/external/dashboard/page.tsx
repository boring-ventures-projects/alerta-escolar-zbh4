"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, FileText, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import { RespondReferralModal } from "@/components/referrals/RespondReferralModal";

interface Referral {
  id: string;
  caseNumber: string;
  violenceType: string;
  severity: string;
  sentAt: string;
  responseDeadline: string | null;
  status: string;
  schoolName: string;
}

interface ExternalMetrics {
  pendingReferrals: number;
  respondedReferrals: number;
  overdueReferrals: number;
  recentReferrals: Referral[];
}

export default function ExternalDashboard() {
  const { profile } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<ExternalMetrics | null>(null);
  const [selectedReferral, setSelectedReferral] = useState<Referral | null>(null);
  const [respondModalOpen, setRespondModalOpen] = useState(false);

  // Check if user has external role
  useEffect(() => {
    const externalRoles = ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"];
    if (profile && !externalRoles.includes(profile.role)) {
      router.push("/dashboard");
    }
  }, [profile, router]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/metrics/external-role");
      const data = await response.json();

      if (response.ok) {
        setMetrics(data);
      }
    } catch (error) {
      console.error("Error fetching metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const handleRespond = (referral: Referral) => {
    setSelectedReferral(referral);
    setRespondModalOpen(true);
  };

  const handleResponseSuccess = () => {
    fetchMetrics();
  };

  const getInstitutionName = (role: string) => {
    const names: Record<string, string> = {
      DNA_EXTERNAL: "DNA - Defensoría de la Niñez y Adolescencia",
      SLIM_EXTERNAL: "SLIM - Servicio Legal Integral Municipal",
      SALUD_EXTERNAL: "Salud - Servicios de Salud",
      FELCN_EXTERNAL: "FELCN - Fuerza Especial de Lucha Contra el Narcotráfico",
    };
    return names[role] || role;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SENT":
        return <Badge variant="outline" className="bg-yellow-50">Pendiente</Badge>;
      case "RESPONDED":
        return <Badge variant="outline" className="bg-green-50">Respondida</Badge>;
      case "OVERDUE":
        return <Badge variant="destructive">Vencida</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "LIGHT":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Leve</Badge>;
      case "MEDIUM":
        return <Badge variant="outline" className="bg-orange-100 text-orange-800">Medio</Badge>;
      case "SEVERE":
        return <Badge variant="destructive">Grave</Badge>;
      default:
        return <Badge variant="outline">No especificada</Badge>;
    }
  };

  const translateViolenceType = (type: string) => {
    const translations: Record<string, string> = {
      PHYSICAL: "Violencia Física",
      PSYCHOLOGICAL: "Violencia Psicológica",
      SEXUAL: "Violencia Sexual",
      CYBERBULLYING: "Ciberacoso",
      VERBAL: "Violencia Verbal",
      DISCRIMINATION: "Discriminación",
      NEGLECT: "Negligencia",
      OTHER: "Otro",
    };
    return translations[type] || type;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-muted-foreground">No se pudieron cargar las métricas</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          {profile ? getInstitutionName(profile.role) : ""}
        </p>
      </div>

      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Derivaciones Pendientes</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.pendingReferrals}</div>
            <p className="text-xs text-muted-foreground">
              Requieren tu atención
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Derivaciones Respondidas</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.respondedReferrals}</div>
            <p className="text-xs text-muted-foreground">
              Total procesadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Derivaciones Vencidas</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.overdueReferrals}</div>
            <p className="text-xs text-muted-foreground">
              Plazo superado
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Referrals */}
      <Card>
        <CardHeader>
          <CardTitle>Derivaciones Recientes</CardTitle>
          <CardDescription>
            Últimas derivaciones recibidas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {metrics.recentReferrals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No hay derivaciones disponibles</p>
            </div>
          ) : (
            <div className="space-y-4">
              {metrics.recentReferrals.map((referral) => (
                <div
                  key={referral.id}
                  className="border rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold">Caso {referral.caseNumber}</h4>
                      <p className="text-sm text-muted-foreground">
                        {referral.schoolName}
                      </p>
                    </div>
                    {getStatusBadge(referral.status)}
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="outline">
                      {translateViolenceType(referral.violenceType)}
                    </Badge>
                    {getSeverityBadge(referral.severity)}
                  </div>

                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>
                      <strong>Recibido:</strong>{" "}
                      {new Date(referral.sentAt).toLocaleDateString("es-BO")}
                    </p>
                    {referral.responseDeadline && (
                      <p>
                        <strong>Plazo:</strong>{" "}
                        {new Date(referral.responseDeadline).toLocaleDateString("es-BO")}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => router.push(`/external/referrals/${referral.id}`)}
                      className="flex-1"
                      size="sm"
                      variant="outline"
                    >
                      Ver Detalles
                    </Button>
                    {referral.status === "SENT" && (
                      <Button
                        onClick={() => handleRespond(referral)}
                        className="flex-1"
                        size="sm"
                      >
                        Responder
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Respond Modal */}
      {selectedReferral && (
        <RespondReferralModal
          open={respondModalOpen}
          onOpenChange={setRespondModalOpen}
          referralId={selectedReferral.id}
          caseNumber={selectedReferral.caseNumber}
          referralType={profile?.role || ""}
          onSuccess={handleResponseSuccess}
        />
      )}
    </div>
  );
}
