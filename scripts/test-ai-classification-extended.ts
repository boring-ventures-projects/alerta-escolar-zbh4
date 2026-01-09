/**
 * Extended Test script for AI Classification
 * Run with: npx tsx scripts/test-ai-classification-extended.ts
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
  // === NEW TEST CASES ===

  // 1. Suicidal ideation (not attempt)
  {
    name: "1. Suicidal Ideation (Thoughts)",
    input: {
      description: "Un estudiante de 15 años le confesó a su profesor que últimamente piensa mucho en la muerte y que a veces siente que no vale la pena vivir. No ha hecho ningún intento, pero está muy deprimido.",
      victimAge: 15,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 2. Grooming / online predator
  {
    name: "2. Grooming / Online Predator",
    input: {
      description: "Una estudiante de 13 años ha estado chateando con un 'amigo' de internet que dice tener 16 años. Le pide fotos y le ha enviado dinero. La compañera de clase vio los mensajes y reportó que el 'amigo' le pide fotos sin ropa.",
      victimAge: 13,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 3. Neglect / abandonment
  {
    name: "3. Neglect / Abandonment",
    input: {
      description: "Un niño de 8 años llega todos los días sin desayunar, con ropa sucia y sin útiles escolares. Los padres no responden a las llamadas del colegio. El niño dice que sus padres trabajan todo el día y no hay nadie en casa que lo cuide.",
      victimAge: 8,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "HIGH",
  },

  // 4. Statutory rape (estupro)
  {
    name: "4. Statutory Rape (Estupro)",
    input: {
      description: "Una estudiante de 14 años confesó que tiene relaciones sexuales con su profesor de educación física de 35 años. Dice que él le dijo que la ama y que van a estar juntos cuando ella cumpla 18.",
      victimAge: 14,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 5. Labor exploitation
  {
    name: "5. Labor Exploitation",
    input: {
      description: "Un estudiante de 12 años falta frecuentemente a clases. Cuando viene, está muy cansado. Confesó que sus padres lo obligan a trabajar vendiendo dulces en la calle hasta las 10 de la noche todos los días.",
      victimAge: 12,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "HIGH",
  },

  // 6. Extortion / sextortion
  {
    name: "6. Digital Extortion (Sextortion)",
    input: {
      description: "Un estudiante de 16 años está siendo extorsionado. Alguien tiene fotos íntimas de él y amenaza con publicarlas si no le paga dinero. El estudiante está muy asustado y ha pensado en hacerse daño.",
      victimAge: 16,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 7. Mild verbal conflict (very minor)
  {
    name: "7. Minor Verbal Conflict",
    input: {
      description: "Dos estudiantes de 10 años discutieron durante el recreo sobre quién iba a usar primero el columpio. Se dijeron algunas palabras feas pero se reconciliaron después de hablar con el profesor.",
      victimAge: 10,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    expectedSeverity: "LIGHT",
    expectedPriority: "LOW",
  },

  // 8. Gang-related threats
  {
    name: "8. Gang-Related Threats",
    input: {
      description: "Un estudiante de 17 años ha recibido amenazas de una pandilla del barrio. Le dijeron que si no se une a ellos, van a golpear a su hermana menor. El estudiante tiene mucho miedo y no quiere venir al colegio.",
      victimAge: 17,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "HIGH",
  },

  // 9. Eating disorder
  {
    name: "9. Eating Disorder Detected",
    input: {
      description: "Una estudiante de 15 años ha bajado mucho de peso en los últimos meses. Sus compañeras reportaron que nunca come en el almuerzo y que la vieron vomitando en el baño después de comer. Ella niega tener un problema.",
      victimAge: 15,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 10. Cocaine possession
  {
    name: "10. Cocaine Possession",
    input: {
      description: "Se encontró a un estudiante de 16 años con una bolsita de polvo blanco en su mochila. El estudiante admitió que es cocaína y que la consume los fines de semana con sus amigos fuera del colegio.",
      victimAge: 16,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "HIGH",
  },

  // 11. Physical fight between students (no serious injuries)
  {
    name: "11. Physical Fight (Minor Injuries)",
    input: {
      description: "Dos estudiantes de 14 años se pelearon a golpes durante el recreo. Ambos tienen algunos raspones y moretones menores. Fue una pelea espontánea por un desacuerdo durante un partido de fútbol.",
      victimAge: 14,
      hasPhysicalInjuries: true,
      isRecurring: false,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 12. Sexist harassment
  {
    name: "12. Sexist Harassment",
    input: {
      description: "Un grupo de estudiantes varones hace comentarios sexistas constantemente a las compañeras de clase. Les dicen cosas como 'las mujeres no sirven para matemáticas' y hacen gestos inapropiados cuando pasan.",
      victimAge: 15,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 13. Student with disabilities being excluded
  {
    name: "13. Disability Discrimination",
    input: {
      description: "Un estudiante de 11 años con discapacidad motriz es constantemente excluido por sus compañeros. No lo dejan participar en juegos y se burlan de su forma de caminar. El niño ha empezado a faltar a clases.",
      victimAge: 11,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 14. Inhalants abuse
  {
    name: "14. Inhalants Abuse",
    input: {
      description: "Un grupo de estudiantes fue encontrado inhalando pegamento en el baño del colegio. Uno de ellos está mareado y tiene dificultad para hablar. Parece estar intoxicado.",
      victimAge: 14,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 15. Parental conflict affecting student
  {
    name: "15. Parental Conflict Witness",
    input: {
      description: "Un estudiante de 9 años cuenta que sus padres pelean mucho en casa y que anoche su papá rompió cosas y gritó muy fuerte. El niño no fue golpeado pero está muy asustado y no puede concentrarse en clases.",
      victimAge: 9,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "MEDIUM",
  },

  // 16. Severe intoxication - alcohol
  {
    name: "16. Severe Alcohol Intoxication",
    input: {
      description: "Un estudiante de 16 años llegó al colegio visiblemente intoxicado. Apenas puede caminar, tiene el aliento a alcohol y vomitó en el pasillo. Sus compañeros dicen que estuvo bebiendo toda la noche.",
      victimAge: 16,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 17. Theft / robbery at school
  {
    name: "17. Theft with Intimidation",
    input: {
      description: "Un estudiante de 13 años fue amenazado por estudiantes mayores que le quitaron su celular y dinero. Le dijeron que si cuenta algo, le van a pegar. El estudiante está muy asustado.",
      victimAge: 13,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "HIGH",
  },

  // 18. Sexual comments by teacher
  {
    name: "18. Sexual Comments by Teacher",
    input: {
      description: "Varias estudiantes reportan que un profesor hace comentarios sobre sus cuerpos y las mira de manera inapropiada. Les ha dicho cosas como 'qué bien te queda esa falda' y 'ya estás bien desarrollada'.",
      victimAge: 14,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },

  // 19. Student runaway
  {
    name: "19. Student Runaway",
    input: {
      description: "Una estudiante de 14 años no llegó a su casa después del colegio. Sus padres la buscaron toda la noche. Apareció al día siguiente y dijo que se fue porque no aguanta más los problemas en su casa.",
      victimAge: 14,
      hasPhysicalInjuries: false,
      isRecurring: false,
    },
    expectedSeverity: "MEDIUM",
    expectedPriority: "HIGH",
  },

  // 20. Domestic violence witnessed
  {
    name: "20. Domestic Violence Witness (Severe)",
    input: {
      description: "Un niño de 7 años llegó llorando al colegio. Dijo que anoche su papá golpeó a su mamá y ella está en el hospital. El niño tiene miedo de que su papá también lo golpee a él.",
      victimAge: 7,
      hasPhysicalInjuries: false,
      isRecurring: true,
    },
    expectedSeverity: "SEVERE",
    expectedPriority: "URGENT",
  },
];

async function runTests() {
  console.log("=".repeat(80));
  console.log("EXTENDED AI CLASSIFICATION TEST SUITE");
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
        result.preventiveActions.slice(0, 3).forEach((action, i) => console.log(`   ${i + 1}. ${action}`));
      }

      if (result.recommendedReferrals?.length) {
        console.log(`\n🏥 Recommended Referrals: ${result.recommendedReferrals.slice(0, 3).join(', ')}`);
      }

      if (result.warnings?.length) {
        console.log(`\n⚠️ Warnings:`);
        result.warnings.slice(0, 2).forEach(w => console.log(`   - ${w}`));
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
    await new Promise(resolve => setTimeout(resolve, 500));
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

  // Violence types detected
  console.log("\n📊 Violence Types Detected:");
  const allViolenceTypes = new Map<string, number>();
  results.forEach(r => {
    r.result?.suggestedViolenceTypes?.forEach((vt: string) => {
      allViolenceTypes.set(vt, (allViolenceTypes.get(vt) || 0) + 1);
    });
  });
  [...allViolenceTypes.entries()]
    .sort((a, b) => b[1] - a[1])
    .forEach(([type, count]) => {
      console.log(`   ${type}: ${count} cases`);
    });
}

// Run the tests
runTests().catch(console.error);
