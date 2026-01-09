"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, FileText, BarChart3, AlertCircle, FileSpreadsheet, Shield, ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  translateCaseStatus,
  translateCaseSeverity,
  translateViolenceType,
  translateAlertStatus,
  translateAlertSeverity,
  translateReferralType,
  VIOLENCE_TYPE_GROUPS,
} from "@/lib/translations";
import { downloadCSV } from "@/lib/export-utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";

interface School {
  id: string;
  name: string;
  code: string;
}

interface CaseStats {
  total: number;
  byStatus?: Record<string, number>;
  bySeverity?: Record<string, number>;
  byViolenceType?: Record<string, number>;
  byRiskLevel?: Record<string, number>;
}

interface AlertStats {
  total: number;
  byStatus?: Record<string, number>;
  bySeverity?: Record<string, number>;
  byType?: Record<string, number>;
}

interface ReferralStats {
  total: number;
  byStatus?: Record<string, number>;
  byType?: Record<string, number>;
  withResponse: number;
  pending: number;
}

interface ProtectionPlanStats {
  total: number;
  byStatus?: Record<string, number>;
  active: number;
  completed: number;
}

interface CaseItem {
  id: string;
  caseNumber: string;
  incidentDate: string;
  violenceType: string;
  severity: "LIGHT" | "MEDIUM" | "SEVERE" | null;
  status: string;
  school: {
    name: string;
  };
}

interface ReportData {
  caseStats?: CaseStats;
  cases?: CaseItem[];
  alertStats?: AlertStats;
  alerts?: Array<Record<string, unknown>>;
  referralStats?: ReferralStats;
  referrals?: Array<Record<string, unknown>>;
  protectionPlanStats?: ProtectionPlanStats;
  protectionPlans?: Array<Record<string, unknown>>;
}

// Grade and level options for filters
const SCHOOL_LEVEL_OPTIONS = [
  { value: "INICIAL", label: "Inicial" },
  { value: "PRIMARIA", label: "Primaria" },
  { value: "SECUNDARIA", label: "Secundaria" },
  { value: "EDUCACION_ESPECIAL", label: "Educación Especial" },
  { value: "EDUCACION_DE_ADULTOS", label: "Educación de Personas Jóvenes y Adultas" },
];

const GRADE_OPTIONS = [
  // Inicial
  { value: "PRIMERO_DE_INICIAL", label: "1ro de Inicial" },
  { value: "SEGUNDO_DE_INICIAL", label: "2do de Inicial" },
  // Primaria
  { value: "PRIMERO_DE_PRIMARIA", label: "1ro de Primaria" },
  { value: "SEGUNDO_DE_PRIMARIA", label: "2do de Primaria" },
  { value: "TERCERO_DE_PRIMARIA", label: "3ro de Primaria" },
  { value: "CUARTO_DE_PRIMARIA", label: "4to de Primaria" },
  { value: "QUINTO_DE_PRIMARIA", label: "5to de Primaria" },
  { value: "SEXTO_DE_PRIMARIA", label: "6to de Primaria" },
  // Secundaria
  { value: "PRIMERO_DE_SECUNDARIA", label: "1ro de Secundaria" },
  { value: "SEGUNDO_DE_SECUNDARIA", label: "2do de Secundaria" },
  { value: "TERCERO_DE_SECUNDARIA", label: "3ro de Secundaria" },
  { value: "CUARTO_DE_SECUNDARIA", label: "4to de Secundaria" },
  { value: "QUINTO_DE_SECUNDARIA", label: "5to de Secundaria" },
  { value: "SEXTO_DE_SECUNDARIA", label: "6to de Secundaria" },
  // Educación Especial
  { value: "EDUCACION_ESPECIAL", label: "Educación Especial" },
  // Educación de Adultos
  { value: "EDUCACION_DE_ADULTOS", label: "Educación de Personas Jóvenes y Adultas" },
];

const GENDER_OPTIONS = [
  { value: "MALE", label: "Masculino" },
  { value: "FEMALE", label: "Femenino" },
  { value: "OTHER", label: "Otro" },
  { value: "PREFER_NOT_TO_SAY", label: "Prefiero no decir" },
];

