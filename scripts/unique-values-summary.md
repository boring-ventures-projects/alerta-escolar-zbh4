# Unique Values from CSV - Unidades Educativas 2025

This document contains the unique values extracted from the CSV file for seeding the schools database.

## Dependencias (3 values)
Mapping: Fiscal → PUBLIC, Privada → PRIVATE, Convenio → SUBSIDIZED

- Convenio (Charter/Agreement schools)
- Fiscal (Public schools)
- Privada (Private schools)

## Municipios (45 values)

```
CUARTA SECCIÓN (CHIMORÉ)
CUARTA SECCIÓN (SACABAMBA)
CUARTA SECCIÓN (TACACHI)
CUARTA SECCIÓN (VINTO)
PRIMERA SECCIÓN (AIQUILE)
PRIMERA SECCIÓN (ARANI)
PRIMERA SECCIÓN (ARQUE)
PRIMERA SECCIÓN (BOLÍVAR)
PRIMERA SECCIÓN (CAPINOTA)
PRIMERA SECCIÓN (CLIZA)
PRIMERA SECCIÓN (COCHABAMBA)
PRIMERA SECCIÓN (INDEPENDENCIA)
PRIMERA SECCIÓN (MIZQUE)
PRIMERA SECCIÓN (PUNATA)
PRIMERA SECCIÓN (QUILLACOLLO)
PRIMERA SECCIÓN (SACABA)
PRIMERA SECCIÓN (TAPACARÍ)
PRIMERA SECCIÓN (TARATA)
PRIMERA SECCIÓN (TIRAQUE)
PRIMERA SECCIÓN (TOTORA)
QUINTA SECCIÓN (COLCAPIRHUA)
QUINTA SECCIÓN (CUCHUMUELA)
QUINTA SECCIÓN (PUERTO VILLARROEL)
SEGUNDA SECCIÓN (ANZALDO)
SEGUNDA SECCIÓN (COLOMI)
SEGUNDA SECCIÓN (MOROCHATA)
SEGUNDA SECCIÓN (PASORAPA)
SEGUNDA SECCIÓN (POJO)
SEGUNDA SECCIÓN (SANTIVÁÑEZ)
SEGUNDA SECCIÓN (SIPE SIPE)
SEGUNDA SECCIÓN (TACOPAYA)
SEGUNDA SECCIÓN (TOKO)
SEGUNDA SECCIÓN (VACAS)
SEGUNDA SECCIÓN (VILA VILA)
SEGUNDA SECCIÓN (VILLA RIVERO)
SEXTA SECCIÓN (ENTRE RIOS)
TERCERA SECCIÓN (ALALAY)
TERCERA SECCIÓN (ARBIETO)
TERCERA SECCIÓN (OMEREQUE)
TERCERA SECCIÓN (POCONA)
TERCERA SECCIÓN (SAN BENITO)
TERCERA SECCIÓN (SICAYA)
TERCERA SECCIÓN (TIQUIPAYA)
TERCERA SECCIÓN (TOLATA)
TERCERA SECCIÓN (VILLA TUNARI)
```

## Distritos Educativos (43 values)

```
AIQUILE
ANZALDO (C. VILLA DE ANZALDO)
ARANI
ARBIETO
ARQUE (C. VILLA DE ARQUE)
AYOPAYA (C. VILLA DE INDEPENDENCIA)
BOLIVAR
CAPINOTA/ SICAYA
CHIMORE
CLIZA
COCHABAMBA 1
COCHABAMBA 2
COLCAPIRHUA
COLOMI
ENTRE RIOS
MIZQUE
MOROCHATA
OMEREQUE
PASORAPA
POCONA
POJO
PUERTO VILLARROEL
PUNATA (C. VILLA PUNATA)
QUILLACOLLO
SACABA
SACABAMBA
SAN BENITO (C. VILLA JOSE QUINTIN MENDOZA)
SANTIVÁÑEZ (C. VILLA SANTIVÁÑEZ)
SHINAHOTA
SIPE SIPE
TACOPAYA
TAPACARI
TARATA
TIQUIPAYA
TIRAQUE
TOKO
TOLATA
TOTORA
VACAS
VILA VILA/ ALALAY
VILLA RIVERO/ TACACHI/ CUCHUMUELA (VILLA G. V
VILLA TUNARI
VINTO
```

## Zonas (1,588 values)

The full list of 1,588 unique zone values has been extracted. These represent specific neighborhoods, communities, and localities within the educational districts.

**Note**: The complete list is available in `scripts/unique-values.json`

## CSV Column Structure

Based on the CSV header analysis:

- **Column 0**: Departamento Código
- **Column 1**: Departamento
- **Column 2**: Municipio
- **Column 5**: Distrito Educativo
- **Column 7**: Dependencia
- **Column 12**: Codigo R.U.E. (Unique school code)
- **Column 13**: Institución Educativa (School name)
- **Column 14**: Zona (Zone/neighborhood)
- **Column 15**: Dirección (Address)

## Mapping for Seed File

When creating the seed file, use this mapping:

```typescript
// Dependencia to SchoolType mapping
const dependenciaMap: Record<string, SchoolType> = {
  'Fiscal': 'PUBLIC',
  'Privada': 'PRIVATE',
  'Convenio': 'SUBSIDIZED'
};

// CSV to School model mapping
{
  name: row[13],           // Institución Educativa
  code: row[12],           // Codigo R.U.E.
  type: dependenciaMap[row[7]], // Dependencia
  municipality: row[2],    // Municipio
  district: row[5],        // Distrito Educativo
  address: row[15],        // Dirección
  // province: 'Cochabamba' (all schools are from Cochabamba department)
}
```
