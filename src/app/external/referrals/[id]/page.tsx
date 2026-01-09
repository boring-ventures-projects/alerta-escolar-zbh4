"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Loader2,
  ArrowLeft,
  Building2,
  Calendar,
  MapPin,
  AlertCircle,
  Users,
  FileText,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { CreateCounterReferralModal } from "@/components/referrals/CreateCounterReferralModal";
import { translateLocation, translateReferralType } from "@/lib/translations";

interface ReferralDetail {
  id: string;
  referralType: string;
  status: string;
  sentAt: string;
  responseDeadline: string | null;
  priority: string | null;
  riskLevel: string | null;
  observations: string | null;
  case: {
    id: string;
    caseNumber: string;
    violenceType: string;
    severity: string;
    location: string;
    customLocation: string | null;
    description: string;
    incidentDate: string;
    incidentTime: string | null;
    victimName: string | null;
    victimAge: number | null;
    victimGender: string | null;
    victimGrade: string | null;
    aggressorName: string | null;
    aggressorAge: number | null;
    aggressorGrade: string | null;
    aggressorRelationship: string | null;
    witnesses: string | null;
    school: {
      name: string;
      code: string;
      address: string;
      district: string;
    };
  };
  counterReferrals: Array<{
    id: string;
    response: string;
    recommendations: string | null;
    followUpRequired: boolean;
    createdAt: string;
  }>;
}

