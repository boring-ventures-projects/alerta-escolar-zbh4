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

// Dependencia mapping
const dependenciaToSchoolType = {
  'Fiscal': 'PUBLIC',
  'Privada': 'PRIVATE',
  'Convenio': 'SUBSIDIZED'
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

// Parse school from CSV row
function parseSchoolFromCSV(columns) {
  const rawMunicipality = columns[COLUMN_MAP.MUNICIPIO];
  const municipality = extractMunicipality(rawMunicipality);

  const dependencia = columns[COLUMN_MAP.DEPENDENCIA];
  const type = dependenciaToSchoolType[dependencia] || 'PUBLIC';

  const name = columns[COLUMN_MAP.INSTITUCION_EDUCATIVA]?.trim() || '';
  const code = columns[COLUMN_MAP.CODIGO_RUE]?.trim() || '';
  const district = columns[COLUMN_MAP.DISTRITO_EDUCATIVO]?.trim() || '';
  const address = columns[COLUMN_MAP.DIRECCION]?.trim() || null;
  const zona = columns[COLUMN_MAP.ZONA]?.trim() || null;

  return {
    name,
    code,
    type,
    province: 'Cochabamba',
    municipality,
    district,
    zona,
    address,
    phone: null,
    email: null
  };
}

// Parse the CSV
const lines = csvContent.split('\n');
const schools = [];
const stats = {
  total: 0,
  byType: { PUBLIC: 0, PRIVATE: 0, SUBSIDIZED: 0 },
  byDistrict: {},
  duplicateCodes: new Set(),
  invalidRows: 0
};

const seenCodes = new Map();

console.log('🔍 Parsing CSV file...\n');

// Skip header (line 0) and process data lines
for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;

  try {
    const columns = parseCSVLine(line);
    const school = parseSchoolFromCSV(columns);

    // Validate required fields
    if (!school.name || !school.code) {
      stats.invalidRows++;
      continue;
    }

    // Check for duplicate codes
    if (seenCodes.has(school.code)) {
      stats.duplicateCodes.add(school.code);
      continue;
    }

    seenCodes.set(school.code, true);
    schools.push(school);
    stats.total++;
    stats.byType[school.type]++;

    if (!stats.byDistrict[school.district]) {
      stats.byDistrict[school.district] = 0;
    }
    stats.byDistrict[school.district]++;

  } catch (error) {
    stats.invalidRows++;
  }
}

// Display first 5 schools as examples
console.log('📋 PARSED SCHOOLS EXAMPLES (First 5):\n');
schools.slice(0, 5).forEach((school, idx) => {
  console.log(`${idx + 1}. ${school.name}`);
  console.log(`   Code: ${school.code}`);
  console.log(`   Type: ${school.type}`);
  console.log(`   Municipality: ${school.municipality}`);
  console.log(`   District: ${school.district}`);
  console.log(`   Zona: ${school.zona}`);
  console.log(`   Address: ${school.address}`);
  console.log('');
});

console.log('\n📊 STATISTICS:\n');
console.log(`Total Schools Parsed: ${stats.total}`);
console.log(`Invalid Rows Skipped: ${stats.invalidRows}`);
console.log(`Duplicate Codes Found: ${stats.duplicateCodes.size}`);
console.log('\nSchools by Type:');
console.log(`  - PUBLIC: ${stats.byType.PUBLIC}`);
console.log(`  - SUBSIDIZED: ${stats.byType.SUBSIDIZED}`);
console.log(`  - PRIVATE: ${stats.byType.PRIVATE}`);

console.log('\nTop 10 Districts by School Count:');
const sortedDistricts = Object.entries(stats.byDistrict)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10);

sortedDistricts.forEach(([district, count]) => {
  console.log(`  - ${district}: ${count} schools`);
});

// Show examples of each type
console.log('\n\n🏫 EXAMPLES BY TYPE:\n');

const publicExample = schools.find(s => s.type === 'PUBLIC');
if (publicExample) {
  console.log('PUBLIC School Example:');
  console.log(JSON.stringify(publicExample, null, 2));
  console.log('');
}

const subsidizedExample = schools.find(s => s.type === 'SUBSIDIZED');
if (subsidizedExample) {
  console.log('SUBSIDIZED School Example:');
  console.log(JSON.stringify(subsidizedExample, null, 2));
  console.log('');
}

const privateExample = schools.find(s => s.type === 'PRIVATE');
if (privateExample) {
  console.log('PRIVATE School Example:');
  console.log(JSON.stringify(privateExample, null, 2));
} else {
  console.log('PRIVATE School Example: None found in CSV');
}

console.log('\n\n✅ Parsing test completed successfully!');
console.log(`\n📁 Ready to create seed file with ${stats.total} schools`);
