const fs = require('fs');
const path = require('path');

// Read the CSV file
const csvPath = path.join(__dirname, '../public/unidades educativas 2025(regular y alternativa).csv');
const csvContent = fs.readFileSync(csvPath, 'utf-8');

// Column mapping
const COLUMN_MAP = {
  DEPARTAMENTO_CODIGO: 0,
  DEPARTAMENTO: 1,
  MUNICIPIO: 2,
  DISTRITO_CODIGO: 4,
  DISTRITO_EDUCATIVO: 5,
  DEPENDENCIA: 7,
  CODIGO_RUE: 12,
  INSTITUCION_EDUCATIVA: 13,
  ZONA: 14,
  DIRECCION: 15
};

// Extract municipality from parentheses
function extractMunicipality(rawMunicipality) {
  if (!rawMunicipality) return '';
  const match = rawMunicipality.match(/\(([^)]+)\)/);
  return match ? match[1].trim() : rawMunicipality.trim();
}

// Parse CSV line properly handling quotes
function parseCSVLine(line) {
  const columns = [];
  let currentColumn = '';
  let inQuotes = false;

  for (let char of line) {
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      columns.push(currentColumn.trim());
      currentColumn = '';
    } else {
      currentColumn += char;
    }
  }
  columns.push(currentColumn.trim());
  return columns;
}

// Parse the CSV
const lines = csvContent.split('\n');

// Track relationships
const provinceToMunicipalities = new Map();
const provinceToDistricts = new Map();
const municipalityToDistricts = new Map();
const districtToMunicipality = new Map();
const districtToProvince = new Map();

// All unique values
const allProvinces = new Set();
const allMunicipalities = new Set();
const allDistricts = new Set();

console.log('🔍 Analyzing Province-Municipality-District relationships...\n');

// Skip header and process data
for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;

  try {
    const columns = parseCSVLine(line);

    const province = columns[COLUMN_MAP.DEPARTAMENTO]?.trim();
    const rawMunicipality = columns[COLUMN_MAP.MUNICIPIO];
    const municipality = extractMunicipality(rawMunicipality);
    const district = columns[COLUMN_MAP.DISTRITO_EDUCATIVO]?.trim();

    if (!province || !municipality || !district) continue;

    // Store unique values
    allProvinces.add(province);
    allMunicipalities.add(municipality);
    allDistricts.add(district);

    // Province -> Municipalities
    if (!provinceToMunicipalities.has(province)) {
      provinceToMunicipalities.set(province, new Set());
    }
    provinceToMunicipalities.get(province).add(municipality);

    // Province -> Districts
    if (!provinceToDistricts.has(province)) {
      provinceToDistricts.set(province, new Set());
    }
    provinceToDistricts.get(province).add(district);

    // Municipality -> Districts
    if (!municipalityToDistricts.has(municipality)) {
      municipalityToDistricts.set(municipality, new Set());
    }
    municipalityToDistricts.get(municipality).add(district);

    // District -> Municipality
    if (!districtToMunicipality.has(district)) {
      districtToMunicipality.set(district, new Set());
    }
    districtToMunicipality.get(district).add(municipality);

    // District -> Province
    districtToProvince.set(district, province);

  } catch (error) {
    // Skip invalid rows
  }
}

console.log('📊 SUMMARY:\n');
console.log(`Total Provinces: ${allProvinces.size}`);
console.log(`Total Municipalities: ${allMunicipalities.size}`);
console.log(`Total Districts: ${allDistricts.size}`);

console.log('\n\n🌎 PROVINCES FOUND:\n');
Array.from(allProvinces).sort().forEach(province => {
  const municipalities = Array.from(provinceToMunicipalities.get(province) || []);
  const districts = Array.from(provinceToDistricts.get(province) || []);
  console.log(`${province}:`);
  console.log(`  - ${municipalities.length} municipalities`);
  console.log(`  - ${districts.length} districts`);
});

console.log('\n\n🏘️  PROVINCE → MUNICIPALITIES:\n');
Array.from(allProvinces).sort().forEach(province => {
  const municipalities = Array.from(provinceToMunicipalities.get(province) || []).sort();
  console.log(`\n${province} (${municipalities.length} municipalities):`);
  municipalities.forEach(mun => console.log(`  - ${mun}`));
});

console.log('\n\n🏫 MUNICIPALITY → DISTRICTS:\n');
const sortedMunicipalities = Array.from(allMunicipalities).sort();
sortedMunicipalities.slice(0, 15).forEach(municipality => {
  const districts = Array.from(municipalityToDistricts.get(municipality) || []).sort();
  console.log(`${municipality}:`);
  districts.forEach(dist => console.log(`  - ${dist}`));
  console.log('');
});
console.log(`... (showing first 15 of ${sortedMunicipalities.length} municipalities)\n`);

console.log('\n📋 COMPLETE HIERARCHY STRUCTURE:\n');
console.log('Province → Municipality → District\n');

Array.from(allProvinces).sort().forEach(province => {
  console.log(`📍 ${province}`);
  const municipalities = Array.from(provinceToMunicipalities.get(province) || []).sort();

  municipalities.forEach(municipality => {
    const districts = Array.from(municipalityToDistricts.get(municipality) || []).sort();
    console.log(`   └─ ${municipality}`);
    districts.forEach(district => {
      console.log(`      └─ ${district}`);
    });
  });
  console.log('');
});

// Build structured data
const hierarchyData = {
  provinces: {}
};

Array.from(allProvinces).sort().forEach(province => {
  const municipalities = Array.from(provinceToMunicipalities.get(province) || []).sort();

  hierarchyData.provinces[province] = {
    municipalities: {}
  };

  municipalities.forEach(municipality => {
    const districts = Array.from(municipalityToDistricts.get(municipality) || []).sort();
    hierarchyData.provinces[province].municipalities[municipality] = {
      districts: districts
    };
  });
});

// Save to JSON
const outputPath = path.join(__dirname, 'province-municipality-district-hierarchy.json');
fs.writeFileSync(outputPath, JSON.stringify(hierarchyData, null, 2));
console.log('\n✅ Hierarchy data saved to:', outputPath);

// Create simple lookup maps
const lookupMaps = {
  districtToMunicipality: {},
  districtToProvince: {},
  municipalityToProvince: {}
};

Array.from(allDistricts).sort().forEach(district => {
  const municipalities = Array.from(districtToMunicipality.get(district) || []);
  lookupMaps.districtToMunicipality[district] = municipalities;
  lookupMaps.districtToProvince[district] = districtToProvince.get(district);
});

// Municipality to Province
Array.from(allProvinces).forEach(province => {
  const municipalities = Array.from(provinceToMunicipalities.get(province) || []);
  municipalities.forEach(municipality => {
    lookupMaps.municipalityToProvince[municipality] = province;
  });
});

const lookupsPath = path.join(__dirname, 'location-lookups.json');
fs.writeFileSync(lookupsPath, JSON.stringify(lookupMaps, null, 2));
console.log('✅ Lookup maps saved to:', lookupsPath);

console.log('\n\n🎯 KEY FINDINGS:\n');
console.log('1. All schools are in the Cochabamba department/province');
console.log('2. Each district can span multiple municipalities');
console.log('3. Some municipalities have multiple districts');
console.log('4. The hierarchy is: Province (Cochabamba) → Municipality → District');
