"use client";

import { useState, useEffect, use, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Role, SchoolType, CaseStatus, ViolenceType, CasePriority } from "@prisma/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SchoolModal } from "@/components/schools/SchoolModal";
import { UserModal } from "@/components/users/UserModal";
import {
  translateSchoolType,
  getSchoolTypeBadgeColor,
  translateRole,
  getRoleBadgeColor,
  translateViolenceType,
  translateCaseStatus,
  translateCasePriority,
  VIOLENCE_TYPE_GROUPS,
} from "@/lib/translations";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronDown, ChevronUp } from "lucide-react";
import { CaseMetricsCharts } from "@/components/metrics/CaseMetricsCharts";
import { toast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Pencil,
  Plus,
  Loader2,
  Mail,
  Phone,
  MapPin,
  Building2,
  Edit,
  Trash2,
  FileText,
  AlertCircle,
  TrendingUp,
  CheckCircle2,
  Clock,
  BarChart3,
  FileSpreadsheet,
} from "lucide-react";
import { downloadMetricsCSV } from "@/lib/export-utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface School {
  id: string;
  name: string;
  code: string;
  type: SchoolType;
  province: string | null;
  municipality: string | null;
  district: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  isDeleted: boolean;
  deletedAt: Date | null;
  deletedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  users: User[];
  _count: {
    users: number;
  };
}

// Type alias compatible with UserModal's UserData interface
type UserData = {
  id: string;
  email: string;
  name: string;
  phone?: string;
  department?: string;
  role: Role;
  schoolId?: string | null;
  forcePasswordChange?: boolean;
};

interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  pfpUrl: string | null;
  phone: string | null;
  department?: string;
  schoolId?: string | null;
  forcePasswordChange?: boolean;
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

