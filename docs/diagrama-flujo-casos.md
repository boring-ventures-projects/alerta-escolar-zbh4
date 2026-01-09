# Diagrama de Flujo: Casos

Este documento describe el flujo del proceso de creación y gestión de casos, incluyendo los estados y las acciones automáticas que ocurren.

## Flujo Principal de Creación de Caso

```mermaid
flowchart TD
    Start([Caso creado]) --> GenerateNumber[Generar número de caso<br/>CASE-YYYY-NNNN]
    
    GenerateNumber --> CreateCase[Crear caso<br/>Estado: REGISTERED]
    
    CreateCase --> CheckDirector{¿Director es agresor?}
    
    CheckDirector -->|Sí| ActivateAlternateRole[ACTIVAR ROL ALTERNO<br/>Asignar a PSICOLOGO_CAP/ADMIN/PROFESOR<br/>Notificar a DDE]
    CheckDirector -->|No| CheckSeverity{¿Caso tiene severidad?}
    
    ActivateAlternateRole --> CheckSeverity
    
    CheckSeverity -->|No| NotifyDirector[Notificar al Director]
    CheckSeverity -->|Sí| AutoReferral[EVALUAR DERIVACIONES AUTOMÁTICAS]
    
    AutoReferral --> CheckType{Tipo de Violencia}
    
    CheckType -->|SEXUAL| SexualFlow[Violencia Sexual]
    CheckType -->|DROGAS| DrugsFlow[Drogas]
    CheckType -->|FAMILY_VIOLENCE| FamilyFlow[Violencia Familiar]
    CheckType -->|TRAFFICKING| TraffickingFlow[Trata y Tráfico]
    CheckType -->|Otro| CheckSevere{Severidad = SEVERE?}
    
    SexualFlow --> CheckAge{Edad víctima < 18?}
    CheckAge -->|Sí| ReferDNA[Derivar a DNA + MP<br/>+ SALUD si hay lesiones]
    CheckAge -->|No| ReferSLIM[Derivar a SLIM + MP<br/>+ SALUD si hay lesiones]
    
    DrugsFlow --> ReferFELCN[Derivar a FELCN<br/>+ DNA si menor de edad]
    
    FamilyFlow --> CheckAgeFamily{Edad víctima < 18?}
    CheckAgeFamily -->|Sí| ReferDNA2[Derivar a DNA]
    CheckAgeFamily -->|No| ReferSLIM2[Derivar a SLIM]
    
    TraffickingFlow --> ReferMP[Derivar a MP + DNA + DDE]
    
    CheckSevere -->|Sí| ReferSevere[Derivar a DNA/SLIM + DDE]
    CheckSevere -->|No| CheckInjuries{¿Hay lesiones?}
    
    CheckInjuries -->|Sí| ReferHealth[Derivar a SALUD]
    CheckInjuries -->|No| NotifyDirector
    
    ReferDNA --> CreateReferrals[Crear derivaciones]
    ReferSLIM --> CreateReferrals
    ReferFELCN --> CreateReferrals
    ReferDNA2 --> CreateReferrals
    ReferSLIM2 --> CreateReferrals
    ReferMP --> CreateReferrals
    ReferSevere --> CreateReferrals
    ReferHealth --> CreateReferrals
    
    CreateReferrals --> UpdateStatus[Actualizar estado a REFERRED]
    UpdateStatus --> NotifyDirector
    
    NotifyDirector --> End([Caso listo para gestión])
    
    style Start fill:#e1f5ff
    style End fill:#d4edda
    style ActivateAlternateRole fill:#fff3cd
    style AutoReferral fill:#fff3cd
    style CreateReferrals fill:#d1ecf1
    style UpdateStatus fill:#d1ecf1
```

## Estados del Caso y Transiciones

```mermaid
stateDiagram-v2
    [*] --> REGISTERED: Caso creado
    
    REGISTERED --> CLASSIFIED: Director/IA clasifica el caso
    
    CLASSIFIED --> RISK_ASSESSED: Se realiza valoración de riesgo
    
    RISK_ASSESSED --> REFERRED: Se crea derivación<br/>(automática o manual)
    
    REFERRED --> PROTECTION_PLAN_ACTIVE: Se activa plan de protección
    
    PROTECTION_PLAN_ACTIVE --> FOLLOW_UP: Se inicia seguimiento
    
    FOLLOW_UP --> AWAITING_COUNTER_REFERRAL: Esperando contrarreferencia<br/>de institución
    
    AWAITING_COUNTER_REFERRAL --> FOLLOW_UP: Contrarreferencia recibida
    
    FOLLOW_UP --> RESOLVED: Caso resuelto
    
    RESOLVED --> CLOSED: Caso cerrado
    
    CLOSED --> ARCHIVED: Caso archivado
    
    note right of REGISTERED
        Estado inicial después
        de crear el caso
    end note
    
    note right of REFERRED
        Se actualiza automáticamente
        cuando se crea una derivación
    end note
    
    note right of RESOLVED
        Puede volver a FOLLOW_UP
        si requiere más seguimiento
    end note
```

## Descripción de Estados

### Estados Principales

