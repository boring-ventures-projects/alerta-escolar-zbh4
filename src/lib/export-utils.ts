/**
 * Utility functions for exporting data to various formats (CSV, Excel)
 */

/**
 * Converts an array of objects to CSV format
 */
export function convertToCSV(data: Array<Record<string, unknown>>): string {
  if (!data || data.length === 0) {
    return "";
  }

  // Get all unique keys from all objects
  const headers = Array.from(
    new Set(data.flatMap((obj) => Object.keys(obj)))
  );

  // Create CSV header
  const csvHeaders = headers.map((header) => escapeCSVValue(String(header)));

  // Create CSV rows
  const csvRows = data.map((obj) =>
    headers
      .map((header) => {
        const value = obj[header];
        return escapeCSVValue(
          value === null || value === undefined ? "" : String(value)
        );
      })
      .join(",")
  );

  return [csvHeaders.join(","), ...csvRows].join("\n");
}

/**
 * Escapes CSV values (handles commas, quotes, newlines)
 */
function escapeCSVValue(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Downloads data as CSV file
 */
export function downloadCSV(
  data: Array<Record<string, unknown>>,
  filename: string
): void {
  const csv = convertToCSV(data);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Converts metrics data to CSV format for export
 */
export function exportMetricsToCSV(
  metrics: {
    totalCases?: number;
    openCases?: number;
    inProgressCases?: number;
    resolvedCases?: number;
    recentCases?: number;
    casesByStatus?: Array<{ status: string; count: number }>;
    casesByViolenceType?: Array<{ type: string; count: number }>;
    casesByPriority?: Array<{ priority: string; count: number }>;
    casesBySchool?: Array<{ schoolId: string; schoolName: string; count: number }>;
  }
): string {
  const rows: Array<Record<string, unknown>> = [];

  // Summary row
  rows.push({
    Métrica: "Resumen",
    Valor: "",
  });

  if (metrics.totalCases !== undefined) {
    rows.push({ Métrica: "Total de Casos", Valor: metrics.totalCases });
  }
  if (metrics.openCases !== undefined) {
    rows.push({ Métrica: "Casos Abiertos", Valor: metrics.openCases });
  }
  if (metrics.inProgressCases !== undefined) {
    rows.push({
      Métrica: "Casos en Progreso",
      Valor: metrics.inProgressCases,
    });
  }
  if (metrics.resolvedCases !== undefined) {
    rows.push({ Métrica: "Casos Resueltos", Valor: metrics.resolvedCases });
  }
  if (metrics.recentCases !== undefined) {
    rows.push({
      Métrica: "Casos Recientes (30 días)",
      Valor: metrics.recentCases,
    });
  }

  // By Status
  if (metrics.casesByStatus && metrics.casesByStatus.length > 0) {
    rows.push({ Métrica: "", Valor: "" });
    rows.push({ Métrica: "Por Estado", Valor: "" });
    metrics.casesByStatus.forEach((item) => {
      rows.push({ Métrica: item.status, Valor: item.count });
    });
  }

  // By Violence Type
  if (metrics.casesByViolenceType && metrics.casesByViolenceType.length > 0) {
    rows.push({ Métrica: "", Valor: "" });
    rows.push({ Métrica: "Por Tipo de Violencia", Valor: "" });
    metrics.casesByViolenceType.forEach((item) => {
      rows.push({ Métrica: item.type, Valor: item.count });
    });
  }

  // By Priority
  if (metrics.casesByPriority && metrics.casesByPriority.length > 0) {
    rows.push({ Métrica: "", Valor: "" });
    rows.push({ Métrica: "Por Prioridad", Valor: "" });
    metrics.casesByPriority.forEach((item) => {
      rows.push({ Métrica: item.priority, Valor: item.count });
    });
  }

  // By School
  if (metrics.casesBySchool && metrics.casesBySchool.length > 0) {
    rows.push({ Métrica: "", Valor: "" });
    rows.push({ Métrica: "Por Colegio", Valor: "" });
    metrics.casesBySchool.forEach((item) => {
      rows.push({
        Métrica: item.schoolName,
        Valor: item.count,
      });
    });
  }

  return convertToCSV(rows);
}

/**
 * Downloads metrics as CSV file
 */
export function downloadMetricsCSV(
  metrics: {
    totalCases?: number;
    openCases?: number;
    inProgressCases?: number;
    resolvedCases?: number;
    recentCases?: number;
    casesByStatus?: Array<{ status: string; count: number }>;
    casesByViolenceType?: Array<{ type: string; count: number }>;
    casesByPriority?: Array<{ priority: string; count: number }>;
    casesBySchool?: Array<{ schoolId: string; schoolName: string; count: number }>;
  },
  filename: string
): void {
  const csv = exportMetricsToCSV(metrics);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

