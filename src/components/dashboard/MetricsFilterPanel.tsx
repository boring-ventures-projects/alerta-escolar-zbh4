"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Filter, X } from "lucide-react";
import { Gender, ViolenceType, CaseStatus, CasePriority } from "@prisma/client";

interface MetricsFilters {
  violenceType?: ViolenceType;
  status?: CaseStatus;
  priority?: CasePriority;
  victimGender?: Gender;
  aggressorGender?: Gender;
  victimAgeMin?: string;
  victimAgeMax?: string;
  aggressorAgeMin?: string;
  aggressorAgeMax?: string;
  municipality?: string;
  district?: string;
  province?: string;
  startDate?: string;
  endDate?: string;
}

interface MetricsFilterPanelProps {
  onFiltersChange: (filters: MetricsFilters) => void;
  showLocationFilters?: boolean;
}

export function MetricsFilterPanel({
  onFiltersChange,
  showLocationFilters = false,
}: MetricsFilterPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [filters, setFilters] = useState<MetricsFilters>({});

  const handleFilterChange = (key: keyof MetricsFilters, value: string | undefined) => {
    const newFilters = {
      ...filters,
      [key]: value === "ALL" ? undefined : value,
    };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const clearFilters = () => {
    setFilters({});
    onFiltersChange({});
  };

  const hasActiveFilters = Object.values(filters).some(value => value !== undefined);

  return (
    <Card className="p-4 mb-6">
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="outline"
          onClick={() => setIsExpanded(!isExpanded)}
          className="gap-2"
        >
          <Filter className="h-4 w-4" />
          Filtros {hasActiveFilters && `(${Object.values(filters).filter(v => v).length} activos)`}
        </Button>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="gap-2"
          >
            <X className="h-4 w-4" />
            Limpiar filtros
          </Button>
        )}
      </div>

      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* Basic Filters */}
          <div className="space-y-2">
            <Label>Tipo de Violencia</Label>
            <Select
              value={filters.violenceType || "ALL"}
              onValueChange={(value) => handleFilterChange("violenceType", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="PHYSICAL">Física</SelectItem>
                <SelectItem value="PSYCHOLOGICAL">Psicológica</SelectItem>
                <SelectItem value="SEXUAL">Sexual</SelectItem>
                <SelectItem value="NEGLIGENCE">Negligencia</SelectItem>
                <SelectItem value="ABANDONMENT">Abandono</SelectItem>
                <SelectItem value="ECONOMIC">Económica</SelectItem>
                <SelectItem value="PATRIMONIAL">Patrimonial</SelectItem>
                <SelectItem value="LABOR">Laboral</SelectItem>
                <SelectItem value="INSTITUTIONAL">Institucional</SelectItem>
                <SelectItem value="EDUCATIONAL">Educativa</SelectItem>
                <SelectItem value="OTHER">Otro</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Estado</Label>
            <Select
              value={filters.status || "ALL"}
              onValueChange={(value) => handleFilterChange("status", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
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
            <Label>Prioridad</Label>
            <Select
              value={filters.priority || "ALL"}
              onValueChange={(value) => handleFilterChange("priority", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas</SelectItem>
                <SelectItem value="LOW">Baja</SelectItem>
                <SelectItem value="MEDIUM">Media</SelectItem>
                <SelectItem value="HIGH">Alta</SelectItem>
                <SelectItem value="URGENT">Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Gender Filters */}
          <div className="space-y-2">
            <Label>Género Víctima</Label>
            <Select
              value={filters.victimGender || "ALL"}
              onValueChange={(value) => handleFilterChange("victimGender", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="MALE">Masculino</SelectItem>
                <SelectItem value="FEMALE">Femenino</SelectItem>
                <SelectItem value="OTHER">Otro</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Género Agresor</Label>
            <Select
              value={filters.aggressorGender || "ALL"}
              onValueChange={(value) => handleFilterChange("aggressorGender", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="MALE">Masculino</SelectItem>
                <SelectItem value="FEMALE">Femenino</SelectItem>
                <SelectItem value="OTHER">Otro</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Age Range Filters */}
          <div className="space-y-2">
            <Label>Edad Víctima (Min)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              value={filters.victimAgeMin || ""}
              onChange={(e) => handleFilterChange("victimAgeMin", e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="space-y-2">
            <Label>Edad Víctima (Max)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              value={filters.victimAgeMax || ""}
              onChange={(e) => handleFilterChange("victimAgeMax", e.target.value)}
              placeholder="100"
            />
          </div>

          <div className="space-y-2">
            <Label>Edad Agresor (Min)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              value={filters.aggressorAgeMin || ""}
              onChange={(e) => handleFilterChange("aggressorAgeMin", e.target.value)}
              placeholder="0"
            />
          </div>

          <div className="space-y-2">
            <Label>Edad Agresor (Max)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              value={filters.aggressorAgeMax || ""}
              onChange={(e) => handleFilterChange("aggressorAgeMax", e.target.value)}
              placeholder="100"
            />
          </div>

          {/* Location Filters (optional) */}
          {showLocationFilters && (
            <>
              <div className="space-y-2">
                <Label>Municipio</Label>
                <Input
                  value={filters.municipality || ""}
                  onChange={(e) => handleFilterChange("municipality", e.target.value)}
                  placeholder="Ej: La Paz"
                />
              </div>

              <div className="space-y-2">
                <Label>Distrito</Label>
                <Input
                  value={filters.district || ""}
                  onChange={(e) => handleFilterChange("district", e.target.value)}
                  placeholder="Ej: Distrito 1"
                />
              </div>

              <div className="space-y-2">
                <Label>Provincia</Label>
                <Input
                  value={filters.province || ""}
                  onChange={(e) => handleFilterChange("province", e.target.value)}
                  placeholder="Ej: Murillo"
                />
              </div>
            </>
          )}

          {/* Date Range Filters */}
          <div className="space-y-2">
            <Label>Fecha Inicio</Label>
            <Input
              type="date"
              value={filters.startDate || ""}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Fecha Fin</Label>
            <Input
              type="date"
              value={filters.endDate || ""}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
            />
          </div>
        </div>
      )}
    </Card>
  );
}