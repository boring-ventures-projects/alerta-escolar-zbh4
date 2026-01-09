# Resumen del Flujo de Casos - Todas las Rutas Posibles

Este documento proporciona un resumen completo de cómo funciona el flujo de casos desde su creación hasta su finalización, incluyendo todas las rutas posibles que un caso puede tomar.

## 📋 Tabla de Contenidos

1. [Estados del Caso](#estados-del-caso)
2. [Flujo de Creación](#flujo-de-creación)
3. [Rutas Posibles de un Caso](#rutas-posibles-de-un-caso)
4. [Estados Finales](#estados-finales)
5. [Acciones Automáticas](#acciones-automáticas)
6. [Diagrama de Flujo Completo](#diagrama-de-flujo-completo)

---

## Estados del Caso

El sistema utiliza los siguientes estados para rastrear el progreso de un caso:

### Estados Principales

1. **REGISTERED** (Registrado)
   - Estado inicial después de crear el caso
   - El caso está listo para revisión

2. **CLASSIFIED** (Clasificado)
   - El caso ha sido clasificado (por IA o manualmente)
   - Se ha asignado severidad (LIGHT, MEDIUM, SEVERE)

3. **RISK_ASSESSED** (Valoración de Riesgo)
   - Se ha completado la valoración de riesgo
   - Se ha determinado nivel de riesgo (LOW, MEDIUM, HIGH, CRITICAL)

4. **REFERRED** (Derivado)
   - Se ha creado una derivación a institución externa
   - Puede ser automática o manual

5. **PROTECTION_PLAN_ACTIVE** (Plan de Protección Activo)
   - Se ha activado un plan de protección para la víctima

6. **FOLLOW_UP** (Seguimiento)
   - El caso está en proceso de seguimiento activo

7. **AWAITING_COUNTER_REFERRAL** (Esperando Contrarreferencia)
   - Se espera respuesta de institución externa

8. **RESOLVED** (Resuelto)
   - El caso ha sido resuelto
   - Puede requerir más seguimiento

9. **CLOSED** (Cerrado)
   - El caso está completamente cerrado
   - No requiere más acciones

10. **ARCHIVED** (Archivado)
    - Estado final del caso
    - Solo lectura

---

## Flujo de Creación

### Paso 1: Creación del Caso

**Quién puede crear:**
- PROFESOR (casos básicos)
- DIRECTOR (casos completos)
- PSICOLOGO_CAP (casos completos)
- ADMIN/SUPER_ADMIN (cualquier caso)

**Proceso:**
1. Usuario completa formulario con:
   - Detalles del incidente
   - Tipo de violencia
   - Información de víctima y agresor
   - Testigos y evidencias

2. Opcional: Clasificación con IA
   - Sugerencias de severidad, prioridad y nivel de riesgo

3. Al guardar:
   - Se genera número único: `CASE-YYYY-NNNN`
   - Estado inicial: **REGISTERED**
   - Se ejecutan acciones automáticas

### Paso 2: Acciones Automáticas al Crear

#### A. Evaluación de Rol Alterno
**Condición:** Director identificado como agresor

**Acción:**
- Buscar candidato para rol alterno (en orden):
  1. PSICOLOGO_CAP de la misma unidad educativa
  2. ADMIN
  3. PROFESOR más antiguo
- Asignar rol alterno al caso
- Notificar a DDE Supervisores
- Crear alerta CRITICAL

#### B. Derivaciones Automáticas
El sistema evalúa automáticamente si debe crear derivaciones basándose en:

**Violencia Sexual:**
- Víctima < 18 años → DNA + MP (+ SALUD si hay lesiones)
- Víctima ≥ 18 años → SLIM + MP (+ SALUD si hay lesiones)

**Casos Graves (SEVERE):**
- DNA (si menor) o SLIM (si adulto)
- DDE (siempre, para supervisión)

**Drogas:**
- FELCN (siempre)
- DNA (si víctima < 18 años)

**Violencia Familiar:**
- DNA (si menor) o SLIM (si adulto)

**Trata y Tráfico:**
- MP (inmediato)
- DNA (inmediato)
- DDE (24h)

**Lesiones o Emergencia Médica:**
- SALUD (inmediato)

**Resultado:** Si se crea una derivación primaria, el estado se actualiza automáticamente a **REFERRED**.

---

## Rutas Posibles de un Caso

Un caso puede seguir diferentes rutas dependiendo de su tipo, severidad y decisiones del personal. A continuación se describen todas las rutas posibles:

### Ruta 1: Caso Simple - Resuelto en la Escuela

```
REGISTERED → RISK_ASSESSED → RESOLVED → CLOSED → ARCHIVED
```

**Descripción:**
- Caso creado en estado REGISTERED
- Director/Psicólogo realiza valoración de riesgo → RISK_ASSESSED
- Caso se resuelve dentro de la escuela (mediación, medidas disciplinarias, etc.)
- Director finaliza el caso → RESOLVED
- Director cierra el caso → CLOSED
- Sistema archiva → ARCHIVED

**Cuándo ocurre:**
- Casos leves o medios que no requieren intervención externa
- Resueltos mediante medidas internas de la escuela

---

### Ruta 2: Caso con Derivación - Flujo Completo

```
REGISTERED → RISK_ASSESSED → REFERRED → PROTECTION_PLAN_ACTIVE → FOLLOW_UP → AWAITING_COUNTER_REFERRAL → FOLLOW_UP → RESOLVED → CLOSED → ARCHIVED
```

**Descripción:**
- Caso creado → REGISTERED
- Valoración de riesgo → RISK_ASSESSED
- Se crea derivación (automática o manual) → REFERRED
- Se activa plan de protección → PROTECTION_PLAN_ACTIVE
- Se inicia seguimiento → FOLLOW_UP
- Se espera contrarreferencia → AWAITING_COUNTER_REFERRAL
- Se recibe contrarreferencia → vuelve a FOLLOW_UP
- Caso resuelto → RESOLVED
- Caso cerrado → CLOSED
- Sistema archiva → ARCHIVED

**Cuándo ocurre:**
- Casos que requieren intervención externa
- Casos graves que necesitan seguimiento continuo

---

### Ruta 3: Caso con Derivación Automática

```
REGISTERED → REFERRED → (resto del flujo igual a Ruta 2)
```

**Descripción:**
- Caso creado con severidad SEVERE o tipo específico (sexual, drogas, etc.)
- Sistema crea derivaciones automáticamente → REFERRED
- Continúa con el flujo completo

**Cuándo ocurre:**
- Violencia sexual
- Casos con drogas
- Violencia familiar
- Trata y tráfico
- Casos graves (SEVERE)

---

### Ruta 4: Caso con Plan de Protección (Sin Derivación)

```
REGISTERED → RISK_ASSESSED → PROTECTION_PLAN_ACTIVE → FOLLOW_UP → RESOLVED → CLOSED → ARCHIVED
```

**Descripción:**
- Caso creado → REGISTERED
- Valoración de riesgo → RISK_ASSESSED
- Se crea plan de protección directamente (sin derivación) → PROTECTION_PLAN_ACTIVE
- Seguimiento → FOLLOW_UP
- Resolución → RESOLVED
- Cierre → CLOSED
- Archivo → ARCHIVED

**Cuándo ocurre:**
- Casos que requieren protección pero no necesitan derivación externa
- Decision del director de crear plan de protección antes de derivar

---

### Ruta 5: Caso con Derivación pero Sin Plan de Protección

```
REGISTERED → RISK_ASSESSED → REFERRED → FOLLOW_UP → AWAITING_COUNTER_REFERRAL → FOLLOW_UP → RESOLVED → CLOSED → ARCHIVED
```

**Descripción:**
- Similar a Ruta 2 pero sin activar plan de protección
- El caso se deriva pero no se crea plan de protección formal

**Cuándo ocurre:**
- Derivación preventiva o informativa
- Casos donde la protección se maneja externamente

---

### Ruta 6: Caso Finalizado Temprano (Sin Valoración de Riesgo)

```
REGISTERED → RESOLVED → CLOSED → ARCHIVED
```

**Descripción:**
- Caso creado → REGISTERED
- Director decide finalizar inmediatamente (sin valoración de riesgo) → RESOLVED
- Cierre → CLOSED
- Archivo → ARCHIVED

**Cuándo ocurre:**
- Casos que se resuelven inmediatamente
- Errores o duplicados
- Casos que no requieren seguimiento

**Nota:** Requiere que el creador del caso tenga permisos para finalizar.

---

### Ruta 7: Caso con Múltiples Ciclos de Seguimiento

```
REGISTERED → RISK_ASSESSED → REFERRED → FOLLOW_UP → AWAITING_COUNTER_REFERRAL → FOLLOW_UP → RESOLVED → FOLLOW_UP → RESOLVED → CLOSED → ARCHIVED
```

**Descripción:**
- Caso puede volver a FOLLOW_UP desde RESOLVED si requiere más seguimiento
- Múltiples ciclos de resolución y seguimiento

**Cuándo ocurre:**
- Casos complejos que requieren seguimiento a largo plazo
- Recaídas o nuevas situaciones relacionadas

---

### Ruta 8: Caso con Clasificación IA

```
REGISTERED → CLASSIFIED → RISK_ASSESSED → (resto del flujo)
```

**Descripción:**
- Caso creado con clasificación IA → CLASSIFIED
- Continúa con valoración de riesgo → RISK_ASSESSED
- Sigue cualquiera de las rutas anteriores

**Cuándo ocurre:**
- Cuando se usa la función de clasificación con IA durante la creación

---

## Estados Finales

Un caso puede terminar en uno de estos estados finales:

### 1. RESOLVED (Resuelto)

**Características:**
- El caso ha sido resuelto
- Puede requerir más seguimiento (puede volver a FOLLOW_UP)
- Requiere razón de al menos 10 caracteres
- Solo el creador del caso (DIRECTOR o PSICOLOGO_CAP) puede marcar como resuelto

**Transiciones posibles:**
- → FOLLOW_UP (si requiere más seguimiento)
- → CLOSED (cierre definitivo)

**Cuándo se usa:**
- Caso resuelto dentro de la escuela
- Caso resuelto con intervención externa
- Caso que ya no requiere acciones activas

---

### 2. CLOSED (Cerrado)

**Características:**
- El caso está completamente cerrado
- No requiere más acciones
- Requiere razón de al menos 10 caracteres
- Solo el creador del caso puede cerrar
- Solo lectura después del cierre

**Transiciones posibles:**
- → ARCHIVED (automático por el sistema)

**Cuándo se usa:**
- Cierre definitivo del caso
- Caso completamente resuelto y documentado
- No se espera más seguimiento

---

### 3. ARCHIVED (Archivado)

**Características:**
- Estado final del caso
- Solo lectura
- Archivo automático o manual por ADMIN
- No se puede modificar

**Transiciones posibles:**
- Ninguna (estado final)

**Cuándo se usa:**
- Archivo automático después de CLOSED
- Archivo manual por ADMIN para casos antiguos

---

## Acciones Automáticas

### Al Crear un Caso

1. **Generación de Número de Caso**
   - Formato: `CASE-YYYY-NNNN`
   - Ejemplo: `CASE-2024-0001`

2. **Evaluación de Rol Alterno**
   - Si director es agresor → activar rol alterno
   - Notificar a DDE

3. **Evaluación de Derivaciones Automáticas**
   - Basado en tipo de violencia
   - Basado en severidad
   - Basado en edad de víctima
   - Basado en presencia de lesiones

4. **Notificaciones**
   - Al director de la unidad educativa
   - A DDE si es caso grave
   - Alertas según severidad

### Durante el Flujo

1. **Actualización de Estado por Derivación**
   - Si se crea derivación primaria → estado cambia a REFERRED

2. **SLA Tracking**
   - Seguimiento de tiempos de respuesta
   - Alertas por violación de SLA

3. **Alertas Automáticas**
   - Para casos graves
   - Para violaciones de SLA
   - Para director como agresor

---

## Diagrama de Flujo Completo

```
┌─────────────────────────────────────────────────────────────┐
│                    CREACIÓN DEL CASO                          │
│  (PROFESOR, DIRECTOR, PSICOLOGO_CAP, ADMIN)                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
            ┌──────────────────────┐
            │   REGISTERED         │
            │   (Registrado)        │
            └──────────┬───────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
        ▼              ▼              ▼
   ┌─────────┐   ┌──────────┐   ┌──────────┐
   │ Clasif. │   │ Valorar  │   │ Finalizar│
   │   IA    │   │  Riesgo  │   │  Caso    │
   └────┬────┘   └────┬─────┘   └────┬─────┘
        │             │              │
        ▼             ▼              ▼
   ┌──────────┐  ┌──────────────┐  ┌─────────┐
   │CLASSIFIED│  │RISK_ASSESSED │  │RESOLVED │
   └────┬─────┘  └──────┬───────┘  └────┬────┘
        │               │                │
        └───────┬───────┘                │
                │                        │
                ▼                        │
        ┌──────────────┐                 │
        │   REFERRED   │                 │
        │  (Derivado)  │                 │
        └──────┬───────┘                 │
               │                         │
               ▼                         │
    ┌──────────────────────┐             │
    │ PROTECTION_PLAN_     │             │
    │ ACTIVE               │             │
    └──────┬───────────────┘             │
           │                              │
           ▼                              │
    ┌──────────────┐                      │
    │  FOLLOW_UP   │                      │
    │ (Seguimiento)│                      │
    └──────┬───────┘                      │
           │                              │
           ▼                              │
    ┌──────────────────────┐             │
    │AWAITING_COUNTER_     │             │
    │REFERRAL              │             │
    └──────┬───────────────┘             │
           │                              │
           └──────────┬───────────────────┘
                      │
                      ▼
              ┌─────────────┐
              │  RESOLVED   │◄──────────┐
              │  (Resuelto) │           │
              └──────┬──────┘           │
                     │                  │
                     │ (más seguimiento)│
                     │                  │
                     ▼                  │
              ┌─────────────┐          │
              │   CLOSED    │          │
              │  (Cerrado)  │          │
              └──────┬──────┘          │
                     │                  │
                     ▼                  │
              ┌─────────────┐          │
              │  ARCHIVED   │          │
              │ (Archivado) │          │
              └─────────────┘          │
                                       │
                                       │
              (Puede volver a FOLLOW_UP)
```

---

## Resumen de Rutas por Tipo de Caso

### Casos Leves/Medios
- **Ruta más común:** REGISTERED → RISK_ASSESSED → RESOLVED → CLOSED
- **Sin derivación externa**
- **Resueltos en la escuela**

### Casos Graves (SEVERE)
- **Ruta más común:** REGISTERED → REFERRED (automático) → PROTECTION_PLAN_ACTIVE → FOLLOW_UP → RESOLVED → CLOSED
- **Con derivación automática**
- **Requiere plan de protección**

### Violencia Sexual
- **Ruta más común:** REGISTERED → REFERRED (automático) → PROTECTION_PLAN_ACTIVE → FOLLOW_UP → AWAITING_COUNTER_REFERRAL → FOLLOW_UP → RESOLVED → CLOSED
- **Derivación automática a DNA/SLIM + MP**
- **Seguimiento intensivo**

### Casos con Drogas
- **Ruta más común:** REGISTERED → REFERRED (automático a FELCN) → FOLLOW_UP → RESOLVED → CLOSED
- **Derivación automática a FELCN**
- **Puede incluir DNA si menor de edad**

### Director como Agresor
- **Ruta especial:** REGISTERED → (Rol Alterno activado) → (resto del flujo normal)
- **Rol alterno asume control**
- **Notificación a DDE**

---

## Puntos Clave

1. **Un caso puede finalizar en cualquier momento** si el creador decide finalizarlo (requiere razón)

2. **Las derivaciones automáticas** cambian el estado a REFERRED inmediatamente

3. **El plan de protección** es opcional pero recomendado para casos graves

4. **Un caso puede volver a FOLLOW_UP** desde RESOLVED si requiere más seguimiento

5. **Solo el creador del caso** (DIRECTOR o PSICOLOGO_CAP) puede finalizarlo

6. **El rol alterno** se activa automáticamente si el director es agresor

7. **Los casos cerrados** no pueden modificarse (solo lectura)

8. **El archivo** es el estado final definitivo

---

**Última actualización:** Diciembre 2024