1. **REGISTERED** (Registrado)
   - Estado inicial cuando se crea el caso
   - El formulario está completo y el caso está listo para revisión

2. **CLASSIFIED** (Clasificado)
   - El director o la IA ha clasificado el caso
   - Se ha asignado severidad (LIGHT, MEDIUM, SEVERE)

3. **RISK_ASSESSED** (Valoración de Riesgo)
   - Se ha realizado una valoración de riesgo
   - Se ha determinado el nivel de riesgo (LOW, MEDIUM, HIGH, CRITICAL)

4. **REFERRED** (Derivado)
   - Se ha creado una derivación a una institución externa
   - Puede ser automática (por el sistema) o manual (por el director)
   - El caso puede tener múltiples derivaciones simultáneas

5. **PROTECTION_PLAN_ACTIVE** (Plan de Protección Activo)
   - Se ha activado un plan de protección para la víctima
   - Se están aplicando medidas de protección

6. **FOLLOW_UP** (Seguimiento)
   - El caso está en proceso de seguimiento
   - Se están realizando acciones de seguimiento

7. **AWAITING_COUNTER_REFERRAL** (Esperando Contrarreferencia)
   - Se está esperando la respuesta de una institución externa
   - Se ha enviado una derivación y se espera la contrarreferencia

8. **RESOLVED** (Resuelto)
   - El caso ha sido resuelto
   - Se han completado las acciones necesarias

9. **CLOSED** (Cerrado)
   - El caso está cerrado
   - No se requieren más acciones

10. **ARCHIVED** (Archivado)
    - El caso está archivado
    - Estado final del caso

### Estados Legacy (Deprecados)

- **OPEN** → Usar **REGISTERED**
- **IN_PROGRESS** → Usar **FOLLOW_UP**
- **UNDER_REVIEW** → Usar **CLASSIFIED**

## Acciones Automáticas al Crear un Caso

### 1. Activación de Rol Alterno

**Condición**: Director identificado como agresor (`isDirectorAggressor = true`)

**Acciones**:
- Buscar candidato para rol alterno (en orden de prioridad):
  1. PSICOLOGO_CAP
  2. ADMIN
  3. PROFESOR más antiguo
- Asignar rol alterno al caso
- Notificar a DDE Supervisores
- Crear alerta CRITICAL

### 2. Derivaciones Automáticas

El sistema evalúa automáticamente si debe crear derivaciones basándose en:

#### Violencia Sexual
- **Si víctima < 18 años**: Derivar a **DNA** + **MP** (+ SALUD si hay lesiones)
- **Si víctima ≥ 18 años**: Derivar a **SLIM** + **MP** (+ SALUD si hay lesiones)
- **Si edad desconocida**: Derivar a **DNA** (por seguridad)

#### Casos Graves (Severidad = SEVERE)
- Derivar a **DNA** (si menor) o **SLIM** (si adulto)
- Derivar a **DDE** (siempre, para supervisión)

#### Drogas
- Derivar a **FELCN**
- Si víctima < 18 años: También derivar a **DNA**

#### Violencia Familiar
- Derivar a **DNA** (si menor) o **SLIM** (si adulto)

#### Trata y Tráfico
- Derivar a **MP** (inmediato)
- Derivar a **DNA** (inmediato)
- Derivar a **DDE** (24h)

#### Lesiones o Emergencia Médica
- Derivar a **SALUD** (inmediato)

**Resultado**: Si se crea una derivación primaria, el estado del caso se actualiza automáticamente a **REFERRED**.

### 3. Notificaciones

- **Al Director**: Se crea una alerta cuando se crea un nuevo caso
  - Severidad HIGH si el caso es grave (SEVERE)
  - Severidad MEDIUM en otros casos

## Flujo Típico de un Caso

1. **Creación** → Estado: **REGISTERED**
   - Se genera número de caso
   - Se evalúa si activar rol alterno
   - Se evalúan derivaciones automáticas
   - Se notifica al director

2. **Clasificación** → Estado: **CLASSIFIED**
   - Director o IA clasifica el caso
   - Se asigna severidad

3. **Valoración de Riesgo** → Estado: **RISK_ASSESSED**
   - Se realiza valoración de riesgo
   - Se determina nivel de riesgo

4. **Derivación** → Estado: **REFERRED**
   - Se crea derivación (automática o manual)
   - Se envía a institución externa

5. **Plan de Protección** → Estado: **PROTECTION_PLAN_ACTIVE**
   - Se activa plan de protección
   - Se aplican medidas de protección

6. **Seguimiento** → Estado: **FOLLOW_UP**
   - Se inicia seguimiento del caso
   - Se realizan acciones de seguimiento

7. **Esperando Respuesta** → Estado: **AWAITING_COUNTER_REFERRAL**
   - Se espera contrarreferencia de institución
   - Puede volver a FOLLOW_UP cuando se recibe

8. **Resolución** → Estado: **RESOLVED**
   - Caso resuelto
   - Puede volver a FOLLOW_UP si requiere más seguimiento

9. **Cierre** → Estado: **CLOSED**
   - Caso cerrado

10. **Archivo** → Estado: **ARCHIVED**
    - Caso archivado (estado final)
