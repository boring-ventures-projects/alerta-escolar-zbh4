# School Seed File - Parsing Example

## Raw CSV Data Examples

Here are some real rows from the CSV and how they will be parsed:

### Example 1: Regular School
```
Raw CSV Row:
3,Cochabamba,PRIMERA SECCIÓN (COCHABAMBA),,3062,COCHABAMBA 2,Alternativa y Especial,Convenio,,"EPA, ESA, Técnico Auxiliar, Técnico Básico",,80980077,80980499,EL SALVADOR A,SANTA VERA CRUZ,SANTA VERA CRUZ AVENIDA PETROLERA KM. 7S/N CARRETERA ANTIGUA A SANTA CRUZ,,CHOQUE MAMANI EMILIO ALCIDES
```

**Parsed School Object:**
```javascript
{
  name: "EL SALVADOR A",                    // Column 13: Institución Educativa
  code: "80980499",                         // Column 12: Codigo R.U.E.
  type: "SUBSIDIZED",                       // Column 7: Dependencia (Convenio → SUBSIDIZED)
  province: "Cochabamba",                   // Fixed value (all from Cochabamba)
  municipality: "COCHABAMBA",               // Column 2: Extract text inside () from "PRIMERA SECCIÓN (COCHABAMBA)"
  district: "COCHABAMBA 2",                 // Column 5: Distrito Educativo
  address: "SANTA VERA CRUZ AVENIDA PETROLERA KM. 7S/N CARRETERA ANTIGUA A SANTA CRUZ", // Column 15: Dirección
  phone: null,                              // Not in CSV
  email: null                               // Not in CSV
}
```

---

### Example 2: Fiscal (Public) School
```
Raw CSV Row:
3,Cochabamba,PRIMERA SECCIÓN (QUILLACOLLO),,3020,QUILLACOLLO,Alternativa y Especial,Fiscal,,Especial,,80900049,80900074,ARNOLDO SCHWIMMER,QUILLACOLLO,GRAL. CAMACHO FINAL SUD ZONA SANTO DOMINGO,,CHOQUE RAMIREZ MIRTHA LEONOR
```

**Parsed School Object:**
```javascript
{
  name: "ARNOLDO SCHWIMMER",
  code: "80900074",
  type: "PUBLIC",                           // Fiscal → PUBLIC
  province: "Cochabamba",
  municipality: "QUILLACOLLO",              // From "PRIMERA SECCIÓN (QUILLACOLLO)"
  district: "QUILLACOLLO",
  address: "GRAL. CAMACHO FINAL SUD ZONA SANTO DOMINGO",
  phone: null,
  email: null
}
```

---

### Example 3: Private School (if exists)
```
Assuming row with Dependencia = "Privada"
```

**Parsed School Object:**
```javascript
{
  name: "School Name",
  code: "12345678",
  type: "PRIVATE",                          // Privada → PRIVATE
  province: "Cochabamba",
  municipality: "COCHABAMBA",
  district: "COCHABAMBA 1",
  address: "Some address",
  phone: null,
  email: null
}
```

---

### Example 4: Municipality Name Extraction Logic

Here's how municipality names will be extracted from the parentheses:

| Raw Municipality Value | Extracted Municipality |
|------------------------|------------------------|
| `PRIMERA SECCIÓN (COCHABAMBA)` | `COCHABAMBA` |
| `PRIMERA SECCIÓN (QUILLACOLLO)` | `QUILLACOLLO` |
| `QUINTA SECCIÓN (COLCAPIRHUA)` | `COLCAPIRHUA` |
| `SEGUNDA SECCIÓN (SIPE SIPE)` | `SIPE SIPE` |
| `CUARTA SECCIÓN (VINTO)` | `VINTO` |
| `PRIMERA SECCIÓN (TAPACARÍ)` | `TAPACARÍ` |
| `TERCERA SECCIÓN (ARBIETO)` | `ARBIETO` |

**Extraction Pattern:**
```javascript
function extractMunicipality(rawMunicipality) {
  // Extract text between parentheses
  const match = rawMunicipality.match(/\(([^)]+)\)/);
  return match ? match[1].trim() : rawMunicipality.trim();
}

// Examples:
extractMunicipality("PRIMERA SECCIÓN (COCHABAMBA)")  // → "COCHABAMBA"
extractMunicipality("QUINTA SECCIÓN (COLCAPIRHUA)")  // → "COLCAPIRHUA"
extractMunicipality("SEGUNDA SECCIÓN (SIPE SIPE)")   // → "SIPE SIPE"
```

---

## Dependencia (Type) Mapping

```javascript
const dependenciaToSchoolType = {
  'Fiscal': 'PUBLIC',
  'Privada': 'PRIVATE',
  'Convenio': 'SUBSIDIZED'
};
```

---

## CSV Column Mapping Reference

```javascript
const COLUMN_MAP = {
  DEPARTAMENTO_CODIGO: 0,
  DEPARTAMENTO: 1,
  MUNICIPIO: 2,
  DISTRITO_CODIGO: 4,
  DISTRITO_EDUCATIVO: 5,
  SUB_SISTEMA: 6,
  DEPENDENCIA: 7,
  TURNO: 8,
  NIVEL_AUTORIZADO: 9,
  EDIFICIO_EDUCATIVO: 11,
  CODIGO_RUE: 12,
  INSTITUCION_EDUCATIVA: 13,
  ZONA: 14,
  DIRECCION: 15,
  DIRECTOR: 17
};
```

---

## Parsing Function Pseudocode

```javascript
function parseSchoolFromCSV(row) {
  // Extract municipality name from parentheses
  const rawMunicipality = row[COLUMN_MAP.MUNICIPIO];
  const municipality = extractMunicipality(rawMunicipality);

  // Map dependencia to SchoolType
  const dependencia = row[COLUMN_MAP.DEPENDENCIA];
  const type = dependenciaToSchoolType[dependencia] || 'PUBLIC';

  // Build school object
  return {
    name: row[COLUMN_MAP.INSTITUCION_EDUCATIVA].trim(),
    code: row[COLUMN_MAP.CODIGO_RUE].trim(),
    type: type,
    province: 'Cochabamba',
    municipality: municipality,
    district: row[COLUMN_MAP.DISTRITO_EDUCATIVO].trim(),
    address: row[COLUMN_MAP.DIRECCION].trim() || null,
    phone: null,
    email: null
  };
}
```

---

## Expected Output Statistics

Based on the CSV analysis:
- **Total Schools**: ~2,500-3,000 schools (estimated from CSV size)
- **School Types**:
  - Fiscal (PUBLIC): Majority
  - Convenio (SUBSIDIZED): Second most common
  - Privada (PRIVATE): Least common
- **Districts**: 43 educational districts
- **Municipalities**: 45 unique municipalities (extracted from parentheses)

---

## Data Quality Considerations

1. **Duplicate Codes**: Check for duplicate RUE codes and skip or merge them
2. **Empty Fields**: Some schools may have empty addresses
3. **Special Characters**: Handle Spanish special characters (á, é, í, ó, ú, ñ, Ñ)
4. **Whitespace**: Trim all text fields
5. **Invalid Dependencia**: Default to 'PUBLIC' if dependencia is not recognized
