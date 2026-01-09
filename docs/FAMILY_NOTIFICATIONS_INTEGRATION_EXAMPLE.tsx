/**
 * EJEMPLO DE INTEGRACIÓN: FamilyNotificationsManager
 *
 * Este archivo muestra cómo integrar el componente FamilyNotificationsManager
 * en la página de detalles de un caso.
 *
 * Ubicación sugerida: src/app/(dashboard)/cases/[id]/page.tsx
 */

import { useState } from 'react';
import { FamilyNotificationsManager } from '@/components/cases/FamilyNotificationsManager';
import { ReferralsTab } from '@/components/cases/ReferralsTab';
import { Button } from '@/components/ui/button';
// ... otros imports

export default function CaseDetailPage({ params }: { params: { id: string } }) {
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCaseData = async () => {
    // Fetch case data...
    const res = await fetch(`/api/cases/${params.id}`);
    const data = await res.json();
    setCaseData(data);
  };

  useEffect(() => {
    fetchCaseData();
  }, [params.id]);

  if (loading) return <div>Cargando...</div>;
  if (!caseData) return <div>Caso no encontrado</div>;

  return (
    <div className="container mx-auto py-8">
      {/* Header con acciones */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">
          Caso {caseData.caseNumber}
        </h1>

        <div className="flex gap-2">
          {/* INTEGRACIÓN 1: Botón de Notificaciones a Familia */}
          <FamilyNotificationsManager
            caseId={caseData.id}
            caseNumber={caseData.caseNumber}
            severity={caseData.severity}
            onNotificationAdded={() => {
              // Recargar datos del caso después de agregar notificación
              fetchCaseData();
            }}
          />

          {/* Otros botones de acción */}
          <Button variant="outline">
            Editar Caso
          </Button>
        </div>
      </div>

      {/* Tabs de información */}
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="details">Detalles</TabsTrigger>
          <TabsTrigger value="referrals">Referidos</TabsTrigger>
          <TabsTrigger value="family">Familia</TabsTrigger>
        </TabsList>

        {/* Tab Overview */}
        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Información General</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Información del caso */}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab Details */}
        <TabsContent value="details">
          {/* Detalles del caso */}
        </TabsContent>

        {/* Tab Referrals */}
        <TabsContent value="referrals">
          <ReferralsTab caseId={caseData.id} />
        </TabsContent>

        {/* INTEGRACIÓN 2: Tab dedicado para Familia */}
        <TabsContent value="family">
          <Card>
            <CardHeader>
              <CardTitle>Notificaciones a Familia</CardTitle>
              <CardDescription>
                Registro de contactos con padres/tutores del estudiante
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Resumen de notificaciones */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div>
                  <p className="text-sm text-muted-foreground">Notificaciones</p>
                  <p className="text-2xl font-bold">
                    {caseData.familyNotifications?.notifications?.length || 0}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Asistencia</p>
                  <p className="text-2xl font-bold">
                    {caseData.familyAttended ? '✅ Sí' : '❌ No'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Acuerdo</p>
                  <p className="text-2xl font-bold">
                    {caseData.familyAgreementSigned ? '✅ Firmado' : '⏳ Pendiente'}
                  </p>
                </div>
              </div>

              {/* Botón para abrir modal */}
              <FamilyNotificationsManager
                caseId={caseData.id}
                caseNumber={caseData.caseNumber}
                severity={caseData.severity}
                onNotificationAdded={() => fetchCaseData()}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * INTEGRACIÓN 3: Indicador visual en lista de casos
 *
 * En la página de lista de casos (src/app/(dashboard)/cases/page.tsx),
 * puedes agregar indicadores visuales:
 */

function CaseListItem({ case }: { case: any }) {
  return (
    <div className="flex items-center justify-between p-4 border rounded-lg">
      <div>
        <h3 className="font-semibold">{case.caseNumber}</h3>
        <p className="text-sm text-muted-foreground">
          {case.violenceType} • {case.severity}
        </p>
      </div>

      {/* Indicadores de estado de familia */}
      <div className="flex gap-2">
        {/* Indicador de notificación */}
        {case.familyNotified ? (
          <Badge variant="default" className="bg-green-600">
            ✅ Familia Notificada
          </Badge>
        ) : case.severity === 'SEVERE' ? (
          <Badge variant="destructive">
            ⚠️ Familia No Notificada
          </Badge>
        ) : null}

        {/* Indicador de asistencia */}
        {case.familyAttended && (
          <Badge variant="default" className="bg-blue-600">
            📅 Asistió
          </Badge>
        )}

        {/* Indicador de acuerdo */}
        {case.familyAgreementSigned && (
          <Badge variant="default" className="bg-purple-600">
            📝 Acuerdo
          </Badge>
        )}
      </div>
    </div>
  );
}

/**
 * INTEGRACIÓN 4: Alertas automáticas
 *
 * En el dashboard principal, puedes mostrar alertas de casos
 * donde familia no ha sido notificada:
 */

function FamilyNotificationAlerts() {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const fetchAlerts = async () => {
      // Obtener casos graves sin notificación a familia
      const res = await fetch('/api/cases?familyNotified=false&severity=SEVERE');
      const data = await res.json();
      setAlerts(data.cases);
    };

    fetchAlerts();
  }, []);

  if (alerts.length === 0) return null;

  return (
    <Card className="border-amber-500 bg-amber-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-amber-700">
          <AlertCircle className="h-5 w-5" />
          Casos que Requieren Notificación a Familia
        </CardTitle>
        <CardDescription>
          Los siguientes casos graves aún no tienen registro de notificación a familia
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex items-center justify-between p-3 bg-white rounded border"
            >
              <div>
                <p className="font-medium">{alert.caseNumber}</p>
                <p className="text-sm text-muted-foreground">
                  Creado hace{' '}
                  {Math.floor(
                    (Date.now() - new Date(alert.createdAt).getTime()) /
                      (1000 * 60 * 60)
                  )}{' '}
                  horas
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => (window.location.href = `/cases/${alert.id}`)}
              >
                Notificar Ahora
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * INTEGRACIÓN 5: Estadísticas en Dashboard
 *
 * Puedes agregar métricas de cumplimiento de notificaciones:
 */

function FamilyNotificationMetrics() {
  const [metrics, setMetrics] = useState({
    totalCases: 0,
    notifiedPercentage: 0,
    attendancePercentage: 0,
    agreementsPercentage: 0,
  });

  useEffect(() => {
    const fetchMetrics = async () => {
      const res = await fetch('/api/stats/family-notifications');
      const data = await res.json();
      setMetrics(data);
    };

    fetchMetrics();
  }, []);

  return (
    <div className="grid grid-cols-4 gap-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Total Casos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.totalCases}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">
            Familias Notificadas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {metrics.notifiedPercentage}%
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Tasa de Asistencia</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {metrics.attendancePercentage}%
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">Acuerdos Firmados</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600">
            {metrics.agreementsPercentage}%
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * NOTAS IMPORTANTES:
 *
 * 1. El componente FamilyNotificationsManager es completamente autocontenido
 *    y maneja su propio estado y modal.
 *
 * 2. Solo necesitas pasarle:
 *    - caseId: ID del caso
 *    - caseNumber: Número del caso (para mostrar en modal)
 *    - severity (opcional): Para mostrar advertencias si es caso grave
 *    - onNotificationAdded (opcional): Callback para recargar datos
 *
 * 3. Los permisos se validan en el backend. Solo usuarios con rol
 *    DIRECTOR, PSICOLOGO_CAP, ADMIN, SUPER_ADMIN pueden agregar notificaciones.
 *
 * 4. El componente ya incluye:
 *    - Formulario de nueva notificación
 *    - Historial completo
 *    - Formulario de actualización inline
 *    - Estadísticas visuales
 *    - Manejo de errores y loading states
 *
 * 5. Para queries de casos con filtros de familia, usa los campos:
 *    - familyNotified (boolean)
 *    - familyAttended (boolean)
 *    - familyAgreementSigned (boolean)
 *    - lastFamilyNotificationAt (datetime)
 */
