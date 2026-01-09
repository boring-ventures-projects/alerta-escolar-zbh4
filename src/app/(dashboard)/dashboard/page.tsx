"use client";

import { useAuth } from "@/context/AuthContext";
import { UserDashboard } from "@/components/dashboard/UserDashboard";
import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { SuperAdminDashboard } from "@/components/dashboard/SuperAdminDashboard";
import { SchoolDashboard } from "@/components/dashboard/SchoolDashboard";
import { PsychologistDashboard } from "@/components/dashboard/PsychologistDashboard";
import { DDEAnalystDashboard } from "@/components/dashboard/DDEAnalystDashboard";
import { DDESupervisorDashboard } from "@/components/dashboard/DDESupervisorDashboard";
import { ExternalRoleDashboard } from "@/components/dashboard/ExternalRoleDashboard";
import { ForcePasswordChangeModal } from "@/components/ForcePasswordChangeModal";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { SchoolType, Role } from "@prisma/client";

interface SchoolUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  pfpUrl: string | null;
}

interface SchoolMetrics {
  totalCases: number;
  openCases: number;
  inProgressCases: number;
  resolvedCases: number;
  closedCases: number;
  archivedCases: number;
  casesByViolenceType: Array<{ type: string; count: number }>;
  casesByPriority: Array<{ priority: string; count: number }>;
  casesByStatus: Array<{ status: string; count: number }>;
  casesOverTime: Array<{ date: string; count: number }>;
  casesByVictimGender: Array<{ gender: string; count: number }>;
  casesByAggressorGender: Array<{ gender: string; count: number }>;
  casesByVictimAgeGroup: Array<{ range: string; count: number }>;
  casesByAggressorAgeGroup: Array<{ range: string; count: number }>;
  casesByMunicipality: Array<{ municipality: string; count: number }>;
  recentCases: number;
}

interface SchoolData {
  id: string;
  name: string;
  code: string;
  type: SchoolType;
  address: string | null;
  district: string | null;
  phone: string | null;
  email: string | null;
  users: SchoolUser[];
  metrics?: SchoolMetrics;
}

export default function DashboardPage() {
  const { profile, loading } = useAuth();
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [schoolData, setSchoolData] = useState<SchoolData | null>(null);
  const [loadingSchool, setLoadingSchool] = useState(false);

  useEffect(() => {
    if (!loading && !profile) {
      router.push("/sign-in");
    }
  }, [profile, loading, router]);

  useEffect(() => {
    // Show modal if password change is required
    if (profile?.forcePasswordChange) {
      setShowModal(true);
    }
  }, [profile?.forcePasswordChange]);

  // Fetch school data for Director, Profesor, and Psychologist
  useEffect(() => {
    const fetchSchoolData = async () => {
      if (!profile || !profile.schoolId) return;
      if (profile.role !== "DIRECTOR" && profile.role !== "PROFESOR" && profile.role !== "PSICOLOGO_CAP") return;

      setLoadingSchool(true);
      try {
        // Fetch school data and metrics in parallel
        const [schoolResponse, metricsResponse] = await Promise.all([
          fetch(`/api/schools/${profile.schoolId}`),
          fetch(`/api/schools/${profile.schoolId}/metrics`).catch(() => null), // Metrics are optional
        ]);

        const schoolData = await schoolResponse.json();
        if (schoolResponse.ok) {
          // Add metrics if available
          if (metricsResponse) {
            try {
              const metricsData = await metricsResponse.json();
              if (metricsResponse.ok && metricsData) {
                schoolData.metrics = metricsData;
              }
            } catch {
              // Ignore metrics errors
            }
          }
          setSchoolData(schoolData);
        }
      } catch (error) {
        console.error("Error fetching school data:", error);
      } finally {
        setLoadingSchool(false);
      }
    };

    fetchSchoolData();
  }, [profile]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  // Role-based dashboard content switching
  const renderDashboard = () => {
    switch (profile.role) {
      case "SUPER_ADMIN":
        return <SuperAdminDashboard />;
      case "ADMIN":
        return <AdminDashboard />;
      case "DDE_SUPERVISOR":
        return <DDESupervisorDashboard profile={profile} />;
      case "DDE_ANALYST":
        return <DDEAnalystDashboard profile={profile} />;
      case "DNA_EXTERNAL":
      case "SLIM_EXTERNAL":
      case "SALUD_EXTERNAL":
      case "FELCN_EXTERNAL":
        return <ExternalRoleDashboard profile={profile} />;
      case "PSICOLOGO_CAP":
        // Psychologist also needs school data
        if (loadingSchool) {
          return (
            <div className="flex min-h-[400px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          );
        }
        if (!profile.schoolId) {
          return (
            <div className="rounded-lg border bg-muted p-8 text-center">
              <p className="text-lg font-semibold">No tienes un colegio asignado</p>
              <p className="text-sm text-muted-foreground mt-2">
                Por favor, contacta al administrador para que te asigne a un colegio.
              </p>
            </div>
          );
        }
        return <PsychologistDashboard profile={profile} />;
      case "DIRECTOR":
      case "PROFESOR":
        if (loadingSchool) {
          return (
            <div className="flex min-h-[400px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          );
        }
        if (!profile.schoolId || !schoolData) {
          return (
            <div className="rounded-lg border bg-muted p-8 text-center">
              <p className="text-lg font-semibold">No tienes un colegio asignado</p>
              <p className="text-sm text-muted-foreground mt-2">
                Por favor, contacta al administrador para que te asigne a un colegio.
              </p>
            </div>
          );
        }
        return (
          <SchoolDashboard
            profile={profile}
            school={schoolData}
            users={schoolData.users || []}
            metrics={schoolData.metrics}
          />
        );
      case "USER":
      default:
        return <UserDashboard profile={profile} />;
    }
  };

  return (
    <div className="w-full max-w-full px-4 md:px-6 lg:px-8 py-4 lg:py-6">
      <ForcePasswordChangeModal open={showModal} />
      {renderDashboard()}
    </div>
  );
}
