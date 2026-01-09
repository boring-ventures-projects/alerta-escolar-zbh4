# Cómo Finalizar un Caso y Entender la Valoración de Riesgo

## 1. ¿Cómo Finalizar un Caso?

### Requisitos
- Debes ser el **creador del caso** (DIRECTOR o PSICOLOGO_CAP que lo creó)
- El caso **NO debe estar ya resuelto o cerrado**

### Pasos para Finalizar

1. **Ve a la página de detalle del caso** (`/cases/[id]`)

2. **Busca el botón "Finalizar Caso"**
   - Está en la parte superior derecha, junto a los otros botones de acción
   - Solo aparece si eres el creador y el caso no está finalizado
   - Tiene un ícono de check (✓) y texto "Finalizar Caso"

3. **Haz clic en "Finalizar Caso"**
   - Se abre un modal con:
     - Estado actual del caso
     - Selector para elegir nuevo estado (RESOLVED o CLOSED)
     - Campo de texto para la razón (mínimo 10 caracteres)

4. **Completa el formulario**:
   - Selecciona el estado final: **Resuelto** o **Cerrado**
   - Escribe una razón explicando por qué finalizas el caso
     - Ejemplo: "El caso fue resuelto dentro de la escuela mediante mediación entre las partes involucradas"
     - Mínimo 10 caracteres, máximo 1000 caracteres

5. **Haz clic en "Cambiar Estado"**
   - El caso cambia de estado
   - Se guarda la razón en el historial del caso
   - Se registra en el log de auditoría

### ¿Qué hace al finalizar?

- **Cambia el estado del caso** a RESOLVED o CLOSED
- **Guarda la razón** en `CaseStatusHistory` para referencia futura
- **Registra el cambio** en el log de auditoría
- **El caso ya no aparece** en las listas de casos activos (dependiendo del filtro)

### Estados Finales Disponibles

- **RESOLVED (Resuelto)**: El caso ha sido resuelto pero podría necesitar más seguimiento
- **CLOSED (Cerrado)**: El caso está completamente cerrado y no requiere más acciones

---

## 2. ¿Cómo Funciona la Valoración de Riesgo?

### ¿Qué es la Valoración de Riesgo?

Es un proceso donde el Director o Psicólogo evalúa el caso para determinar:
- **Gravedad** (Leve, Media, Grave)
- **Prioridad** (Baja, Media, Alta, Urgente)
- **Nivel de Riesgo** (Bajo, Medio, Alto, Crítico)

### ¿Dónde está el botón?

En la página de detalle del caso (`/cases/[id]`), aparece cuando:
- El caso está en estado **REGISTERED** o **OPEN**
- Tienes permisos para editar el caso (DIRECTOR, PSICOLOGO_CAP, ADMIN)

El botón dice: **"Realizar Valoración de Riesgo"** con un ícono de alerta.

### ¿Qué datos se guardan?

#### ✅ Datos que SÍ se guardan en la base de datos:

1. **severity** (Gravedad): LIGHT, MEDIUM, SEVERE
2. **priority** (Prioridad): LOW, MEDIUM, HIGH, URGENT
3. **riskLevel** (Nivel de Riesgo): LOW, MEDIUM, HIGH, CRITICAL
4. **status** (Estado): Se actualiza a **RISK_ASSESSED**

Estos datos se guardan directamente en la tabla `Case` y se pueden consultar después.

#### 📝 Datos del Checklist (solo en auditoría):

Los datos del checklist se envían al servidor pero **NO se guardan directamente en la base de datos**. Solo se guardan en el log de auditoría como metadata:

- `isRepeated` (¿Es un incidente reiterado?)
- `hasPhysicalInjuries` (¿Hay lesiones físicas?)
- `involvesSexualViolence` (¿Involucra violencia sexual?)
- `hasImmediateRisk` (¿Hay riesgo inmediato?)

**Nota**: Estos datos del checklist se usan para:
1. Calcular recomendaciones automáticas de gravedad y nivel de riesgo
2. Guardar en el log de auditoría para referencia histórica
3. **NO están disponibles para consulta directa** en la base de datos

### Proceso de Valoración

1. **Haz clic en "Realizar Valoración de Riesgo"**
   - Se abre un modal con un formulario

