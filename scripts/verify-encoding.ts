import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Checking for schools with special characters...");

  // Find schools with 'ñ' or 'ó' in the name
  const schools = await prisma.school.findMany({
    where: {
      OR: [
        { name: { contains: "ñ", mode: "insensitive" } },
        { name: { contains: "ó", mode: "insensitive" } },
        { name: { contains: "í", mode: "insensitive" } },
        { name: { contains: "á", mode: "insensitive" } },
      ],
    },
    take: 5,
  });

  if (schools.length === 0) {
    console.log(
      "No schools found with special characters (ñ, ó, etc). checking for '?'"
    );
    const badSchools = await prisma.school.findMany({
      where: {
        name: { contains: "?" },
      },
      take: 5,
    });
    if (badSchools.length > 0) {
      console.log("❌ Found schools with '?' characters:");
      badSchools.forEach(s => console.log(` - ${s.code}: ${s.name}`));
    } else {
      console.log(
        "No schools with '?' found. Printing first 5 schools to check:"
      );
      const first5 = await prisma.school.findMany({ take: 5 });
      first5.forEach(s => console.log(` - ${s.code}: ${s.name}`));
    }
  } else {
    console.log(
      "✅ Found schools with special characters (Correctly encoded):"
    );
    schools.forEach(s => console.log(` - ${s.code}: ${s.name}`));
  }
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
