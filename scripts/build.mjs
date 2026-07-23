// build.mjs — 정적 배포 산출물(dist/) 생성 (의존성 없음)
// 참조 파일 존재를 검증하고 dist/ 로 복사한다.
import { readFileSync, mkdirSync, copyFileSync, rmSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const ASSETS = ["index.html", "manifest.json", "icon.svg"];

console.log("\x1b[1mbuild\x1b[0m");

// 1) index.html 이 참조하는 파일이 실제로 있는지 확인
const html = readFileSync(join(ROOT, "index.html"), "utf8");
const missing = [];
for (const ref of ["manifest.json", "icon.svg"]) {
  if (html.includes(ref) && !existsSync(join(ROOT, ref))) missing.push(ref);
}
if (missing.length) {
  console.error(`\x1b[31mbuild 실패: 참조 파일 없음 — ${missing.join(", ")}\x1b[0m`);
  process.exit(1);
}

// 2) dist/ 재생성
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
let total = 0;
for (const a of ASSETS) {
  const src = join(ROOT, a);
  if (!existsSync(src)) {
    console.error(`\x1b[31mbuild 실패: ${a} 없음\x1b[0m`);
    process.exit(1);
  }
  copyFileSync(src, join(DIST, a));
  const size = readFileSync(src).length;
  total += size;
  console.log(`  \x1b[32m✓\x1b[0m ${a} → dist/ (${size.toLocaleString()} B)`);
}
console.log(`\x1b[32mbuild 통과\x1b[0m — dist/ 생성 완료 (${total.toLocaleString()} B)`);
