# Plan de Implementación - Sistema Alerta Escolar

## Resumen Ejecutivo
Este documento detalla el plan de implementación para completar las funcionalidades críticas del Sistema Alerta Escolar, organizadas en 4 sprints de 2 semanas cada uno.

## Sprint 1: Fundamentos Críticos (Semanas 1-2)
### Prioridad: CRÍTICA
Estos componentes son esenciales para el funcionamiento seguro y correcto del sistema.

### 1.1 Sistema de Roles y Permisos (RBAC/ABAC)
**Objetivo:** Implementar un sistema completo de gestión de accesos y permisos.

**Tareas Específicas:**
- [ ] Crear modelo `RolAlterno` en `prisma/schema.prisma`
  - Psicólogo/CAP como rol alterno cuando director es presunto agresor
  - Activación automática basada en condiciones
- [ ] Implementar permisos por ámbito
  - Unidad Educativa
  - Distrito
  - DDE (Dirección Departamental de Educación)
  - Departamental
- [ ] Protocolo de traspaso de director
  - Tabla `ProtocoloTraspaso` con campos de auditoría
  - Transferencia de casos pendientes
  - Registro histórico de cambios
- [ ] Restricciones de acceso para profesores
  - Solo pueden ver casos donde son parte involucrada
  - Sin acceso a historial completo

**Archivos a modificar/crear:**
- `prisma/schema.prisma` - Nuevos modelos
- `src/lib/rbac.ts` - Lógica de control de acceso
- `src/lib/rol-alterno.ts` - Gestión de roles alternos
- `src/app/api/users/traspaso/route.ts` - API de traspaso

### 1.2 Sistema de Derivaciones Automáticas
**Objetivo:** Automatizar las derivaciones según protocolos legales.

**Tareas Específicas:**
- [ ] Reglas de derivación para violencia sexual
  - Si edad < 18 años → DNA automático
  - Si edad >= 18 años → SLIM automático
- [ ] Alertas automáticas a instituciones
  - DDE para casos graves
  - DNA para casos que lo requieran
- [ ] Plantillas pre-completadas
  - Formularios de derivación con datos del caso
  - Generación automática de oficios

**Archivos a crear:**
- `src/lib/derivaciones-automaticas.ts`
- `src/app/api/derivaciones/route.ts`
- `src/components/derivaciones/PlantillasDerivacion.tsx`

### 1.3 Clasificación Automática con IA (MVP)
**Objetivo:** Implementar un sistema básico de clasificación usando IA.

**Tareas Específicas:**
- [ ] Integración con API de IA (OpenAI/Claude)
- [ ] Clasificador de gravedad (leve/medio/grave)
- [ ] Sugerencias de acciones preventivas
- [ ] Opción de ajuste manual por director
- [ ] Logging de decisiones de IA para auditoría

**Archivos a crear:**
- `src/lib/ai-classification.ts`
- `src/lib/ai-config.ts`
- `src/components/cases/AIClassificationPanel.tsx`
- `.env` - Variables de configuración de IA

### 1.4 Auditoría y Trazabilidad Mejorada
**Objetivo:** Registrar todas las acciones críticas del sistema.

**Tareas Específicas:**
- [ ] Registro de responsables en cada etapa
- [ ] Cadena de custodia de evidencias
  - Hash de archivos
  - Control de acceso estricto
- [ ] Registro de cambios en edición de casos
- [ ] Eliminación lógica con justificación (solo Superadmin)
- [ ] Auditoría de accesos (IP, dispositivo, sesión)

**Archivos a modificar/crear:**
- `src/lib/audit-enhanced.ts`
- `src/lib/evidence-custody.ts`
- `prisma/schema.prisma` - Campos de auditoría adicionales

## Sprint 2: Funcionalidades de Alto Impacto (Semanas 3-4)
### Prioridad: ALTA

### 2.1 Submódulo de Drogas
**Objetivo:** Gestionar casos relacionados con drogas según protocolo.

**Tareas Específicas:**
- [ ] Flujo específico para presencia/consumo/intoxicación
- [ ] Integración con FELCN
- [ ] Sistema de custodia de evidencias
- [ ] SLA especial para llegada de FELCN
- [ ] Generación de actas automáticas

**Archivos a crear:**
- `prisma/schema.prisma` - Modelo `CasoDrogas`
- `src/app/api/casos/drogas/route.ts`
- `src/components/cases/DrogasModule.tsx`
- `src/lib/felcn-integration.ts`

