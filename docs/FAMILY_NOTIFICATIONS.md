# Sistema de Notificaciones a Familia - Documentación

## 📋 Descripción General

El sistema de notificaciones a familia permite al personal educativo (directores, psicólogos/CAP) registrar y dar seguimiento a las notificaciones realizadas a los padres/tutores de estudiantes involucrados en casos de violencia o drogas.

Este sistema implementa un **enfoque híbrido** que combina:
- **Campos booleanos/datetime** para queries rápidas y alertas
- **Historial JSON completo** de todas las notificaciones

## 🎯 Objetivos

1. **Cumplimiento Legal**: Documentar que se cumplió con la obligación de notificar a la familia
2. **Evidencia**: Tener registro de todos los intentos de contacto
3. **Seguimiento**: Tracking de asistencia, acuerdos y compromisos
4. **Alertas**: Generar alertas cuando familia no es notificada en tiempo (24h para casos graves)

## 📊 Estructura de Datos

### Campos en el Modelo `Case`

```prisma
model Case {
  // FLAGS para queries rápidas
  familyNotified           Boolean   @default(false) // Al menos una notificación exitosa
  lastFamilyNotificationAt DateTime? // Última notificación (para alertas)
  familyAttended           Boolean   @default(false) // Familia asistió al menos una vez
  familyAgreementSigned    Boolean   @default(false) // Acuerdo firmado

  // HISTORIAL completo en JSON
  familyNotifications      Json? // Array de todas las notificaciones
}
```

### Estructura del JSON

```typescript
{
  "notifications": [
    {
      "id": "uuid",
      "notifiedAt": "2024-11-21T10:30:00Z",
      "method": "PHONE_CALL",
      "contactName": "María González",
      "contactPhone": "+591 71234567",
      "relationshipToVictim": "Madre",
      "notifiedBy": "user-id",
      "notifiedByName": "Director Juan Pérez",
      "notifiedByRole": "DIRECTOR",
      "attended": true,
      "attendanceDate": "2024-11-21T14:00:00Z",
      "attendanceNotes": "Asistió puntualmente...",
      "agreementSigned": true,
      "agreementDate": "2024-11-21T14:30:00Z",
      "agreementDetails": "Se compromete a llevar a terapia...",
      "notes": "Primera notificación exitosa"
    }
  ]
}
```

## 🔧 Uso del API

### 1. Obtener Notificaciones

```typescript
GET /api/cases/[id]/family-notifications

Response:
{
  "success": true,
  "data": {
    "caseId": "...",
    "caseNumber": "CASE-2024-0123",
    "familyNotified": true,
    "lastFamilyNotificationAt": "2024-11-21T10:30:00Z",
    "familyAttended": true,
    "familyAgreementSigned": true,
    "notifications": [...]
  }
}
```

### 2. Registrar Nueva Notificación

```typescript
POST /api/cases/[id]/family-notifications

Body:
{
  "method": "PHONE_CALL",
  "contactName": "María González",
  "contactPhone": "+591 71234567",
  "contactEmail": "maria@example.com",
  "relationshipToVictim": "Madre",
  "notes": "Primera llamada, confirmó asistencia"
}

Response:
{
  "success": true,
  "message": "Notificación a familia registrada exitosamente",
  "data": { ... }
}
```

### 3. Actualizar Notificación (Asistencia/Acuerdo)

```typescript
PATCH /api/cases/[id]/family-notifications

Body:
{
  "notificationId": "uuid",
  "attended": true,
  "attendanceDate": "2024-11-21T14:00:00Z",
  "attendanceNotes": "Asistió a la reunión, mostró interés",
  "agreementSigned": true,
  "agreementDate": "2024-11-21T14:30:00Z",
  "agreementDetails": "Se compromete a llevar al estudiante a terapia psicológica semanal"
}

Response:
{
  "success": true,
  "message": "Notificación actualizada exitosamente"
}
```

## 🎨 Componente UI

### Uso del Componente

```tsx
import { FamilyNotificationsManager } from '@/components/cases/FamilyNotificationsManager';

<FamilyNotificationsManager
  caseId={case.id}
  caseNumber={case.caseNumber}
  severity={case.severity}
  onNotificationAdded={() => {
    // Callback después de agregar notificación
    refetch(); // Recargar datos del caso
  }}
/>
```

