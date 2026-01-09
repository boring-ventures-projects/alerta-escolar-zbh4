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

console.log('Column indices:');
console.log('Municipio:', municipioIndex);
console.log('Distrito Educativo:', distritoIndex);
console.log('Zona:', zonaIndex);
console.log('\n');

// Maps to store relationships
const districtToMunicipality = new Map(); // district -> Set of municipalities
const districtToZones = new Map(); // district -> Set of zones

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
  const municipio = columns[municipioIndex] ? columns[municipioIndex].replace(/^"|"$/g, '').trim() : '';
  const distrito = columns[distritoIndex] ? columns[distritoIndex].replace(/^"|"$/g, '').trim() : '';
  const zona = columns[zonaIndex] ? columns[zonaIndex].replace(/^"|"$/g, '').trim() : '';

  // Build district -> municipality relationship
  if (distrito && municipio) {
    if (!districtToMunicipality.has(distrito)) {
      districtToMunicipality.set(distrito, new Set());
    }
    districtToMunicipality.get(distrito).add(municipio);
  }

  // Build district -> zones relationship
  if (distrito && zona) {
    if (!districtToZones.has(distrito)) {
      districtToZones.set(distrito, new Set());
    }
    districtToZones.get(distrito).add(zona);
  }
}

// Convert Maps to objects for easier reading
const districtMunicipalityRelations = {};
Array.from(districtToMunicipality.keys()).sort().forEach(district => {
  const municipalities = Array.from(districtToMunicipality.get(district)).sort();
  districtMunicipalityRelations[district] = municipalities;
});

const districtZoneRelations = {};
Array.from(districtToZones.keys()).sort().forEach(district => {
  const zones = Array.from(districtToZones.get(district)).sort();
  districtZoneRelations[district] = {
    count: zones.length,
    zones: zones
  };
});

// Output District -> Municipality relationships
console.log('=== DISTRICT TO MUNICIPALITY RELATIONSHIPS ===\n');
Object.keys(districtMunicipalityRelations).forEach(district => {
  const municipalities = districtMunicipalityRelations[district];
  console.log(`${district}:`);
  municipalities.forEach(mun => console.log(`  - ${mun}`));
  console.log('');
});

// Output District -> Zones summary (counts only)
console.log('\n=== DISTRICT TO ZONES SUMMARY (Counts) ===\n');
Object.keys(districtZoneRelations).forEach(district => {
  const data = districtZoneRelations[district];
  console.log(`${district}: ${data.count} zones`);
});

// Save detailed results to JSON files
const outputDir = path.join(__dirname);

// Save district-municipality relationships
const districtMunicipalityPath = path.join(outputDir, 'district-municipality-relationships.json');
fs.writeFileSync(districtMunicipalityPath, JSON.stringify(districtMunicipalityRelations, null, 2));
console.log('\n✅ District-Municipality relationships saved to:', districtMunicipalityPath);

// Save district-zones relationships
const districtZonesPath = path.join(outputDir, 'district-zones-relationships.json');
fs.writeFileSync(districtZonesPath, JSON.stringify(districtZoneRelations, null, 2));
console.log('✅ District-Zones relationships saved to:', districtZonesPath);

// Create a more readable markdown file
let markdown = '# Relationships Analysis\n\n';
markdown += '## District to Municipality Relationships\n\n';
markdown += 'This shows which municipalities each educational district belongs to.\n\n';

Object.keys(districtMunicipalityRelations).forEach(district => {
  const municipalities = districtMunicipalityRelations[district];
  markdown += `### ${district}\n\n`;
  if (municipalities.length === 1) {
    markdown += `- **${municipalities[0]}** (single municipality)\n\n`;
  } else {
    markdown += `Multiple municipalities:\n`;
    municipalities.forEach(mun => markdown += `- ${mun}\n`);
    markdown += '\n';
  }
});

markdown += '\n---\n\n';
markdown += '## District to Zones Summary\n\n';
markdown += 'Number of zones/neighborhoods in each educational district.\n\n';

// Sort by zone count descending
const sortedDistricts = Object.keys(districtZoneRelations).sort((a, b) => {
  return districtZoneRelations[b].count - districtZoneRelations[a].count;
});

markdown += '| Educational District | Number of Zones |\n';
markdown += '|---------------------|----------------|\n';
sortedDistricts.forEach(district => {
  const count = districtZoneRelations[district].count;
  markdown += `| ${district} | ${count} |\n`;
});

markdown += '\n\n**Note**: The complete list of zones for each district is available in `district-zones-relationships.json`\n';

const markdownPath = path.join(outputDir, 'relationships-analysis.md');
fs.writeFileSync(markdownPath, markdown);
console.log('✅ Markdown analysis saved to:', markdownPath);
