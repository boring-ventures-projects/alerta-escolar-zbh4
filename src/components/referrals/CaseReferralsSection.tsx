"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Send, Loader2, CheckCircle2, Clock, AlertTriangle, Plus } from "lucide-react";
import { CreateReferralModal } from "./CreateReferralModal";

interface Referral {
  id: string;
  referralType: string;
  sentAt: string;
  responseDeadline: string | null;
  status: string;
  responseReceived: boolean;
  responseDetails: string | null;
}

interface CaseReferralsSectionProps {
  caseId: string;
  caseNumber: string;
  suggestedReferrals?: string[];
  canCreateReferral?: boolean;
}

export function CaseReferralsSection({
  caseId,
  caseNumber,
  suggestedReferrals = [],
  canCreateReferral = false,
}: CaseReferralsSectionProps) {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const fetchReferrals = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/cases/${caseId}/referrals`);

      if (response.ok) {
        const data = await response.json();
        setReferrals(data.referrals || []);
      }
    } catch (error) {
      console.error("Error fetching referrals:", error);
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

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
            <AlertTriangle className="h-3 w-3 mr-1" />
            Vencida
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getReferralTypeName = (type: string) => {
    const names: Record<string, string> = {
      DNA: "DNA - Defensoría de la Niñez y Adolescencia",
      SLIM: "SLIM - Servicio Legal Integral Municipal",
      SALUD: "Salud - Servicios de Salud",
      FELCN: "FELCN - Fuerza Especial de Lucha Contra el Narcotráfico",
    };
    return names[type] || type;
  };

  const handleCreateSuccess = () => {
    fetchReferrals();
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Derivaciones</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Derivaciones</CardTitle>
              <CardDescription>
                Derivaciones a instituciones externas para este caso
              </CardDescription>
            </div>
            {canCreateReferral && (
              <Button onClick={() => setCreateModalOpen(true)} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Nueva Derivación
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {referrals.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="mb-2">No hay derivaciones para este caso</p>
              {suggestedReferrals.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm mb-2">Derivaciones sugeridas por IA:</p>
                  <div className="flex justify-center gap-2">
                    {suggestedReferrals.map((ref) => (
                      <Badge key={ref} variant="outline">
                        {ref}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {referrals.map((referral) => (
                <div
                  key={referral.id}
                  className="border rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold">
                        {getReferralTypeName(referral.referralType)}
                      </h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Enviado: {new Date(referral.sentAt).toLocaleDateString("es-BO", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </p>
                      {referral.responseDeadline && (
                        <p className="text-sm text-muted-foreground">
                          Plazo: {new Date(referral.responseDeadline).toLocaleDateString("es-BO", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </p>
                      )}
                    </div>
                    {getStatusBadge(referral.status)}
                  </div>

                  {referral.responseReceived && referral.responseDetails && (
                    <div className="bg-green-50 border border-green-200 rounded-md p-3">
                      <p className="text-sm font-medium text-green-900 mb-2">
                        Respuesta de {referral.referralType}:
                      </p>
                      <p className="text-sm text-green-800 whitespace-pre-wrap">
                        {referral.responseDetails}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {canCreateReferral && (
        <CreateReferralModal
          open={createModalOpen}
          onOpenChange={setCreateModalOpen}
          caseId={caseId}
          caseNumber={caseNumber}
          suggestedReferrals={suggestedReferrals}
          onSuccess={handleCreateSuccess}
        />
      )}
    </>
  );
}
