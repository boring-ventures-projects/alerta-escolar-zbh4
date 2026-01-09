# Flujo Completo de Casos - Guía Detallada

Este documento explica paso a paso cómo funciona el flujo de casos en el sistema, qué roles realizan qué acciones, y qué sucede en cada etapa.

## 📋 Tabla de Contenidos

1. [Creación del Caso](#1-creación-del-caso)
2. [Estados del Caso](#2-estados-del-caso)
3. [Flujo por Rol](#3-flujo-por-rol)
4. [Acciones Automáticas](#4-acciones-automáticas)
5. [Flujo Visual Completo](#5-flujo-visual-completo)

---

## 1. Creación del Caso

### ¿Quién puede crear casos?

- **PROFESOR**: Puede crear casos iniciales (registro básico)
- **DIRECTOR**: Puede crear y gestionar casos completos
- **PSICOLOGO_CAP**: Puede crear casos completos
- **ADMIN/SUPER_ADMIN**: Pueden crear casos en cualquier unidad educativa

### Proceso de Creación

1. **Usuario completa el formulario** con:
   - Detalles del incidente (fecha, hora, ubicación, descripción)
   - Tipo de violencia
   - Información de víctima (anonimizada)
   - Información de agresor (anonimizada)
   - Testigos y evidencias

2. **Clasificación con IA (Opcional)**:
   - El usuario puede usar "Clasificar con IA" para obtener sugerencias de:
     - Severidad (Leve, Medio, Grave)
     - Prioridad (Baja, Media, Alta, Urgente)
     - Nivel de Riesgo (Bajo, Medio, Alto, Crítico)
     - Recursos de la biblioteca relevantes
   - El usuario puede aceptar o rechazar las sugerencias

3. **Al guardar el caso**:
   - Se genera número único: `CASE-YYYY-NNNN`
   - Estado inicial: **REGISTERED** (Registrado)
   - Se ejecutan acciones automáticas (ver sección 4)

---

## 2. Estados del Caso

### Estados Principales y Transiciones

```
REGISTERED → CLASSIFIED → RISK_ASSESSED → REFERRED → PROTECTION_PLAN_ACTIVE → FOLLOW_UP → RESOLVED → CLOSED → ARCHIVED
```

### Descripción de Cada Estado

#### 1. **REGISTERED** (Registrado)
- **Cuándo**: Inmediatamente después de crear el caso
- **Quién puede ver**: Director, Profesor (creador), Psicólogo, Admin
- **Acciones disponibles**:
  - Director/Psicólogo: Puede hacer valoración de riesgo
  - Director/Psicólogo: Puede editar el caso
  - Director/Psicólogo: Puede finalizar el caso (con razón)

#### 2. **CLASSIFIED** (Clasificado)
- **Cuándo**: Después de que el Director o la IA clasifica el caso
- **Quién lo hace**: Director o IA durante la creación
- **Acciones disponibles**:
  - Director/Psicólogo: Puede hacer valoración de riesgo
  - Director/Psicólogo: Puede editar el caso

#### 3. **RISK_ASSESSED** (Valoración de Riesgo)
- **Cuándo**: Después de completar la valoración de riesgo
- **Quién lo hace**: Director o Psicólogo
- **Acciones disponibles**:
  - Director/Psicólogo: Puede crear Plan de Protección
  - Director/Psicólogo: Puede crear Derivaciones
  - Director/Psicólogo: Puede editar el caso

#### 4. **REFERRED** (Derivado)
- **Cuándo**: Cuando se crea una derivación (automática o manual)
- **Quién lo hace**: Sistema (automático) o Director/Psicólogo (manual)
- **Acciones disponibles**:
  - Director/Psicólogo: Puede crear Plan de Protección
  - Director/Psicólogo: Puede crear más derivaciones
  - Instituciones externas: Pueden ver el caso y crear contrarreferencias

#### 5. **PROTECTION_PLAN_ACTIVE** (Plan de Protección Activo)
- **Cuándo**: Cuando se activa un plan de protección
- **Quién lo hace**: Director o Psicólogo
- **Acciones disponibles**:
  - Director/Psicólogo: Puede gestionar el plan
  - Director/Psicólogo: Puede iniciar seguimiento

#### 6. **FOLLOW_UP** (Seguimiento)
- **Cuándo**: Cuando se inicia el seguimiento del caso
- **Quién lo hace**: Director o Psicólogo
- **Acciones disponibles**:
  - Director/Psicólogo: Puede agregar anexos
  - Director/Psicólogo: Puede actualizar el seguimiento
  - Director/Psicólogo: Puede marcar como resuelto

#### 7. **AWAITING_COUNTER_REFERRAL** (Esperando Contrarreferencia)
- **Cuándo**: Cuando se espera respuesta de una institución externa
- **Quién lo hace**: Sistema automáticamente cuando se envía una derivación
- **Acciones disponibles**:
  - Instituciones externas: Pueden crear contrarreferencias
  - Director/Psicólogo: Puede ver el estado

#### 8. **RESOLVED** (Resuelto)
- **Cuándo**: Cuando el caso se marca como resuelto
- **Quién lo hace**: Director o Psicólogo (creador del caso)
- **Requisito**: Debe proporcionar una razón
- **Acciones disponibles**:
  - Director/Psicólogo: Puede reabrir si necesita más seguimiento
  - Director/Psicólogo: Puede cerrar el caso

#### 9. **CLOSED** (Cerrado)
- **Cuándo**: Cuando el caso se cierra definitivamente
- **Quién lo hace**: Director o Psicólogo (creador del caso)
- **Requisito**: Debe proporcionar una razón
- **Acciones disponibles**: Solo lectura

#### 10. **ARCHIVED** (Archivado)
- **Cuándo**: Estado final del caso
- **Quién lo hace**: Sistema o Admin
- **Acciones disponibles**: Solo lectura

---

## 3. Flujo por Rol

### 👨‍🏫 PROFESOR

**Puede hacer:**
- ✅ Crear casos iniciales
- ✅ Ver casos de su unidad educativa (con datos anonimizados)
- ✅ Editar casos que creó (solo en estado inicial)
- ✅ Agregar anexos a casos (si tiene permiso `canFollowUpCases`)

**No puede hacer:**
- ❌ Hacer valoración de riesgo
- ❌ Crear derivaciones
- ❌ Crear planes de protección
- ❌ Cambiar el estado del caso (excepto editar información inicial)

**Flujo típico:**
1. Profesor crea caso → Estado: **REGISTERED**
2. Director recibe notificación
3. Director toma el control del caso

---

### 👨‍💼 DIRECTOR

**Puede hacer:**
- ✅ Crear casos completos
- ✅ Ver todos los casos de su unidad educativa
- ✅ Editar casos de su unidad educativa
- ✅ Hacer valoración de riesgo
- ✅ Crear derivaciones a instituciones externas
- ✅ Crear planes de protección
- ✅ Gestionar seguimiento
- ✅ Finalizar casos (RESOLVED/CLOSED) con razón
- ✅ Agregar anexos
- ✅ Ver contrarreferencias

**No puede hacer:**
- ❌ Ver casos donde él es el agresor (se activa rol alterno)
- ❌ Eliminar casos

**Flujo típico:**
1. Director crea/recibe caso → Estado: **REGISTERED**
2. Director hace valoración de riesgo → Estado: **RISK_ASSESSED**
3. Director crea derivación → Estado: **REFERRED**
4. Director crea plan de protección → Estado: **PROTECTION_PLAN_ACTIVE**
5. Director inicia seguimiento → Estado: **FOLLOW_UP**
6. Director finaliza caso → Estado: **RESOLVED** → **CLOSED**

---

### 🧠 PSICOLOGO_CAP

**Puede hacer:**
- ✅ Crear casos completos
- ✅ Ver todos los casos de su unidad educativa
- ✅ Editar casos de su unidad educativa
- ✅ Hacer valoración de riesgo
- ✅ Crear derivaciones
- ✅ Crear planes de protección
- ✅ Gestionar seguimiento
- ✅ Finalizar casos (RESOLVED/CLOSED) con razón
- ✅ Agregar anexos
- ✅ Ver contrarreferencias
- ✅ Tomar rol alterno si el director es agresor

**No puede hacer:**
- ❌ Eliminar casos

**Flujo típico:**
Similar al Director, pero también puede actuar como rol alterno cuando el director es agresor.

---

### 🏥 Instituciones Externas (DNA, SLIM, SALUD, MP, FELCN)

**Pueden hacer:**
- ✅ Ver casos derivados a su institución
- ✅ Crear contrarreferencias
- ✅ Ver evidencias relevantes
- ✅ Adjuntar documentos

**No pueden hacer:**
- ❌ Editar el caso original
- ❌ Crear derivaciones
- ❌ Cambiar el estado del caso

**Flujo típico:**
1. Reciben notificación de derivación
2. Ven el caso en su panel
3. Trabajan en el caso
4. Crean contrarreferencia con información de seguimiento
5. El caso vuelve a la unidad educativa con la información

---

### 👨‍💻 ADMIN / SUPER_ADMIN

**Pueden hacer:**
- ✅ Ver todos los casos del sistema
- ✅ Editar cualquier caso
- ✅ Crear casos en cualquier unidad educativa
- ✅ Ver toda la auditoría
- ✅ SUPER_ADMIN: Eliminar casos (con auditoría)

**Flujo típico:**
- Supervisión y gestión administrativa
- Resolución de problemas
- Análisis y reportes

---

## 4. Acciones Automáticas

### Al Crear un Caso

#### 1. **Evaluación de Rol Alterno**
**Condición**: Si el director es identificado como agresor (`isDirectorAggressor = true`)

**Acciones automáticas:**
- Sistema busca candidato para rol alterno (en orden):
  1. PSICOLOGO_CAP de la misma unidad educativa
  2. ADMIN
  3. PROFESOR más antiguo
- Se asigna el rol alterno al caso
- Se notifica a DDE Supervisores
- Se crea alerta CRITICAL

**Resultado**: El caso queda bajo gestión del usuario con rol alterno, no del director.

---

#### 2. **Derivaciones Automáticas**

El sistema evalúa automáticamente si debe crear derivaciones:

**Violencia Sexual:**
- Si víctima < 18 años → Derivar a **DNA** + **MP** (+ SALUD si hay lesiones)
- Si víctima ≥ 18 años → Derivar a **SLIM** + **MP** (+ SALUD si hay lesiones)

**Casos Graves (Severidad = SEVERE):**
- Derivar a **DNA** (si menor) o **SLIM** (si adulto)
- Derivar a **DDE** (siempre, para supervisión)

**Drogas:**
- Derivar a **FELCN**
- Si víctima < 18 años: También derivar a **DNA**

**Violencia Familiar:**
- Derivar a **DNA** (si menor) o **SLIM** (si adulto)

**Trata y Tráfico:**
- Derivar a **MP** (inmediato)
- Derivar a **DNA** (inmediato)
- Derivar a **DDE** (24h)

**Lesiones o Emergencia Médica:**
- Derivar a **SALUD** (inmediato)

**Resultado**: Si se crea una derivación primaria, el estado se actualiza automáticamente a **REFERRED**.

---

#### 3. **Notificaciones Automáticas**

- **Al Director**: Se crea una alerta cuando se crea un nuevo caso
  - Severidad HIGH si el caso es grave (SEVERE)
  - Severidad MEDIUM en otros casos

---

## 5. Flujo Visual Completo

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
   │CLASSIFIED│  │RISK_ASSESSED│  │RESOLVED │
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
              │  RESOLVED   │
              │  (Resuelto) │
              └──────┬──────┘
                     │
                     ▼
              ┌─────────────┐
              │   CLOSED    │
              │  (Cerrado)  │
              └──────┬──────┘
                     │
                     ▼
              ┌─────────────┐
              │  ARCHIVED   │
              │ (Archivado) │
              └─────────────┘
```

---

## 6. Ejemplo de Flujo Completo

### Caso: Violencia Física entre Estudiantes

1. **PROFESOR** crea el caso
   - Completa formulario con detalles
   - Estado: **REGISTERED**
   - Sistema notifica al DIRECTOR

2. **DIRECTOR** recibe notificación y revisa el caso
   - Hace valoración de riesgo
   - Estado: **RISK_ASSESSED**

3. **DIRECTOR** determina que necesita derivación
   - Crea derivación a DNA (si menor) o SLIM (si adulto)
   - Estado: **REFERRED**

4. **DNA/SLIM** recibe la derivación
   - Ve el caso en su panel
   - Trabaja en el caso
   - Crea contrarreferencia con recomendaciones
   - Estado: **AWAITING_COUNTER_REFERRAL** → **FOLLOW_UP**

5. **DIRECTOR** recibe contrarreferencia
   - Crea plan de protección basado en recomendaciones
   - Estado: **PROTECTION_PLAN_ACTIVE**

6. **DIRECTOR** inicia seguimiento
   - Agrega anexos con actualizaciones
   - Estado: **FOLLOW_UP**

7. **DIRECTOR** determina que el caso está resuelto
   - Finaliza el caso con razón: "Caso resuelto mediante mediación y seguimiento"
   - Estado: **RESOLVED** → **CLOSED**

---

## 7. Puntos Importantes

### Finalización de Casos
- Solo el **creador del caso** (DIRECTOR o PSICOLOGO_CAP) puede finalizarlo
- Debe proporcionar una **razón de al menos 10 caracteres**
- Esto permite resolver casos dentro de la escuela sin seguir todo el flujo completo

### Rol Alterno
- Se activa automáticamente si el director es agresor
- El caso queda bajo gestión de otro usuario
- Se notifica a DDE para supervisión

### Derivaciones Automáticas
- El sistema evalúa el tipo de violencia y características del caso
- Crea derivaciones automáticamente según reglas predefinidas
- El director puede crear derivaciones adicionales manualmente

### Contrarreferencias
- Las instituciones externas crean contrarreferencias con información de seguimiento
- El director recibe esta información y puede usarla para el plan de protección

---

## 8. Resumen de Permisos por Acción

| Acción | PROFESOR | DIRECTOR | PSICOLOGO_CAP | ADMIN | SUPER_ADMIN |
|--------|----------|----------|---------------|-------|-------------|
| Crear caso | ✅ Limitado | ✅ Completo | ✅ Completo | ✅ Completo | ✅ Completo |
| Ver casos | ✅ Su U.E. | ✅ Su U.E. | ✅ Su U.E. | ✅ Todo | ✅ Todo |
| Editar caso | ✅ Solo inicial | ✅ Completo | ✅ Completo | ✅ Completo | ✅ Completo |
| Valorar riesgo | ❌ | ✅ | ✅ | ✅ | ✅ |
| Crear derivación | ❌ | ✅ | ✅ | ✅ | ✅ |
| Crear plan protección | ❌ | ✅ | ✅ | ✅ | ✅ |
| Finalizar caso | ❌ | ✅ (si creador) | ✅ (si creador) | ✅ | ✅ |
| Eliminar caso | ❌ | ❌ | ❌ | ❌ | ✅ |
| Agregar anexos | ⚠️ Si permiso | ✅ | ✅ | ✅ | ✅ |

---

**Última actualización**: Diciembre 2024

