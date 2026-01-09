"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, Filter, Clock, CheckCircle2, AlertTriangle, FileText } from "lucide-react";

interface Referral {
  id: string;
  caseNumber: string;
  violenceType: string;
  severity: string;
  sentAt: string;
  responseDeadline: string | null;
  status: string;
  schoolName: string;
  schoolDistrict: string;
}

function ReferralsListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [filteredReferrals, setFilteredReferrals] = useState<Referral[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(searchParams.get("status") || "all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");

  const fetchReferrals = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/referrals/my-referrals");

      if (!response.ok) {
        throw new Error("Error al cargar derivaciones");
      }

      const data = await response.json();
      setReferrals(data.referrals || []);
    } catch (error) {
      console.error("Error fetching referrals:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const applyFilters = useCallback(() => {
    let filtered = [...referrals];

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (ref) =>
          ref.caseNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          ref.schoolName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          ref.schoolDistrict?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((ref) => ref.status === statusFilter);
    }

    // Filter by severity
    if (severityFilter !== "all") {
      filtered = filtered.filter((ref) => ref.severity === severityFilter);
    }

    setFilteredReferrals(filtered);
  }, [referrals, searchTerm, statusFilter, severityFilter]);

  useEffect(() => {
    fetchReferrals();
  }, [fetchReferrals]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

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

  const getStatusBadge = (status: string, deadline: string | null) => {
    const isOverdue = deadline && new Date(deadline) < new Date();

    if (status === "SENT" && isOverdue) {
      return (
        <Badge variant="destructive">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Vencida
        </Badge>
      );
    }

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
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getStatusCount = (status: string) => {
    if (status === "overdue") {
      return referrals.filter(
        (ref) => ref.status === "SENT" && ref.responseDeadline && new Date(ref.responseDeadline) < new Date()
      ).length;
    }
    return referrals.filter((ref) => ref.status === status).length;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 md:py-8 space-y-4 md:space-y-6 max-w-7xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Mis Derivaciones</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
          Gestiona todas las derivaciones recibidas
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{referrals.length}</div>
            <p className="text-xs text-muted-foreground mt-1">derivaciones</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Pendientes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-yellow-600">{getStatusCount("SENT")}</div>
            <p className="text-xs text-muted-foreground mt-1">sin responder</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Respondidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-green-600">{getStatusCount("RESPONDED")}</div>
            <p className="text-xs text-muted-foreground mt-1">completadas</p>
          </CardContent>
        </Card>
        <Card className="border-red-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Vencidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-red-600">{getStatusCount("overdue")}</div>
            <p className="text-xs text-muted-foreground mt-1">plazo excedido</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Filter className="h-4 w-4 sm:h-5 sm:w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {/* Search */}
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 text-sm"
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="SENT">Pendientes</SelectItem>
                <SelectItem value="RESPONDED">Respondidas</SelectItem>
              </SelectContent>
            </Select>

            {/* Severity Filter */}
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Gravedad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="LIGHT">Leve</SelectItem>
                <SelectItem value="MEDIUM">Medio</SelectItem>
                <SelectItem value="SEVERE">Grave</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Active Filters Info */}
          {(searchTerm || statusFilter !== "all" || severityFilter !== "all") && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs sm:text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
              <span className="flex-1">Mostrando {filteredReferrals.length} de {referrals.length} derivaciones</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                  setSeverityFilter("all");
                }}
                className="self-start sm:self-auto text-xs"
              >
                Limpiar filtros
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Referrals List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">Derivaciones</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            {filteredReferrals.length} derivación{filteredReferrals.length !== 1 ? "es" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredReferrals.length === 0 ? (
            <div className="text-center py-8 sm:py-12">
              <FileText className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-base sm:text-lg font-medium">No se encontraron derivaciones</p>
              <p className="text-xs sm:text-sm text-muted-foreground mt-2">
                {referrals.length === 0
                  ? "Aún no tienes derivaciones asignadas"
                  : "Intenta ajustar los filtros de búsqueda"}
              </p>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {filteredReferrals.map((referral) => (
                <div
                  key={referral.id}
                  className="border rounded-lg p-3 sm:p-4 hover:bg-accent/50 hover:shadow-md transition-all cursor-pointer active:scale-[0.99]"
                  onClick={() => router.push(`/external/referrals/${referral.id}`)}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                        <h3 className="font-semibold text-base sm:text-lg truncate">Caso {referral.caseNumber}</h3>
                        {getStatusBadge(referral.status, referral.responseDeadline)}
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground truncate">
                        {referral.schoolName}
                      </p>
                      {referral.schoolDistrict && (
                        <p className="text-xs text-muted-foreground">
                          {referral.schoolDistrict}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 flex-wrap mb-3">
                    <Badge variant="outline" className="text-xs">{translateViolenceType(referral.violenceType)}</Badge>
                    {getSeverityBadge(referral.severity)}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4 text-xs sm:text-sm">
                    <div className="bg-muted/30 p-2 rounded">
                      <span className="font-medium text-muted-foreground">Recibido: </span>
                      <span className="font-medium">
                        {new Date(referral.sentAt).toLocaleDateString("es-BO", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    {referral.responseDeadline && (
                      <div className={`p-2 rounded ${
                        new Date(referral.responseDeadline) < new Date()
                          ? "bg-red-50 text-red-700 font-medium"
                          : "bg-muted/30"
                      }`}>
                        <span className="font-medium text-muted-foreground">Plazo: </span>
                        <span className="font-medium">
                          {new Date(referral.responseDeadline).toLocaleDateString("es-BO", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ReferralsListPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    }>
      <ReferralsListContent />
    </Suspense>
  );
}