### 2.2 Sistema de SLA y Alertas
**Objetivo:** Garantizar cumplimiento de tiempos legales.

**Tareas Específicas:**
- [ ] Configuración de SLA por tipo de caso
  - Denuncia ≤ 24h para casos graves
  - Tiempos personalizados por categoría
- [ ] Sistema de alertas
  - Notificaciones por vencimiento próximo
  - Escalamiento automático
- [ ] Dashboard de cumplimiento de SLA
- [ ] Reportes de tiempos de atención

**Archivos a crear:**
- `src/lib/sla-manager.ts`
- `src/lib/alert-system.ts`
- `src/components/dashboard/SLAMonitor.tsx`

### 2.3 Sistema de Contrarreferencias Completo
**Objetivo:** Gestionar respuestas de instituciones externas.

**Tareas Específicas:**
- [ ] Modelo completo en BD
- [ ] Acuse de recepción automático
- [ ] Seguimiento de SLA de respuesta
- [ ] Integración con línea de tiempo
- [ ] Alertas por falta de respuesta

**Archivos a modificar:**
- `prisma/schema.prisma` - Mejorar modelo `Contrarreferencia`
- `src/app/api/contrarreferencias/route.ts`
- `src/components/cases/ContrarreferenciasPanel.tsx`

### 2.4 Eliminación Lógica con Justificación
**Objetivo:** Implementar eliminación segura de registros.

**Tareas Específicas:**
- [ ] Campo `deletedAt` en todos los modelos
- [ ] Campo `deletionReason` obligatorio
- [ ] Solo Superadmin puede eliminar
- [ ] Auditoría completa de eliminaciones

## Sprint 3: Módulos de Prevención (Semanas 5-6)
### Prioridad: MEDIA

### 3.1 Módulo CAP (Comisión de Convivencia Pacífica)
**Objetivo:** Gestionar actividades preventivas y comisiones.

**Tareas Específicas:**
- [ ] Gestión de Comisiones CAP
- [ ] Sistema de actas digitales con firmas
- [ ] Cronograma de actividades
- [ ] Material de apoyo y talleres
- [ ] Métricas de uso de materiales
- [ ] Análisis cualitativo mensual con IA

**Archivos a crear:**
- `prisma/schema.prisma` - Modelos CAP
- `src/app/api/cap/route.ts`
- `src/components/cap/ComisionCAP.tsx`
- `src/components/cap/ActasDigitales.tsx`
- `src/components/cap/MaterialApoyo.tsx`

### 3.2 Submódulo de Violencia Familiar
**Objetivo:** Gestionar casos de violencia familiar con protocolo específico.

**Tareas Específicas:**
- [ ] Formulario específico para violencia familiar
- [ ] Derivación automática a DNA/SLIM
- [ ] Coordinación con instituciones de protección
- [ ] Seguimiento especializado
- [ ] Indicadores de riesgo

**Archivos a crear:**
- `src/app/api/casos/violencia-familiar/route.ts`
- `src/components/cases/ViolenciaFamiliarModule.tsx`

### 3.3 Dashboard Mejorado con KPIs
**Objetivo:** Proporcionar métricas avanzadas por rol.

**Tareas Específicas:**
- [ ] KPIs diferenciados por rol
- [ ] Mapa de calor por distrito/U.E.
- [ ] Reportes de clasificación por gravedad
- [ ] Tiempo a denuncia (p50/p90)
- [ ] Cumplimiento de SLA
- [ ] Gráficos interactivos con recharts

**Archivos a modificar/crear:**
- `src/components/dashboard/KPIDashboard.tsx`
- `src/components/dashboard/HeatMap.tsx`
- `src/lib/metrics.ts`
- `src/lib/reportes.ts`

## Sprint 4: Funcionalidades Complementarias (Semanas 7-8)
### Prioridad: COMPLEMENTARIA

### 4.1 Biblioteca y Sensibilización
**Objetivo:** Repositorio de recursos educativos y preventivos.

**Tareas Específicas:**
- [ ] Repositorio de protocolos y guías
- [ ] Sistema de versionado de materiales
- [ ] Búsqueda por etiquetas
- [ ] Métricas de uso (visualizaciones, descargas)
- [ ] Recomendaciones personalizadas con IA

