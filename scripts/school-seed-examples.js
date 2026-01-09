const fs = require('fs');
const path = require('path');

// Read the CSV file
const csvPath = path.join(__dirname, '../public/unidades educativas 2025(regular y alternativa).csv');
const csvContent = fs.readFileSync(csvPath, 'utf-8');

// Column mapping
const COLUMN_MAP = {
  DEPARTAMENTO: 1,
  MUNICIPIO: 2,
  DISTRITO_EDUCATIVO: 5,
  DEPENDENCIA: 7,
  CODIGO_RUE: 12,
  INSTITUCION_EDUCATIVA: 13,
  ZONA: 14,
  DIRECCION: 15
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

// Parse CSV line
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

// Parse school from CSV
function parseSchoolFromCSV(columns) {
  const province = columns[COLUMN_MAP.DEPARTAMENTO]?.trim() || 'Cochabamba';
  const rawMunicipality = columns[COLUMN_MAP.MUNICIPIO];
  const municipality = extractMunicipality(rawMunicipality);
  const district = columns[COLUMN_MAP.DISTRITO_EDUCATIVO]?.trim() || '';
  const dependencia = columns[COLUMN_MAP.DEPENDENCIA];
  const type = dependenciaToSchoolType[dependencia] || 'PUBLIC';
  const name = columns[COLUMN_MAP.INSTITUCION_EDUCATIVA]?.trim() || '';
  const code = columns[COLUMN_MAP.CODIGO_RUE]?.trim() || '';
  const zona = columns[COLUMN_MAP.ZONA]?.trim() || null;
  const address = columns[COLUMN_MAP.DIRECCION]?.trim() || null;

  return {
    name,
    code,
    type,
    province,
    municipality,
    district,
    zona,
    address,
    phone: null,
    email: null
  };
}

// Parse all schools
const lines = csvContent.split('\n');
const schools = [];

for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;

  try {
    const columns = parseCSVLine(line);
    const school = parseSchoolFromCSV(columns);

    if (school.name && school.code) {
      schools.push(school);
    }
  } catch (error) {
    // Skip invalid rows
  }
}

console.log('🏫 SCHOOL SEED EXAMPLES WITH COMPLETE HIERARCHY\n');
console.log('=' .repeat(80));
console.log('\n');

// Show examples by municipality
const examplesByMunicipality = {
  'COCHABAMBA': [],
  'QUILLACOLLO': [],
  'SACABA': [],
  'COLCAPIRHUA': [],
  'VINTO': [],
  'ARBIETO': [],
  'TIQUIPAYA': [],
  'VILLA TUNARI': []
};

schools.forEach(school => {
  if (examplesByMunicipality.hasOwnProperty(school.municipality)) {
    if (examplesByMunicipality[school.municipality].length < 3) {
      examplesByMunicipality[school.municipality].push(school);
    }
  }
});

Object.keys(examplesByMunicipality).forEach(municipality => {
  const municipalitySchools = examplesByMunicipality[municipality];

  if (municipalitySchools.length > 0) {
    console.log(`\n📍 MUNICIPALITY: ${municipality}`);
    console.log('-'.repeat(80));

    municipalitySchools.forEach((school, idx) => {
      console.log(`\n${idx + 1}. School: ${school.name}`);
      console.log(`   Code (RUE): ${school.code}`);
      console.log(`   Type: ${school.type}`);
      console.log(`   Province: ${school.province}`);
      console.log(`   Municipality: ${school.municipality}`);
      console.log(`   District: ${school.district}`);
      console.log(`   Zona: ${school.zona || 'N/A'}`);
      console.log(`   Address: ${school.address || 'N/A'}`);
    });

    console.log('\n');
  }
});

console.log('\n\n' + '='.repeat(80));
console.log('📊 EXAMPLES BY SCHOOL TYPE');
console.log('='.repeat(80));

