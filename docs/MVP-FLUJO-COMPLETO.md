# Flujo Completo del MVP - Sistema de Gestión de Casos de Violencia Escolar

**Versión:** 1.0
**Fecha:** 2025-01-27
**Proyecto:** CEMSE-IA - Alerta Escolar

---

## Índice

1. [Preparación Inicial del Sistema](#1-preparación-inicial-del-sistema)
2. [Configuración de Usuarios y Roles](#2-configuración-de-usuarios-y-roles)
3. [Flujo Completo de un Caso](#3-flujo-completo-de-un-caso)
4. [Módulos Funcionales del MVP](#4-módulos-funcionales-del-mvp)
5. [Checklist de Testing del MVP](#5-checklist-de-testing-del-mvp)

---

## 1. Preparación Inicial del Sistema

### 1.1. Setup de Infraestructura

**Pre-requisitos:**
- Base de datos PostgreSQL configurada
- Supabase Auth configurado
- Variables de entorno establecidas

**Verificación:**
```bash
npm run dev
# El sistema debe iniciar correctamente en http://localhost:3000
```

### 1.2. Creación del Usuario SUPER_ADMIN (Primer Usuario)

El primer usuario del sistema debe ser creado manualmente y asignado como SUPER_ADMIN:

**Pasos:**
1. Registrarse en `/sign-up` con email institucional
2. Actualizar el rol en la base de datos:
```sql
UPDATE "Profile"
SET role = 'SUPER_ADMIN'
WHERE email = 'tu-email@ejemplo.com';
```

3. Cerrar sesión y volver a iniciar
4. Verificar que tienes acceso completo al sistema

---

## 2. Configuración de Usuarios y Roles

### 2.1. Creación de Escuelas

**Actor:** SUPER_ADMIN

**Pasos:**
1. Navegar a `/admin/schools` (o sección de administración de escuelas)
2. Click en "Nueva Escuela"
3. Completar formulario:
   - Nombre: "Unidad Educativa San Simón"
   - Código: "UE-001"
   - Tipo: FISCAL / PARTICULAR / CONVENIO
   - Dirección: "Av. Principal 123"
   - Distrito: "Distrito 1"
   - Teléfono: "4-1234567"
   - Email: "ue.sansimon@ejemplo.com"
4. Guardar

**Resultado:** Escuela creada y disponible para asignación de usuarios

### 2.2. Creación de Usuarios por Rol

#### 2.2.1. Director de Unidad Educativa (DIRECCION_UE)

**Actor:** SUPER_ADMIN

**Pasos:**
1. Navegar a `/admin/users`
2. Click en "Nuevo Usuario"
3. Completar:
   - Email: director@ue-sansimon.edu.bo
   - Nombre: Juan Pérez
   - Rol: DIRECCION_UE
   - Escuela: Unidad Educativa San Simón
4. El sistema envía invitación por email
5. Director accede con credenciales temporales
6. Cambia contraseña en primer acceso

**Resultado:** Director puede acceder a su dashboard y gestionar casos de su escuela

#### 2.2.2. Docente (DOCENTE)

**Actor:** SUPER_ADMIN o DIRECCION_UE

**Pasos:**
1. Navegar a `/admin/users`
2. Click en "Nuevo Usuario"
3. Completar:
   - Email: profesor.maria@ue-sansimon.edu.bo
   - Nombre: María González
   - Rol: DOCENTE
   - Escuela: Unidad Educativa San Simón
4. Guardar

**Resultado:** Docente puede registrar casos iniciales

#### 2.2.3. Usuarios DDE (ADMIN, DDE_SUPERVISOR, DDE_ANALYST)

**Actor:** SUPER_ADMIN

**Pasos:**
1. Navegar a `/admin/users`
2. Click en "Nuevo Usuario"
3. Completar:
   - Email: supervisor@dde-cochabamba.gob.bo
   - Nombre: Carlos Rodríguez
   - Rol: DDE_SUPERVISOR
   - Escuela: (Dejar en blanco - acceso departamental)
4. Guardar

**Resultado:** Usuario DDE puede ver casos consolidados de todas las escuelas

#### 2.2.4. Usuarios Externos (DNA_EXTERNAL, SLIM_EXTERNAL, SALUD_EXTERNAL, FELCN_EXTERNAL)

**Actor:** SUPER_ADMIN

**Pasos:**
1. Navegar a `/admin/users`
2. Click en "Nuevo Usuario"
3. Completar:
   - Email: respuesta@dna-cbba.gob.bo
   - Nombre: Ana Fernández (DNA Cochabamba)
   - Rol: DNA_EXTERNAL
   - Escuela: (Dejar en blanco)
4. Guardar

**Resultado:** Usuario externo puede acceder a `/external/referrals` y responder derivaciones

### 2.3. Verificación de Accesos

Probar el login con cada usuario creado y verificar:
- ✅ Dashboard correcto según rol
- ✅ Permisos de visualización correctos
- ✅ Acciones disponibles según rol

---

## 3. Flujo Completo de un Caso

### 3.1. PASO 1: Registro Inicial por Docente

**Actor:** DOCENTE (María González)

**Contexto:** La docente recibe información de un estudiante sobre un incidente de acoso verbal en el patio

**Pasos:**
1. Login en `/sign-in`
2. Navegar al Dashboard (muestra escuela y casos activos)
3. Click en "Registrar Nuevo Caso"
4. Completar Formulario Paso 1 - Información Básica:
   - Fecha del incidente: 2025-01-26
   - Hora del incidente: 10:30
   - Ubicación: Patio/Instalaciones
   - Tipo de violencia: PSICOLOGICA
   - Descripción breve: "Estudiante reporta acoso verbal reiterado durante recreos"
5. Click "Siguiente"

6. Completar Formulario Paso 2 - Personas Involucradas:
   - **Víctima:**
     - Nombre: Pedro Ramírez (opcional)
     - RUDE: 2025-CB-001-123
     - Edad: 12 años
     - Grado: 6to de Primaria
   - **Agresor:**
     - Nombre: [Otro estudiante]
     - Edad estimada: 13 años
     - Grado: 1ro de Secundaria
     - Relación: Estudiante de la misma escuela
   - **Testigos:** "Varios estudiantes del 6to grado presenciaron el incidente"
7. Click "Siguiente"

8. Completar Formulario Paso 3 - Evaluación Inicial:
   - Gravedad: MEDIUM
   - Prioridad: MEDIUM
   - Nivel de Riesgo: MEDIUM
   - ¿Hay evidencias?: Sí → Cargar capturas de mensajes (si aplica)
9. Click "Registrar Caso"

**Resultado:**
- ✅ Sistema genera código único: `CASO-2025-001`
- ✅ Sistema notifica automáticamente al DIRECCION_UE
- ✅ Sistema crea evento: "Caso creado por María González el 27/01/2025"
- ✅ Docente ve el caso en su lista con estado "REGISTRADO"

### 3.2. PASO 2: Revisión y Valoración por Dirección

**Actor:** DIRECCION_UE (Juan Pérez)

**Pasos:**
1. Recibe notificación in-app y por email
2. Accede al Dashboard → Ve alerta "1 caso nuevo requiere atención"
3. Click en el caso `CASO-2025-001`
4. Revisa información registrada por la docente
5. Completa valoración de riesgo (checklist automático):
   - ¿Es reiterado?: Sí
   - ¿Hay lesiones físicas?: No
   - ¿Involucra violencia sexual?: No
   - ¿Hay riesgo inmediato?: No
   - Sistema calcula: Riesgo MEDIO confirmado
6. Actualiza información si necesario:
   - Agrega detalles adicionales
   - Sube evidencias adicionales (actas, testimonios)
7. Cambia estado a "EN_REVISION"
8. Click "Guardar Cambios"

**Resultado:**
- ✅ Caso actualizado con información completa
- ✅ Sistema crea evento: "Caso revisado por Juan Pérez"
- ✅ **Alerta SLA:** Sistema inicia contador de 24 horas para derivación obligatoria

### 3.3. PASO 3: Derivación a Institución Externa

**Actor:** DIRECCION_UE (Juan Pérez)

**Escenario:** El caso requiere intervención externa (DNA para casos de menores)

**Pasos:**
1. Dentro del caso `CASO-2025-001`
2. Navegar a pestaña "Derivaciones"
3. Click en "Nueva Derivación"
4. Completar formulario:
   - Tipo de derivación: DNA (Defensoría de la Niñez y Adolescencia)
   - Destino específico: "DNA Cochabamba - Zona Norte"
   - Razón: "Caso de acoso psicológico reiterado a menor de edad. Requiere intervención especializada y seguimiento psicosocial"
   - Plazo de respuesta: 15 días (calculado automáticamente)
   - ¿Enviar alerta automática?: Sí (para casos graves)
5. Sistema genera plantilla de documento prellenada
6. Revisar documento generado
7. Adjuntar evidencias (si aplica)
8. Click "Enviar Derivación"

**Resultado:**
- ✅ Sistema crea derivación con estado "SENT"
- ✅ Sistema registra fecha/hora de envío
- ✅ Sistema inicia contador SLA de respuesta
- ✅ Sistema notifica al usuario DNA_EXTERNAL
- ✅ Sistema actualiza estado del caso a "DERIVADO"
- ✅ Sistema crea evento: "Derivación enviada a DNA por Juan Pérez"
- ✅ **Alerta SLA de 24h:** Sistema cancela alerta (derivación realizada a tiempo)

**Nota:** Si el caso fuera de violencia SEXUAL, el sistema crearía derivación automática a DNA/SLIM según edad de la víctima

### 3.4. PASO 4: Creación del Plan de Protección

**Actor:** DIRECCION_UE (Juan Pérez)

**Contexto:** Mientras se espera respuesta de DNA, se debe crear un plan de protección inmediato

**Pasos:**
1. Dentro del caso `CASO-2025-001`
2. Navegar a pestaña "Protección"
3. Click en "Crear Plan de Protección"
4. El sistema crea un plan vacío
5. Click en "Agregar Medida"
6. **Medida Académica #1:**
   - Tipo: Académica
   - Descripción: "Flexibilidad en entregas de tareas si el estudiante se encuentra afectado emocionalmente"
   - Responsable: "Prof. María González"
   - Plazo: 2025-02-28
   - Estado: PENDING
7. Click "Agregar Medida"

8. **Medida Ambiental #1:**
   - Tipo: Ambiental
   - Descripción: "Supervisión reforzada durante recreos en zona de patio donde ocurrieron incidentes"
   - Responsable: "Inspectores de turno"
   - Plazo: 2025-02-15
   - Estado: PENDING
9. Click "Agregar Medida"

10. **Medida Psicosocial #1:**
    - Tipo: Psicosocial
    - Descripción: "Sesiones de apoyo psicológico con psicólogo escolar (2 veces por semana)"
    - Responsable: "Lic. Roberto Méndez (Psicólogo)"
    - Plazo: 2025-03-31
    - Notas: "Coordinar con familia para sesiones"
    - Estado: PENDING
11. Click "Agregar Medida"

12. **Medida Psicosocial #2:**
    - Tipo: Psicosocial
    - Descripción: "Reunión con familia de la víctima para informar acciones y plan de apoyo"
    - Responsable: "Director Juan Pérez"
    - Plazo: 2025-02-01
    - Estado: IN_PROGRESS
13. Guardar plan

**Resultado:**
- ✅ Plan de protección creado con 4 medidas
- ✅ Sistema crea evento: "Plan de Protección creado"
- ✅ Sistema genera alertas en fechas de control
- ✅ Director puede hacer seguimiento del cumplimiento

### 3.5. PASO 5: Respuesta de Institución Externa (Contra-referencia)

**Actor:** DNA_EXTERNAL (Ana Fernández)

**Contexto:** DNA ha atendido el caso y envía respuesta formal

**Pasos:**
1. Login en sistema con rol DNA_EXTERNAL
2. Dashboard muestra "1 derivación pendiente de respuesta"
3. Navegar a `/external/referrals`
4. Click en caso `CASO-2025-001`
5. Revisar información del caso (datos anonimizados según protocolo)
6. Click en "Responder Derivación"
7. Completar formulario de contra-referencia:
   - **Acciones Tomadas:**
     ```
     Se realizaron las siguientes intervenciones:

     1. Entrevista psicosocial con el menor (fecha: 30/01/2025)
     2. Entrevista con familia del menor (fecha: 31/01/2025)
     3. Evaluación de riesgo psicosocial (Riesgo MEDIO confirmado)
     4. Apertura de expediente de seguimiento DNA N° 2025-DNA-045

     Acciones programadas:
     - Seguimiento quincenal con familia
     - Articulación con SLIM para intervención familiar
     - Derivación a terapia psicológica externa (Centro de Salud Zona Norte)
     ```
   - **Recomendaciones para la Institución Educativa:**
     ```
     1. Continuar con Plan de Protección implementado
     2. Reforzar supervisión en espacios de recreo
     3. Implementar talleres de convivencia pacífica con grupo curso
     4. Mantener comunicación constante con familia
     5. Informar mensualmente a DNA sobre evolución del caso

     Próxima reunión de seguimiento: 15/02/2025
     ```
8. Adjuntar documentos (opcional):
   - Informe técnico DNA
   - Constancia de intervención
9. Click "Enviar Contra-referencia"

**Resultado:**
- ✅ Sistema registra contra-referencia con fecha
- ✅ Sistema actualiza estado de derivación a "RESPONDED"
- ✅ Sistema cierra contador SLA de respuesta
- ✅ Sistema notifica al DIRECCION_UE
- ✅ Sistema crea evento: "Contra-referencia registrada por DNA"
- ✅ Contra-referencia visible en pestaña "Derivaciones" del caso

### 3.6. PASO 6: Seguimiento del Plan de Protección

**Actor:** DIRECCION_UE (Juan Pérez)

**Contexto:** Han pasado 2 semanas, se debe actualizar el estado de las medidas

**Pasos:**
1. Acceder al caso `CASO-2025-001`
2. Ir a pestaña "Protección"
3. Ver listado de medidas y su estado actual
4. **Actualizar Medida Psicosocial #2:**
   - Cambiar estado de "IN_PROGRESS" a "COMPLETED"
   - El sistema registra la actualización
5. **Actualizar Medida Ambiental #1:**
   - Cambiar estado a "IN_PROGRESS"
   - Se está ejecutando supervisión reforzada
6. **Actualizar Medida Psicosocial #1:**
   - Cambiar estado a "IN_PROGRESS"
   - Estudiante asiste a sesiones regularmente
7. Sistema envía recordatorio:
   - "La medida 'Flexibilidad en entregas' vence en 2 días"

**Resultado:**
- ✅ Plan de protección actualizado
- ✅ Sistema registra cambios en historial
- ✅ Sistema crea eventos de actualización
- ✅ Sistema genera alertas para medidas próximas a vencer

### 3.7. PASO 7: Integración de Indicaciones Médicas (si aplica)

**Actor:** SALUD_EXTERNAL

**Contexto:** Si el caso involucra lesiones o requiere atención médica

**Pasos:**
1. Usuario SALUD_EXTERNAL accede al caso derivado
2. Revisa Plan de Protección existente
3. Agrega indicaciones médicas:
   - "Reposo relativo por estrés post-traumático"
   - "Evitar actividades físicas intensas por 1 mes"
   - "Seguimiento médico quincenal"
4. Sistema notifica a DIRECCION_UE
5. Director incorpora indicaciones al plan de protección

**Resultado:**
- ✅ Indicaciones médicas integradas al plan
- ✅ Sistema crea evento de actualización

### 3.8. PASO 8: Cierre del Caso

**Actor:** DIRECCION_UE (Juan Pérez)

**Contexto:** Después de 3 meses de seguimiento, el caso ha sido resuelto satisfactoriamente

**Pasos:**
1. Acceder al caso `CASO-2025-001`
2. Verificar:
   - ✅ Todas las medidas del plan de protección están COMPLETADAS
   - ✅ DNA ha dado conformidad al seguimiento
   - ✅ Familia y estudiante satisfechos con intervención
   - ✅ No se han registrado nuevos incidentes
3. Click en "Cambiar Estado" → Seleccionar "CERRADO"
4. Agregar notas de cierre:
   ```
   Caso cerrado satisfactoriamente después de 3 meses de seguimiento.

   Resumen:
   - Plan de Protección ejecutado al 100%
   - Estudiante recibió 12 sesiones de apoyo psicológico
   - DNA dio seguimiento quincenal
   - No se registraron nuevos incidentes
   - Familia agradece intervención oportuna

   Recomendaciones de prevención:
   - Mantener talleres de convivencia en toda la U.E.
   - Fortalecer supervisión en recreos
   ```
5. Click "Cerrar Caso"

**Resultado:**
- ✅ Caso marcado como "CERRADO"
- ✅ Sistema archiva el caso (permanece en registros)
- ✅ Sistema genera reporte final automático
- ✅ Sistema crea evento: "Caso cerrado por Juan Pérez"
- ✅ Métricas del dashboard se actualizan
- ✅ Caso aparece en estadísticas de casos resueltos

---

## 4. Módulos Funcionales del MVP

### 4.1. Gestión de Casos ✅
- Registro inicial (wizard multi-paso)
- Edición y actualización
- Visualización con permisos según rol
- Estados del caso (REGISTRADO, EN_REVISION, DERIVADO, CERRADO)
- Historial de cambios (eventos)

### 4.2. Derivaciones ✅
- Creación manual de derivaciones
- Derivación automática (violencia sexual → DNA/SLIM)
- Generación de documentos (plantillas)
- Tracking de SLA
- Acuse de recibo

### 4.3. Contra-referencias ✅
- Registro de respuestas por instituciones externas
- Visualización de acciones tomadas
- Recomendaciones para la U.E.
- Timeline de respuesta
- Adjuntos de documentos

### 4.4. Plan de Protección ✅ (RECIÉN IMPLEMENTADO)
- Creación y gestión de planes
- Tres tipos de medidas:
  - Académicas
  - Ambientales
  - Psicosociales
- Estados de medidas (PENDING, IN_PROGRESS, COMPLETED)
- Asignación de responsables
- Fechas de control
- Integración con indicaciones médicas
- Seguimiento y actualización

### 4.5. Sistema de Roles y Permisos ✅
- SUPER_ADMIN
- ADMIN, DDE_SUPERVISOR, DDE_ANALYST
- DIRECCION_UE
- DOCENTE
- DNA_EXTERNAL, SLIM_EXTERNAL, SALUD_EXTERNAL, FELCN_EXTERNAL, MP_EXTERNAL
- Control de acceso basado en rol y escuela
- Anonimización de datos según rol

### 4.6. Dashboard por Rol ✅
- Dashboard principal (DIRECCION_UE, DOCENTE)
- Dashboard externo (roles externos)
- Dashboard DDE (supervisores y analistas)
- Métricas y estadísticas
- Acciones rápidas

### 4.7. Sistema de Alertas (PARCIAL - Pendiente automatización completa)
- Alerta SLA 24 horas (derivación obligatoria)
- Alertas de vencimiento de medidas de protección
- Alertas de respuestas pendientes
- **Pendiente:** Automatización completa de reglas SLA

### 4.8. Auditoría y Trazabilidad ✅
- Sistema de eventos (logCreate, logUpdate)
- Historial de cambios
- Trazabilidad de acciones
- Registro de accesos

---

## 5. Checklist de Testing del MVP

### 5.1. Setup Inicial
- [ ] Base de datos configurada correctamente
- [ ] Supabase Auth funcionando
- [ ] Variables de entorno establecidas
- [ ] Aplicación inicia sin errores
- [ ] SUPER_ADMIN creado y puede acceder

### 5.2. Gestión de Escuelas
- [ ] Crear escuela FISCAL
- [ ] Crear escuela PARTICULAR
- [ ] Editar información de escuela
- [ ] Ver listado de escuelas

### 5.3. Gestión de Usuarios
- [ ] Crear usuario DIRECCION_UE
- [ ] Crear usuario DOCENTE
- [ ] Crear usuario DDE_SUPERVISOR
- [ ] Crear usuario DNA_EXTERNAL
- [ ] Crear usuario SLIM_EXTERNAL
- [ ] Crear usuario SALUD_EXTERNAL
- [ ] Verificar invitaciones por email
- [ ] Verificar cambio de contraseña obligatorio

### 5.4. Flujo de Caso Completo
- [ ] **Docente:** Registrar caso nuevo (wizard completo)
- [ ] **Sistema:** Generar código único de caso
- [ ] **Sistema:** Notificar a DIRECCION_UE
- [ ] **Director:** Ver notificación de nuevo caso
- [ ] **Director:** Revisar y completar información
- [ ] **Director:** Crear derivación a DNA
- [ ] **Sistema:** Notificar a DNA_EXTERNAL
- [ ] **DNA:** Ver derivación en dashboard externo
- [ ] **DNA:** Responder con contra-referencia
- [ ] **Sistema:** Notificar a DIRECCION_UE
- [ ] **Director:** Ver contra-referencia en caso
- [ ] **Director:** Crear Plan de Protección
- [ ] **Director:** Agregar medidas académicas
- [ ] **Director:** Agregar medidas ambientales
- [ ] **Director:** Agregar medidas psicosociales
- [ ] **Director:** Actualizar estado de medidas
- [ ] **Sistema:** Enviar recordatorios de medidas próximas a vencer
- [ ] **Director:** Cerrar caso

### 5.5. Derivaciones Automáticas
- [ ] Crear caso de violencia SEXUAL con víctima < 18 años
- [ ] **Sistema:** Crear derivación automática a DNA
- [ ] Crear caso de violencia SEXUAL con víctima >= 18 años
- [ ] **Sistema:** Crear derivación automática a SLIM

### 5.6. Permisos y Seguridad
- [ ] DOCENTE NO puede crear derivaciones
- [ ] DOCENTE NO puede ver casos de otras escuelas
- [ ] DIRECCION_UE solo ve casos de su escuela
- [ ] DDE_SUPERVISOR ve casos de todas las escuelas
- [ ] DNA_EXTERNAL solo ve casos derivados a DNA
- [ ] Datos sensibles anonimizados para roles externos

### 5.7. Plan de Protección
- [ ] Director puede crear plan de protección
- [ ] Agregar medida académica funciona
- [ ] Agregar medida ambiental funciona
- [ ] Agregar medida psicosocial funciona
- [ ] Actualizar estado de medida funciona
- [ ] Eliminar medida funciona
- [ ] SALUD_EXTERNAL puede agregar indicaciones médicas

### 5.8. Dashboard y Navegación
- [ ] Dashboard DIRECCION_UE muestra métricas correctas
- [ ] Dashboard DOCENTE muestra solo sus casos
- [ ] Dashboard DDE muestra consolidado departamental
- [ ] Dashboard externo muestra derivaciones pendientes
- [ ] Navegación entre tabs funciona
- [ ] Links y botones funcionan correctamente

### 5.9. Alertas SLA (Pendiente automatización)
- [ ] Alerta a las 20 horas sin derivación (manual por ahora)
- [ ] Alerta crítica a las 24 horas sin derivación (manual)
- [ ] Recordatorio de medidas próximas a vencer

### 5.10. Auditoría
- [ ] Eventos se registran correctamente
- [ ] Historial de cambios visible
- [ ] Logs de auditoría accesibles por SUPER_ADMIN

---

## 6. Módulos NO Incluidos en MVP (Próximas Fases)

Los siguientes módulos están documentados pero NO forman parte del MVP actual:

- ❌ **Plan CAP** (Comisiones y Actividades Preventivas)
- ❌ **Submódulo de Drogas** (FELCN, inventarios, alertas de cierre de jornada)
- ❌ **Submódulo de Lesiones/Urgencias** específico
- ❌ **Submódulo de Ciberacoso** específico
- ❌ **Sistema de Alertas SLA** automatizado completo
- ❌ **Biblioteca y Sensibilización**
- ❌ **Reportes y Analítica** avanzada
- ❌ **Soft Delete** de casos (solo SUPER_ADMIN)
- ❌ **Gestión de Evidencias** con cadena de custodia
- ❌ **Notificaciones** por WhatsApp Business

---

## 7. Resumen del Estado del MVP

### ✅ Implementado y Funcional:
1. **Sistema de Usuarios y Roles**
2. **Gestión de Escuelas**
3. **Registro y Gestión de Casos**
4. **Derivaciones** (manual y automática)
5. **Contra-referencias**
6. **Plan de Protección** (completo)
7. **Dashboard por Rol**
8. **Auditoría básica**

### 🔄 Parcialmente Implementado:
1. **Sistema de Alertas SLA** (lógica presente, automatización pendiente)

### ❌ Pendiente para Próximas Fases:
1. Plan CAP
2. Submódulos especializados (Drogas, Ciberacoso, etc.)
3. Biblioteca y Sensibilización
4. Reportes avanzados
5. Notificaciones multi-canal

---

## 8. Conclusión

Con el MVP actual puedes:
1. ✅ **Crear escuelas y usuarios** con diferentes roles
2. ✅ **Registrar casos** de violencia escolar desde docentes
3. ✅ **Revisar y validar** casos desde dirección
4. ✅ **Derivar** casos a instituciones externas
5. ✅ **Recibir contra-referencias** de instituciones
6. ✅ **Crear y gestionar** Planes de Protección completos
7. ✅ **Hacer seguimiento** del cumplimiento de medidas
8. ✅ **Cerrar** casos satisfactoriamente
9. ✅ **Auditar** todas las acciones realizadas

**El flujo completo de un caso está funcional de principio a fin.**

---

**Fin del Documento**
