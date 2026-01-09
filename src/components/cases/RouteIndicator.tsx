"use client";

import { Check, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ProtocolRoute,
  RouteStep,
  RouteStepStatus,
  translateProtocolRoute,
  getRouteShortDescription,
  getRouteColor,
  translateRouteStepStatus,
  ROUTE_STEPS,
} from "@/lib/translations";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RouteIndicatorProps {
  route: ProtocolRoute | null | undefined;
  steps?: RouteStep[];
  currentStep?: number;
  compact?: boolean;
  className?: string;
  onStepClick?: (stepNumber: number) => void;
}


export function RouteIndicator({
  route,
  steps,
  currentStep = 1,
  compact = false,
  className,
  onStepClick,
}: RouteIndicatorProps) {
  if (!route) {
    return null;
  }

  const colors = getRouteColor(route);
  const routeStepDefinitions = ROUTE_STEPS[route];

  // Use provided steps or create default ones
  const displaySteps: RouteStep[] = steps || routeStepDefinitions.map((step, index) => ({
    ...step,
    status: index + 1 < currentStep ? 'completed' :
            index + 1 === currentStep ? 'in_progress' : 'pending' as RouteStepStatus,
  }));

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant="outline"
              className={cn(
                "cursor-help font-semibold",
                colors.bg,
                colors.text,
                colors.border,
                className
              )}
            >
              {route.replace('_', ' ')}
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-semibold">{translateProtocolRoute(route)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {getRouteShortDescription(route)}
            </p>
            <div className="mt-2 flex items-center gap-1">
              {displaySteps.map((step, index) => (
                <div
                  key={step.step}
                  className={cn(
                    "flex items-center",
                  )}
                >
                  <div
                    className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center text-xs",
                      step.status === 'completed' && "bg-green-500 text-white",
                      step.status === 'in_progress' && `${colors.accent} text-white`,
                      step.status === 'pending' && "bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400",
                      step.status === 'skipped' && "bg-gray-300 text-gray-600 dark:bg-gray-600 dark:text-gray-300",
                    )}
                  >
                    {step.step}
                  </div>
                  {index < displaySteps.length - 1 && (
                    <div
                      className={cn(
                        "w-3 h-0.5 mx-0.5",
                        step.status === 'completed' ? "bg-green-500" : "bg-gray-300 dark:bg-gray-600"
                      )}
                    />
                  )}
                </div>
              ))}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className={cn("rounded-lg border p-4 min-w-0 w-full", colors.bg, colors.border, className)}>
      {/* Route Header */}
      <div className="mb-4 min-w-0">
        <div className="flex items-center justify-between min-w-0">
          <h3 className={cn("font-semibold text-lg min-w-0 break-words", colors.text)}>
            {route.replace('_', ' ')}
          </h3>
          <Badge variant="outline" className={cn(colors.text, colors.border)}>
            Paso {currentStep} de 4
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground mt-1 break-words min-w-0">
          {getRouteShortDescription(route)}
        </p>
      </div>

      {/* Steps Indicator */}
      <div className="relative">
        {/* Progress Line */}
        <div className="absolute top-5 left-5 right-5 h-0.5 bg-gray-200 dark:bg-gray-700" />
        <div
          className={cn("absolute top-5 left-5 h-0.5 transition-all duration-300", colors.accent)}
          style={{ width: `${((currentStep - 1) / 3) * 100}%` }}
        />

        {/* Steps */}
        <div className="relative flex justify-between min-w-0 overflow-x-auto">
          {displaySteps.map((step) => {
            const isActive = step.status === 'in_progress';
            const isCompleted = step.status === 'completed';
            const isSkipped = step.status === 'skipped';

            return (
              <TooltipProvider key={step.step}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        "flex flex-col items-center w-24 min-w-0 shrink-0 transition-all",
                        onStepClick && "cursor-pointer hover:opacity-80",
                        !onStepClick && "cursor-default"
                      )}
                      onClick={() => onStepClick?.(step.step)}
                      disabled={!onStepClick}
                    >
                      {/* Step Circle */}
                      <div
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all",
                          isCompleted && "bg-green-500 border-green-500 text-white",
                          isActive && `${colors.accent} border-transparent text-white ring-4 ring-offset-2`,
                          isActive && route === 'RUTA_1' && "ring-blue-200",
                          isActive && route === 'RUTA_2' && "ring-rose-200",
                          isActive && route === 'RUTA_3' && "ring-amber-200",
                          isSkipped && "bg-gray-300 border-gray-300 text-gray-600 dark:bg-gray-600 dark:border-gray-500 dark:text-gray-300",
                          !isCompleted && !isActive && !isSkipped && "bg-white border-gray-300 text-gray-400 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-500"
                        )}
                      >
                        {isCompleted ? (
                          <Check className="h-5 w-5" />
                        ) : isSkipped ? (
                          <SkipForward className="h-4 w-4" />
                        ) : (
                          <span className="font-semibold">{step.step}</span>
                        )}
                      </div>

                      {/* Step Label */}
                      <span
                        className={cn(
                          "mt-2 text-xs font-medium text-center break-words min-w-0",
                          isActive && colors.text,
                          isCompleted && "text-green-700 dark:text-green-400",
                          !isActive && !isCompleted && "text-gray-500 dark:text-gray-400"
                        )}
                      >
                        {step.name}
                      </span>

                      {/* Status Badge */}
                      <span
                        className={cn(
                          "mt-1 text-[10px] px-2 py-0.5 rounded-full",
                          isCompleted && "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
                          isActive && `${colors.bg} ${colors.text}`,
                          isSkipped && "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
                          !isCompleted && !isActive && !isSkipped && "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                        )}
                      >
                        {translateRouteStepStatus(step.status)}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs">
                    <p className="font-semibold">{step.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {step.description}
                    </p>
                    {step.completedAt && (
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                        Completado: {new Date(step.completedAt).toLocaleDateString('es-ES')}
                      </p>
                    )}
                    {step.notes && (
                      <p className="text-xs text-muted-foreground mt-1 italic">
                        {step.notes}
                      </p>
                    )}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Compact inline route badge with step progress
 */
export function RouteProgressBadge({
  route,
  currentStep = 1,
  className,
}: {
  route: ProtocolRoute | null | undefined;
  currentStep?: number;
  className?: string;
}) {
  if (!route) return null;

  const colors = getRouteColor(route);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              "inline-flex items-center gap-2 px-3 py-1.5 rounded-full border cursor-help",
              colors.bg,
              colors.border,
              className
            )}
          >
            <span className={cn("font-semibold text-sm", colors.text)}>
              {route.replace('_', ' ')}
            </span>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={cn(
                    "w-2 h-2 rounded-full",
                    step < currentStep && "bg-green-500",
                    step === currentStep && colors.accent,
                    step > currentStep && "bg-gray-300 dark:bg-gray-600"
                  )}
                />
              ))}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="font-semibold">{translateProtocolRoute(route)}</p>
          <p className="text-xs">Paso {currentStep} de 4</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