// Show examples by type
const publicSchools = schools.filter(s => s.type === 'PUBLIC').slice(0, 3);
const privateSchools = schools.filter(s => s.type === 'PRIVATE').slice(0, 3);
const subsidizedSchools = schools.filter(s => s.type === 'SUBSIDIZED').slice(0, 3);

console.log('\n\n🏛️  PUBLIC SCHOOLS (Fiscal):\n');
publicSchools.forEach((school, idx) => {
  console.log(`${idx + 1}. ${school.name}`);
  console.log(`   📋 ${school.province} → ${school.municipality} → ${school.district}`);
  console.log(`   📍 ${school.zona || 'N/A'}`);
  console.log(`   🏠 ${school.address || 'N/A'}`);
  console.log('');
});

console.log('\n💼 PRIVATE SCHOOLS (Privada):\n');
privateSchools.forEach((school, idx) => {
  console.log(`${idx + 1}. ${school.name}`);
  console.log(`   📋 ${school.province} → ${school.municipality} → ${school.district}`);
  console.log(`   📍 ${school.zona || 'N/A'}`);
  console.log(`   🏠 ${school.address || 'N/A'}`);
  console.log('');
});

console.log('\n🤝 SUBSIDIZED SCHOOLS (Convenio):\n');
subsidizedSchools.forEach((school, idx) => {
  console.log(`${idx + 1}. ${school.name}`);
  console.log(`   📋 ${school.province} → ${school.municipality} → ${school.district}`);
  console.log(`   📍 ${school.zona || 'N/A'}`);
  console.log(`   🏠 ${school.address || 'N/A'}`);
  console.log('');
});

// Show JSON structure example
console.log('\n\n' + '='.repeat(80));
console.log('📦 PRISMA SEED DATA STRUCTURE EXAMPLE');
console.log('='.repeat(80));
console.log('\n');

const sampleSchool = schools[0];
console.log('Example school object for Prisma:');
console.log('```typescript');
console.log('await prisma.school.create({');
console.log('  data: {');
console.log(`    name: "${sampleSchool.name}",`);
console.log(`    code: "${sampleSchool.code}",`);
console.log(`    type: SchoolType.${sampleSchool.type},`);
console.log(`    province: "${sampleSchool.province}",`);
console.log(`    municipality: "${sampleSchool.municipality}",`);
console.log(`    district: "${sampleSchool.district}",`);
console.log(`    address: "${sampleSchool.address || ''}",`);
console.log(`    phone: null,`);
console.log(`    email: null,`);
console.log('  }');
console.log('});');
console.log('```');

// Statistics
console.log('\n\n' + '='.repeat(80));
console.log('📈 STATISTICS BY DISTRICT');
console.log('='.repeat(80));
console.log('\n');

const districtStats = {};
schools.forEach(school => {
  if (!districtStats[school.district]) {
    districtStats[school.district] = {
      total: 0,
      byType: { PUBLIC: 0, PRIVATE: 0, SUBSIDIZED: 0 },
      municipalities: new Set()
    };
  }
  districtStats[school.district].total++;
  districtStats[school.district].byType[school.type]++;
  districtStats[school.district].municipalities.add(school.municipality);
});

// Top 10 districts
const topDistricts = Object.entries(districtStats)
  .sort((a, b) => b[1].total - a[1].total)
  .slice(0, 10);

console.log('Top 10 Districts by School Count:\n');
topDistricts.forEach(([district, stats], idx) => {
  const municipalities = Array.from(stats.municipalities).join(', ');
  console.log(`${idx + 1}. ${district} - ${stats.total} schools`);
  console.log(`   Municipalities: ${municipalities}`);
  console.log(`   PUBLIC: ${stats.byType.PUBLIC} | PRIVATE: ${stats.byType.PRIVATE} | SUBSIDIZED: ${stats.byType.SUBSIDIZED}`);
  console.log('');
});

console.log('\n✅ Analysis complete!');
console.log(`\nTotal schools ready for seeding: ${schools.length}`);
