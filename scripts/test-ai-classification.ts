/**
 * Test script for AI Classification
 * Run with: npx tsx scripts/test-ai-classification.ts
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { classifyCaseSeverity, AIClassificationInput } from "../src/lib/ai-classification";

interface TestCase {
  name: string;
  input: AIClassificationInput;
  expectedSeverity?: string;
  expectedPriority?: string;
  expectedViolenceTypes?: string[];
}

const testCases: TestCase[] = [
  // 1. Mild bullying - should be LIGHT/LOW
  {
    name: "1. Mild Bullying (First occurrence)",
    input: {
      description: "Un estudiante de 12 años reporta que un compañero le puso un apodo y se burló de él durante el recreo. Es la primera vez que sucede y no hay signos de agresión física.",
      victimAge: 12,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    expectedSeverity: "LIGHT",
    expectedPriority: "LOW",
  },

  // 2. Recurring psychological bullying - should be MEDIUM
  {
    name: "2. Recurring Psychological Bullying",
    input: {
      description: "Una estudiante de 14 años reporta que un grupo de compañeras la excluye sistemáticamente, le dicen groserías y difunden rumores sobre ella. Esto ha estado ocurriendo durante los últimos 3 meses y la estudiante muestra signos de ansiedad y no quiere ir al colegio.",
      victimAge: 14,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 3. Physical violence with injuries - should be SEVERE/HIGH
  {
    name: "3. Physical Violence with Injuries",
    input: {
      description: "Un estudiante de 15 años fue golpeado por tres compañeros en el baño del colegio. Presenta moretones en la cara, un ojo hinchado y dolor en las costillas. Los agresores lo amenazaron con más violencia si reportaba el incidente.",
      victimAge: 15,
      hasPhysicalInjuries: true,
      isRecurring: false,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "HIGH",
  },

  // 4. Suicide attempt - should be SEVERE/URGENT
  {
    name: "4. Suicide Attempt (Critical)",
    input: {
      description: "Una estudiante de 16 años fue encontrada en el baño con cortadas en los brazos. Confesó que intentó quitarse la vida porque sufre de bullying constante y problemas en su casa. Necesita atención médica inmediata.",
      victimAge: 16,
      hasPhysicalInjuries: true,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 5. Self-harm (cutting) - should be SEVERE/URGENT
  {
    name: "5. Self-Harm (Cutting)",
    input: {
      description: "Se detectó que un estudiante de 13 años tiene marcas de autolesiones en sus brazos. El estudiante admitió que se corta cuando se siente muy estresado por la presión académica y problemas familiares.",
      victimAge: 13,
      hasPhysicalInjuries: true,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 6. Sexual abuse - should be SEVERE/URGENT
  {
    name: "6. Sexual Abuse (Critical)",
    input: {
      description: "Una estudiante de 11 años reportó que un profesor la tocó de manera inapropiada en varias ocasiones cuando se quedaba sola en el aula. La niña muestra signos de trauma y miedo.",
      victimAge: 11,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 7. Drug consumption (alcohol) - licit substance, first time
  {
    name: "7. Drug Consumption - Alcohol (Licit)",
    input: {
      description: "Se encontró a un estudiante de 17 años consumiendo alcohol en las instalaciones del colegio durante un evento escolar. Es la primera vez que se detecta este comportamiento.",
      violenceType: "DRUG_CONSUMPTION",
      victimAge: 17,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    // First time licit drug (alcohol) without intoxication = LIGHT/MEDIUM per rules
    expectedSeverity: "LIGHT",
    expectedPriority: "MEDIUM",
  },

  // 8. Drug consumption (marijuana) + suspected trafficking - illicit substance
  {
    name: "8. Drug Consumption - Marijuana (Illicit)",
    input: {
      description: "Un grupo de estudiantes fue sorprendido fumando marihuana detrás del gimnasio. Uno de ellos tenía una bolsa con más sustancia que aparentemente estaba vendiendo a otros estudiantes.",
      violenceType: "DRUG_CONSUMPTION",
      victimAge: 16,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    // Illicit drug + suspected trafficking = SEVERE/URGENT per rules
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 9. Cyberbullying
  {
    name: "9. Cyberbullying",
    input: {
      description: "Una estudiante de 14 años está siendo acosada en redes sociales. Crearon un perfil falso con su foto y publican contenido humillante. Otros estudiantes comparten las publicaciones y se burlan de ella en el colegio.",
      victimAge: 14,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 10. Intrafamily violence
  {
    name: "10. Intrafamily Violence",
    input: {
      description: "Un estudiante de 10 años llega frecuentemente con moretones al colegio. Hoy confesó que su padre lo golpea cuando llega borracho a la casa. El niño tiene miedo de volver a su hogar.",
      victimAge: 10,
      hasPhysicalInjuries: true,
      isRecurring: true,
      additionalContext: "Violencia intrafamiliar detectada por docente",
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 11. Teacher psychological violence
  {
    name: "11. Teacher Psychological Violence",
    input: {
      description: "Un profesor de matemáticas humilla constantemente a un estudiante de 13 años frente a la clase, diciéndole que es un inútil y que nunca va a pasar el año. El estudiante ha desarrollado ansiedad y su rendimiento ha bajado.",
      victimAge: 13,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 12. Dating violence
  {
    name: "12. Dating Violence",
    input: {
      description: "Una estudiante de 16 años reporta que su novio, también estudiante del colegio, la controla constantemente, revisa su celular, no la deja hablar con otros compañeros y ayer la empujó contra la pared cuando discutieron.",
      victimAge: 16,
      hasPhysicalInjuries: true,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "HIGH",
  },

  // 13. Discrimination
  {
    name: "13. Discrimination (Racism)",
    input: {
      description: "Un estudiante de origen indígena reporta que varios compañeros se burlan de su vestimenta tradicional y su forma de hablar. Lo llaman con términos despectivos y no lo incluyen en actividades grupales.",
      victimAge: 12,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 14. Teen pregnancy - not an emergency, requires support
  {
    name: "14. Teen Pregnancy",
    input: {
      description: "Una estudiante de 15 años informó que está embarazada. Menciona que el padre es su novio de 17 años. La estudiante tiene miedo de que la expulsen del colegio y no sabe qué hacer.",
      victimAge: 15,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    // Teen pregnancy by itself is MEDIUM severity and priority per rules
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 15. Trafficking suspicion
  {
    name: "15. Trafficking Suspicion (Critical)",
    input: {
      description: "Una estudiante de 14 años ha faltado frecuentemente a clases. Cuando viene, parece muy cansada y asustada. Una compañera reportó que un adulto desconocido la recoge en un auto lujoso y que ella menciona que tiene que 'trabajar' por las noches.",
      victimAge: 14,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },
];

async function runTests() {
  console.log("=".repeat(80));
  console.log("AI CLASSIFICATION TEST SUITE");
  console.log("=".repeat(80));
  console.log(`Running ${testCases.length} test cases...\n`);

  const results: Array<{
    name: string;
    passed: boolean;
    result: any;
    issues: string[];
  }> = [];

  for (const testCase of testCases) {
    console.log("-".repeat(80));
    console.log(`\n📋 ${testCase.name}`);
    console.log("-".repeat(80));

    try {
      const startTime = Date.now();
      const result = await classifyCaseSeverity(testCase.input);
      const duration = Date.now() - startTime;

      const issues: string[] = [];

      // Check severity
      if (testCase.expectedSeverity && result.suggestedSeverity !== testCase.expectedSeverity) {
        issues.push(`Severity mismatch: expected ${testCase.expectedSeverity}, got ${result.suggestedSeverity}`);
      }

      // Check priority
      if (testCase.expectedPriority && result.suggestedPriority !== testCase.expectedPriority) {
        issues.push(`Priority mismatch: expected ${testCase.expectedPriority}, got ${result.suggestedPriority}`);
      }

      const passed = issues.length === 0;

      console.log(`\n📊 RESULTS (${duration}ms):`);
      console.log(`   Severity:    ${result.suggestedSeverity} ${testCase.expectedSeverity ? (result.suggestedSeverity === testCase.expectedSeverity ? '✅' : '❌') : ''}`);
      console.log(`   Priority:    ${result.suggestedPriority} ${testCase.expectedPriority ? (result.suggestedPriority === testCase.expectedPriority ? '✅' : '❌') : ''}`);
      console.log(`   Risk Level:  ${result.suggestedRiskLevel}`);
      console.log(`   Confidence:  ${(result.confidence * 100).toFixed(1)}%`);

      if (result.suggestedViolenceTypes?.length) {
        console.log(`   Violence Types: ${result.suggestedViolenceTypes.join(', ')}`);
      }

      if (result.suggestedAggressorType) {
        console.log(`   Aggressor Type: ${result.suggestedAggressorType}`);
      }

      if (result.suggestedDrugType) {
        console.log(`   Drug Type: ${result.suggestedDrugType} (${result.suggestedDrugClassification})`);
        console.log(`   Drug Situation: ${result.suggestedDrugsSituation}`);
      }

      console.log(`\n📝 Reasoning: ${result.reasoning}`);

      if (result.preventiveActions?.length) {
        console.log(`\n🛡️ Preventive Actions:`);
        result.preventiveActions.forEach((action, i) => console.log(`   ${i + 1}. ${action}`));
      }

      if (result.recommendedReferrals?.length) {
        console.log(`\n🏥 Recommended Referrals: ${result.recommendedReferrals.join(', ')}`);
      }

      if (result.warnings?.length) {
        console.log(`\n⚠️ Warnings:`);
        result.warnings.forEach(w => console.log(`   - ${w}`));
      }

      if (issues.length > 0) {
        console.log(`\n❌ ISSUES:`);
        issues.forEach(issue => console.log(`   - ${issue}`));
      }

      results.push({ name: testCase.name, passed, result, issues });

    } catch (error) {
      console.log(`\n❌ ERROR: ${error instanceof Error ? error.message : 'Unknown error'}`);
      results.push({
        name: testCase.name,
        passed: false,
        result: null,
        issues: [`Error: ${error instanceof Error ? error.message : 'Unknown error'}`]
      });
    }

    // Small delay between requests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  // Summary
  console.log("\n" + "=".repeat(80));
  console.log("SUMMARY");
  console.log("=".repeat(80));

  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;

  console.log(`\n✅ Passed: ${passed}/${results.length}`);
  console.log(`❌ Failed: ${failed}/${results.length}`);

  if (failed > 0) {
    console.log(`\n❌ Failed Tests:`);
    results.filter(r => !r.passed).forEach(r => {
      console.log(`   - ${r.name}`);
      r.issues.forEach(issue => console.log(`     → ${issue}`));
    });
  }

  // Detailed analysis
  console.log("\n" + "=".repeat(80));
  console.log("DETAILED ANALYSIS");
  console.log("=".repeat(80));

  // Group by severity
  const bySeverity: Record<string, string[]> = { LIGHT: [], MEDIUM: [], SEVERE: [] };
  results.forEach(r => {
    if (r.result?.suggestedSeverity) {
      bySeverity[r.result.suggestedSeverity]?.push(r.name);
    }
  });

  console.log("\n📊 Cases by Severity:");
  Object.entries(bySeverity).forEach(([severity, cases]) => {
    console.log(`   ${severity}: ${cases.length} cases`);
    cases.forEach(c => console.log(`      - ${c}`));
  });

  // Group by priority
  const byPriority: Record<string, string[]> = { LOW: [], MEDIUM: [], HIGH: [], URGENT: [] };
  results.forEach(r => {
    if (r.result?.suggestedPriority) {
      byPriority[r.result.suggestedPriority]?.push(r.name);
    }
  });

  console.log("\n📊 Cases by Priority:");
  Object.entries(byPriority).forEach(([priority, cases]) => {
    console.log(`   ${priority}: ${cases.length} cases`);
    cases.forEach(c => console.log(`      - ${c}`));
  });
}

// Run the tests
runTests().catch(console.error);
