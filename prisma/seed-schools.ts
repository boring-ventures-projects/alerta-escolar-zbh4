import { prisma } from "../src/lib/prisma/client";
import { SchoolType } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

// Municipality to Province mapping
const MUNICIPALITY_TO_PROVINCE: Record<string, string> = {
  ARANI: "arani",
  VACAS: "arani",
  ARQUE: "arque",
  TACOPAYA: "arque",
  INDEPENDENCIA: "ayopaya",
  MOROCHATA: "ayopaya",
  COCAPATA: "ayopaya",
  BOLÍVAR: "bolivar",
  "BOL�VAR": "bolivar",
  BOLIVAR: "bolivar",
  AIQUILE: "campero",
  PASORAPA: "campero",
  OMEREQUE: "campero",
  CAPINOTA: "capinota",
  SANTIVÁÑEZ: "capinota",
  "SANTIVA�EZ": "capinota",
  SANTIVANEZ: "capinota",
  SICAYA: "capinota",
  TOTORA: "carrasco",
  POJO: "carrasco",
  POCONA: "carrasco",
  CHIMORÉ: "carrasco",
  "CHIMOR�": "carrasco",
  CHIMORE: "carrasco",
  "PUERTO VILLARROEL": "carrasco",
  "ENTRE RIOS": "carrasco",
  COCHABAMBA: "cercado",
  SACABA: "chapare",
  COLOMI: "chapare",
  "VILLA TUNARI": "chapare",
  TARATA: "esteban-arze",
  ANZALDO: "esteban-arze",
  ARBIETO: "esteban-arze",
  SACABAMBA: "esteban-arze",
  CLIZA: "german-jordan",
  TOCO: "german-jordan",
  TOKO: "german-jordan",
  TOLATA: "german-jordan",
  MIZQUE: "mizque",
  "VILA VILA": "mizque",
  ALALAY: "mizque",
  PUNATA: "punata",
  "VILLA RIVERO": "punata",
  "SAN BENITO": "punata",
  TACACHI: "punata",
  CUCHUMUELA: "punata",
  QUILLACOLLO: "quillacollo",
  "SIPE SIPE": "quillacollo",
  TIQUIPAYA: "quillacollo",
  VINTO: "quillacollo",
  COLCAPIRHUA: "quillacollo",
  TAPACARÍ: "tapacari",
  "TAPACAR�": "tapacari",
  TAPACARI: "tapacari",
  TIRAQUE: "tiraque",
  SHINAHOTA: "tiraque",
};

// Dependencia to SchoolType mapping
const DEPENDENCIA_TO_TYPE: Record<string, SchoolType> = {
  Fiscal: "PUBLIC",
  Privada: "PRIVATE",
  Convenio: "SUBSIDIZED",
};

// Column indices in CSV
const COLUMN_MAP = {
  DEPARTAMENTO: 1,
  MUNICIPIO: 2,
  DISTRITO_EDUCATIVO: 5,
  DEPENDENCIA: 7,
  CODIGO_RUE: 12,
  INSTITUCION_EDUCATIVA: 13,
  ZONA: 14,
  DIRECCION: 15,
};

interface SchoolData {
  name: string;
  code: string;
  type: SchoolType;
  province: string;
  municipality: string;
  district: string;
  address: string | null;
  phone: string | null;
  email: string | null;
}

// Extract municipality from parentheses
function extractMunicipality(rawMunicipality: string): string {
  if (!rawMunicipality) return "";
  const match = rawMunicipality.match(/\(([^)]+)\)/);
  return match
    ? match[1].trim().toUpperCase()
    : rawMunicipality.trim().toUpperCase();
}

// Parse CSV line handling quotes
function parseCSVLine(line: string): string[] {
  const columns: string[] = [];
  let currentColumn = "";
  let inQuotes = false;

  for (const char of line) {
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      columns.push(currentColumn.trim());
      currentColumn = "";
    } else {
      currentColumn += char;
    }
  }
  columns.push(currentColumn.trim());
  return columns;
}

// Parse school from CSV row
function parseSchoolFromCSV(columns: string[]): SchoolData | null {
  try {
    const rawMunicipality = columns[COLUMN_MAP.MUNICIPIO];
    const municipality = extractMunicipality(rawMunicipality);
    const district = columns[COLUMN_MAP.DISTRITO_EDUCATIVO]?.trim() || "";
    const dependencia = columns[COLUMN_MAP.DEPENDENCIA]?.trim();
    const type = DEPENDENCIA_TO_TYPE[dependencia] || "PUBLIC";
    const name = columns[COLUMN_MAP.INSTITUCION_EDUCATIVA]?.trim() || "";
    const code = columns[COLUMN_MAP.CODIGO_RUE]?.trim() || "";
    const address = columns[COLUMN_MAP.DIRECCION]?.trim() || null;

    // Get province from municipality
    const province = MUNICIPALITY_TO_PROVINCE[municipality];

    // Validate required fields
    if (!name || !code || !municipality || !district || !province) {
      return null;
    }

    return {
      name,
      code,
      type,
      province,
      municipality,
      district,
      address,
      phone: null,
      email: null,
    };
  } catch (error) {
    return null;
  }
}

