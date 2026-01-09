import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import {
  translateCaseStatus,
  translateCaseSeverity,
  translateViolenceType,
  translateAlertStatus,
  translateAlertSeverity,
  translateReferralType,
  translateRole,
} from "@/lib/translations";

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

// Register fonts (optional - for better typography)
// Font.register({
//   family: "Roboto",
//   src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-light-webfont.ttf",
// });

// Create styles
const styles = StyleSheet.create({
  page: {
    flexDirection: "column",
    backgroundColor: "#FFFFFF",
    padding: 40,
    fontSize: 11,
  },
  header: {
    marginBottom: 30,
    borderBottom: "2 solid #2563eb",
    paddingBottom: 15,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e40af",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 5,
  },
  section: {
    marginTop: 20,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 10,
    borderBottom: "1 solid #e2e8f0",
    paddingBottom: 5,
  },
  statsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
  },
  statBox: {
    width: "23%",
    marginRight: "2%",
    marginBottom: 10,
    padding: 10,
    backgroundColor: "#f1f5f9",
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 9,
    color: "#64748b",
    marginBottom: 3,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#0f172a",
  },
  table: {
    marginTop: 10,
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #e2e8f0",
    paddingVertical: 8,
    minHeight: 30,
  },
  tableHeader: {
    backgroundColor: "#f8fafc",
    borderBottom: "2 solid #cbd5e1",
    fontWeight: "bold",
  },
  tableCell: {
    fontSize: 9,
    color: "#334155",
    paddingHorizontal: 5,
  },
  tableCellHeader: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#0f172a",
    paddingHorizontal: 5,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    color: "#94a3b8",
    fontSize: 9,
    borderTop: "1 solid #e2e8f0",
    paddingTop: 10,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    fontSize: 8,
    fontWeight: "bold",
  },
  badgeSuccess: {
    backgroundColor: "#dcfce7",
    color: "#166534",
  },
  badgeWarning: {
    backgroundColor: "#fef3c7",
    color: "#92400e",
  },
  badgeDanger: {
    backgroundColor: "#fee2e2",
    color: "#991b1b",
  },
  badgeInfo: {
    backgroundColor: "#dbeafe",
    color: "#1e40af",
  },
  chartLegend: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 15,
    marginBottom: 5,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginRight: 5,
  },
  legendText: {
    fontSize: 9,
    color: "#475569",
  },
});

interface ReportPDFProps {
  reportData: ReportData;
  dateRange?: {
    startDate: string | null;
    endDate: string | null;
  };
  userRole: string;
}

