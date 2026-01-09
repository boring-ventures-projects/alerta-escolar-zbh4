"use client";

import { useState, useMemo } from "react";
import { ViolenceType } from "@prisma/client";
import { X, AlertTriangle, ChevronDown, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  VIOLENCE_TYPE_GROUPS,
  translateViolenceType,
  translateViolenceCategory,
  getViolenceTypeBadgeColor,
} from "@/lib/translations";

interface ViolenceTypeDropdownsProps {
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

// Get unique categories from the groups
const CATEGORIES = ['SCHOOL', 'INTRAFAMILY', 'TEEN_PREGNANCY'] as const;

// Get all valid violence types from the dropdown groups
const VALID_VIOLENCE_TYPES = new Set(VIOLENCE_TYPE_GROUPS.flatMap(g => g.types));

// Get subcategories for each category
const getSubcategoriesForCategory = (category: string) => {
  return VIOLENCE_TYPE_GROUPS.filter(g => g.category === category);
};

// Filter to only include valid violence types that exist in our dropdowns
const filterValidViolenceTypes = (types: ViolenceType[]): ViolenceType[] => {
  return types.filter(t => VALID_VIOLENCE_TYPES.has(t));
};

export function ViolenceTypeDropdowns({
  value,
  onChange,
  disabled = false,
  className,
  intrafamilyRiskLevel,
  onIntrafamilyRiskLevelChange,
}: ViolenceTypeDropdownsProps) {
  // Track open state for each popover
  const [openPopovers, setOpenPopovers] = useState<Record<string, boolean>>({});

  // Filter value to only include valid types from our dropdowns
  // This handles cases where legacy types like "VERBAL" might be passed in
  const validValue = useMemo(() => filterValidViolenceTypes(value), [value]);

  // Check if any intrafamily type is selected
  const hasIntrafamilySelected = useMemo(() => {
    const intrafamilyTypes = VIOLENCE_TYPE_GROUPS
      .filter(g => g.category === "INTRAFAMILY")
      .flatMap(g => g.types);
    return validValue.some(v => intrafamilyTypes.includes(v));
  }, [validValue]);

  // Get selected types for a subcategory
  const getSelectedForSubcategory = (subcategory: string): ViolenceType[] => {
    const group = VIOLENCE_TYPE_GROUPS.find(g => g.subcategory === subcategory);
    if (!group) return [];
    return validValue.filter(v => group.types.includes(v));
  };

  // Toggle a type selection
  const handleToggleType = (type: ViolenceType) => {
    if (disabled) return;

    if (validValue.includes(type)) {
      onChange(validValue.filter(t => t !== type));
    } else {
      onChange([...validValue, type]);
    }
  };

  // Remove a type from selection
  const handleRemoveType = (type: ViolenceType) => {
    if (disabled) return;
    onChange(validValue.filter(t => t !== type));
  };

  // Get display text for a subcategory dropdown
  const getDisplayText = (subcategory: string): string => {
    const selected = getSelectedForSubcategory(subcategory);
    if (selected.length === 0) return "Seleccionar...";
    if (selected.length === 1) return translateViolenceType(selected[0]);
    return `${selected.length} seleccionados`;
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Selected types badges */}
      {validValue.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-muted/50 rounded-lg">
          {validValue.map(type => (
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

      {/* Category dropdowns */}
      <div className="space-y-6">
        {CATEGORIES.map(category => {
          const subcategories = getSubcategoriesForCategory(category);

          // Special case for teen pregnancy - it's a single type category
          if (category === 'TEEN_PREGNANCY') {
            const isSelected = validValue.includes('TEEN_PREGNANCY' as ViolenceType);

            return (
              <div key={category} className="space-y-2">
                <Label className="text-sm font-semibold">
                  {translateViolenceCategory(category)}
                </Label>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="teen-pregnancy-checkbox"
                    checked={isSelected}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        onChange([...validValue, 'TEEN_PREGNANCY' as ViolenceType]);
                      } else {
                        onChange(validValue.filter(t => t !== ('TEEN_PREGNANCY' as ViolenceType)));
                      }
                    }}
                    disabled={disabled}
                  />
                  <Label htmlFor="teen-pregnancy-checkbox" className="text-sm cursor-pointer">
                    Embarazo Adolescente
                  </Label>
                </div>
              </div>
            );
          }

          return (
            <div key={category} className="space-y-3">
              <Label className="text-sm font-semibold">
                {translateViolenceCategory(category)}
              </Label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subcategories.map(group => {
                  const selectedForGroup = getSelectedForSubcategory(group.subcategory);
                  const isOpen = openPopovers[group.subcategory] || false;

                  return (
                    <div key={group.subcategory} className="space-y-1.5">
                      <Label className="text-xs text-muted-foreground">
                        {group.label}
                      </Label>
                      <Popover
                        open={isOpen}
                        onOpenChange={(open: boolean) =>
                          setOpenPopovers(prev => ({ ...prev, [group.subcategory]: open }))
                        }
                      >
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={isOpen}
                            className={cn(
                              "w-full justify-between font-normal",
                              selectedForGroup.length > 0 && "text-foreground"
                            )}
                            disabled={disabled}
                          >
                            <span className={cn(
                              "truncate",
                              selectedForGroup.length === 0 && "text-muted-foreground"
                            )}>
                              {getDisplayText(group.subcategory)}
                            </span>
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[280px] p-0" align="start">
                          <div className="p-2 space-y-1">
                            {group.types.map(type => {
                              const isSelected = validValue.includes(type);
                              return (
                                <div
                                  key={type}
                                  className={cn(
                                    "flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer hover:bg-muted transition-colors",
                                    isSelected && "bg-muted"
                                  )}
                                  onClick={() => handleToggleType(type)}
                                >
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() => handleToggleType(type)}
                                    disabled={disabled}
                                  />
                                  <span className="text-sm flex-1">
                                    {translateViolenceType(type)}
                                  </span>
                                  {isSelected && (
                                    <Check className="h-4 w-4 text-primary" />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  );
                })}
              </div>

              {/* Risk level selector for intrafamily violence */}
              {category === "INTRAFAMILY" && hasIntrafamilySelected && onIntrafamilyRiskLevelChange && (
                <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center gap-2 mb-2">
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
                        <SelectItem key={level.value} value={level.value}>
                          {level.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Help text */}
      <p className="text-xs text-muted-foreground">
        Puede seleccionar múltiples tipos de violencia de cada categoría.
      </p>
    </div>
  );
}
