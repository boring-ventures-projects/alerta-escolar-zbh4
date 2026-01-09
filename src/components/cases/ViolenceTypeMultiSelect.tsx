"use client";

import { useState, useMemo } from "react";
import { ViolenceType } from "@prisma/client";
import { ChevronDown, ChevronRight, X, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  VIOLENCE_TYPE_GROUPS,
  translateViolenceType,
  translateViolenceCategory,
  getViolenceTypeBadgeColor,
} from "@/lib/translations";

interface ViolenceTypeMultiSelectProps {
  value: ViolenceType[];
  onChange: (types: ViolenceType[]) => void;
  disabled?: boolean;
  className?: string;
  intrafamilyRiskLevel?: string;
  onIntrafamilyRiskLevelChange?: (level: string) => void;
}

const INTRAFAMILY_RISK_LEVELS = [
  { value: "LOW", label: "Bajo" },
  { value: "MEDIUM", label: "Medio" },
  { value: "HIGH", label: "Alto" },
];

export function ViolenceTypeMultiSelect({
  value,
  onChange,
  disabled = false,
  className,
  intrafamilyRiskLevel,
  onIntrafamilyRiskLevelChange,
}: ViolenceTypeMultiSelectProps) {
  const [expandedCategories, setExpandedCategories] = useState<string[]>([
    "SCHOOL",
    "INTRAFAMILY",
    "TEEN_PREGNANCY",
  ]);

  // Group the violence type groups by category
  const groupedByCategory = useMemo(() => {
    const grouped: Record<string, typeof VIOLENCE_TYPE_GROUPS> = {};
    VIOLENCE_TYPE_GROUPS.forEach(group => {
      if (!grouped[group.category]) {
        grouped[group.category] = [];
      }
      grouped[group.category].push(group);
    });
    return grouped;
  }, []);

  // Check if any intrafamily type is selected
  const hasIntrafamilySelected = useMemo(() => {
    const intrafamilyTypes = VIOLENCE_TYPE_GROUPS
      .filter(g => g.category === "INTRAFAMILY")
      .flatMap(g => g.types);
    return value.some(v => intrafamilyTypes.includes(v));
  }, [value]);

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleTypeToggle = (type: ViolenceType) => {
    if (disabled) return;

    if (value.includes(type)) {
      onChange(value.filter(t => t !== type));
    } else {
      onChange([...value, type]);
    }
  };

  const handleRemoveType = (type: ViolenceType) => {
    if (disabled) return;
    onChange(value.filter(t => t !== type));
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Selected types badges */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-lg">
          {value.map(type => (
            <Badge
              key={type}
              variant="secondary"
              className={cn(
                "pl-2 pr-1 py-1 flex items-center gap-1",
                getViolenceTypeBadgeColor(type)
              )}
            >
              {translateViolenceType(type)}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemoveType(type)}
                  className="ml-1 rounded-full hover:bg-black/10 p-0.5"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      )}

      {/* Category accordions */}
      <div className="border rounded-lg divide-y">
        {Object.entries(groupedByCategory).map(([category, groups]) => (
          <div key={category}>
            {/* Category header */}
            <button
              type="button"
              onClick={() => toggleCategory(category)}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
              disabled={disabled}
            >
              <span className="font-semibold text-sm">
                {translateViolenceCategory(category)}
              </span>
              {expandedCategories.includes(category) ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {/* Subcategories and types */}
            {expandedCategories.includes(category) && (
              <div className="px-4 pb-4 space-y-4">
                {groups.map(group => (
                  <div key={group.subcategory} className="space-y-2">
                    <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider pl-2">
                      {group.label}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.types.map(type => (
                        <label
                          key={type}
                          className={cn(
                            "flex items-center gap-2 p-2 rounded-md cursor-pointer hover:bg-muted/50 transition-colors",
                            value.includes(type) && "bg-muted",
                            disabled && "cursor-not-allowed opacity-50"
                          )}
                        >
                          <Checkbox
                            checked={value.includes(type)}
                            onCheckedChange={() => handleTypeToggle(type)}
                            disabled={disabled}
                          />
                          <span className="text-sm">{translateViolenceType(type)}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Risk level selector for intrafamily violence */}
                {category === "INTRAFAMILY" && hasIntrafamilySelected && onIntrafamilyRiskLevelChange && (
                  <div className="mt-4 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <Label className="text-sm font-medium text-amber-800 dark:text-amber-200">
                        Nivel de Riesgo - Violencia Intrafamiliar
                      </Label>
                    </div>
                    <Select
                      value={intrafamilyRiskLevel || ""}
                      onValueChange={onIntrafamilyRiskLevelChange}
                      disabled={disabled}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Seleccione el nivel de riesgo" />
                      </SelectTrigger>
                      <SelectContent>
                        {INTRAFAMILY_RISK_LEVELS.map(level => (
                          <div
                            key={level.value}
                            className="relative flex cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                            onClick={() => onIntrafamilyRiskLevelChange(level.value)}
                          >
                            {level.label}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Help text */}
      <p className="text-xs text-muted-foreground">
        Puede seleccionar múltiples tipos de violencia de diferentes categorías.
      </p>
    </div>
  );
}