2. **Completa el Checklist de Factores de Riesgo**:
   - ☐ ¿Es un incidente reiterado o recurrente?
   - ☐ ¿Hay lesiones físicas evidentes?
   - ☐ ¿Involucra violencia sexual?
   - ☐ ¿Hay riesgo inmediato para la víctima?

3. **El sistema calcula recomendaciones automáticas**:
   - Basado en tus respuestas del checklist
   - Te sugiere gravedad y nivel de riesgo
   - Puedes usar estas recomendaciones o elegir manualmente

4. **Completa la Clasificación Manual**:
   - **Gravedad**: Leve, Media, Grave (requerido)
   - **Prioridad**: Baja, Media, Alta, Urgente (requerido)
   - **Nivel de Riesgo**: Bajo, Medio, Alto, Crítico (requerido)

5. **Haz clic en "Guardar Valoración"**

### ¿Qué pasa después de guardar?

1. **Se actualiza el caso**:
   - Los campos `severity`, `priority`, `riskLevel` se guardan
   - El estado cambia a **RISK_ASSESSED**

2. **Se crea un log de auditoría**:
   - Registra quién hizo la valoración
   - Guarda los valores anteriores y nuevos
   - Incluye los datos del checklist en metadata

3. **Si el caso es GRAVE (SEVERE)**:
   - Se crea una **alerta automática** de SLA
   - El director recibe una alerta CRITICAL
   - Tiene 24 horas para derivar el caso a las autoridades
   - Si no deriva en 24 horas, se marca como violación de SLA

4. **El caso queda listo para**:
   - Crear derivaciones
   - Crear plan de protección
   - Continuar con el flujo normal

### Ejemplo Visual

```
Estado: REGISTERED
  ↓
[Realizar Valoración de Riesgo]
  ↓
Completar checklist + Clasificación
  ↓
[Guardar Valoración]
  ↓
Estado: RISK_ASSESSED
Gravedad: SEVERE
Prioridad: URGENT
Nivel de Riesgo: CRITICAL
  ↓
[Alerta automática: Derivar en 24h]
```

---

## 3. Preguntas Frecuentes

### ¿Puedo ver los datos del checklist después?

Los datos del checklist están en el log de auditoría, pero no están disponibles directamente en la interfaz. Si necesitas consultarlos, puedes:
- Ver el log de auditoría del caso
- Los datos están en el campo `metadata` del log

### ¿Puedo cambiar la valoración después?

Sí, puedes volver a hacer la valoración de riesgo y actualizar los valores. El sistema guardará los cambios y registrará en el log de auditoría.

### ¿Qué pasa si marco un caso como GRAVE?

- Se crea una alerta CRITICAL automáticamente
- El director tiene 24 horas para derivar
- Si no deriva, se marca como violación de SLA
- El sistema puede crear derivaciones automáticas según el tipo de violencia

### ¿Puedo finalizar un caso sin hacer valoración de riesgo?

Sí, como creador del caso puedes finalizarlo directamente sin pasar por todos los estados. Solo necesitas proporcionar una razón válida.

### ¿Los datos del checklist se usan para algo más?

Actualmente se usan para:
- Calcular recomendaciones automáticas
- Guardar en auditoría
- **No se usan para derivaciones automáticas** (eso se basa en el tipo de violencia y severidad)

---

## 4. Resumen

### Finalizar Caso
- ✅ Botón "Finalizar Caso" en la página de detalle
- ✅ Solo para creador (DIRECTOR/PSICOLOGO_CAP)
- ✅ Requiere razón (mínimo 10 caracteres)
- ✅ Cambia estado a RESOLVED o CLOSED
- ✅ Guarda razón en historial

### Valoración de Riesgo
- ✅ Botón "Realizar Valoración de Riesgo" en la página de detalle
- ✅ Checklist de factores de riesgo (4 preguntas)
- ✅ Clasificación manual (Gravedad, Prioridad, Nivel de Riesgo)
- ✅ Guarda: severity, priority, riskLevel, status
- ✅ Checklist solo en auditoría (metadata)
- ✅ Si es GRAVE: crea alerta de 24h para derivación

---

**Última actualización**: Diciembre 2024

