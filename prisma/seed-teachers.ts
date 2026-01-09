import { createAdminClient } from "../src/lib/supabase/admin";
import { prisma } from "../src/lib/prisma/client";
import { Role } from "@prisma/client";

async function main() {
  console.log("🌱 Starting teachers seed...");

  // Get admin client
  const supabase = createAdminClient();

  // Password for all users
  const defaultPassword = "12345678";

  // Store all created users for summary
  const createdUsers: Array<{ email: string; name: string; role: Role }> = [];

  try {
    // Find Demo School
    console.log("\n🏫 Finding Demo School...");
    const demoSchool = await prisma.school.findUnique({
      where: { code: "DEMO001" },
    });

    if (!demoSchool) {
      throw new Error(
        "Demo School (DEMO001) not found. Please run the main seed first."
      );
    }

    console.log(`✅ Found school: ${demoSchool.name} (${demoSchool.code})`);

    // Helper function to create user in Supabase Auth and Prisma
    const createUser = async (
      email: string,
      password: string,
      name: string,
      role: Role,
      schoolId?: string
    ) => {
      // Check if profile already exists
      const existingProfile = await prisma.profile.findUnique({
        where: { email },
      });

      if (existingProfile) {
        console.log(`✅ ${role} profile already exists: ${email}`);
        createdUsers.push({ email, name, role });
        return existingProfile;
      }

      console.log(`📝 Creating ${role} user in Supabase Auth...`);

      // Create user in Supabase Auth
      const { data: authUser, error: authError } =
        await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            name,
            role,
          },
        });

      if (authError) {
        throw new Error(
          `Failed to create user in Supabase Auth: ${authError.message}`
        );
      }

      if (!authUser.user) {
        throw new Error(
          "User created but no user data returned from Supabase Auth"
        );
      }

      console.log(`✅ User created in Supabase Auth: ${authUser.user.id}`);

      // Create profile in database
      const profile = await prisma.profile.create({
        data: {
          authUserId: authUser.user.id,
          email,
          name,
          role,
          schoolId,
          forcePasswordChange: false,
        },
      });

      console.log(`✅ ${role} profile created: ${email}`);
      createdUsers.push({ email, name, role });
      return profile;
    };

    // Create additional Teacher (PROFESOR) users
    console.log("\n👨‍🏫 Creating additional Teacher users...");
    const additionalTeachers = [
      {
        email: "profesor3@demo.com",
        name: "Profesor Carlos Ramírez",
      },
      {
        email: "profesor4@demo.com",
        name: "Profesora Ana Martínez",
      },
      {
        email: "profesor5@demo.com",
        name: "Profesor Luis Fernández",
      },
      {
        email: "profesor6@demo.com",
        name: "Profesora Carmen Silva",
      },
      {
        email: "profesor7@demo.com",
        name: "Profesor Roberto Vargas",
      },
      {
        email: "profesor8@demo.com",
        name: "Profesora Laura Morales",
      },
      {
        email: "profesor9@demo.com",
        name: "Profesor Diego Herrera",
      },
      {
        email: "profesor10@demo.com",
        name: "Profesora Sofía Ríos",
      },
      {
        email: "profesor11@demo.com",
        name: "Profesor Miguel Torres",
      },
      {
        email: "profesor12@demo.com",
        name: "Profesora Patricia Jiménez",
      },
    ];

    await Promise.all(
      additionalTeachers.map(teacher =>
        createUser(
          teacher.email,
          defaultPassword,
          teacher.name,
          "PROFESOR",
          demoSchool.id
        )
      )
    );

    // Summary
    console.log("\n✨ Teachers seed completed successfully!");
    console.log("\n" + "=".repeat(70));
    console.log("📋 RESUMEN DE PROFESORES CREADOS");
    console.log("=".repeat(70));

    // Display summary
    console.log("\n👥 PROFESORES CREADOS:");
    createdUsers.forEach(user => {
      console.log(`  • ${user.email.padEnd(30)} - ${user.name}`);
    });

    console.log("\n" + "=".repeat(70));
    console.log("📊 ESTADÍSTICAS:");
    console.log(`  • Total profesores creados: ${createdUsers.length}`);
    console.log(`  • Escuela: ${demoSchool.name} (${demoSchool.code})`);
    console.log("\n" + "=".repeat(70));
    console.log("⚠️  IMPORTANTE:");
    console.log("  • Todas las contraseñas son: '12345678'");
    console.log("  • No se requiere cambio de contraseña en primer login");
    console.log("=".repeat(70));
  } catch (error) {
    console.error("❌ Error seeding teachers:", error);
    throw error;
  }
}

main()
  .then(() => {
    console.log("\n✅ Teachers seed process completed successfully!");
    process.exit(0);
  })
  .catch(error => {
    console.error("💥 Teachers seed process failed:", error);
    process.exit(1);
  });




