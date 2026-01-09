import { createAdminClient } from "../src/lib/supabase/admin";
import { prisma } from "../src/lib/prisma/client";
import {
  Role,
  ViolenceType,
  CaseStatus,
  CasePriority,
  CaseSeverity,
  RiskLevel,
  ReferralType,
  ReferralStatus,
  AlertType,
  AlertSeverity,
  AlertStatus,
  ProtectionPlanStatus,
  EvidenceType,
} from "@prisma/client";

async function main() {
  console.log("🌱 Starting database seed...");

  // Get admin client
  const supabase = createAdminClient();

  // Password for all users
  const defaultPassword = "12345678";

  // Store all created users for summary
  const createdUsers: Array<{ email: string; name: string; role: Role }> = [];

  try {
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
          forcePasswordChange: false, // Changed to false for easier testing
        },
      });

      console.log(`✅ ${role} profile created: ${email}`);
      createdUsers.push({ email, name, role });
      return profile;
    };

    // 1. Create Super Admin
    console.log("\n👑 Creating Super Admin...");
    await createUser(
      "superadmin@demo.com",
      defaultPassword,
      "Super Admin",
      "SUPER_ADMIN"
    );

    // 2. Create Admin users
    console.log("\n👨‍💼 Creating Admin users...");
    await Promise.all([
      createUser(
        "admin1@demo.com",
        defaultPassword,
        "Admin Usuario 1",
        "ADMIN"
      ),
      createUser(
        "admin2@demo.com",
        defaultPassword,
        "Admin Usuario 2",
        "ADMIN"
      ),
    ]);

    // 3. Create Demo School
    console.log("\n🏫 Creating Demo School...");
    let demoSchool = await prisma.school.findUnique({
      where: { code: "DEMO001" },
    });

    if (!demoSchool) {
      demoSchool = await prisma.school.create({
        data: {
          name: "Escuela Demo",
          code: "DEMO001",
          type: "PUBLIC",
          address: "Calle Principal 123",
          district: "Distrito Central",
          phone: "+1234567890",
          email: "escuela@demo.com",
        },
      });
      console.log(`✅ School created: ${demoSchool.name} (${demoSchool.code})`);
    } else {
      console.log(`✅ School already exists: ${demoSchool.name}`);
    }

    // 4. Create Director user and attach to school
    console.log("\n🎓 Creating Director user...");
    const directorProfile = await createUser(
      "director@demo.com",
      defaultPassword,
      "Director Escuela Demo",
      "DIRECTOR",
      demoSchool.id
    );

    // 5. Create Teacher (PROFESOR) users and attach to school
    console.log("\n👨‍🏫 Creating Teacher users...");
    const teacherProfiles = await Promise.all([
      createUser(
        "profesor1@demo.com",
        defaultPassword,
        "Profesor María González",
        "PROFESOR",
        demoSchool.id
      ),
      createUser(
        "profesor2@demo.com",
        defaultPassword,
        "Profesor Juan Pérez",
        "PROFESOR",
        demoSchool.id
      ),
    ]);

    // 6. Create PSICOLOGO_CAP user
    console.log("\n🧠 Creating Psicólogo/CAP user...");
    const psicologoProfile = await createUser(
      "psicologo@demo.com",
      defaultPassword,
      "Psicóloga Patricia López",
      "PSICOLOGO_CAP",
      demoSchool.id
    );

    // 7. Create DDE_ANALYST users
    console.log("\n📊 Creating DDE Analyst users...");
    await Promise.all([
      createUser(
        "dde.analyst1@demo.com",
        defaultPassword,
        "Analista DDE Juan Morales",
        "DDE_ANALYST"
      ),
    ]);

    // 8. Create DDE_SUPERVISOR users
    console.log("\n👔 Creating DDE Supervisor users...");
    const ddeSupervisorProfile = await createUser(
      "dde.supervisor1@demo.com",
      defaultPassword,
      "Supervisor DDE Carlos Mendoza",
      "DDE_SUPERVISOR"
    );

    // 9. Create DNA_EXTERNAL users
    console.log("\n🏛️ Creating DNA External users...");
    const dnaProfile = await createUser(
      "dna.staff1@demo.com",
      defaultPassword,
      "Personal DNA Luis Herrera",
      "DNA_EXTERNAL"
    );

    // 10. Create SLIM_EXTERNAL users
    console.log("\n⚖️ Creating SLIM External users...");
    await createUser(
      "slim.staff1@demo.com",
      defaultPassword,
      "Personal SLIM Jorge Vargas",
      "SLIM_EXTERNAL"
    );

    // 11. Create SALUD_EXTERNAL users
    console.log("\n🏥 Creating Salud External users...");
    await createUser(
      "salud.staff1@demo.com",
      defaultPassword,
      "Personal Salud Dr. Fernando Ríos",
      "SALUD_EXTERNAL"
    );

    // 12. Create FELCN_EXTERNAL users
    console.log("\n🚔 Creating FELCN External users...");
    await createUser(
      "felcn.staff1@demo.com",
      defaultPassword,
      "Personal FELCN Cmdte. Diego Suárez",
      Role.FELCN_EXTERNAL
    );

    // 13. Create USER role users (regular users)
    console.log("\n👤 Creating regular USER role users...");
    await Promise.all([
      createUser(
        "user1@demo.com",
        defaultPassword,
        "Usuario Regular 1",
        "USER",
        demoSchool.id
      ),
    ]);

    // 14. Create Library Items
    console.log("\n📚 Creating Library Items...");
    const libraryItems = await Promise.all([
      prisma.libraryItem.create({
        data: {
          title: "Protocolo de Actuación ante Casos de Violencia Escolar",
          description:
            "Guía oficial con los protocolos y procedimientos para la gestión de casos de violencia en instituciones educativas.",
          fileName: "protocolo-violencia-escolar.pdf",
          fileUrl:
            "https://example.com/library/protocolo-violencia-escolar.pdf",
          mimeType: "application/pdf",
          fileSize: BigInt(2048000),
          visibility: "PUBLIC",
          isApproved: true,
          approvedAt: new Date("2023-01-15"),
          approvedBy: directorProfile.id,
          createdBy: directorProfile.id,
        },
      }),
      prisma.libraryItem.create({
        data: {
          title: "Manual de Prevención del Acoso Escolar",
          description:
            "Material educativo para la prevención y detección temprana del bullying y acoso escolar.",
          fileName: "manual-prevencion-acoso.pdf",
          fileUrl: "https://example.com/library/manual-prevencion-acoso.pdf",
          mimeType: "application/pdf",
          fileSize: BigInt(3500000),
          visibility: "PUBLIC",
          isApproved: true,
          approvedAt: new Date("2023-03-20"),
          approvedBy: psicologoProfile.id,
          createdBy: psicologoProfile.id,
        },
      }),
    ]);
    console.log(`✅ Created ${libraryItems.length} library items`);

    // 15. Create sample Cases in different workflow states
    console.log("\n📋 Creating sample Cases in various workflow states...");
    const year = new Date().getFullYear();
    const sampleCases = [];

    // Case 1 - REGISTERED (just created, needs risk assessment)
    const case1 = await prisma.case.create({
      data: {
        caseNumber: `CASE-${year}-0001`,
        incidentDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        incidentTime: "09:30",
        violenceType: ViolenceType.PEER_VIOLENCE,
        violenceTypes: [ViolenceType.PEER_VIOLENCE],
        description:
          "Caso de acoso verbal reiterado en el aula. El estudiante víctima reporta insultos constantes durante las clases.",
        location: "AULA",
        victimRude: "RUDE001",
        victimName: "Estudiante Víctima 1",
        victimLevel: "Primaria",
        victimSection: "A",
        victimAge: 10,
        victimGrade: "5to",
        aggressors: [
          {
            rude: "RUDE002",
            name: "Estudiante Agresor 1",
            level: "Primaria",
            section: "A",
            age: 11,
            grade: "5to",
            relationshipToVictim: "Compañero de clase",
          },
        ],
        witnesses: "Varios compañeros de clase presenciaron los insultos.",
        status: CaseStatus.REGISTERED,
        schoolId: demoSchool.id,
        createdBy: teacherProfiles[0].id,
      },
    });
    sampleCases.push(case1);

    // Case 2 - RISK_ASSESSED (risk assessment done, ready for action)
    const case2 = await prisma.case.create({
      data: {
        caseNumber: `CASE-${year}-0002`,
        incidentDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        incidentTime: "14:30",
        violenceType: ViolenceType.PHYSICAL,
        violenceTypes: [ViolenceType.PHYSICAL],
        description:
          "Caso de violencia física entre estudiantes en el patio durante el recreo. Hubo empujones y golpes.",
        location: "PATIO",
        victimRude: "RUDE003",
        victimName: "Estudiante Víctima 2",
        victimLevel: "Secundaria",
        victimSection: "B",
        victimAge: 13,
        victimGrade: "2do",
        aggressors: [
          {
            rude: "RUDE004",
            name: "Estudiante Agresor 2",
            level: "Secundaria",
            section: "C",
            age: 14,
            grade: "3ro",
            relationshipToVictim: "Compañero de escuela",
          },
        ],
        witnesses:
          "Dos profesores y varios estudiantes presenciaron el incidente.",
        status: CaseStatus.RISK_ASSESSED,
        priority: CasePriority.HIGH,
        severity: CaseSeverity.MEDIUM,
        riskLevel: RiskLevel.MEDIUM,
        schoolId: demoSchool.id,
        createdBy: directorProfile.id,
      },
    });
    sampleCases.push(case2);

    // Case 3 - REFERRED (case referred to external institution)
    const case3 = await prisma.case.create({
      data: {
        caseNumber: `CASE-${year}-0003`,
        incidentDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        incidentTime: "11:15",
        violenceType: ViolenceType.SEXUAL_ABUSE,
        violenceTypes: [ViolenceType.SEXUAL_ABUSE],
        description:
          "Caso grave de acoso sexual. Se requiere intervención inmediata de autoridades competentes.",
        location: "BANO",
        victimRude: "RUDE005",
        victimName: "Estudiante Víctima 3",
        victimLevel: "Secundaria",
        victimSection: "A",
        victimAge: 15,
        victimGrade: "4to",
        aggressors: [
          {
            rude: "RUDE006",
            name: "Estudiante Agresor 3",
            level: "Secundaria",
            section: "B",
            age: 17,
            grade: "6to",
            relationshipToVictim: "Compañero de escuela",
          },
        ],
        witnesses: "Una estudiante presenció parte del incidente.",
        status: CaseStatus.REFERRED,
        priority: CasePriority.URGENT,
        severity: CaseSeverity.SEVERE,
        riskLevel: RiskLevel.CRITICAL,
        referredAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        schoolId: demoSchool.id,
        createdBy: directorProfile.id,
      },
    });
    sampleCases.push(case3);

    // Case 4 - PROTECTION_PLAN_ACTIVE (protection plan in progress)
    const case4 = await prisma.case.create({
      data: {
        caseNumber: `CASE-${year}-0004`,
        incidentDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
        incidentTime: "15:45",
        violenceType: ViolenceType.PSYCHOLOGICAL,
        violenceTypes: [ViolenceType.PSYCHOLOGICAL],
        description:
          "Caso de violencia psicológica sistemática. Exclusión social y amenazas constantes.",
        location: "PATIO",
        customLocation: "Área de recreo y pasillos",
        victimRude: "RUDE007",
        victimName: "Estudiante Víctima 4",
        victimLevel: "Primaria",
        victimSection: "C",
        victimAge: 11,
        victimGrade: "6to",
        aggressors: [
          {
            description: "Grupo de 3 estudiantes del mismo grado",
            relationshipToVictim: "Compañeros de grado",
          },
        ],
        witnesses: "Profesores reportaron comportamiento de exclusión.",
        status: CaseStatus.PROTECTION_PLAN_ACTIVE,
        priority: CasePriority.HIGH,
        severity: CaseSeverity.MEDIUM,
        riskLevel: RiskLevel.MEDIUM,
        schoolId: demoSchool.id,
        createdBy: directorProfile.id,
      },
    });
    sampleCases.push(case4);

    // Case 5 - RESOLVED
    const case5 = await prisma.case.create({
      data: {
        caseNumber: `CASE-${year}-0005`,
        incidentDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        incidentTime: "10:00",
        violenceType: ViolenceType.PEER_VIOLENCE,
        violenceTypes: [ViolenceType.PEER_VIOLENCE],
        description:
          "Caso de insultos entre compañeros durante clase de educación física.",
        location: "GIMNASIO",
        victimRude: "RUDE008",
        victimName: "Estudiante Víctima 5",
        victimLevel: "Secundaria",
        victimSection: "A",
        victimAge: 14,
        victimGrade: "3ro",
        aggressors: [
          {
            rude: "RUDE009",
            name: "Estudiante Agresor 4",
            level: "Secundaria",
            section: "A",
            age: 14,
            grade: "3ro",
            relationshipToVictim: "Compañero de clase",
          },
        ],
        witnesses: "Profesor de educación física",
        status: CaseStatus.RESOLVED,
        priority: CasePriority.LOW,
        severity: CaseSeverity.LIGHT,
        riskLevel: RiskLevel.LOW,
        schoolId: demoSchool.id,
        createdBy: teacherProfiles[1].id,
      },
    });
    sampleCases.push(case5);

    // Case 6 - CYBERBULLYING
    const case6 = await prisma.case.create({
      data: {
        caseNumber: `CASE-${year}-0006`,
        incidentDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
        incidentTime: "20:00",
        violenceType: ViolenceType.CYBERBULLYING,
        violenceTypes: [
          ViolenceType.CYBERBULLYING,
          ViolenceType.INTIMATE_DATA_SHARING,
        ],
        description:
          "Acoso cibernético a través de redes sociales con mensajes amenazantes y difusión de información privada.",
        location: "REDES_SOCIALES",
        customLocation: "Instagram, WhatsApp y TikTok",
        victimRude: "RUDE010",
        victimName: "Estudiante Víctima 6",
        victimLevel: "Secundaria",
        victimSection: "B",
        victimAge: 16,
        victimGrade: "5to",
        aggressors: [
          {
            rude: "RUDE011",
            name: "Estudiante Agresor 5",
            level: "Secundaria",
            section: "A",
            age: 16,
            grade: "5to",
            relationshipToVictim: "Ex amigo/a",
          },
        ],
        witnesses: "Varios estudiantes compartieron capturas de pantalla.",
        status: CaseStatus.REFERRED,
        priority: CasePriority.URGENT,
        severity: CaseSeverity.SEVERE,
        riskLevel: RiskLevel.HIGH,
        referredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        schoolId: demoSchool.id,
        createdBy: directorProfile.id,
      },
    });
    sampleCases.push(case6);

    console.log(`✅ Created ${sampleCases.length} sample cases`);

    // 16. Create Case Status History
    console.log("\n📜 Creating Case Status History...");
    await Promise.all([
      // Case 2 history
      prisma.caseStatusHistory.create({
        data: {
          caseId: case2.id,
          fromStatus: CaseStatus.REGISTERED,
          toStatus: CaseStatus.RISK_ASSESSED,
          changedBy: directorProfile.id,
          reason: "Valoración de riesgo completada - clasificado como MEDIUM",
        },
      }),
      // Case 3 history
      prisma.caseStatusHistory.create({
        data: {
          caseId: case3.id,
          fromStatus: CaseStatus.REGISTERED,
          toStatus: CaseStatus.RISK_ASSESSED,
          changedBy: directorProfile.id,
          reason: "Valoración de riesgo completada - clasificado como SEVERE",
        },
      }),
      prisma.caseStatusHistory.create({
        data: {
          caseId: case3.id,
          fromStatus: CaseStatus.RISK_ASSESSED,
          toStatus: CaseStatus.REFERRED,
          changedBy: directorProfile.id,
          reason: "Caso grave derivado a DNA por violencia sexual",
        },
      }),
      // Case 4 history
      prisma.caseStatusHistory.create({
        data: {
          caseId: case4.id,
          fromStatus: CaseStatus.REGISTERED,
          toStatus: CaseStatus.RISK_ASSESSED,
          changedBy: directorProfile.id,
          reason: "Valoración de riesgo completada",
        },
      }),
      prisma.caseStatusHistory.create({
        data: {
          caseId: case4.id,
          fromStatus: CaseStatus.RISK_ASSESSED,
          toStatus: CaseStatus.PROTECTION_PLAN_ACTIVE,
          changedBy: directorProfile.id,
          reason: "Plan de protección creado e implementado",
        },
      }),
      // Case 5 history
      prisma.caseStatusHistory.create({
        data: {
          caseId: case5.id,
          fromStatus: CaseStatus.REGISTERED,
          toStatus: CaseStatus.RISK_ASSESSED,
          changedBy: teacherProfiles[1].id,
          reason: "Valoración de riesgo completada - clasificado como LIGHT",
        },
      }),
      prisma.caseStatusHistory.create({
        data: {
          caseId: case5.id,
          fromStatus: CaseStatus.RISK_ASSESSED,
          toStatus: CaseStatus.RESOLVED,
          changedBy: teacherProfiles[1].id,
          reason: "Mediación exitosa entre las partes",
        },
      }),
      // Case 6 history
      prisma.caseStatusHistory.create({
        data: {
          caseId: case6.id,
          fromStatus: CaseStatus.REGISTERED,
          toStatus: CaseStatus.RISK_ASSESSED,
          changedBy: directorProfile.id,
          reason: "Valoración de riesgo completada - ciberacoso grave",
        },
      }),
      prisma.caseStatusHistory.create({
        data: {
          caseId: case6.id,
          fromStatus: CaseStatus.RISK_ASSESSED,
          toStatus: CaseStatus.REFERRED,
          changedBy: directorProfile.id,
          reason: "Derivado a FELCN por ciberacoso grave con amenazas",
        },
      }),
    ]);
    console.log("✅ Case Status History created");

    // 17. Create Referrals
    console.log("\n📤 Creating Referrals...");
    const referral1 = await prisma.referral.create({
      data: {
        caseId: case3.id,
        referralType: ReferralType.DNA,
        destination: "Defensoría de la Niñez y Adolescencia - Distrito Sur",
        reason:
          "Caso grave de acoso sexual. Se requiere intervención inmediata de la DNA para protección de la víctima y seguimiento del caso.",
        status: ReferralStatus.SENT,
        sentAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        responseDeadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        autoAlertSent: true,
        autoAlertSentAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        createdBy: directorProfile.id,
      },
    });

    const referral2 = await prisma.referral.create({
      data: {
        caseId: case6.id,
        referralType: ReferralType.FELCN,
        destination: "FELCN - Unidad de Cibercrimen",
        reason:
          "Ciberacoso grave con amenazas a través de redes sociales. Se requiere investigación de delitos informáticos.",
        status: ReferralStatus.SENT,
        sentAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        responseDeadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        createdBy: directorProfile.id,
      },
    });

    await prisma.referral.create({
      data: {
        caseId: case6.id,
        referralType: ReferralType.DDE,
        destination: "Dirección Departamental de Educación",
        reason:
          "Notificación de caso grave de ciberacoso para conocimiento y seguimiento de DDE.",
        status: ReferralStatus.SENT,
        sentAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        responseDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        createdBy: directorProfile.id,
      },
    });

    console.log("✅ Referrals created");

    // 18. Create Counter Referrals
    console.log("\n📥 Creating Counter Referrals...");
    await prisma.counterReferral.create({
      data: {
        caseId: case3.id,
        referralId: referral1.id,
        origin: "Defensoría de la Niñez y Adolescencia",
        response:
          "Se ha iniciado el proceso de seguimiento del caso. Se realizó evaluación psicológica de la víctima y se activaron medidas de protección urgente.",
        recommendations:
          "Se recomienda: 1) Mantener a víctima y agresor en aulas separadas, 2) Implementar sesiones de apoyo psicológico semanal, 3) Supervisión constante en espacios comunes, 4) Notificar a padres/tutores de ambas partes.",
        attachments: [
          {
            url: "https://example.com/attachments/evaluacion-psicologica.pdf",
            name: "Evaluación psicológica realizada",
            type: "application/pdf",
            size: 245000,
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            url: "https://example.com/attachments/medidas-proteccion.pdf",
            name: "Medidas de protección activadas",
            type: "application/pdf",
            size: 189000,
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          },
        ],
        receivedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        createdBy: dnaProfile.id,
      },
    });

    await prisma.counterReferral.create({
      data: {
        caseId: case6.id,
        referralId: referral2.id,
        origin: "FELCN - Unidad de Cibercrimen",
        response:
          "Se ha abierto investigación preliminar. Se solicitaron capturas de pantalla y evidencia digital del caso.",
        recommendations:
          "Recopilar toda evidencia digital disponible: mensajes, capturas de pantalla, perfiles involucrados. Mantener comunicación con víctima para documentar nuevos incidentes.",
        receivedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        createdBy: dnaProfile.id,
      },
    });

    console.log("✅ Counter Referrals created");

    // 19. Create Alerts
    console.log("\n🚨 Creating Alerts...");
    await Promise.all([
      // Alert for Case 1
      prisma.alert.create({
        data: {
          alertType: AlertType.SYSTEM,
          rule: "NEW_CASE_CREATED",
          severity: AlertSeverity.MEDIUM,
          title: "Nuevo caso registrado: CASE-2025-0001",
          description:
            "Se ha registrado un nuevo caso de ACOSO VERBAL que requiere valoración de riesgo.",
          status: AlertStatus.OPEN,
          caseId: case1.id,
          assignedTo: directorProfile.id,
          triggeredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
      }),
      // Alert for Case 3
      prisma.alert.create({
        data: {
          alertType: AlertType.SEVERE_CASE_NO_REFERRAL,
          rule: "SEVERE_CASE_24H_SLA",
          severity: AlertSeverity.CRITICAL,
          title: "Caso grave requiere derivación obligatoria en 24 horas",
          description: `El caso ${case3.caseNumber} ha sido clasificado como GRAVE y debe ser derivado a las autoridades competentes dentro de las 24 horas.`,
          status: AlertStatus.RESOLVED,
          caseId: case3.id,
          assignedTo: directorProfile.id,
          resolvedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          resolutionNotes:
            "Derivación realizada a DNA dentro del plazo establecido",
          triggeredAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          metadata: {
            deadline: new Date(
              Date.now() - 6 * 24 * 60 * 60 * 1000
            ).toISOString(),
            caseSeverity: "SEVERE",
            riskLevel: "CRITICAL",
          },
        },
      }),
      // Alert for Case 6
      prisma.alert.create({
        data: {
          alertType: AlertType.REFERRAL_OVERDUE,
          rule: "REFERRAL_DEADLINE_APPROACHING",
          severity: AlertSeverity.HIGH,
          title: "Derivación pendiente de respuesta",
          description: `La derivación del caso ${case6.caseNumber} a FELCN está pendiente de respuesta. Deadline: ${new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toLocaleDateString()}`,
          status: AlertStatus.OPEN,
          caseId: case6.id,
          assignedTo: directorProfile.id,
          triggeredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
      }),
      // Alert for Case 2
      prisma.alert.create({
        data: {
          alertType: AlertType.SYSTEM,
          rule: "CASE_NEEDS_ACTION",
          severity: AlertSeverity.MEDIUM,
          title: "Caso valorado requiere acción",
          description: `El caso ${case2.caseNumber} ha sido valorado y requiere definir plan de acción (plan de protección o derivación).`,
          status: AlertStatus.OPEN,
          caseId: case2.id,
          assignedTo: directorProfile.id,
          triggeredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
      }),
      // Escalated alert to DDE supervisor
      prisma.alert.create({
        data: {
          alertType: AlertType.SLA_VIOLATION,
          rule: "CASE_OVERDUE_ACTION",
          severity: AlertSeverity.CRITICAL,
          title: "SLA Violado - Caso sin acción después de 72 horas",
          description: `El caso ${case2.caseNumber} fue valorado hace 72 horas y no se ha tomado acción. Se escaló a supervisor DDE.`,
          status: AlertStatus.OPEN,
          caseId: case2.id,
          assignedTo: ddeSupervisorProfile.id,
          escalated: true,
          escalatedAt: new Date(),
          escalatedTo: "DDE_SUPERVISOR",
          triggeredAt: new Date(),
          metadata: {
            originalAssignee: directorProfile.name,
            escalationReason: "No action taken within SLA",
            hoursSinceRiskAssessment: 72,
          },
        },
      }),
    ]);
    console.log("✅ Alerts created");

    // 20. Create Protection Plans
    console.log("\n🛡️ Creating Protection Plans...");
    await prisma.protectionPlan.create({
      data: {
        caseId: case4.id,
        schoolId: demoSchool.id,
        academicMeasures: [
          {
            id: "acad-1",
            description: "Cambio de sección para la víctima",
            responsible: "Director",
            deadline: new Date(
              Date.now() - 5 * 24 * 60 * 60 * 1000
            ).toISOString(),
            status: "COMPLETED",
            notes:
              "Cambio realizado exitosamente. Víctima se adaptó bien al nuevo grupo.",
          },
          {
            id: "acad-2",
            description: "Tutoría académica personalizada",
            responsible: "Psicóloga CAP",
            deadline: new Date(
              Date.now() + 10 * 24 * 60 * 60 * 1000
            ).toISOString(),
            status: "IN_PROGRESS",
            notes: "Se realizan sesiones dos veces por semana.",
          },
        ],
        environmentalMeasures: [
          {
            id: "env-1",
            description: "Supervisión reforzada en recreos y pasillos",
            responsible: "Profesores de turno",
            deadline: new Date(
              Date.now() + 5 * 24 * 60 * 60 * 1000
            ).toISOString(),
            status: "IN_PROGRESS",
            notes: "Se asignó personal adicional para supervisión.",
          },
          {
            id: "env-2",
            description: "Espacio seguro designado para la víctima",
            responsible: "Director",
            deadline: new Date(
              Date.now() - 7 * 24 * 60 * 60 * 1000
            ).toISOString(),
            status: "COMPLETED",
            notes: "Se designó aula de psicología como espacio seguro.",
          },
        ],
        psychosocialMeasures: [
          {
            id: "psico-1",
            description: "Sesiones de apoyo psicológico semanal",
            responsible: "Psicóloga Patricia López",
            deadline: new Date(
              Date.now() + 20 * 24 * 60 * 60 * 1000
            ).toISOString(),
            status: "IN_PROGRESS",
            notes:
              "Víctima muestra mejoría progresiva. Se continuará con sesiones semanales.",
          },
          {
            id: "psico-2",
            description: "Talleres de convivencia para el grado completo",
            responsible: "Equipo psicosocial",
            deadline: new Date(
              Date.now() + 15 * 24 * 60 * 60 * 1000
            ).toISOString(),
            status: "PENDING",
            notes: "Pendiente de programación con docentes.",
          },
          {
            id: "psico-3",
            description: "Reunión con padres de familia involucrados",
            responsible: "Director y Psicóloga",
            deadline: new Date(
              Date.now() - 8 * 24 * 60 * 60 * 1000
            ).toISOString(),
            status: "COMPLETED",
            notes: "Reunión realizada. Padres comprometidos con el proceso.",
          },
        ],
        monitoringSchedule: [
          {
            date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            responsible: directorProfile.name,
            type: "Seguimiento semanal",
            notes:
              "Víctima reporta sentirse más segura. Agresores no han vuelto a interactuar.",
          },
          {
            date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
            responsible: psicologoProfile.name,
            type: "Seguimiento semanal",
          },
        ],
        status: ProtectionPlanStatus.ACTIVE,
        lastReviewDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        nextReviewDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        effectivenessNotes:
          "Plan mostrando efectividad. Víctima presenta mejoría en su bienestar emocional y rendimiento académico.",
        createdBy: directorProfile.id,
      },
    });
    console.log("✅ Protection Plans created");

    // 21. Create Evidence
    console.log("\n📎 Creating Evidence...");
    await Promise.all([
      // Evidence for Case 1
      prisma.evidence.create({
        data: {
          caseId: case1.id,
          evidenceType: EvidenceType.WITNESS_STATEMENT,
          fileName: "declaracion_testigo_case1.pdf",
          fileUrl: "https://example.com/evidence/declaracion_testigo_case1.pdf",
          fileSize: BigInt(156000), // 156KB
          mimeType: "application/pdf",
          hash: "hash1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p7",
          uploadedBy: teacherProfiles[0].id,
          description:
            "Declaración escrita de compañeros que presenciaron los insultos",
        },
      }),
      // Evidence for Case 2
      prisma.evidence.create({
        data: {
          caseId: case2.id,
          evidenceType: EvidenceType.PHOTO,
          fileName: "foto_lesiones_case2.jpg",
          fileUrl: "https://example.com/evidence/foto_lesiones_case2.jpg",
          fileSize: BigInt(1024000), // 1MB
          mimeType: "image/jpeg",
          hash: "hash2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8",
          uploadedBy: directorProfile.id,
          description: "Fotografía de lesiones menores resultado del incidente",
        },
      }),
      prisma.evidence.create({
        data: {
          caseId: case2.id,
          evidenceType: EvidenceType.MEDICAL_REPORT,
          fileName: "informe_medico_case2.pdf",
          fileUrl: "https://example.com/evidence/informe_medico_case2.pdf",
          fileSize: BigInt(234000), // 234KB
          mimeType: "application/pdf",
          hash: "hash3c4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9",
          uploadedBy: directorProfile.id,
          description: "Informe médico de atención en enfermería escolar",
        },
      }),
      // Evidence for Case 3
      prisma.evidence.create({
        data: {
          caseId: case3.id,
          evidenceType: EvidenceType.WITNESS_STATEMENT,
          fileName: "declaracion_testigo_case3.pdf",
          fileUrl: "https://example.com/evidence/declaracion_testigo_case3.pdf",
          fileSize: BigInt(178000), // 178KB
          mimeType: "application/pdf",
          hash: "hash4d5e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0",
          uploadedBy: directorProfile.id,
          description: "Declaración de estudiante testigo del incidente",
        },
      }),
      // Evidence for Case 6
      prisma.evidence.create({
        data: {
          caseId: case6.id,
          evidenceType: EvidenceType.SCREEN_CAPTURE,
          fileName: "capturas_instagram_case6.zip",
          fileUrl: "https://example.com/evidence/capturas_instagram_case6.zip",
          fileSize: BigInt(890000), // 890KB
          mimeType: "application/zip",
          hash: "hash5e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t1",
          uploadedBy: directorProfile.id,
          description:
            "Capturas de pantalla de mensajes amenazantes en Instagram",
        },
      }),
      prisma.evidence.create({
        data: {
          caseId: case6.id,
          evidenceType: EvidenceType.SCREEN_CAPTURE,
          fileName: "capturas_whatsapp_case6.zip",
          fileUrl: "https://example.com/evidence/capturas_whatsapp_case6.zip",
          fileSize: BigInt(654000), // 654KB
          mimeType: "application/zip",
          hash: "hash6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t1u2",
          uploadedBy: directorProfile.id,
          description:
            "Capturas de pantalla de conversaciones amenazantes en WhatsApp",
        },
      }),
      // Evidence for Case 4
      prisma.evidence.create({
        data: {
          caseId: case4.id,
          evidenceType: EvidenceType.VIDEO,
          fileName: "video_exclusion_case4.mp4",
          fileUrl: "https://example.com/evidence/video_exclusion_case4.mp4",
          fileSize: BigInt(4500000), // 4.5MB
          mimeType: "video/mp4",
          hash: "hash7g8h9i0j1k2l3m4n5o6p7q8r9s0t1u2v3",
          uploadedBy: teacherProfiles[0].id, // User 4 created this case in original, now teacherProfiles[0] (which was user4 in list?) No, Case 4 createdBy directorProfile in this new script. Let's make sure uploadedBy matches someone logic. teacherProfiles[0] is fine.
          description:
            "Video que muestra exclusión sistemática de la víctima en actividades grupales",
        },
      }),
    ]);
    console.log("✅ Evidence created");

    // 23. Create Audit Logs
    console.log("\n📋 Creating Audit Logs...");
    await Promise.all([
      prisma.auditLog.create({
        data: {
          entityType: "Case",
          entityId: case1.id,
          action: "Caso registrado",
          userId: teacherProfiles[0].id,
          description: `Caso ${case1.caseNumber} registrado`,
          changes: {
            status: "REGISTERED",
            caseNumber: case1.caseNumber,
          },
        },
      }),
      prisma.auditLog.create({
        data: {
          entityType: "Case",
          entityId: case2.id,
          action: "Valoración de riesgo completada",
          userId: directorProfile.id,
          description: `Valoración de riesgo completada para caso ${case2.caseNumber}`,
          changes: {
            status: "RISK_ASSESSED",
            severity: "MEDIUM",
            riskLevel: "MEDIUM",
          },
        },
      }),
      prisma.auditLog.create({
        data: {
          entityType: "Case",
          entityId: case3.id,
          action: "Caso derivado a DNA",
          userId: directorProfile.id,
          description: `Caso ${case3.caseNumber} derivado a DNA`,
          changes: {
            status: "REFERRED",
            referredAt: new Date(
              Date.now() - 5 * 24 * 60 * 60 * 1000
            ).toISOString(),
          },
        },
      }),
      prisma.auditLog.create({
        data: {
          entityType: "ProtectionPlan",
          entityId: "plan-case4",
          action: "Plan de protección creado",
          userId: directorProfile.id,
          description: "Plan de protección creado para caso CASE-2025-0004",
          changes: {
            status: "ACTIVE",
            measuresCount: {
              academic: 2,
              environmental: 2,
              psychosocial: 3,
            },
          },
        },
      }),
      prisma.auditLog.create({
        data: {
          entityType: "Alert",
          entityId: "alert-case3-sla",
          action: "Alerta resuelta - derivación completada",
          userId: directorProfile.id,
          description: "Alerta de SLA resuelta - derivación completada",
          changes: {
            status: "RESOLVED",
            resolvedAt: new Date(
              Date.now() - 5 * 24 * 60 * 60 * 1000
            ).toISOString(),
          },
        },
      }),
    ]);
    console.log("✅ Audit Logs created");

    // Summary
    console.log("\n✨ Seed completed successfully!");
    console.log("\n" + "=".repeat(70));
    console.log("📋 RESUMEN DE DATOS CREADOS");
    console.log("=".repeat(70));

    // Group users by role
    const usersByRole: Record<
      string,
      Array<{ email: string; name: string }>
    > = {};
    createdUsers.forEach(user => {
      if (!usersByRole[user.role]) {
        usersByRole[user.role] = [];
      }
      usersByRole[user.role].push({ email: user.email, name: user.name });
    });

    // Display summary by role
    console.log("\n👥 USUARIOS POR ROL:");
    Object.keys(usersByRole)
      .sort()
      .forEach(role => {
        console.log(`\n  ${role} (${usersByRole[role].length}):`);
        usersByRole[role].forEach(user => {
          console.log(`    • ${user.email.padEnd(30)} - ${user.name}`);
        });
      });

    console.log("\n" + "=".repeat(70));
    console.log("📊 ESTADÍSTICAS:");
    console.log(`  • Total usuarios: ${createdUsers.length}`);
    console.log(`  • School created: ${demoSchool.name}`);
    console.log(`  • Total casos: ${sampleCases.length}`);
    console.log(`  • Total ítems biblioteca: ${libraryItems.length}`);
    console.log("\n" + "=".repeat(70));
    console.log("⚠️  IMPORTANTE:");
    console.log("  • Todas las contraseñas son: '12345678'");
    console.log("  • No se requiere cambio de contraseña en primer login");
    console.log("=".repeat(70));
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

main()
  .then(() => {
    console.log("\n✅ Seed process completed successfully!");
    process.exit(0);
  })
  .catch(error => {
    console.error("💥 Seed process failed:", error);
    process.exit(1);
  });