### Características del Componente

- ✅ Botón con badge mostrando cantidad de notificaciones
- ✅ Modal con resumen de estadísticas
- ✅ Formulario para registrar nueva notificación
- ✅ Historial completo de notificaciones
- ✅ Formulario inline para actualizar con info de asistencia/acuerdo
- ✅ Iconos según método de notificación
- ✅ Badges visuales para asistencia y acuerdos

## 📱 Métodos de Notificación

| Método | Descripción | Icono |
|--------|-------------|-------|
| `PHONE_CALL` | Llamada telefónica | 📞 |
| `WHATSAPP` | Mensaje WhatsApp | 💬 |
| `EMAIL` | Correo electrónico | ✉️ |
| `IN_PERSON_VISIT` | Visita domiciliaria | 🏠 |
| `WRITTEN_NOTICE` | Nota escrita enviada con estudiante | 📝 |
| `SMS` | Mensaje de texto SMS | 💬 |
| `OTHER` | Otro medio | ⚠️ |

## 🔔 Alertas Automáticas

### Tipos de Alertas

1. **`FAMILY_NOT_NOTIFIED_24H`**
   - Se dispara cuando un caso **SEVERE** tiene más de 24h sin notificación a familia
   - Severidad: **HIGH**

2. **`FAMILY_NO_ATTENDANCE`**
   - Se dispara cuando familia fue notificada pero no asistió después de múltiples intentos
   - Severidad: **MEDIUM**

3. **`FAMILY_AGREEMENT_NOT_SIGNED`**
   - Se dispara cuando familia asistió pero no se firmó acuerdo requerido
   - Severidad: **MEDIUM**

### Implementación de Alertas (Pendiente)

```typescript
// Ejemplo de función que debería ejecutarse periódicamente
async function checkFamilyNotificationAlerts() {
  const cases = await prisma.case.findMany({
    where: {
      severity: 'SEVERE',
      familyNotified: false,
      createdAt: {
        lte: new Date(Date.now() - 24 * 60 * 60 * 1000) // > 24h
      }
    }
  });

  for (const case of cases) {
    await prisma.alert.create({
      data: {
        alertType: 'FAMILY_NOT_NOTIFIED_24H',
        severity: 'HIGH',
        title: `Familia no notificada - Caso ${case.caseNumber}`,
        description: `El caso grave ${case.caseNumber} tiene más de 24 horas sin notificación a familia.`,
        caseId: case.id,
        // ...
      }
    });
  }
}
```

## 🔍 Helper Functions

El módulo `@/lib/family-notifications` proporciona funciones útiles:

### Agregar Notificación

```typescript
import { addFamilyNotification } from '@/lib/family-notifications';

const newData = addFamilyNotification(case.familyNotifications, {
  notifiedAt: new Date().toISOString(),
  method: 'PHONE_CALL',
  contactName: 'María González',
  // ...
});
```

### Obtener Última Notificación

```typescript
import { getLatestNotification } from '@/lib/family-notifications';

const latest = getLatestNotification(case.familyNotifications);
console.log(latest?.contactName); // "María González"
```

### Verificar Asistencia

```typescript
import { hasFamilyAttended } from '@/lib/family-notifications';

if (hasFamilyAttended(case.familyNotifications)) {
  console.log('Familia asistió al menos una vez');
}
```

### Estadísticas

```typescript
import { getNotificationStats } from '@/lib/family-notifications';

const stats = getNotificationStats(case.familyNotifications);
console.log(stats);
// {
//   totalNotifications: 3,
//   attended: 1,
//   notAttended: 2,
//   agreementsSigned: 1,
//   byMethod: { PHONE_CALL: 2, WHATSAPP: 1 }
// }
```

### Calcular Flags

```typescript
import { calculateFamilyNotificationFlags } from '@/lib/family-notifications';

const flags = calculateFamilyNotificationFlags(notificationsData);
// Devuelve los 4 flags booleanos/datetime para actualizar el Case
```

## 📈 Queries Útiles

