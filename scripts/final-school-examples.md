# Final School Seed Structure with Correct Province Mapping

## ✅ All municipalities successfully mapped to provinces!

**Total**: 45 municipalities → 16 provinces → 43 districts

---

## Example Schools by Province

### 1. Cercado Province (504 schools)
Municipality: COCHABAMBA

```javascript
{
  name: "EL SALVADOR A",
  code: "80980499",
  type: "SUBSIDIZED",
  province: "cercado",              // ✅ Cercado (not just "Cochabamba")
  municipality: "COCHABAMBA",
  district: "COCHABAMBA 2",
  address: "SANTA VERA CRUZ AVENIDA PETROLERA KM. 7..."
}
```

### 2. Quillacollo Province (326 schools)
Municipalities: QUILLACOLLO, SIPE SIPE, TIQUIPAYA, VINTO, COLCAPIRHUA

```javascript
{
  name: "ARNOLDO SCHWIMMER",
  code: "80900074",
  type: "PUBLIC",
  province: "quillacollo",          // ✅ Quillacollo province
  municipality: "QUILLACOLLO",
  district: "QUILLACOLLO",
  address: "GRAL. CAMACHO FINAL SUD ZONA SANTO DOMINGO"
}

{
  name: "GENOVEVA RIOS",
  code: "40900029",
  type: "PUBLIC",
  province: "quillacollo",          // ✅ Same province
  municipality: "COLCAPIRHUA",       // ✅ Different municipality
  district: "COLCAPIRHUA",
  address: "AV. BLANCO GALINDO KM. 7 1/2 FLORIDA NORTE"
}
```

### 3. Chapare Province (364 schools)
Municipalities: SACABA, COLOMI, VILLA TUNARI

```javascript
{
  name: "SIMON RODRIGUEZ",
  code: "80890119",
  type: "PUBLIC",
  province: "chapare",              // ✅ Chapare province
  municipality: "SACABA",
  district: "SACABA",
  address: "AV VILLAZON KM5/3KM AL SUD (ZONA EL ABRA)"
}

{
  name: "CHAPARE",
  code: "60890172",
  type: "PUBLIC",
  province: "chapare",              // ✅ Same province
  municipality: "VILLA TUNARI",      // ✅ Different municipality
  district: "VILLA TUNARI",
  address: "VILLA TUNARI"
}
```

### 4. Carrasco Province (302 schools)
Municipalities: TOTORA, POJO, POCONA, CHIMORÉ, PUERTO VILLARROEL, ENTRE RIOS

```javascript
{
  name: "PUERTO VILLARROEL",
  code: "40870094",
  type: "PUBLIC",
  province: "carrasco",             // ✅ Carrasco province
  municipality: "PUERTO VILLARROEL",
  district: "PUERTO VILLARROEL",
  address: "PUERTO VILLARROEL AVENIDA BENI"
}
```

### 5. Esteban Arze Province (143 schools)
Municipalities: TARATA, ANZALDO, ARBIETO, SACABAMBA

```javascript
{
  name: "NACIONAL ANTOFAGASTA",
  code: "60950028",
  type: "PUBLIC",
  province: "esteban-arze",         // ✅ Esteban Arze province
  municipality: "ARBIETO",
  district: "ARBIETO",
  address: "CARRETERA VALLE ALTO KM 9"
}
```

---

## Complete Province Distribution

| Province | Municipalities | Schools |
|----------|---------------|---------|
| **Cercado** | 1 | 504 |
| **Chapare** | 3 | 364 |
| **Quillacollo** | 5 | 326 |
| **Carrasco** | 6 | 302 |
| **Ayopaya** | 2 | 214 |
| **Esteban Arze** | 4 | 143 |
| **Mizque** | 3 | 124 |
| **Campero** | 3 | 122 |
| **Arque** | 2 | 120 |
| **Punata** | 5 | 101 |
| **Tiraque** | 1 | 89 |
| **Tapacarí** | 1 | 79 |
| **Capinota** | 3 | 58 |
| **Arani** | 2 | 57 |
| **Germán Jordán** | 3 | 46 |
| **Bolívar** | 1 | 29 |

---

## Seed File Structure

```typescript
// Import province mapping
const MUNICIPALITY_TO_PROVINCE = {
  'COCHABAMBA': 'cercado',
  'QUILLACOLLO': 'quillacollo',
  'SIPE SIPE': 'quillacollo',
  'TIQUIPAYA': 'quillacollo',
  'VINTO': 'quillacollo',
  'COLCAPIRHUA': 'quillacollo',
  'SACABA': 'chapare',
  'COLOMI': 'chapare',
  'VILLA TUNARI': 'chapare',
  'ARBIETO': 'esteban-arze',
  'TARATA': 'esteban-arze',
  'ANZALDO': 'esteban-arze',
  'SACABAMBA': 'esteban-arze',
  // ... etc
};

// Parse CSV and create schools
await prisma.school.create({
  data: {
    name: school.name,
    code: school.code,
    type: school.type,
    province: MUNICIPALITY_TO_PROVINCE[school.municipality],  // ✅ Use mapping
    municipality: school.municipality,
    district: school.district,
    address: school.address,
    phone: null,
    email: null
  }
});
```

---

## Key Changes from Previous Version

1. **Province is no longer "Cochabamba"** - It's now specific provinces like "cercado", "quillacollo", etc.
2. **Province values match the IDs** in `src/lib/cochabamba-locations.ts`
3. **Example**:
   - ❌ OLD: `province: "Cochabamba"`
   - ✅ NEW: `province: "cercado"` (for COCHABAMBA municipality)
   - ✅ NEW: `province: "quillacollo"` (for QUILLACOLLO municipality)

---

## Ready for Seed File Creation!

All data is now properly mapped and ready to be imported into the database with the correct province structure that matches your application's location system.
