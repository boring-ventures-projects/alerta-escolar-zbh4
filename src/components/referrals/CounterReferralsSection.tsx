"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, FileText, Calendar, Building2, CheckCircle2, ArrowRight } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface CounterReferral {
  id: string;
  origin: string;
  response: string;
  recommendations: string | null;
  receivedAt: string;
  referral: {
    id: string;
    referralType: string;
    sentAt: string;
  } | null;
  creator: {
    id: string;
    name: string;
    role: string;
  };
}

interface CounterReferralsSectionProps {
  caseId: string;
}

export function CounterReferralsSection({ caseId }: CounterReferralsSectionProps) {
  const [loading, setLoading] = useState(true);
  const [counterReferrals, setCounterReferrals] = useState<CounterReferral[]>([]);
  const [error, setError] = useState("");

  const fetchCounterReferrals = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/cases/${caseId}/counter-referrals`);

      if (!response.ok) {
        throw new Error("Error al cargar contra-referencias");
      }

      const data = await response.json();
      setCounterReferrals(data.counterReferrals || []);
    } catch (err) {
      console.error("Error fetching counter-referrals:", err);
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchCounterReferrals();
  }, [fetchCounterReferrals]);

  const translateInstitution = (origin: string) => {
    const translations: Record<string, string> = {
      DNA: "DNA - Defensoría de la Niñez y Adolescencia",
      SLIM: "SLIM - Servicio Legal Integral Municipal",
      SALUD: "Servicios de Salud",
      FELCN: "FELCN - Fuerza Especial de Lucha Contra el Narcotráfico",
      MP: "Ministerio Público",
      DDE: "Dirección Departamental de Educación",
    };
    return translations[origin] || origin;
  };

  const getInstitutionColor = (origin: string) => {
    const colors: Record<string, string> = {
      DNA: "bg-blue-100 text-blue-800 border-blue-200",
      SLIM: "bg-purple-100 text-purple-800 border-purple-200",
      SALUD: "bg-green-100 text-green-800 border-green-200",
      FELCN: "bg-orange-100 text-orange-800 border-orange-200",
      MP: "bg-red-100 text-red-800 border-red-200",
      DDE: "bg-indigo-100 text-indigo-800 border-indigo-200",
    };
    return colors[origin] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRight className="h-5 w-5" />
            Contra-Referencias Recibidas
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

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRight className="h-5 w-5" />
            Contra-Referencias Recibidas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowRight className="h-5 w-5" />
          Contra-Referencias Recibidas
        </CardTitle>
        <CardDescription>
          {counterReferrals.length > 0
            ? `${counterReferrals.length} respuesta${counterReferrals.length > 1 ? "s" : ""} de instituciones externas`
            : "Aún no se han recibido respuestas de las instituciones"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {counterReferrals.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <p className="text-sm text-muted-foreground">
              Cuando las instituciones externas respondan a las derivaciones, sus contra-referencias aparecerán aquí.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {counterReferrals.map((cr, index) => (
              <div key={cr.id}>
                {index > 0 && <Separator className="my-6" />}

                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`${getInstitutionColor(cr.origin)} border`}>
                          <Building2 className="h-3 w-3 mr-1" />
                          {translateInstitution(cr.origin)}
                        </Badge>
                        <Badge variant="outline" className="bg-green-50 text-green-700">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Respondida
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Recibido: {new Date(cr.receivedAt).toLocaleDateString("es-BO", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Response */}
                  <div>
                    <p className="text-sm font-semibold mb-2 text-muted-foreground">
                      Acciones Tomadas y Respuesta:
                    </p>
                    <div className="bg-muted/50 border rounded-md p-4">
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">
                        {cr.response}
                      </p>
                    </div>
                  </div>

                  {/* Recommendations */}
                  {cr.recommendations && (
                    <div>
                      <p className="text-sm font-semibold mb-2 text-muted-foreground">
                        Recomendaciones para la Institución Educativa:
                      </p>
                      <div className="bg-blue-50/50 border border-blue-200 rounded-md p-4">
                        <p className="text-sm whitespace-pre-wrap leading-relaxed text-blue-900">
                          {cr.recommendations}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Timeline */}
                  {cr.referral && (
                    <div className="bg-muted/30 rounded-md p-3 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span>Derivación enviada:</span>
                        <span className="font-medium">
                          {new Date(cr.referral.sentAt).toLocaleDateString("es-BO")}
                        </span>
                        <span className="mx-2">→</span>
                        <span>Respuesta recibida:</span>
                        <span className="font-medium">
                          {new Date(cr.receivedAt).toLocaleDateString("es-BO")}
                        </span>
                        <span className="ml-auto font-medium">
                          ({Math.ceil((new Date(cr.receivedAt).getTime() - new Date(cr.referral.sentAt).getTime()) / (1000 * 60 * 60 * 24))} días)
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