### Casos sin notificación a familia (graves)

```typescript
const casesWithoutNotification = await prisma.case.findMany({
  where: {
    severity: 'SEVERE',
    familyNotified: false,
  },
  select: {
    id: true,
    caseNumber: true,
    createdAt: true,
    severity: true,
  }
});
```

### Casos con familia notificada pero sin asistencia

```typescript
const familyNoShow = await prisma.case.findMany({
  where: {
    familyNotified: true,
    familyAttended: false,
    lastFamilyNotificationAt: {
      lte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // > 7 días
    }
  }
});
```

### Casos con acuerdos firmados

```typescript
const casesWithAgreements = await prisma.case.findMany({
  where: {
    familyAgreementSigned: true,
  }
});
```

## 🔐 Permisos

Solo pueden registrar notificaciones a familia:
- ✅ **DIRECTOR**
- ✅ **PSICOLOGO_CAP** (Comisión de Convivencia)
- ✅ **ADMIN**
- ✅ **SUPER_ADMIN**

Los profesores (PROFESOR) **NO** pueden registrar notificaciones a familia.

## 📝 Flujo de Trabajo Típico

### 1. Crear Caso
```
Director crea caso de violencia SEVERE
```

### 2. Notificación Inmediata
```
Director registra: "Llamada a madre - 10:30 AM"
Método: PHONE_CALL
Notas: "Informé del incidente, solicitó reunión urgente"
```

### 3. Asistencia de Familia
```
Director actualiza: "Madre asistió - 14:00 PM"
Asistió: ✅ Sí
Notas: "Mostró preocupación, dispuesta a colaborar"
```

### 4. Firma de Acuerdo
```
Director actualiza: "Acuerdo firmado - 14:30 PM"
Acuerdo: ✅ Firmado
Detalles: "Se compromete a:
- Llevar a terapia psicológica semanal
- Reuniones quincenales con director
- Supervisar tareas escolares diariamente"
```

### 5. Seguimiento (Opcional)
```
Si familia no cumple → Nuevo intento de notificación
Si cumple → Seguimiento en anexos del caso
```

## 🚀 Ventajas del Sistema

### 1. **Performance Optimizado**
- Queries rápidas con índices en campos booleanos
- Sin necesidad de parsear JSON para filtros simples

### 2. **Historial Completo**
- Registro de todos los intentos
- Múltiples familiares contactados
- Evidencia legal de cumplimiento

### 3. **Flexibilidad**
- Agregar campos sin migración (JSON)
- Soporta diferentes métodos de notificación
- Extensible para futuros requerimientos

### 4. **Reporting**
- Estadísticas agregadas fáciles
- Identificar casos problemáticos
- Métricas de cumplimiento de protocolo

### 5. **Compliance Legal**
- Evidencia de notificación oportuna
- Registro de acuerdos firmados
- Trazabilidad completa del proceso

## 📌 TODOs Futuros

- [ ] Implementar job cron para alertas automáticas
- [ ] Agregar notificaciones por email automáticas a familia
- [ ] Agregar firma digital para acuerdos
- [ ] Integrar con sistema de SMS para notificaciones masivas
- [ ] Dashboard de estadísticas de notificaciones
- [ ] Exportar reporte de notificaciones para auditoría

## 🐛 Troubleshooting

### Error: "No autorizado"
- Verificar que el usuario tenga rol adecuado (DIRECTOR, PSICOLOGO_CAP, ADMIN)

### No aparece el botón de notificaciones
- Verificar que el componente esté importado correctamente
- Verificar que se pase el `caseId` correcto

### Las notificaciones no se guardan
- Verificar que los campos requeridos estén completos
- Revisar la consola del navegador para errores
- Verificar permisos del usuario

### Alertas no se generan
- Las alertas automáticas requieren implementación de job cron (pendiente)
- Por ahora, las alertas deben crearse manualmente

## 📚 Referencias

- [Protocolo de Prevención y Actuación](../docs/PROTOCOLOS.md)
- [Tipos de Alerta](../prisma/schema.prisma#AlertType)
- [API Endpoints](../src/app/api/cases/[id]/family-notifications/route.ts)