**Archivos a crear:**
- `src/app/api/biblioteca/route.ts`
- `src/components/biblioteca/BibliotecaDigital.tsx`
- `src/lib/recomendaciones-ia.ts`

### 4.2 Sistema de Notificaciones Completo
**Objetivo:** Comunicación efectiva con todos los actores.

**Tareas Específicas:**
- [ ] Notificaciones in-app en tiempo real
- [ ] Integración con correo electrónico
- [ ] Configuración de reglas de alerta
- [ ] Escalamiento por tiempos
- [ ] Preferencias de notificación por usuario

**Archivos a crear:**
- `src/lib/notifications.ts`
- `src/lib/email-service.ts`
- `src/components/notifications/NotificationCenter.tsx`

### 4.3 Reportería Avanzada
**Objetivo:** Generación de reportes comprensivos.

**Tareas Específicas:**
- [ ] Reportes con narrativa de IA
- [ ] Exportación anonimizada (PDF/CSV/XLSX)
- [ ] Reportes programados
- [ ] Análisis de tendencias

**Archivos a crear:**
- `src/lib/export-service.ts`
- `src/lib/report-generator.ts`

## Consideraciones Técnicas

### Stack Tecnológico
- **Frontend:** Next.js 14+ con App Router
- **Backend:** API Routes de Next.js
- **Base de Datos:** PostgreSQL con Prisma ORM
- **Autenticación:** NextAuth.js
- **IA:** OpenAI API o Claude API
- **Gráficos:** Recharts
- **Notificaciones:** Pusher o Socket.io
- **Email:** Resend o SendGrid

### Seguridad
- Encriptación de datos sensibles
- Autenticación de dos factores para roles críticos
- Logs de auditoría inmutables
- Backup automático diario
- Cumplimiento con normativas de protección de datos

### Testing
- Tests unitarios para lógica crítica
- Tests de integración para flujos principales
- Tests de seguridad para vulnerabilidades OWASP
- Tests de rendimiento para operaciones masivas

### Despliegue
- Ambiente de desarrollo
- Ambiente de staging para pruebas
- Ambiente de producción con alta disponibilidad
- CI/CD pipeline automatizado

## Métricas de Éxito

### Sprint 1
- 100% de casos tienen trazabilidad completa
- Derivaciones automáticas funcionando sin intervención manual
- Clasificación IA con 80%+ de precisión

### Sprint 2
- SLA cumplido en 95%+ de casos
- Submódulo de drogas operativo
- Sistema de contrarreferencias activo

### Sprint 3
- Módulo CAP en uso por 50%+ de U.E.
- Dashboard con métricas en tiempo real
- Reducción de 30% en tiempo de gestión de casos

### Sprint 4
- Biblioteca con 100+ recursos
- Sistema de notificaciones con 99%+ de entrega
- Reportes automáticos generados mensualmente

## Riesgos y Mitigaciones

### Riesgo 1: Resistencia al cambio
**Mitigación:** Capacitación progresiva y acompañamiento

### Riesgo 2: Integración con sistemas externos
**Mitigación:** APIs mock para desarrollo, coordinación temprana con instituciones

### Riesgo 3: Volumen de datos
**Mitigación:** Arquitectura escalable, índices de BD optimizados

### Riesgo 4: Cumplimiento legal
**Mitigación:** Revisión legal continua, adaptabilidad del sistema

## Próximos Pasos Inmediatos

1. **Día 1-2:** Setup del ambiente de desarrollo
2. **Día 3-5:** Implementación de roles y permisos
3. **Día 6-8:** Sistema de derivaciones automáticas
4. **Día 9-10:** Integración con IA para clasificación
5. **Día 11-14:** Testing y ajustes del Sprint 1

## Equipo Recomendado

- **1 Tech Lead:** Arquitectura y decisiones técnicas
- **2 Desarrolladores Full Stack:** Implementación de funcionalidades
- **1 Especialista en IA:** Integración y optimización de modelos
- **1 QA Engineer:** Testing y aseguramiento de calidad
- **1 DevOps:** Infraestructura y despliegue
- **1 Product Owner:** Validación de requerimientos

## Conclusión

Este plan de implementación está diseñado para entregar valor incremental cada 2 semanas, priorizando las funcionalidades críticas para la seguridad y bienestar de los estudiantes. La arquitectura modular permite adaptaciones según las necesidades emergentes sin comprometer la estabilidad del sistema.