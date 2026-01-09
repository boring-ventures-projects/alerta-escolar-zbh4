const fs = require('fs');
const path = require('path');

// Read the CSV file
const csvPath = path.join(__dirname, '../public/unidades educativas 2025(regular y alternativa).csv');
const csvContent = fs.readFileSync(csvPath, 'utf-8');

// Split by lines
const lines = csvContent.split('\n');

// Get headers from first line
const headers = lines[0].split(',');

// Find column indices
const municipioIndex = headers.findIndex(h => h.includes('Municipio'));
const distritoIndex = headers.findIndex(h => h.includes('Distrito Educativo'));
const zonaIndex = headers.findIndex(h => h.includes('Zona'));
const dependenciaIndex = headers.findIndex(h => h.includes('Dependencia'));

console.log('Column indices:');
console.log('Municipio:', municipioIndex);
console.log('Distrito Educativo:', distritoIndex);
console.log('Zona:', zonaIndex);
console.log('Dependencia:', dependenciaIndex);
console.log('\n');

// Sets to store unique values
const municipios = new Set();
const distritos = new Set();
const zonas = new Set();
const dependencias = new Set();

// Process each line (skip header)
for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;

  // Split by comma, but be careful with quoted values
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

  // Extract values
  if (columns[municipioIndex]) {
    const value = columns[municipioIndex].replace(/^"|"$/g, '').trim();
    if (value) municipios.add(value);
  }

  if (columns[distritoIndex]) {
    const value = columns[distritoIndex].replace(/^"|"$/g, '').trim();
    if (value) distritos.add(value);
  }

  if (columns[zonaIndex]) {
    const value = columns[zonaIndex].replace(/^"|"$/g, '').trim();
    if (value) zonas.add(value);
  }

  if (columns[dependenciaIndex]) {
    const value = columns[dependenciaIndex].replace(/^"|"$/g, '').trim();
    if (value) dependencias.add(value);
  }
}

// Convert to sorted arrays
const municipiosArray = Array.from(municipios).sort();
const distritosArray = Array.from(distritos).sort();
const zonasArray = Array.from(zonas).sort();
const dependenciasArray = Array.from(dependencias).sort();

// Output results
console.log('=== MUNICIPIOS (' + municipiosArray.length + ') ===');
municipiosArray.forEach(m => console.log('  -', m));

console.log('\n=== DISTRITOS EDUCATIVOS (' + distritosArray.length + ') ===');
distritosArray.forEach(d => console.log('  -', d));

console.log('\n=== ZONAS (' + zonasArray.length + ') ===');
zonasArray.forEach(z => console.log('  -', z));

console.log('\n=== DEPENDENCIAS (' + dependenciasArray.length + ') ===');
dependenciasArray.forEach(d => console.log('  -', d));

// Save to JSON file
const output = {
  municipios: municipiosArray,
  distritos: distritosArray,
  zonas: zonasArray,
  dependencias: dependenciasArray
};

const outputPath = path.join(__dirname, 'unique-values.json');
fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
console.log('\n✅ Results saved to:', outputPath);