export default function ReferralDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [loading, setLoading] = useState(true);
  const [referral, setReferral] = useState<ReferralDetail | null>(null);
  const [respondModalOpen, setRespondModalOpen] = useState(false);

  const referralId = params.id as string;

  const fetchReferralDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/referrals/${referralId}`);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Error response:", response.status, errorData);
        throw new Error(errorData.error || "Error al cargar la derivación");
      }

      const data = await response.json();
      console.log("Referral data:", data);
      setReferral(data.referral);
    } catch (error) {
      console.error("Error fetching referral:", error);
      // Don't redirect immediately, show error in UI
      setTimeout(() => {
        router.push("/dashboard");
      }, 3000);
    } finally {
      setLoading(false);
    }
  }, [referralId, router]);

  useEffect(() => {
    fetchReferralDetails();
  }, [fetchReferralDetails]);

  const handleResponseSuccess = () => {
    fetchReferralDetails();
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

  const getSeverityBadge = (severity: string | null) => {
    if (!severity) return <Badge variant="outline">No especificada</Badge>;

    switch (severity) {
      case "LIGHT":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Leve</Badge>;
      case "MEDIUM":
        return <Badge variant="outline" className="bg-orange-100 text-orange-800">Medio</Badge>;
      case "SEVERE":
        return <Badge variant="destructive">Grave</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "LOW":
        return <Badge variant="outline" className="bg-blue-100 text-blue-800">Baja</Badge>;
      case "MEDIUM":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Media</Badge>;
      case "HIGH":
        return <Badge variant="outline" className="bg-orange-100 text-orange-800">Alta</Badge>;
      case "URGENT":
        return <Badge variant="destructive">Urgente</Badge>;
      default:
        return <Badge variant="outline">{priority}</Badge>;
    }
  };

  const getRiskBadge = (risk: string | null) => {
    if (!risk) return <Badge variant="outline">No especificado</Badge>;

    switch (risk) {
      case "LOW":
        return <Badge variant="outline" className="bg-green-100 text-green-800">Bajo</Badge>;
      case "MEDIUM":
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Medio</Badge>;
      case "HIGH":
        return <Badge variant="outline" className="bg-orange-100 text-orange-800">Alto</Badge>;
      case "CRITICAL":
        return <Badge variant="destructive">Crítico</Badge>;
      default:
        return <Badge variant="outline">{risk}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SENT":
        return (
          <Badge variant="outline" className="bg-yellow-50">
            <Clock className="h-3 w-3 mr-1" />
            Pendiente
          </Badge>
        );
      case "RESPONDED":
        return (
          <Badge variant="outline" className="bg-green-50 text-green-700">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Respondida
          </Badge>
        );
      case "OVERDUE":
        return (
          <Badge variant="destructive">
            <AlertCircle className="h-3 w-3 mr-1" />
            Vencida
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!referral) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">Derivación no encontrada</p>
        <Button onClick={() => router.push("/dashboard")} className="mt-4">
          Volver al Dashboard
        </Button>
      </div>
    );
  }

  const caseData = referral.case;

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 space-y-4 md:space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/dashboard")}
          className="self-start"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold truncate">Caso {caseData.caseNumber}</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Derivación a {translateReferralType(referral.referralType)}
          </p>
        </div>
        <div className="self-start sm:self-center">
          {getStatusBadge(referral.status)}
        </div>
      </div>

      {/* Referral Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Información de la Derivación</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-muted/50 p-3 rounded-md">
              <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1">Recibido</p>
              <p className="text-sm sm:text-base font-semibold">
                {new Date(referral.sentAt).toLocaleDateString("es-BO", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(referral.sentAt).toLocaleTimeString("es-BO", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            {referral.responseDeadline && (
              <div className={`p-3 rounded-md ${
                new Date(referral.responseDeadline) < new Date()
                  ? "bg-red-50 border border-red-200"
                  : "bg-muted/50"
              }`}>
                <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1">Plazo de Respuesta</p>
                <p className={`text-sm sm:text-base font-semibold ${
                  new Date(referral.responseDeadline) < new Date() ? "text-red-600" : ""
                }`}>
                  {new Date(referral.responseDeadline).toLocaleDateString("es-BO", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                {new Date(referral.responseDeadline) < new Date() && (
                  <p className="text-xs text-red-600 font-medium mt-1">¡Plazo vencido!</p>
                )}
              </div>
            )}
          </div>

          {referral.status === "SENT" && (
            <Button onClick={() => setRespondModalOpen(true)} className="w-full" size="lg">
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Responder Derivación
            </Button>
          )}

          {referral.counterReferrals && referral.counterReferrals.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <p className="text-sm font-medium text-green-900 mb-2 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Tu respuesta registrada:
              </p>
              <p className="text-sm text-green-800 whitespace-pre-wrap">
                {referral.counterReferrals[0].response}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Case Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Detalles del Caso</CardTitle>
          <CardDescription className="text-xs sm:text-sm">Información proporcionada por la institución educativa</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6">
          {/* School Info */}
          <div>
            <h3 className="text-sm sm:text-base font-semibold flex items-center gap-2 mb-3 pb-2 border-b">
              <Building2 className="h-4 w-4 text-primary" />
              Institución Educativa
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Nombre</p>
                <p className="text-sm font-medium">{caseData.school.name}</p>
              </div>
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Distrito</p>
                <p className="text-sm font-medium">{caseData.school.district}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Incident Details */}
          <div>
            <h3 className="text-sm sm:text-base font-semibold flex items-center gap-2 mb-3 pb-2 border-b">
              <Calendar className="h-4 w-4 text-primary" />
              Detalles del Incidente
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-4">
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Fecha</p>
                <p className="text-sm font-medium">
                  {new Date(caseData.incidentDate).toLocaleDateString("es-BO", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Hora</p>
                <p className="text-sm font-medium">{caseData.incidentTime}</p>
              </div>
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Ubicación</p>
                <p className="text-sm font-medium flex items-center gap-2">
                  <MapPin className="h-3 w-3 text-muted-foreground" />
                  {caseData.customLocation || translateLocation(caseData.location)}
                </p>
              </div>
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-1">Tipo de Violencia</p>
                <p className="text-sm font-medium">{translateViolenceType(caseData.violenceType)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-2">Gravedad</p>
                {getSeverityBadge(caseData.severity)}
              </div>
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-2">Prioridad</p>
                {getPriorityBadge(referral.priority || "NORMAL")}
              </div>
              <div className="bg-muted/30 p-3 rounded-md">
                <p className="text-xs text-muted-foreground mb-2">Nivel de Riesgo</p>
                {getRiskBadge(referral.riskLevel)}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium mb-2 text-muted-foreground">Descripción del Incidente</p>
              <div className="bg-muted/50 border p-3 sm:p-4 rounded-md">
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {caseData.description}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Victim/Aggressor Info (Anonymized) */}
          <div>
            <h3 className="text-sm sm:text-base font-semibold flex items-center gap-2 mb-3 pb-2 border-b">
              <Users className="h-4 w-4 text-primary" />
              Información de Víctima y Agresor
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
              <div className="bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 p-4 rounded-md">
                <p className="text-sm font-semibold mb-3 text-blue-900 dark:text-blue-100">Víctima</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Nombre:</span>
                    <span className="font-medium">{caseData.victimName || "No especificado"}</span>
                  </div>
                  {caseData.victimAge && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Edad:</span>
                      <span className="font-medium">{caseData.victimAge} años</span>
                    </div>
                  )}
                  {caseData.victimGrade && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Grado:</span>
                      <span className="font-medium">{caseData.victimGrade}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900 p-4 rounded-md">
                <p className="text-sm font-semibold mb-3 text-orange-900 dark:text-orange-100">Agresor</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Nombre:</span>
                    <span className="font-medium">{caseData.aggressorName || "No especificado"}</span>
                  </div>
                  {caseData.aggressorAge && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Edad:</span>
                      <span className="font-medium">{caseData.aggressorAge} años</span>
                    </div>
                  )}
                  {caseData.aggressorGrade && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Grado:</span>
                      <span className="font-medium">{caseData.aggressorGrade}</span>
                    </div>
                  )}
                  {caseData.aggressorRelationship && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Relación:</span>
                      <span className="font-medium">{caseData.aggressorRelationship}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Witnesses */}
          {caseData.witnesses && (
            <>
              <Separator />
              <div>
                <h3 className="text-sm sm:text-base font-semibold flex items-center gap-2 mb-3 pb-2 border-b">
                  <FileText className="h-4 w-4 text-primary" />
                  Testigos
                </h3>
                <div className="bg-muted/50 border p-3 sm:p-4 rounded-md">
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{caseData.witnesses}</p>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Counter-Referral Modal */}
      <CreateCounterReferralModal
        open={respondModalOpen}
        onOpenChange={setRespondModalOpen}
        referralId={referral.id}
        caseNumber={caseData.caseNumber}
        referralType={referral.referralType}
        onSuccess={handleResponseSuccess}
      />
    </div>
  );
}