export const ReportPDF = ({
  reportData,
  dateRange,
  userRole,
}: ReportPDFProps) => {
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("es-BO", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Reporte de Gestión de Casos</Text>
          <Text style={styles.subtitle}>
            Sistema de Monitoreo de Violencia Escolar - CEMSE
          </Text>
          {dateRange && (dateRange.startDate || dateRange.endDate) && (
            <Text style={styles.subtitle}>
              Período:{" "}
              {dateRange.startDate ? formatDate(dateRange.startDate) : "Inicio"}{" "}
              - {dateRange.endDate ? formatDate(dateRange.endDate) : "Actual"}
            </Text>
          )}
          <Text style={styles.subtitle}>
            Generado: {formatDate(new Date().toISOString())}
          </Text>
        </View>

        {/* Case Statistics */}
        {reportData.caseStats && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Estadísticas de Casos</Text>

            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Total de Casos</Text>
                <Text style={styles.statValue}>{reportData.caseStats.total}</Text>
              </View>

              {Object.entries(reportData.caseStats.byStatus || {}).map(
                ([status, count]) => (
                  <View key={status} style={styles.statBox}>
                    <Text style={styles.statLabel}>{translateCaseStatus(status as never)}</Text>
                    <Text style={styles.statValue}>{count}</Text>
                  </View>
                )
              )}
            </View>

            {/* Severity Breakdown */}
            {reportData.caseStats.bySeverity &&
              Object.keys(reportData.caseStats.bySeverity).length > 0 && (
                <View style={{ marginTop: 15 }}>
                  <Text
                    style={{ fontSize: 12, fontWeight: "bold", marginBottom: 8 }}
                  >
                    Por Gravedad:
                  </Text>
                  <View style={styles.chartLegend}>
                    {Object.entries(reportData.caseStats.bySeverity).map(
                      ([severity, count]) => (
                        <View key={severity} style={styles.legendItem}>
                          <View
                            style={[
                              styles.legendColor,
                              {
                                backgroundColor:
                                  severity === "SEVERE"
                                    ? "#ef4444"
                                    : severity === "MEDIUM"
                                    ? "#f59e0b"
                                    : "#10b981",
                              },
                            ]}
                          />
                          <Text style={styles.legendText}>
                            {translateCaseSeverity(severity as never)}: {count}
                          </Text>
                        </View>
                      )
                    )}
                  </View>
                </View>
              )}

            {/* Violence Type Breakdown */}
            {reportData.caseStats.byViolenceType &&
              Object.keys(reportData.caseStats.byViolenceType).length > 0 && (
                <View style={{ marginTop: 15 }}>
                  <Text
                    style={{ fontSize: 12, fontWeight: "bold", marginBottom: 8 }}
                  >
                    Por Tipo de Violencia:
                  </Text>
                  <View style={styles.chartLegend}>
                    {Object.entries(reportData.caseStats.byViolenceType).map(
                      ([type, count]) => (
                        <View key={type} style={styles.legendItem}>
                          <View
                            style={[
                              styles.legendColor,
                              { backgroundColor: "#6366f1" },
                            ]}
                          />
                          <Text style={styles.legendText}>
                            {translateViolenceType(type)}: {count}
                          </Text>
                        </View>
                      )
                    )}
                  </View>
                </View>
              )}
          </View>
        )}

        {/* Recent Cases Table */}
        {reportData.cases && reportData.cases.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Casos Recientes (Últimos 10)
            </Text>

            <View style={styles.table}>
              {/* Table Header */}
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.tableCellHeader, { width: "15%" }]}>
                  Número
                </Text>
                <Text style={[styles.tableCellHeader, { width: "15%" }]}>
                  Fecha
                </Text>
                <Text style={[styles.tableCellHeader, { width: "20%" }]}>
                  Tipo
                </Text>
                <Text style={[styles.tableCellHeader, { width: "15%" }]}>
                  Gravedad
                </Text>
                <Text style={[styles.tableCellHeader, { width: "15%" }]}>
                  Estado
                </Text>
                <Text style={[styles.tableCellHeader, { width: "20%" }]}>
                  Escuela
                </Text>
              </View>

              {/* Table Rows */}
              {reportData.cases.slice(0, 10).map((caseItem: CaseItem) => (
                <View key={caseItem.id} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { width: "15%" }]}>
                    {caseItem.caseNumber}
                  </Text>
                  <Text style={[styles.tableCell, { width: "15%" }]}>
                    {formatDate(caseItem.incidentDate)}
                  </Text>
                  <Text style={[styles.tableCell, { width: "20%" }]}>
                    {translateViolenceType(caseItem.violenceType)}
                  </Text>
                  <Text style={[styles.tableCell, { width: "15%" }]}>
                    {caseItem.severity ? translateCaseSeverity(caseItem.severity) : "No especificada"}
                  </Text>
                  <Text style={[styles.tableCell, { width: "15%" }]}>
                    {translateCaseStatus(caseItem.status as never)}
                  </Text>
                  <Text style={[styles.tableCell, { width: "20%" }]}>
                    {caseItem.school.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>
            Reporte generado por el Sistema CEMSE | Usuario: {translateRole(userRole)}
          </Text>
          <Text>Página 1</Text>
        </View>
      </Page>

      {/* Second Page - Alerts and Referrals */}
      {(reportData.alertStats || reportData.referralStats) && (
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <Text style={styles.title}>Alertas y Derivaciones</Text>
          </View>

          {/* Alert Statistics */}
          {reportData.alertStats && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Estadísticas de Alertas</Text>

              <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Total de Alertas</Text>
                  <Text style={styles.statValue}>
                    {reportData.alertStats.total}
                  </Text>
                </View>

                {Object.entries(reportData.alertStats.byStatus || {}).map(
                  ([status, count]) => (
                    <View key={status} style={styles.statBox}>
                      <Text style={styles.statLabel}>{translateAlertStatus(status)}</Text>
                      <Text style={styles.statValue}>{count}</Text>
                    </View>
                  )
                )}
              </View>

              {/* Alerts by Severity */}
              {reportData.alertStats.bySeverity &&
                Object.keys(reportData.alertStats.bySeverity).length > 0 && (
                  <View style={{ marginTop: 15 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "bold",
                        marginBottom: 8,
                      }}
                    >
                      Por Gravedad:
                    </Text>
                    <View style={styles.chartLegend}>
                      {Object.entries(reportData.alertStats.bySeverity).map(
                        ([severity, count]) => (
                          <View key={severity} style={styles.legendItem}>
                            <View
                              style={[
                                styles.legendColor,
                                {
                                  backgroundColor:
                                    severity === "CRITICAL"
                                      ? "#dc2626"
                                      : severity === "HIGH"
                                      ? "#ea580c"
                                      : severity === "MEDIUM"
                                      ? "#f59e0b"
                                      : "#84cc16",
                                },
                              ]}
                            />
                            <Text style={styles.legendText}>
                              {translateAlertSeverity(severity)}: {count}
                            </Text>
                          </View>
                        )
                      )}
                    </View>
                  </View>
                )}
            </View>
          )}

          {/* Referral Statistics */}
          {reportData.referralStats && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Estadísticas de Derivaciones
              </Text>

              <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Total Derivaciones</Text>
                  <Text style={styles.statValue}>
                    {reportData.referralStats.total}
                  </Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Con Respuesta</Text>
                  <Text style={styles.statValue}>
                    {reportData.referralStats.withResponse}
                  </Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Pendientes</Text>
                  <Text style={styles.statValue}>
                    {reportData.referralStats.pending}
                  </Text>
                </View>
              </View>

              {/* Referrals by Type */}
              {reportData.referralStats.byType &&
                Object.keys(reportData.referralStats.byType).length > 0 && (
                  <View style={{ marginTop: 15 }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "bold",
                        marginBottom: 8,
                      }}
                    >
                      Por Tipo de Institución:
                    </Text>
                    <View style={styles.chartLegend}>
                      {Object.entries(reportData.referralStats.byType).map(
                        ([type, count]) => (
                          <View key={type} style={styles.legendItem}>
                            <View
                              style={[
                                styles.legendColor,
                                { backgroundColor: "#8b5cf6" },
                              ]}
                            />
                            <Text style={styles.legendText}>
                              {translateReferralType(type)}: {count}
                            </Text>
                          </View>
                        )
                      )}
                    </View>
                  </View>
                )}
            </View>
          )}

          {/* Protection Plan Statistics */}
          {reportData.protectionPlanStats && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Estadísticas de Planes de Protección
              </Text>

              <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Total Planes</Text>
                  <Text style={styles.statValue}>
                    {reportData.protectionPlanStats.total}
                  </Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Activos</Text>
                  <Text style={styles.statValue}>
                    {reportData.protectionPlanStats.active}
                  </Text>
                </View>

                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Completados</Text>
                  <Text style={styles.statValue}>
                    {reportData.protectionPlanStats.completed}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Footer */}
          <View style={styles.footer}>
            <Text>
              Reporte generado por el Sistema CEMSE | Usuario: {userRole}
            </Text>
            <Text>Página 2</Text>
          </View>
        </Page>
      )}
    </Document>
  );
};
