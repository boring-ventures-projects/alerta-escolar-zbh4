"use client";

import { useState, useEffect, use, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Edit,
  Trash2,
  FileText,
  Calendar,
  MapPin,
  User,
  AlertCircle,
  Shield,
  Send,
  CheckCircle,
  Eye,
  Building,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  ViolenceType,
  CaseStatus,
  CasePriority,
  CaseSeverity,
  RiskLevel,
  Role,
  Gender,
} from "@prisma/client";
import {
  translateViolenceType,
  translateCaseStatus,
  translateCasePriority,
  translateCaseSeverity,
  translateRiskLevel,
  translateLocation,
  translateRole,
  translateSchoolType,
  translateGender,
  translateSchoolLevel,
  translateGrade,
  getViolenceTypeBadgeColor,
  getCaseStatusBadgeColor,
  getCasePriorityBadgeColor,
  getCaseSeverityBadgeColor,
  getRiskLevelBadgeColor,
  getViolenceTypeDescription,
  getCaseStatusDescription,
  getCasePriorityDescription,
  getCaseSeverityDescription,
  getRiskLevelDescription,
} from "@/lib/translations";
import {
  getStudentDisplayIdentifier,
  canViewFullCaseData,
} from "@/lib/anonymization";
import { CaseModal } from "@/components/cases/CaseModal";
import { ActaModal } from "@/components/cases/ActaModal";
import { ReferralsTab } from "@/components/cases/ReferralsTab";
import { ProtectionPlanSection } from "@/components/cases/ProtectionPlanSection";
import { RiskAssessmentForm } from "@/components/cases/RiskAssessmentForm";
import { CaseAnnexes } from "@/components/cases/CaseAnnexes";
import { ChangeCaseStatusModal } from "@/components/cases/ChangeCaseStatusModal";
import { FamilyNotificationsManager } from "@/components/cases/FamilyNotificationsManager";
import { CaseWorkflowGuide } from "@/components/cases/CaseWorkflowGuide";
import { AIAnalysisDisplay } from "@/components/cases/AIAnalysisDisplay";
import { toast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { getFileIcon, formatFileSize } from "@/lib/storage";
import type { FamilyNotificationsData } from "@/types/family-notification";

// AI Analysis data structure saved with the case
export interface SavedAIAnalysisData {
  suggestedSeverity?: CaseSeverity;
  suggestedPriority?: CasePriority;
  suggestedRiskLevel?: RiskLevel;
  suggestedViolenceTypes?: ViolenceType[];
  confidence?: number;
  reasoning?: string;
  preventiveActions?: string[];
  legalAdvice?: string[];
  protocolSteps?: string[];
  warnings?: string[];
  recommendedReferrals?: string[];
  recommendedResources?: Array<{
    id: string;
    title: string;
    description?: string;
    fileUrl: string;
    relevanceReason: string;
  }>;
  protocolRoute?: "RUTA_1" | "RUTA_2" | "RUTA_3";
  routeSteps?: Array<{
    step: number;
    name: string;
    description: string;
    status: "pending" | "in_progress" | "completed" | "skipped";
    completedAt?: string;
    notes?: string;
  }>;
  currentStep?: number;
  routeStartedAt?: string;
  analyzedAt?: string;
  modelVersion?: string;
}

export interface CaseData {
  id: string;
  caseNumber: string;
  incidentDate: string;
  incidentTime: string;
  violenceType: ViolenceType;
  description: string;
  location: string;
  customLocation?: string;
  status: CaseStatus;
  priority: CasePriority;
  severity?: CaseSeverity | null;
  riskLevel?: RiskLevel | null;
  victimName?: string | null;
  victimRude?: string | null;
  victimInternalCode?: string | null;
  victimLevel?: string | null;
  victimSection?: string | null;
  victimAge?: number;
  victimGrade?: string;
  victimGender?: Gender | null;
  violenceTypes?: ViolenceType[] | null;
  aggressorName?: string | null;
  aggressorRude?: string | null;
  aggressorInternalCode?: string | null;
  aggressorLevel?: string | null;
  aggressorSection?: string | null;
  aggressorAge?: number;
  aggressorGrade?: string;
  aggressorDescription?: string;
  relationshipToVictim?: string;
  witnesses?: string;
  evidenceFiles?: Array<{
    name: string;
    url: string;
    type: string;
    size: number;
    uploadedAt: string;
  }>;
  alternateRoleActivated?: boolean;
  alternateRoleUserId?: string | null;
  familyNotified?: boolean;
  lastFamilyNotificationAt?: string | null;
  familyAttended?: boolean;
  familyAgreementSigned?: boolean;
  familyNotifications?: FamilyNotificationsData | null;
  aiAnalysisData?: SavedAIAnalysisData | null;
  school: {
    id: string;
    name: string;
    code: string;
    type: string;
  };
  creator: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface Profile {
  id: string;
  role: Role;
  schoolId: string | null;
}

export default function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Unwrap params Promise immediately to avoid React DevTools serialization issues
  const resolvedParams = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [caseData, setCaseData] = useState<CaseData | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [showChangeStatusModal, setShowChangeStatusModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<CaseStatus | null>(null);
  const [activeTab, setActiveTab] = useState("details");
  const [hasProtectionPlan, setHasProtectionPlan] = useState(false);
  const [hasReferrals, setHasReferrals] = useState(false);
  const [showActaModal, setShowActaModal] = useState(false);

  // Fetch profile
  useEffect(() => {
    fetch("/api/profile")
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          toast({
            title: "Error",
            description: data.error,
            variant: "destructive",
          });
          router.push("/dashboard");
          return;
        }
        // Ensure profile has id field
        if (data.profile && data.profile.id) {
          setProfile({
            id: data.profile.id,
            role: data.profile.role,
            schoolId: data.profile.schoolId,
          });
        }
      })
      .catch(error => {
        console.error("Error fetching profile:", error);
      });
  }, [router]);

  // Fetch case data
  const fetchCase = useCallback(() => {
    setLoading(true);
    fetch(`/api/cases/${resolvedParams.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          toast({
            title: "Error",
            description: data.error,
            variant: "destructive",
          });
          router.push("/cases");
          return;
        }
        setCaseData(data);
      })
      .catch(error => {
        console.error("Error fetching case:", error);
        toast({
          title: "Error",
          description: "Error al cargar el caso",
          variant: "destructive",
        });
        router.push("/cases");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [resolvedParams.id, router]);

  useEffect(() => {
    if (profile) {
      fetchCase();
    }
  }, [profile, fetchCase]);

  // Check for protection plan
  useEffect(() => {
    if (caseData) {
      fetch(`/api/cases/${resolvedParams.id}/protection-plan`)
        .then(res => res.json())
        .then(data => {
          setHasProtectionPlan(!!data.protectionPlan);
        })
        .catch(() => {
          setHasProtectionPlan(false);
        });
    }
  }, [caseData, resolvedParams.id]);

  // Check for referrals
  useEffect(() => {
    if (caseData) {
      fetch(`/api/cases/${resolvedParams.id}/referrals`)
        .then(res => res.json())
        .then(data => {
          setHasReferrals(data.referrals && data.referrals.length > 0);
        })
        .catch(() => {
          setHasReferrals(false);
        });
    }
  }, [caseData, resolvedParams.id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(`/api/cases/${resolvedParams.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al eliminar el caso");
      }

      toast({
        title: "Caso eliminado exitosamente",
      });
      router.push("/cases");
    } catch (error) {
      toast({
        title:
          error instanceof Error ? error.message : "Error al eliminar el caso",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const handleStatusChange = async () => {
    if (!selectedStatus) return;

    setUpdatingStatus(true);
    try {
      const response = await fetch(`/api/cases/${resolvedParams.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: selectedStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Error al actualizar el estado");
      }

      toast({
        title: "Estado actualizado exitosamente",
      });

      // Refresh case data
      fetchCase();
      setShowStatusDialog(false);
      setSelectedStatus(null);
    } catch (error) {
      toast({
        title:
          error instanceof Error
            ? error.message
            : "Error al actualizar el estado",
        variant: "destructive",
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("es-ES", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Check if user can edit considering alternate role
  const canEdit = (() => {
    if (!profile || !caseData) return false;

    // SUPER_ADMIN and ADMIN can always edit
    if (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN") {
      return true;
    }

    // If alternate role is activated, only the assigned alternate user can edit
    if (caseData.alternateRoleActivated) {
      return caseData.alternateRoleUserId === profile.id;
    }

    // Normal access control
    return (
      (profile.role === "DIRECTOR" &&
        caseData.school.id === profile.schoolId) ||
      (profile.role === "PROFESOR" &&
        caseData.school.id === profile.schoolId) ||
      (profile.role === "PSICOLOGO_CAP" &&
        caseData.school.id === profile.schoolId)
    );
  })();

  const canDelete =
    profile?.role === "ADMIN" || profile?.role === "SUPER_ADMIN";

  // Check if user can change case status
  const canChangeStatus = (() => {
    if (!profile || !caseData) return false;

    // Admins can always finalize
    if (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN") {
      return true;
    }

    // Director or psychologist from the same school can finalize
    if (
      (profile.role === "PSICOLOGO_CAP" || profile.role === "DIRECTOR") &&
      profile.schoolId === caseData.school.id
    ) {
      return true;
    }

    return false;
  })();

  // Check if user can create referrals considering alternate role
  const canCreateReferrals = (() => {
    if (!profile || !caseData) return false;

    // SUPER_ADMIN and ADMIN can always create referrals
    if (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN") {
      return true;
    }

    // If alternate role is activated, only the assigned alternate user can create referrals
    if (caseData.alternateRoleActivated) {
      return caseData.alternateRoleUserId === profile.id;
    }

    // Normal access control - DIRECTOR and PSICOLOGO_CAP can create referrals (must be same school)
    const isDirectorOrPsychologist =
      profile.role === "DIRECTOR" || profile.role === "PSICOLOGO_CAP";
    const isSameSchool = caseData.school.id === profile.schoolId;
    return isDirectorOrPsychologist && isSameSchool;
  })();

  // Check if case is in final state (resolved or closed) - no more actions allowed except viewing documents
  const isCaseClosed =
    caseData?.status === "RESOLVED" || caseData?.status === "CLOSED";

  if (loading || !caseData || !profile) {
    return (
      <div className="container mx-auto space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6">
        <Skeleton className="h-8 w-48 sm:h-10 sm:w-64" />
        <Skeleton className="h-64 w-full sm:h-96" />
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl space-y-4 px-4 py-4 sm:space-y-4 sm:px-6 sm:py-4">
      {/* Header with gradient background */}
      <div className="from-primary/5 relative overflow-hidden rounded-lg border bg-gradient-to-br via-background to-background p-4 shadow-sm sm:rounded-xl sm:p-6">
        <div className="flex flex-col gap-3 sm:gap-4">
          {/* Header with back button and title */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/cases")}
                className="hover:bg-primary/10 h-9 w-9 shrink-0 sm:h-10 sm:w-10"
              >
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                  <h1 className="break-words text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
                    {caseData.caseNumber}
                  </h1>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          className={`${getCaseStatusBadgeColor(caseData.status)} shrink-0 text-xs sm:text-sm cursor-help`}
                          variant="default"
                        >
                          {translateCaseStatus(caseData.status)}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm font-semibold mb-1">Estado del Caso</p>
                        <p className="text-xs">{getCaseStatusDescription(caseData.status)}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:mt-1 sm:gap-2 sm:text-sm">
                  <Building className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span className="break-words">{caseData.school.name}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Status badges - responsive */}
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    className={`${getViolenceTypeBadgeColor(caseData.violenceType)} text-xs sm:text-sm cursor-help`}
                  >
                    {translateViolenceType(caseData.violenceType)}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm font-semibold mb-1">Tipo de Violencia</p>
                  <p className="text-xs">{getViolenceTypeDescription(caseData.violenceType)}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    className={`${getCasePriorityBadgeColor(caseData.priority)} text-xs sm:text-sm cursor-help`}
                  >
                    {translateCasePriority(caseData.priority)}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm font-semibold mb-1">Prioridad</p>
                  <p className="text-xs">{getCasePriorityDescription(caseData.priority)}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            {caseData.severity && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge
                      className={`${getCaseSeverityBadgeColor(caseData.severity)} text-xs sm:text-sm cursor-help`}
                    >
                      {translateCaseSeverity(caseData.severity)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm font-semibold mb-1">Gravedad</p>
                    <p className="text-xs">{getCaseSeverityDescription(caseData.severity)}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {caseData.riskLevel && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge
                      className={`${getRiskLevelBadgeColor(caseData.riskLevel)} text-xs sm:text-sm cursor-help`}
                    >
                      {translateRiskLevel(caseData.riskLevel)}
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm font-semibold mb-1">Nivel de Riesgo</p>
                    <p className="text-xs">{getRiskLevelDescription(caseData.riskLevel)}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}

            {/* Family Notification Status Badges */}
            {caseData.familyNotified && (
              <Badge
                variant="outline"
                className="border-green-300 bg-green-50 text-xs text-green-700 dark:border-green-700 dark:bg-green-950 sm:text-sm"
              >
                ✓ Familia Notificada
              </Badge>
            )}
            {caseData.familyAttended && (
              <Badge
                variant="outline"
                className="border-blue-300 bg-blue-50 text-xs text-blue-700 dark:border-blue-700 dark:bg-blue-950 sm:text-sm"
              >
                ✓ Familia Asistió
              </Badge>
            )}
            {caseData.familyAgreementSigned && (
              <Badge
                variant="outline"
                className="border-purple-300 bg-purple-50 text-xs text-purple-700 dark:border-purple-700 dark:bg-purple-950 sm:text-sm"
              >
                ✓ Acuerdo Firmado
              </Badge>
            )}
            {caseData.severity === "SEVERE" && !caseData.familyNotified && (
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-50 text-xs text-amber-700 dark:border-amber-700 dark:bg-amber-950 sm:text-sm"
              >
                ⚠ Familia Pendiente
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons - Organized in groups */}
      <div className="flex flex-col gap-3 sm:gap-4">
        {/* Status Indicators */}
        {caseData.status === "REFERRED" && (
          <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 dark:border-blue-800 dark:bg-blue-950 sm:px-4">
            <Send className="h-4 w-4 shrink-0 text-blue-600 sm:h-5 sm:w-5" />
            <span className="text-xs font-medium sm:text-sm">
              Esperando respuesta de autoridades
            </span>
          </div>
        )}
        {caseData.status === "PROTECTION_PLAN_ACTIVE" && (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 dark:border-green-800 dark:bg-green-950 sm:px-4">
            <Shield className="h-4 w-4 shrink-0 text-green-600 sm:h-5 sm:w-5" />
            <span className="text-xs font-medium sm:text-sm">
              Plan de Protección en curso
            </span>
          </div>
        )}
        {(caseData.status === "RESOLVED" || caseData.status === "CLOSED") && (
          <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-900 sm:px-4">
            <CheckCircle className="h-4 w-4 shrink-0 text-gray-600 sm:h-5 sm:w-5" />
            <span className="text-xs font-medium sm:text-sm">
              {caseData.status === "RESOLVED"
                ? "Caso resuelto"
                : "Caso cerrado"}
            </span>
          </div>
        )}

        {/* Primary Actions - Workflow */}
        <div className="space-y-2 sm:space-y-3">
          <div className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Acciones Principales
          </div>
          <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
            {/* REGISTERED or OPEN: Show Risk Assessment button */}
            {canEdit &&
              (caseData.status === "REGISTERED" ||
                caseData.status === "OPEN") && (
                <div className="w-full sm:w-auto">
                  <RiskAssessmentForm
                    caseId={caseData.id}
                    currentSeverity={caseData.severity}
                    currentPriority={caseData.priority}
                    currentRiskLevel={caseData.riskLevel}
                    onSuccess={fetchCase}
                  />
                </div>
              )}

            {/* RISK_ASSESSED: Show Protection Plan and Referral buttons */}
            {canEdit && caseData.status === "RISK_ASSESSED" && (
              <>
                <Button
                  onClick={() => setActiveTab("protection")}
                  size="default"
                  className="w-full sm:w-auto sm:min-w-[200px]"
                >
                  <Shield className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="hidden sm:inline">
                    Crear Plan de Protección
                  </span>
                  <span className="sm:hidden">Plan de Protección</span>
                </Button>
                <Button
                  onClick={() => setActiveTab("referrals")}
                  variant="outline"
                  size="default"
                  className="w-full sm:w-auto sm:min-w-[180px]"
                >
                  <Send className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="hidden sm:inline">Crear Derivación</span>
                  <span className="sm:hidden">Crear Derivación</span>
                </Button>
              </>
            )}

            {/* REFERRED: Show view referrals */}
            {caseData.status === "REFERRED" && (
              <Button
                onClick={() => setActiveTab("referrals")}
                variant="outline"
                className="w-full sm:w-auto"
              >
                <Eye className="mr-2 h-4 w-4" />
                Ver Derivaciones
              </Button>
            )}

            {/* PROTECTION_PLAN_ACTIVE: Show view plan button */}
            {caseData.status === "PROTECTION_PLAN_ACTIVE" && (
              <Button
                onClick={() => setActiveTab("protection")}
                variant="outline"
                className="w-full sm:w-auto"
              >
                <Eye className="mr-2 h-4 w-4" />
                Ver Plan de Protección
              </Button>
            )}

            {/* Finalize Case - Most Important Action */}
            {canChangeStatus &&
              caseData.status !== "RESOLVED" &&
              caseData.status !== "CLOSED" &&
              caseData.status !== "DRAFT" && (
                <Button
                  onClick={() => setShowChangeStatusModal(true)}
                  size="default"
                  className="w-full bg-green-600 text-white shadow-lg hover:bg-green-700 sm:w-auto sm:min-w-[180px]"
                >
                  <CheckCircle className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  Finalizar Caso
                </Button>
              )}
          </div>
        </div>

        {/* Documentation & Communication - Only for non-draft cases */}
        {caseData.status !== "DRAFT" && (
          <div className="space-y-2 sm:space-y-3">
            <div className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Documentación y Comunicación
            </div>
            <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
              {/* Generate Acta button */}
              {canEdit && !isCaseClosed && (
                <Button
                  onClick={() => setShowActaModal(true)}
                  variant="outline"
                  className="w-full border-blue-500 text-blue-600 hover:bg-blue-50 sm:w-auto"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Generar Acta
                </Button>
              )}

              {/* Family Notifications Manager - Only if case is not closed */}
              {canCreateReferrals && !isCaseClosed && (
                <div className="w-full sm:w-auto">
                  <FamilyNotificationsManager
                    caseId={caseData.id}
                    caseNumber={caseData.caseNumber}
                    onNotificationAdded={fetchCase}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Secondary Actions */}
        <div className="space-y-2 sm:space-y-3">
          <div className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Otras Acciones
          </div>
          <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
            {/* Edit button - only if case is not closed */}
            {canEdit && !isCaseClosed && (
              <Button
                onClick={() => setShowEditModal(true)}
                variant="outline"
                className="w-full sm:w-auto"
              >
                <Edit className="mr-2 h-4 w-4" />
                Editar Información
              </Button>
            )}

            {/* Show delete button for admins */}
            {canDelete && (
              <Button
                variant="destructive"
                onClick={() => setShowDeleteDialog(true)}
                className="w-full sm:w-auto"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Workflow Guide */}
      <CaseWorkflowGuide
        currentStatus={caseData.status}
        hasRiskAssessment={!!caseData.severity && !!caseData.riskLevel}
        hasProtectionPlan={hasProtectionPlan}
        hasReferrals={hasReferrals}
        canFinalize={canChangeStatus}
      />

      {/* Tabs for case information */}
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-4"
      >
        <TabsList
          className={`grid h-auto w-full ${caseData.status === "DRAFT" ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-5"}`}
        >
          <TabsTrigger
            value="details"
            className="py-2 text-xs sm:py-2.5 sm:text-sm"
          >
            Detalles
          </TabsTrigger>
          <TabsTrigger
            value="ai-analysis"
            className="py-2 text-xs sm:py-2.5 sm:text-sm"
          >
            Análisis IA
          </TabsTrigger>

          {/* Hide workflow tabs for draft cases */}
          {caseData.status !== "DRAFT" && (
            <>
              <TabsTrigger
                value="referrals"
                className="py-2 text-xs sm:py-2.5 sm:text-sm"
              >
                Derivaciones
              </TabsTrigger>
              <TabsTrigger
                value="protection"
                className="py-2 text-xs sm:py-2.5 sm:text-sm"
              >
                Protección
              </TabsTrigger>
              <TabsTrigger
                value="annexes"
                className="py-2 text-xs sm:py-2.5 sm:text-sm"
              >
                Anexos
              </TabsTrigger>
            </>
          )}
        </TabsList>

        {/* Details Tab */}
        <TabsContent
          value="details"
          className="mt-4 space-y-4 sm:mt-6 sm:space-y-6"
        >
          {/* Incident Details */}
          <Card>
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <AlertCircle className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                Detalles del Incidente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                    Fecha del Incidente
                  </p>
                  <p className="flex items-start gap-2 break-words text-sm sm:items-center sm:text-base">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
                    <span>
                      {formatDate(caseData.incidentDate)} a las{" "}
                      {caseData.incidentTime}
                    </span>
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                    Ubicación
                  </p>
                  <p className="flex items-start gap-2 break-words text-sm sm:items-center sm:text-base">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
                    <span>
                      {caseData.customLocation ||
                        translateLocation(caseData.location)}
                    </span>
                  </p>
                </div>
              </div>

              <Separator className="my-4 sm:my-6" />

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                  Descripción
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed sm:text-base">
                  {caseData.description}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Victim Information */}
          <Card>
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <User className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                Información de la Víctima
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                    Identificación
                  </p>
                  <p className="break-words text-sm sm:text-base">
                    {getStudentDisplayIdentifier(
                      {
                        name: caseData.victimName,
                        rude: caseData.victimRude,
                        internalCode: caseData.victimInternalCode,
                        level: caseData.victimLevel,
                        section: caseData.victimSection,
                        age: caseData.victimAge,
                        grade: caseData.victimGrade,
                      },
                      canViewFullCaseData(profile, {
                        schoolId: caseData.school.id,
                        createdBy: caseData.creator.id,
                      })
                    )}
                  </p>
                </div>
                {caseData.victimRude && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      RUDE
                    </p>
                    <p className="break-words text-sm sm:text-base">
                      {caseData.victimRude}
                    </p>
                  </div>
                )}
                {caseData.victimInternalCode && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Código Interno
                    </p>
                    <p className="break-words text-sm sm:text-base">
                      {caseData.victimInternalCode}
                    </p>
                  </div>
                )}
                {caseData.victimLevel && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Nivel
                    </p>
                    <p className="text-sm sm:text-base">
                      {translateSchoolLevel(caseData.victimLevel)}
                    </p>
                  </div>
                )}
                {caseData.victimSection && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Sección
                    </p>
                    <p className="text-sm sm:text-base">
                      {caseData.victimSection}
                    </p>
                  </div>
                )}
                {caseData.victimAge && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Edad
                    </p>
                    <p className="text-sm sm:text-base">
                      {caseData.victimAge} años
                    </p>
                  </div>
                )}
                {caseData.victimGrade && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Grado/Curso
                    </p>
                    <p className="text-sm sm:text-base">
                      {translateGrade(caseData.victimGrade)}
                    </p>
                  </div>
                )}
                {caseData.victimGender && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Género
                    </p>
                    <p className="text-sm sm:text-base">
                      {translateGender(caseData.victimGender)}
                    </p>
                  </div>
                )}
                {canViewFullCaseData(profile, {
                  schoolId: caseData.school.id,
                  createdBy: caseData.creator.id,
                }) &&
                  caseData.victimName && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                        Nombre Completo
                      </p>
                      <p className="break-words text-sm sm:text-base">
                        {caseData.victimName}
                      </p>
                    </div>
                  )}
              </div>
            </CardContent>
          </Card>

          {/* Aggressor Information */}
          <Card>
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <User className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                Información del Agresor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                    Identificación
                  </p>
                  <p className="break-words text-sm sm:text-base">
                    {getStudentDisplayIdentifier(
                      {
                        name: caseData.aggressorName,
                        rude: caseData.aggressorRude,
                        internalCode: caseData.aggressorInternalCode,
                        level: caseData.aggressorLevel,
                        section: caseData.aggressorSection,
                        age: caseData.aggressorAge,
                        grade: caseData.aggressorGrade,
                      },
                      canViewFullCaseData(profile, {
                        schoolId: caseData.school.id,
                        createdBy: caseData.creator.id,
                      })
                    )}
                  </p>
                </div>
                {caseData.aggressorRude && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      RUDE
                    </p>
                    <p className="break-words text-sm sm:text-base">
                      {caseData.aggressorRude}
                    </p>
                  </div>
                )}
                {caseData.aggressorInternalCode && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Código Interno
                    </p>
                    <p className="break-words text-sm sm:text-base">
                      {caseData.aggressorInternalCode}
                    </p>
                  </div>
                )}
                {caseData.aggressorLevel && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Nivel
                    </p>
                    <p className="text-sm sm:text-base">
                      {translateSchoolLevel(caseData.aggressorLevel)}
                    </p>
                  </div>
                )}
                {caseData.aggressorSection && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Sección
                    </p>
                    <p className="text-sm sm:text-base">
                      {caseData.aggressorSection}
                    </p>
                  </div>
                )}
                {caseData.aggressorAge && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Edad
                    </p>
                    <p className="text-sm sm:text-base">
                      {caseData.aggressorAge} años
                    </p>
                  </div>
                )}
                {caseData.aggressorGrade && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Grado/Curso
                    </p>
                    <p className="text-sm sm:text-base">
                      {translateGrade(caseData.aggressorGrade)}
                    </p>
                  </div>
                )}
                {canViewFullCaseData(profile, {
                  schoolId: caseData.school.id,
                  createdBy: caseData.creator.id,
                }) &&
                  caseData.aggressorName && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                        Nombre Completo
                      </p>
                      <p className="break-words text-sm sm:text-base">
                        {caseData.aggressorName}
                      </p>
                    </div>
                  )}
                {caseData.relationshipToVictim && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Relación con la Víctima
                    </p>
                    <p className="break-words text-sm sm:text-base">
                      {caseData.relationshipToVictim}
                    </p>
                  </div>
                )}
              </div>

              {caseData.aggressorDescription && (
                <>
                  <Separator className="my-4 sm:my-6" />
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                      Descripción
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed sm:text-base">
                      {caseData.aggressorDescription}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Witnesses */}
          {caseData.witnesses && (
            <Card>
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="text-lg sm:text-xl">Testigos</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="whitespace-pre-wrap text-sm leading-relaxed sm:text-base">
                  {caseData.witnesses}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Evidence Files */}
          {caseData.evidenceFiles && caseData.evidenceFiles.length > 0 && (
            <Card>
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <FileText className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
                  Archivos de Evidencia
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {caseData.evidenceFiles.length} archivo(s)
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {caseData.evidenceFiles.map((file, index) => (
                    <a
                      key={index}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-3 transition-colors hover:bg-gray-100 dark:bg-gray-900 dark:hover:bg-gray-800"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                        <span className="shrink-0 text-xl sm:text-2xl">
                          {getFileIcon(file.type)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium sm:text-sm">
                            {file.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <span className="hidden sm:inline">
                              {formatFileSize(file.size)} • Subido el{" "}
                            </span>
                            <span className="sm:hidden">
                              {formatFileSize(file.size)} •{" "}
                            </span>
                            {formatDateTime(file.uploadedAt)}
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" className="shrink-0">
                        Ver
                      </Button>
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* School and Reporter Info */}
          <Card>
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="text-lg sm:text-xl">
                Información Adicional
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                    Colegio
                  </p>
                  <p className="break-words text-sm sm:text-base">
                    {caseData.school.name} ({caseData.school.code})
                    {caseData.school.type &&
                      ` - ${translateSchoolType(caseData.school.type)}`}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                    Reportado Por
                  </p>
                  <p className="break-words text-sm sm:text-base">
                    {caseData.creator.name} (
                    {translateRole(caseData.creator.role)})
                  </p>
                </div>
              </div>

              <Separator className="my-4 sm:my-6" />

              <div className="grid grid-cols-1 gap-4 text-xs text-muted-foreground sm:grid-cols-2 sm:gap-6 sm:text-sm">
                <div className="space-y-1.5">
                  <p className="font-medium">Fecha de Creación</p>
                  <p className="text-sm sm:text-base">
                    {formatDateTime(caseData.createdAt)}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="font-medium">Última Actualización</p>
                  <p className="text-sm sm:text-base">
                    {formatDateTime(caseData.updatedAt)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Analysis Tab */}
        <TabsContent value="ai-analysis" className="mt-4 sm:mt-6">
          <AIAnalysisDisplay aiAnalysisData={caseData.aiAnalysisData} />
        </TabsContent>

        {/* Referrals Tab */}
        <TabsContent value="referrals">
          <ReferralsTab
            caseId={caseData.id}
            canCreateReferrals={canCreateReferrals && !isCaseClosed}
          />
        </TabsContent>

        {/* Protection Plan Tab */}
        <TabsContent value="protection">
          <ProtectionPlanSection
            caseId={caseData.id}
            canManage={canEdit && !isCaseClosed}
          />
        </TabsContent>

        {/* Annexes Tab */}
        <TabsContent value="annexes">
          {profile && caseData && (
            <CaseAnnexes
              caseId={caseData.id}
              currentUserId={profile.id}
              currentUserRole={profile.role}
            />
          )}
        </TabsContent>

      </Tabs>

      {/* Edit Modal */}
      {showEditModal && (
        <CaseModal
          open={showEditModal}
          onOpenChange={setShowEditModal}
          caseData={caseData}
          onSuccess={fetchCase}
        />
      )}

      {/* Change Status Modal */}
      {showChangeStatusModal && caseData && (
        <ChangeCaseStatusModal
          open={showChangeStatusModal}
          onOpenChange={setShowChangeStatusModal}
          caseId={caseData.id}
          currentStatus={caseData.status}
          onSuccess={fetchCase}
        />
      )}

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg sm:text-xl">
              ¿Eliminar este caso?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm sm:text-base">
              Esta acción eliminará el caso {caseData.caseNumber}. Los datos no
              se perderán completamente y podrán ser recuperados por un
              administrador.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-row sm:gap-0">
            <AlertDialogCancel disabled={deleting} className="w-full sm:w-auto">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="hover:bg-destructive/90 w-full bg-destructive text-destructive-foreground sm:w-auto"
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Change Status Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">
              Cambiar Estado del Caso
            </DialogTitle>
            <DialogDescription className="text-sm sm:text-base">
              Selecciona el nuevo estado para el caso {caseData.caseNumber}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="status" className="text-sm sm:text-base">
                Estado
              </Label>
              <Select
                value={selectedStatus || undefined}
                onValueChange={value => setSelectedStatus(value as CaseStatus)}
              >
                <SelectTrigger id="status" className="w-full">
                  <SelectValue placeholder="Seleccionar estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RECEIVED">Recibido</SelectItem>
                  <SelectItem value="REGISTERED">Registrado</SelectItem>
                  <SelectItem value="CLASSIFIED">Clasificado</SelectItem>
                  <SelectItem value="RISK_ASSESSED">
                    Valoración de Riesgo
                  </SelectItem>
                  <SelectItem value="REFERRED">Derivado</SelectItem>
                  <SelectItem value="PROTECTION_PLAN_ACTIVE">
                    Plan de Protección Activo
                  </SelectItem>
                  <SelectItem value="FOLLOW_UP">Seguimiento</SelectItem>
                  <SelectItem value="AWAITING_COUNTER_REFERRAL">
                    Esperando Contrarreferencia
                  </SelectItem>
                  <SelectItem value="RESOLVED">Resuelto</SelectItem>
                  <SelectItem value="CLOSED">Cerrado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-row sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowStatusDialog(false);
                setSelectedStatus(null);
              }}
              disabled={updatingStatus}
              className="w-full sm:w-auto"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleStatusChange}
              disabled={updatingStatus || !selectedStatus}
              className="w-full sm:w-auto"
            >
              {updatingStatus ? "Actualizando..." : "Actualizar Estado"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ActaModal
        open={showActaModal}
        onOpenChange={setShowActaModal}
        caseData={caseData}
      />
    </div>
  );
}