export default function SchoolDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Unwrap params Promise immediately to avoid React DevTools serialization issues
  const resolvedParams = use(params);
  const { profile } = useAuth();
  const router = useRouter();
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserData | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [metrics, setMetrics] = useState<{
    totalCases?: number;
    openCases?: number;
    inProgressCases?: number;
    resolvedCases?: number;
    recentCases?: number;
    casesByStatus?: Array<{ status: string; count: number }>;
    casesByViolenceType?: Array<{ type: string; count: number }>;
    casesByPriority?: Array<{ priority: string; count: number }>;
    casesOverTime?: Array<{ date: string; count: number }>;
  } | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [metricsFilters, setMetricsFilters] = useState({
    violenceType: "all",
    status: "all",
    priority: "all",
    startDate: "",
    endDate: "",
    victimGender: "all",
    victimAgeMin: "",
    victimAgeMax: "",
    victimGrade: "all",
    victimLevel: "all",
    aggressorAgeMin: "",
    aggressorAgeMax: "",
    aggressorGrade: "all",
    aggressorLevel: "all",
    aggressorGender: "all",
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const canManage =
    profile?.role === "ADMIN" ||
    profile?.role === "SUPER_ADMIN" ||
    (profile?.role === "DIRECTOR" && profile?.schoolId === resolvedParams.id);

  const canEdit = profile?.role === "ADMIN" || profile?.role === "SUPER_ADMIN";

  const fetchSchool = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/schools/${resolvedParams.id}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al cargar el colegio");
      }

      setSchool(data);
    } catch (error) {
      toast({
        title: error instanceof Error ? error.message : "Error al cargar el colegio",
        variant: "destructive",
      });
      router.push("/schools");
    } finally {
      setLoading(false);
    }
  }, [resolvedParams.id, router]);

  const fetchMetrics = useCallback(async () => {
    try {
      setLoadingMetrics(true);
      const params = new URLSearchParams();
      if (metricsFilters.violenceType && metricsFilters.violenceType !== "all") {
        params.append("violenceType", metricsFilters.violenceType);
      }
      if (metricsFilters.status && metricsFilters.status !== "all") {
        params.append("status", metricsFilters.status);
      }
      if (metricsFilters.priority && metricsFilters.priority !== "all") {
        params.append("priority", metricsFilters.priority);
      }
      if (metricsFilters.startDate) params.append("startDate", metricsFilters.startDate);
      if (metricsFilters.endDate) params.append("endDate", metricsFilters.endDate);
      if (metricsFilters.victimGender && metricsFilters.victimGender !== "all") {
        params.append("victimGender", metricsFilters.victimGender);
      }
      if (metricsFilters.victimAgeMin) params.append("victimAgeMin", metricsFilters.victimAgeMin);
      if (metricsFilters.victimAgeMax) params.append("victimAgeMax", metricsFilters.victimAgeMax);
      if (metricsFilters.victimGrade && metricsFilters.victimGrade !== "all") {
        params.append("victimGrade", metricsFilters.victimGrade);
      }
      if (metricsFilters.victimLevel && metricsFilters.victimLevel !== "all") {
        params.append("victimLevel", metricsFilters.victimLevel);
      }
      if (metricsFilters.aggressorAgeMin) params.append("aggressorAgeMin", metricsFilters.aggressorAgeMin);
      if (metricsFilters.aggressorAgeMax) params.append("aggressorAgeMax", metricsFilters.aggressorAgeMax);
      if (metricsFilters.aggressorGrade && metricsFilters.aggressorGrade !== "all") {
        params.append("aggressorGrade", metricsFilters.aggressorGrade);
      }
      if (metricsFilters.aggressorLevel && metricsFilters.aggressorLevel !== "all") {
        params.append("aggressorLevel", metricsFilters.aggressorLevel);
      }
      if (metricsFilters.aggressorGender && metricsFilters.aggressorGender !== "all") {
        params.append("aggressorGender", metricsFilters.aggressorGender);
      }

      const response = await fetch(`/api/schools/${resolvedParams.id}/metrics?${params}`);
      const data = await response.json();

      if (response.ok) {
        setMetrics(data);
      }
    } catch (error) {
      console.error("Error fetching metrics:", error);
    } finally {
      setLoadingMetrics(false);
    }
  }, [resolvedParams.id, metricsFilters]);

  useEffect(() => {
    fetchSchool();
  }, [fetchSchool]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  const handleCreateUser = () => {
    setEditingUser(null);
    setUserModalOpen(true);
  };

  const handleEditUser = (user: User) => {
    // Convert User to UserData format for the modal
    const userData: UserData = {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone || undefined,
      department: user.department,
      role: user.role,
      schoolId: user.schoolId,
      forcePasswordChange: user.forcePasswordChange,
    };
    setEditingUser(userData);
    setUserModalOpen(true);
  };

  const handleDeleteUser = (user: User) => {
    setDeletingUser(user);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deletingUser) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/users/${deletingUser.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Usuario eliminado exitosamente",
        });
        fetchSchool();
      } else {
        toast({
          title: data.error || "Error al eliminar el usuario",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error al eliminar el usuario",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
      setDeleteDialogOpen(false);
      setDeletingUser(null);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const exportMetricsToCSV = useCallback(() => {
    if (!metrics) {
      toast({
        title: "Error",
        description: "No hay métricas para exportar. Por favor genera las métricas primero.",
        variant: "destructive",
      });
      return;
    }

    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `metricas-colegio-${school?.name || resolvedParams.id}-${dateStr}`;
    downloadMetricsCSV(metrics, filename);

    toast({
      title: "CSV Exportado",
      description: "Las métricas se han descargado correctamente en formato CSV",
    });
  }, [metrics, school?.name, resolvedParams.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!school) {
    return null;
  }

  return (
    <div className="w-full max-w-full px-4 md:px-6 lg:px-8 py-4 lg:py-6 space-y-4">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/schools")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight">{school.name}</h2>
            <Badge className={getSchoolTypeBadgeColor(school.type)}>
              {translateSchoolType(school.type)}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Código: <code className="text-sm bg-muted px-2 py-1 rounded">{school.code}</code>
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => setEditModalOpen(true)} className="gap-2">
            <Pencil className="h-4 w-4" />
            <span className="hidden sm:inline">Editar Colegio</span>
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Información del Colegio</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {school.province && (
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Provincia</p>
                  <p className="text-sm text-muted-foreground">{school.province}</p>
                </div>
              </div>
            )}

            {school.municipality && (
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Municipio</p>
                  <p className="text-sm text-muted-foreground">{school.municipality}</p>
                </div>
              </div>
            )}

            {school.district && (
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Distrito/Zona</p>
                  <p className="text-sm text-muted-foreground">{school.district}</p>
                </div>
              </div>
            )}

            {school.address && (
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Dirección</p>
                  <p className="text-sm text-muted-foreground">{school.address}</p>
                </div>
              </div>
            )}

            {school.phone && (
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Teléfono</p>
                  <p className="text-sm text-muted-foreground">{school.phone}</p>
                </div>
              </div>
            )}

            {school.email && (
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm font-medium">Correo Electrónico</p>
                  <p className="text-sm text-muted-foreground">{school.email}</p>
                </div>
              </div>
            )}

            {!school.province && !school.municipality && !school.district && !school.address && !school.phone && !school.email && (
              <p className="text-sm text-muted-foreground">
                No hay información de contacto disponible
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estadísticas de Usuarios</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-2xl font-bold">{school._count.users}</p>
              <p className="text-sm text-muted-foreground">Usuarios totales</p>
            </div>
            <div>
              <p className="text-2xl font-bold">
                {school.users.filter((u) => u.role === "DIRECTOR").length}
              </p>
              <p className="text-sm text-muted-foreground">Directores</p>
            </div>
            <div>
              <p className="text-2xl font-bold">
                {school.users.filter((u) => u.role === "PROFESOR").length}
              </p>
              <p className="text-sm text-muted-foreground">Profesores</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Case Metrics */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Métricas de Reportes
              </CardTitle>
              <CardDescription>
                Estadísticas de casos reportados en este colegio
              </CardDescription>
            </div>
            {metrics && (
              <Button
                onClick={exportMetricsToCSV}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Exportar CSV
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 p-4 bg-muted rounded-lg">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Tipo de Violencia</Label>
              <Select
                value={metricsFilters.violenceType || "all"}
                onValueChange={(value) =>
                  setMetricsFilters({ ...metricsFilters, violenceType: value })
                }
              >
                <SelectTrigger>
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
            <div className="space-y-2">
              <Label className="text-sm font-medium">Estado</Label>
              <Select
                value={metricsFilters.status || "all"}
                onValueChange={(value) =>
                  setMetricsFilters({ ...metricsFilters, status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos los estados" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="OPEN">Abierto</SelectItem>
                  <SelectItem value="IN_PROGRESS">En Progreso</SelectItem>
                  <SelectItem value="UNDER_REVIEW">En Revisión</SelectItem>
                  <SelectItem value="RESOLVED">Resuelto</SelectItem>
                  <SelectItem value="CLOSED">Cerrado</SelectItem>
                  <SelectItem value="ARCHIVED">Archivado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Prioridad</Label>
              <Select
                value={metricsFilters.priority || "all"}
                onValueChange={(value) =>
                  setMetricsFilters({ ...metricsFilters, priority: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todas las prioridades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las prioridades</SelectItem>
                  <SelectItem value="LOW">Baja</SelectItem>
                  <SelectItem value="MEDIUM">Media</SelectItem>
                  <SelectItem value="HIGH">Alta</SelectItem>
                  <SelectItem value="URGENT">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Fecha Inicio</Label>
              <Input
                type="date"
                value={metricsFilters.startDate}
                onChange={(e) =>
                  setMetricsFilters({ ...metricsFilters, startDate: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Fecha Fin</Label>
              <Input
                type="date"
                value={metricsFilters.endDate}
                onChange={(e) =>
                  setMetricsFilters({ ...metricsFilters, endDate: e.target.value })
                }
              />
            </div>
          </div>

          {/* Advanced Filters - Collapsible */}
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
                      <Select
                        value={metricsFilters.victimGender || "all"}
                        onValueChange={(value) =>
                          setMetricsFilters({ ...metricsFilters, victimGender: value })
                        }
                      >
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
                        value={metricsFilters.victimAgeMin}
                        onChange={(e) =>
                          setMetricsFilters({ ...metricsFilters, victimAgeMin: e.target.value })
                        }
                        placeholder="Ej: 10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Edad Máxima</Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={metricsFilters.victimAgeMax}
                        onChange={(e) =>
                          setMetricsFilters({ ...metricsFilters, victimAgeMax: e.target.value })
                        }
                        placeholder="Ej: 18"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Nivel Educativo</Label>
                      <Select
                        value={metricsFilters.victimLevel || "all"}
                        onValueChange={(value) =>
                          setMetricsFilters({ ...metricsFilters, victimLevel: value })
                        }
                      >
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
                      <Select
                        value={metricsFilters.victimGrade || "all"}
                        onValueChange={(value) =>
                          setMetricsFilters({ ...metricsFilters, victimGrade: value })
                        }
                      >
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
                      <Select
                        value={metricsFilters.aggressorGender || "all"}
                        onValueChange={(value) =>
                          setMetricsFilters({ ...metricsFilters, aggressorGender: value })
                        }
                      >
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
                        value={metricsFilters.aggressorAgeMin}
                        onChange={(e) =>
                          setMetricsFilters({ ...metricsFilters, aggressorAgeMin: e.target.value })
                        }
                        placeholder="Ej: 10"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Edad Máxima</Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={metricsFilters.aggressorAgeMax}
                        onChange={(e) =>
                          setMetricsFilters({ ...metricsFilters, aggressorAgeMax: e.target.value })
                        }
                        placeholder="Ej: 18"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Nivel Educativo</Label>
                      <Select
                        value={metricsFilters.aggressorLevel || "all"}
                        onValueChange={(value) =>
                          setMetricsFilters({ ...metricsFilters, aggressorLevel: value })
                        }
                      >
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
                      <Select
                        value={metricsFilters.aggressorGrade || "all"}
                        onValueChange={(value) =>
                          setMetricsFilters({ ...metricsFilters, aggressorGrade: value })
                        }
                      >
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

          {loadingMetrics ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : metrics ? (
            <div className="space-y-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    Total
                  </div>
                  <p className="text-2xl font-bold">{metrics.totalCases}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <AlertCircle className="h-4 w-4 text-red-500" />
                    Abiertos
                  </div>
                  <p className="text-2xl font-bold text-red-600">{metrics.openCases}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4 text-yellow-500" />
                    En Progreso
                  </div>
                  <p className="text-2xl font-bold text-yellow-600">{metrics.inProgressCases}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Resueltos
                  </div>
                  <p className="text-2xl font-bold text-green-600">{metrics.resolvedCases}</p>
                </div>
              </div>

              {/* By Status */}
              {metrics.casesByStatus && metrics.casesByStatus.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-3">Por Estado</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {metrics.casesByStatus.map((item: { status: string; count: number }) => (
                      <div key={item.status} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <span className="text-sm">{translateCaseStatus(item.status as CaseStatus)}</span>
                        <span className="text-sm font-bold">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* By Violence Type */}
              {metrics.casesByViolenceType && metrics.casesByViolenceType.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-3">Por Tipo de Violencia</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {metrics.casesByViolenceType.map((item: { type: string; count: number }) => (
                      <div key={item.type} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <span className="text-sm">{translateViolenceType(item.type as ViolenceType)}</span>
                        <span className="text-sm font-bold">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* By Priority */}
              {metrics.casesByPriority && metrics.casesByPriority.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-3">Por Prioridad</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {metrics.casesByPriority.map((item: { priority: string; count: number }) => (
                      <div key={item.priority} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <span className="text-sm">{translateCasePriority(item.priority as CasePriority)}</span>
                        <span className="text-sm font-bold">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Cases */}
              {metrics.recentCases !== undefined && (
                <div className="pt-4 border-t">
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-blue-500" />
                    <span className="text-muted-foreground">Reportes en los últimos 30 días:</span>
                    <span className="font-bold">{metrics.recentCases}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center p-4">
              No se pudieron cargar las métricas
            </p>
          )}
        </CardContent>
      </Card>

      {/* Charts Section */}
      {metrics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Gráficas de Reportes
            </CardTitle>
            <CardDescription>
              Visualización gráfica de las métricas de reportes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CaseMetricsCharts
              casesByStatus={metrics.casesByStatus}
              casesByViolenceType={metrics.casesByViolenceType}
              casesByPriority={metrics.casesByPriority}
              casesOverTime={metrics.casesOverTime}
            />
          </CardContent>
        </Card>
      )}

      {!loadingMetrics && !metrics && (
        <Card>
          <CardContent className="p-8">
            <p className="text-sm text-muted-foreground text-center">
              No se pudieron cargar las métricas
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Usuarios del Colegio</CardTitle>
              <CardDescription>
                Gestiona los usuarios asignados a este colegio
              </CardDescription>
            </div>
            {canManage && (
              <Button onClick={handleCreateUser} className="gap-2">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Agregar Usuario</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {school.users.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No hay usuarios asignados a este colegio
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Estado</TableHead>
                    {canManage && <TableHead className="text-right">Acciones</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {school.users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarImage src={user.pfpUrl || undefined} />
                            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{user.name}</p>
                            {user.department && (
                              <p className="text-sm text-muted-foreground">
                                {user.department}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge className={getRoleBadgeColor(user.role)}>
                          {translateRole(user.role)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {user.forcePasswordChange ? (
                          <Badge variant="destructive">Cambio requerido</Badge>
                        ) : (
                          <Badge variant="secondary">Activo</Badge>
                        )}
                      </TableCell>
                      {canManage && (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditUser(user)}
                              title="Editar"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteUser(user)}
                              title="Eliminar"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <SchoolModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        school={school}
        onSuccess={fetchSchool}
      />

      <UserModal
        open={userModalOpen}
        onOpenChange={setUserModalOpen}
        user={editingUser}
        preselectedSchoolId={resolvedParams.id}
        onSuccess={fetchSchool}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará permanentemente al usuario{" "}
              <strong>{deletingUser?.name}</strong> del colegio. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