async function seedSchools() {
  console.log("🌱 Starting school seed...\n");

  try {
    // Read CSV file
    const csvPath = path.join(
      __dirname,
      "../public/unidades educativas 2025(regular y alternativa).csv"
    );
    console.log(`📂 Reading CSV file: ${csvPath}`);

    const csvContent = fs.readFileSync(csvPath, "latin1");
    const lines = csvContent.split("\n");

    console.log(`📄 Total lines in CSV: ${lines.length}\n`);

    const schoolsToCreate: SchoolData[] = [];
    const seenCodes = new Set<string>();
    let invalidRows = 0;
    let duplicateCodes = 0;

    // Parse CSV (skip header at line 0)
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = parseCSVLine(line);
      const school = parseSchoolFromCSV(columns);

      if (!school) {
        invalidRows++;
        continue;
      }

      // Check for duplicate codes
      if (seenCodes.has(school.code)) {
        duplicateCodes++;
        console.log(
          `⚠️  Duplicate code found: ${school.code} - ${school.name}`
        );
        continue;
      }

      seenCodes.add(school.code);
      schoolsToCreate.push(school);
    }

    console.log(`\n📊 Parsing complete:`);
    console.log(`   ✅ Valid schools: ${schoolsToCreate.length}`);
    console.log(`   ⚠️  Invalid rows: ${invalidRows}`);
    console.log(`   ⚠️  Duplicate codes: ${duplicateCodes}\n`);

    // Check if schools already exist
    console.log("🔍 Checking for existing schools...");
    const existingSchools = await prisma.school.count();
    console.log(`   Found ${existingSchools} existing schools in database\n`);

    if (existingSchools > 0) {
      console.log("⚠️  WARNING: Database already contains schools!");
      console.log("   This seed will skip schools with duplicate codes.\n");
    }

    // Create schools in batches
    const BATCH_SIZE = 100;
    let created = 0;
    let skipped = 0;
    let errors = 0;

    console.log(
      `🚀 Creating ${schoolsToCreate.length} schools in batches of ${BATCH_SIZE}...\n`
    );

    for (let i = 0; i < schoolsToCreate.length; i += BATCH_SIZE) {
      const batch = schoolsToCreate.slice(i, i + BATCH_SIZE);
      const batchNumber = Math.floor(i / BATCH_SIZE) + 1;
      const totalBatches = Math.ceil(schoolsToCreate.length / BATCH_SIZE);

      console.log(
        `   Batch ${batchNumber}/${totalBatches} (${batch.length} schools)...`
      );

      for (const schoolData of batch) {
        try {
          // Check if school with this code already exists
          const existing = await prisma.school.findUnique({
            where: { code: schoolData.code },
          });

          if (existing) {
            skipped++;
            continue;
          }

          // Create school
          await prisma.school.create({
            data: schoolData,
          });

          created++;
        } catch (error) {
          errors++;
          console.error(
            `      ❌ Error creating school ${schoolData.code}: ${error}`
          );
        }
      }
    }

    console.log(`\n✅ School seed completed!\n`);
    console.log(`📊 Results:`);
    console.log(`   ✅ Created: ${created} schools`);
    console.log(`   ⏭️  Skipped: ${skipped} schools (already exist)`);
    console.log(`   ❌ Errors: ${errors} schools\n`);

    // Show distribution by province
    console.log("📈 Distribution by Province:");
    const provinces = await prisma.school.groupBy({
      by: ["province"],
      _count: true,
    });

    provinces
      .sort((a, b) => b._count - a._count)
      .forEach(p => {
        console.log(`   ${p.province}: ${p._count} schools`);
      });

    console.log("\n📈 Distribution by Type:");
    const types = await prisma.school.groupBy({
      by: ["type"],
      _count: true,
    });

    types.forEach(t => {
      console.log(`   ${t.type}: ${t._count} schools`);
    });
  } catch (error) {
    console.error("❌ Error during school seed:", error);
    throw error;
  }
}

// Run the seed
seedSchools()
  .then(() => {
    console.log("\n✅ School seed process completed successfully!");
    process.exit(0);
  })
  .catch(error => {
    console.error("\n❌ School seed process failed:", error);
    process.exit(1);
  });
