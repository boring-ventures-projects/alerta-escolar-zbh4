import * as fs from "fs";
import * as path from "path";

const csvPath = path.join(
  __dirname,
  "../public/unidades educativas 2025(regular y alternativa).csv"
);

console.log("--- Reading with UTF-8 ---");
try {
  const contentUtf8 = fs.readFileSync(csvPath, "utf-8");
  const linesUtf8 = contentUtf8.split("\n").slice(0, 10);
  linesUtf8.forEach((line, i) => console.log(`${i}: ${line}`));
} catch (e) {
  console.log("Error reading UTF-8", e);
}

console.log("\n--- Reading with latin1 (binary) ---");
try {
  const contentLatin1 = fs.readFileSync(csvPath, "latin1");
  const linesLatin1 = contentLatin1.split("\n").slice(0, 10);
  linesLatin1.forEach((line, i) => console.log(`${i}: ${line}`));
} catch (e) {
  console.log("Error reading latin1", e);
}
