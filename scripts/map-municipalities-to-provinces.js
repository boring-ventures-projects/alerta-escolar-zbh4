const fs = require('fs');
const path = require('path');

// Import the province structure from the application
const COCHABAMBA_PROVINCES = [
  {
    id: "arani",
    name: "Arani",
    municipalities: ["ARANI", "VACAS"]
  },
  {
    id: "arque",
    name: "Arque",
    municipalities: ["ARQUE", "TACOPAYA"]
  },
  {
    id: "ayopaya",
    name: "Ayopaya",
    municipalities: ["INDEPENDENCIA", "MOROCHATA", "COCAPATA"]
  },
  {
    id: "bolivar",
    name: "Bolívar",
    municipalities: ["BOLÍVAR", "BOL�VAR", "BOLIVAR"]
  },
  {
    id: "campero",
    name: "Campero",
    municipalities: ["AIQUILE", "PASORAPA", "OMEREQUE"]
  },
  {
    id: "capinota",
    name: "Capinota",
    municipalities: ["CAPINOTA", "SANTIVÁÑEZ", "SANTIVA�EZ", "SANTIVANEZ", "SICAYA"]
  },
  {
    id: "carrasco",
    name: "Carrasco",
    municipalities: ["TOTORA", "POJO", "POCONA", "CHIMORÉ", "CHIMOR�", "CHIMORE", "PUERTO VILLARROEL", "ENTRE RIOS"]
  },
  {
    id: "cercado",
    name: "Cercado",
    municipalities: ["COCHABAMBA"]
  },
  {
    id: "chapare",
    name: "Chapare",
    municipalities: ["SACABA", "COLOMI", "VILLA TUNARI"]
  },
  {
    id: "esteban-arze",
    name: "Esteban Arze",
    municipalities: ["TARATA", "ANZALDO", "ARBIETO", "SACABAMBA"]
  },
  {
    id: "german-jordan",
    name: "Germán Jordán",
    municipalities: ["CLIZA", "TOCO", "TOKO", "TOLATA"]
  },
  {
    id: "mizque",
    name: "Mizque",
    municipalities: ["MIZQUE", "VILA VILA", "ALALAY"]
  },
  {
    id: "punata",
    name: "Punata",
    municipalities: ["PUNATA", "VILLA RIVERO", "SAN BENITO", "TACACHI", "CUCHUMUELA"]
  },
  {
    id: "quillacollo",
    name: "Quillacollo",
    municipalities: ["QUILLACOLLO", "SIPE SIPE", "TIQUIPAYA", "VINTO", "COLCAPIRHUA"]
  },
  {
    id: "tapacari",
    name: "Tapacarí",
    municipalities: ["TAPACARÍ", "TAPACAR�", "TAPACARI"]
  },
  {
    id: "tiraque",
    name: "Tiraque",
    municipalities: ["TIRAQUE", "SHINAHOTA"]
  }
];

// Create a lookup map: municipality -> province
const municipalityToProvince = {};

COCHABAMBA_PROVINCES.forEach(province => {
  province.municipalities.forEach(municipality => {
    // Normalize municipality name for matching
    const normalizedMun = municipality.toUpperCase().trim();
    municipalityToProvince[normalizedMun] = province.name;
  });
});

// Read CSV and get unique municipalities
const csvPath = path.join(__dirname, '../public/unidades educativas 2025(regular y alternativa).csv');
const csvContent = fs.readFileSync(csvPath, 'utf-8');

function extractMunicipality(rawMunicipality) {
  if (!rawMunicipality) return '';
  const match = rawMunicipality.match(/\(([^)]+)\)/);
  return match ? match[1].trim().toUpperCase() : rawMunicipality.trim().toUpperCase();
}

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

// Parse CSV and collect municipalities
const lines = csvContent.split('\n');
const csvMunicipalities = new Set();
const unmatchedMunicipalities = new Set();
const municipalityStats = {};

console.log('🔍 Analyzing Municipality to Province mapping...\n');

for (let i = 1; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line) continue;

  try {
    const columns = parseCSVLine(line);
    const rawMunicipality = columns[2]; // MUNICIPIO column
    const municipality = extractMunicipality(rawMunicipality);

    if (municipality) {
      csvMunicipalities.add(municipality);

      // Find matching province
      const province = municipalityToProvince[municipality];

      if (!municipalityStats[municipality]) {
        municipalityStats[municipality] = {
          count: 0,
          province: province || 'UNKNOWN'
        };
      }
      municipalityStats[municipality].count++;

      if (!province) {
        unmatchedMunicipalities.add(municipality);
      }
    }
  } catch (error) {
    // Skip invalid rows
  }
}

console.log('📊 MUNICIPALITY TO PROVINCE MAPPING:\n');
console.log('='.repeat(80));

// Group by province
const byProvince = {};
Object.keys(municipalityStats).forEach(municipality => {
  const province = municipalityStats[municipality].province;
  if (!byProvince[province]) {
    byProvince[province] = [];
  }
  byProvince[province].push({
    municipality,
    count: municipalityStats[municipality].count
  });
});

// Display by province
Object.keys(byProvince).sort().forEach(province => {
  console.log(`\n📍 ${province}:`);
  byProvince[province].sort((a, b) => a.municipality.localeCompare(b.municipality)).forEach(item => {
    console.log(`   ${item.municipality} (${item.count} schools)`);
  });
});

if (unmatchedMunicipalities.size > 0) {
  console.log('\n\n⚠️  UNMATCHED MUNICIPALITIES:\n');
  console.log('These municipalities from the CSV do not match any province:');
  Array.from(unmatchedMunicipalities).sort().forEach(municipality => {
    console.log(`   - ${municipality} (${municipalityStats[municipality].count} schools)`);
  });
}

// Create normalized mapping for seed file
const normalizedMapping = {};
Object.keys(municipalityStats).forEach(municipality => {
  const province = municipalityToProvince[municipality];
  if (province) {
    normalizedMapping[municipality] = province;
  }
});

// Save to JSON
const outputPath = path.join(__dirname, 'municipality-to-province-map.json');
fs.writeFileSync(outputPath, JSON.stringify({
  mapping: normalizedMapping,
  unmatched: Array.from(unmatchedMunicipalities),
  stats: municipalityStats
}, null, 2));

console.log('\n\n✅ Mapping saved to:', outputPath);

console.log('\n\n📈 SUMMARY:');
console.log(`Total unique municipalities in CSV: ${csvMunicipalities.size}`);
console.log(`Matched municipalities: ${Object.keys(normalizedMapping).length}`);
console.log(`Unmatched municipalities: ${unmatchedMunicipalities.size}`);

// Show province distribution
console.log('\n\n📊 SCHOOLS BY PROVINCE:');
const provinceCount = {};
Object.keys(municipalityStats).forEach(municipality => {
  const province = municipalityStats[municipality].province;
  if (!provinceCount[province]) {
    provinceCount[province] = 0;
  }
  provinceCount[province] += municipalityStats[municipality].count;
});

Object.entries(provinceCount)
  .sort((a, b) => b[1] - a[1])
  .forEach(([province, count]) => {
    console.log(`${province}: ${count} schools`);
  });