// Get all violence types from groups for filter dropdown (remove duplicates)
const ALL_VIOLENCE_TYPES = Array.from(
  new Map(
    VIOLENCE_TYPE_GROUPS.flatMap(group => 
      group.types.map(type => [type, {
        value: type,
        label: translateViolenceType(type),
      }])
    )
  ).values()
).sort((a, b) => a.label.localeCompare(b.label));

// Dynamic import to avoid SSR issues with @react-pdf/renderer
const generatePDF = async (
  reportData: ReportData,
  dateRange: { startDate: string | null; endDate: string | null },
  userRole: string
) => {
  const { pdf } = await import("@react-pdf/renderer");
  const { ReportPDF } = await import("@/components/reports/ReportPDF");
  const React = await import("react");

  // The pdf() function expects a Document element
  const doc = React.createElement(ReportPDF as never, {
    reportData,
    dateRange,
    userRole,
  });

  return pdf(doc as never).toBlob();
};

export default function ReportsPage() {
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [userRole, setUserRole] = useState<string>("");
  const [schools, setSchools] = useState<School[]>([]);

  // Filters
  const [reportType, setReportType] = useState("general");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedSchool, setSelectedSchool] = useState("all");
  
  // Advanced filters
  const [violenceType, setViolenceType] = useState<string>("all");
  const [victimGender, setVictimGender] = useState<string>("all");
  const [victimAgeMin, setVictimAgeMin] = useState("");
  const [victimAgeMax, setVictimAgeMax] = useState("");
  const [victimGrade, setVictimGrade] = useState<string>("all");
  const [victimLevel, setVictimLevel] = useState<string>("all");
  const [aggressorAgeMin, setAggressorAgeMin] = useState("");
  const [aggressorAgeMax, setAggressorAgeMax] = useState("");
  const [aggressorGrade, setAggressorGrade] = useState<string>("all");
  const [aggressorLevel, setAggressorLevel] = useState<string>("all");
  const [aggressorGender, setAggressorGender] = useState<string>("all");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams({
        type: reportType,
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...(selectedSchool && selectedSchool !== "all" && { schoolId: selectedSchool }),
        ...(violenceType && violenceType !== "all" && { violenceType }),
        ...(victimGender && victimGender !== "all" && { victimGender }),
        ...(victimAgeMin && { victimAgeMin }),
        ...(victimAgeMax && { victimAgeMax }),
        ...(victimGrade && victimGrade !== "all" && { victimGrade }),
        ...(victimLevel && victimLevel !== "all" && { victimLevel }),
        ...(aggressorAgeMin && { aggressorAgeMin }),
        ...(aggressorAgeMax && { aggressorAgeMax }),
        ...(aggressorGrade && aggressorGrade !== "all" && { aggressorGrade }),
        ...(aggressorLevel && aggressorLevel !== "all" && { aggressorLevel }),
        ...(aggressorGender && aggressorGender !== "all" && { aggressorGender }),
      });

      const response = await fetch(`/api/reports?${params}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("API Error:", errorData);
        throw new Error(errorData.error || "Error al cargar el reporte");
      }

      const data = await response.json();
      setReportData(data.data);
      setUserRole(data.userRole);
      setSchools(data.schools || []);

      toast({
        title: "Reporte generado",
        description: "Los datos del reporte se han cargado correctamente",
      });
    } catch (error) {
      console.error("Error fetching report:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al cargar el reporte",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [reportType, startDate, endDate, selectedSchool, violenceType, victimGender, victimAgeMin, victimAgeMax, victimGrade, victimLevel, aggressorAgeMin, aggressorAgeMax, aggressorGrade, aggressorLevel, aggressorGender]);

  const exportToPDF = async () => {
    if (!reportData) {
      toast({
        title: "Error",
        description: "No hay datos para exportar. Por favor genera un reporte primero.",
        variant: "destructive",
      });
      return;
    }

    try {
      setExporting(true);

      // Generate PDF blob using dynamic import
      const blob = await generatePDF(
        reportData,
        {
          startDate: startDate || null,
          endDate: endDate || null,
        },
        userRole
      );

      // Create download link
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `reporte-cemse-${new Date().toISOString().split("T")[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "PDF Exportado",
        description: "El reporte se ha descargado correctamente",
      });
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast({
        title: "Error",
        description: "Error al exportar el PDF",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const exportToCSV = () => {
    if (!reportData) {
      toast({
        title: "Error",
        description: "No hay datos para exportar. Por favor genera un reporte primero.",
        variant: "destructive",
      });
      return;
    }

    try {
      setExporting(true);
      const exportData: Array<Record<string, unknown>> = [];
      const dateStr = new Date().toISOString().split("T")[0];

      // Export cases if available
      if (reportData.cases && Array.isArray(reportData.cases)) {
        const casesData = reportData.cases.map((c: CaseItem) => ({
          "Número de Caso": c.caseNumber,
          "Fecha de Incidente": c.incidentDate,
          "Tipo de Violencia": translateViolenceType(c.violenceType),
          "Gravedad": c.severity ? translateCaseSeverity(c.severity as never) : "N/A",
          "Estado": translateCaseStatus(c.status as never),
          "Escuela": c.school?.name || "N/A",
        }));
        exportData.push(...casesData);
      }

      // Export summary statistics
      const summaryRows: Array<Record<string, unknown>> = [];
      
      if (reportData.caseStats) {
        summaryRows.push({ "Métrica": "=== ESTADÍSTICAS DE CASOS ===", "Valor": "" });
        summaryRows.push({ "Métrica": "Total de Casos", "Valor": reportData.caseStats.total });
        
        if (reportData.caseStats.byStatus) {
          Object.entries(reportData.caseStats.byStatus).forEach(([status, count]) => {
            summaryRows.push({
              "Métrica": `Por Estado - ${translateCaseStatus(status as never)}`,
              "Valor": count,
            });
          });
        }

        if (reportData.caseStats.bySeverity) {
          Object.entries(reportData.caseStats.bySeverity).forEach(([severity, count]) => {
            summaryRows.push({
              "Métrica": `Por Gravedad - ${translateCaseSeverity(severity as never)}`,
              "Valor": count,
            });
          });
        }

        if (reportData.caseStats.byViolenceType) {
          Object.entries(reportData.caseStats.byViolenceType).forEach(([type, count]) => {
            summaryRows.push({
              "Métrica": `Por Tipo de Violencia - ${translateViolenceType(type as never)}`,
              "Valor": count,
            });
          });
        }
      }

      if (reportData.alertStats) {
        summaryRows.push({ "Métrica": "=== ESTADÍSTICAS DE ALERTAS ===", "Valor": "" });
        summaryRows.push({ "Métrica": "Total de Alertas", "Valor": reportData.alertStats.total });
        
        if (reportData.alertStats.byStatus) {
          Object.entries(reportData.alertStats.byStatus).forEach(([status, count]) => {
            summaryRows.push({
              "Métrica": `Por Estado - ${translateAlertStatus(status)}`,
              "Valor": count,
            });
          });
        }
      }

      if (reportData.referralStats) {
        summaryRows.push({ "Métrica": "=== ESTADÍSTICAS DE DERIVACIONES ===", "Valor": "" });
        summaryRows.push({ "Métrica": "Total de Derivaciones", "Valor": reportData.referralStats.total });
        summaryRows.push({ "Métrica": "Con Respuesta", "Valor": reportData.referralStats.withResponse });
        summaryRows.push({ "Métrica": "Pendientes", "Valor": reportData.referralStats.pending });
      }

      // Combine all data
      const allData = [...summaryRows, ...exportData];
      downloadCSV(allData, `reporte-cemse-${dateStr}`);

      toast({
        title: "CSV Exportado",
        description: "El reporte se ha descargado correctamente en formato CSV",
      });
    } catch (error) {
      console.error("Error exporting CSV:", error);
      toast({
        title: "Error",
        description: "Error al exportar el CSV",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  // Load initial report and auto-refresh when filters change
  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return (
    <div className="w-full max-w-full px-4 md:px-6 lg:px-8 py-4 lg:py-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reportes y Estadísticas</h1>
          <p className="text-muted-foreground mt-1">
            Genera reportes personalizados y exporta a PDF
          </p>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <CardHeader>
          <CardTitle>Filtros de Reporte</CardTitle>
          <CardDescription>
            Personaliza el reporte seleccionando el tipo y rango de fechas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Report Type */}
            <div className="space-y-2">
              <Label htmlFor="reportType">Tipo de Reporte</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger id="reportType">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General (Todos)</SelectItem>
                  <SelectItem value="cases">Solo Casos</SelectItem>
                  <SelectItem value="alerts">Solo Alertas</SelectItem>
                  <SelectItem value="referrals">Solo Derivaciones</SelectItem>
                  <SelectItem value="protectionPlans">Solo Planes de Protección</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Start Date */}
            <div className="space-y-2">
              <Label htmlFor="startDate">Fecha Inicio</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            {/* End Date */}
            <div className="space-y-2">
              <Label htmlFor="endDate">Fecha Fin</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {/* School Filter (if applicable) */}
            {schools.length > 0 && (
              <div className="space-y-2">
                <Label htmlFor="school">Escuela</Label>
                <Select value={selectedSchool} onValueChange={setSelectedSchool}>
                  <SelectTrigger id="school">
                    <SelectValue placeholder="Todas las escuelas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las escuelas</SelectItem>
                    {schools.map((school) => (
                      <SelectItem key={school.id} value={school.id}>
                        {school.name} ({school.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Violence Type Filter - Always visible when cases are included */}
            {(reportType === "general" || reportType === "cases") && (
              <div className="space-y-2">
                <Label htmlFor="violenceType">Tipo de Violencia</Label>
                <Select value={violenceType} onValueChange={setViolenceType}>
                  <SelectTrigger id="violenceType">
                    <SelectValue placeholder="Todos los tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    {ALL_VIOLENCE_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Advanced Filters - Collapsible */}
          {(reportType === "general" || reportType === "cases") && (
            <div className="space-y-4 pt-4 border-t">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className="w-full justify-between"
              >
                <span className="font-medium">Filtros Avanzados (Víctima y Agresor)</span>
                {showAdvancedFilters ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>

              {showAdvancedFilters && (
                <div className="space-y-4 pt-2">
                  {/* Victim Filters */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-sm">Filtros de Víctima</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Género</Label>
                        <Select value={victimGender} onValueChange={setVictimGender}>
                          <SelectTrigger>
                            <SelectValue placeholder="Todos" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            {GENDER_OPTIONS.map((gender) => (
                              <SelectItem key={gender.value} value={gender.value}>
                                {gender.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Edad Mínima</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={victimAgeMin}
                          onChange={(e) => setVictimAgeMin(e.target.value)}
                          placeholder="Ej: 10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Edad Máxima</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={victimAgeMax}
                          onChange={(e) => setVictimAgeMax(e.target.value)}
                          placeholder="Ej: 18"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Nivel Educativo</Label>
                        <Select value={victimLevel} onValueChange={setVictimLevel}>
                          <SelectTrigger>
                            <SelectValue placeholder="Todos" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            {SCHOOL_LEVEL_OPTIONS.map((level) => (
                              <SelectItem key={level.value} value={level.value}>
                                {level.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Grado/Curso</Label>
                        <Select value={victimGrade} onValueChange={setVictimGrade}>
                          <SelectTrigger>
                            <SelectValue placeholder="Todos" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            {GRADE_OPTIONS.map((grade) => (
                              <SelectItem key={grade.value} value={grade.value}>
                                {grade.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Aggressor Filters */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-sm">Filtros de Agresor</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Género</Label>
                        <Select value={aggressorGender} onValueChange={setAggressorGender}>
                          <SelectTrigger>
                            <SelectValue placeholder="Todos" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            {GENDER_OPTIONS.map((gender) => (
                              <SelectItem key={gender.value} value={gender.value}>
                                {gender.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Edad Mínima</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={aggressorAgeMin}
                          onChange={(e) => setAggressorAgeMin(e.target.value)}
                          placeholder="Ej: 10"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Edad Máxima</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={aggressorAgeMax}
                          onChange={(e) => setAggressorAgeMax(e.target.value)}
                          placeholder="Ej: 18"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Nivel Educativo</Label>
                        <Select value={aggressorLevel} onValueChange={setAggressorLevel}>
                          <SelectTrigger>
                            <SelectValue placeholder="Todos" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            {SCHOOL_LEVEL_OPTIONS.map((level) => (
                              <SelectItem key={level.value} value={level.value}>
                                {level.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Grado/Curso</Label>
                        <Select value={aggressorGrade} onValueChange={setAggressorGrade}>
                          <SelectTrigger>
                            <SelectValue placeholder="Todos" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos</SelectItem>
                            {GRADE_OPTIONS.map((grade) => (
                              <SelectItem key={grade.value} value={grade.value}>
                                {grade.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button onClick={fetchReport} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generando...
                </>
              ) : (
                <>
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Generar Reporte
                </>
              )}
            </Button>

            <Button
              onClick={exportToPDF}
              disabled={!reportData || exporting}
              variant="outline"
            >
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exportando...
                </>
              ) : (
                <>
                  <FileText className="mr-2 h-4 w-4" />
                  Exportar a PDF
                </>
              )}
            </Button>

            <Button
              onClick={exportToCSV}
              disabled={!reportData || exporting}
              variant="outline"
            >
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Exportando...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Exportar a CSV
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Display */}
      {reportData && (
        <>
          {/* Case Statistics */}
          {reportData.caseStats && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Estadísticas de Casos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  <div className="bg-muted rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">{reportData.caseStats.total}</p>
                  </div>

                  {Object.entries(reportData.caseStats.byStatus || {}).map(
                    ([status, count]) => (
                      <div key={status} className="bg-muted rounded-lg p-4">
                        <p className="text-sm text-muted-foreground">{translateCaseStatus(status as never)}</p>
                        <p className="text-2xl font-bold">{count as number}</p>
                      </div>
                    )
                  )}
                </div>

                {/* Severity Breakdown */}
                {reportData.caseStats.bySeverity &&
                  Object.keys(reportData.caseStats.bySeverity).length > 0 && (
                    <div className="mt-6">
                      <h3 className="font-semibold mb-3">Por Gravedad:</h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {Object.entries(reportData.caseStats.bySeverity).map(
                          ([severity, count]) => (
                            <div
                              key={severity}
                              className={`rounded-lg p-4 ${
                                severity === "SEVERE"
                                  ? "bg-red-100 dark:bg-red-950"
                                  : severity === "MEDIUM"
                                  ? "bg-yellow-100 dark:bg-yellow-950"
                                  : "bg-green-100 dark:bg-green-950"
                              }`}
                            >
                              <p className="text-sm font-medium">{translateCaseSeverity(severity as never)}</p>
                              <p className="text-xl font-bold">{count}</p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                {/* Violence Type Breakdown */}
                {reportData.caseStats.byViolenceType &&
                  Object.keys(reportData.caseStats.byViolenceType).length > 0 && (
                    <div className="mt-6">
                      <h3 className="font-semibold mb-3">Por Tipo de Violencia:</h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {Object.entries(reportData.caseStats.byViolenceType).map(
                          ([type, count]) => (
                            <div
                              key={type}
                              className="bg-blue-100 dark:bg-blue-950 rounded-lg p-4"
                            >
                              <p className="text-sm font-medium">{translateViolenceType(type as never)}</p>
                              <p className="text-xl font-bold">{count}</p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          )}

          {/* Cases List Table */}
          {reportData.cases && Array.isArray(reportData.cases) && reportData.cases.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Lista de Casos ({reportData.cases.length})
                </CardTitle>
                <CardDescription>
                  Detalle de todos los casos incluidos en este reporte
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Número de Caso</TableHead>
                        <TableHead>Fecha de Incidente</TableHead>
                        <TableHead>Escuela</TableHead>
                        <TableHead>Tipo de Violencia</TableHead>
                        <TableHead>Gravedad</TableHead>
                        <TableHead>Estado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reportData.cases.slice(0, 50).map((c: CaseItem) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-medium">
                            <Link
                              href={`/cases/${c.id}`}
                              className="text-primary hover:underline"
                            >
                              {c.caseNumber}
                            </Link>
                          </TableCell>
                          <TableCell>
                            {new Date(c.incidentDate).toLocaleDateString("es-BO", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </TableCell>
                          <TableCell>{c.school?.name || "N/A"}</TableCell>
                          <TableCell>{translateViolenceType(c.violenceType)}</TableCell>
                          <TableCell>
                            {c.severity ? (
                              <span
                                className={`px-2 py-1 rounded text-xs font-medium ${
                                  c.severity === "SEVERE"
                                    ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                    : c.severity === "MEDIUM"
                                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300"
                                    : "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                                }`}
                              >
                                {translateCaseSeverity(c.severity as never)}
                              </span>
                            ) : (
                              "N/A"
                            )}
                          </TableCell>
                          <TableCell>{translateCaseStatus(c.status as never)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {reportData.cases.length > 50 && (
                  <p className="text-sm text-muted-foreground mt-4 text-center">
                    Mostrando 50 de {reportData.cases.length} casos. Exporta el CSV para ver todos los casos.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Alert Statistics */}
          {reportData.alertStats && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Estadísticas de Alertas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  <div className="bg-muted rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">{reportData.alertStats.total}</p>
                  </div>

                  {Object.entries(reportData.alertStats.byStatus || {}).map(
                    ([status, count]) => (
                      <div key={status} className="bg-muted rounded-lg p-4">
                        <p className="text-sm text-muted-foreground">{translateAlertStatus(status)}</p>
                        <p className="text-2xl font-bold">{count}</p>
                      </div>
                    )
                  )}
                </div>

                {/* Severity Breakdown */}
                {reportData.alertStats.bySeverity &&
                  Object.keys(reportData.alertStats.bySeverity).length > 0 && (
                    <div className="mt-6">
                      <h3 className="font-semibold mb-3">Por Gravedad:</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Object.entries(reportData.alertStats.bySeverity).map(
                          ([severity, count]) => (
                            <div
                              key={severity}
                              className={`rounded-lg p-4 ${
                                severity === "CRITICAL"
                                  ? "bg-red-100 dark:bg-red-950"
                                  : severity === "HIGH"
                                  ? "bg-orange-100 dark:bg-orange-950"
                                  : severity === "MEDIUM"
                                  ? "bg-yellow-100 dark:bg-yellow-950"
                                  : "bg-green-100 dark:bg-green-950"
                              }`}
                            >
                              <p className="text-sm font-medium">{translateAlertSeverity(severity as never)}</p>
                              <p className="text-xl font-bold">{count}</p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          )}

          {/* Referral Statistics */}
          {reportData.referralStats && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5" />
                  Estadísticas de Derivaciones
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-muted rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">
                      {reportData.referralStats.total}
                    </p>
                  </div>

                  <div className="bg-green-100 dark:bg-green-950 rounded-lg p-4">
                    <p className="text-sm font-medium">Con Respuesta</p>
                    <p className="text-2xl font-bold">
                      {reportData.referralStats.withResponse}
                    </p>
                  </div>

                  <div className="bg-yellow-100 dark:bg-yellow-950 rounded-lg p-4">
                    <p className="text-sm font-medium">Pendientes</p>
                    <p className="text-2xl font-bold">
                      {reportData.referralStats.pending}
                    </p>
                  </div>
                </div>

                {/* By Type */}
                {reportData.referralStats.byType &&
                  Object.keys(reportData.referralStats.byType).length > 0 && (
                    <div className="mt-6">
                      <h3 className="font-semibold mb-3">Por Institución:</h3>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {Object.entries(reportData.referralStats.byType).map(
                          ([type, count]) => (
                            <div
                              key={type}
                              className="bg-purple-100 dark:bg-purple-950 rounded-lg p-4"
                            >
                              <p className="text-sm font-medium">{translateReferralType(type as never)}</p>
                              <p className="text-xl font-bold">{count}</p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          )}

          {/* Protection Plan Statistics */}
          {reportData.protectionPlanStats && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Estadísticas de Planes de Protección
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-muted rounded-lg p-4">
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">
                      {reportData.protectionPlanStats.total}
                    </p>
                  </div>

                  <div className="bg-green-100 dark:bg-green-950 rounded-lg p-4">
                    <p className="text-sm font-medium">Activos</p>
                    <p className="text-2xl font-bold">
                      {reportData.protectionPlanStats.active}
                    </p>
                  </div>

                  <div className="bg-blue-100 dark:bg-blue-950 rounded-lg p-4">
                    <p className="text-sm font-medium">Completados</p>
                    <p className="text-2xl font-bold">
                      {reportData.protectionPlanStats.completed}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Empty State */}
      {!reportData && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium">No hay datos para mostrar</p>
            <p className="text-sm text-muted-foreground mt-2">
              Genera un reporte seleccionando los filtros y haciendo clic en &quot;Generar Reporte&quot;
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
