// lint.mjs — 의존성 없는 정적 검사 (node만으로 실행)
// - index.html 안의 <script> JS 문법 파싱
// - manifest.json / package.json JSON 유효성
// - icon.svg 가 <svg> 로 시작하는지
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const ok = (msg) => console.log(`  \x1b[32m✓\x1b[0m ${msg}`);
const fail = (msg) => { errors.push(msg); console.log(`  \x1b[31m✗\x1b[0m ${msg}`); };

console.log("\x1b[1mlint\x1b[0m");

// 1) index.html 의 인라인 JS 문법 검사
try {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) {
    fail("index.html: <script> 블록을 찾지 못함");
  } else {
    // new Function 은 본문을 파싱만 하고 실행하지 않음 → 문법 오류 시 throw
    // eslint-disable-next-line no-new-func
    new Function(m[1]);
    ok("index.html: 인라인 JS 문법 정상");
  }
} catch (e) {
  fail(`index.html: JS 문법 오류 — ${e.message}`);
}

// 2) JSON 파일 유효성
for (const f of ["manifest.json", "package.json"]) {
  try {
    JSON.parse(readFileSync(join(ROOT, f), "utf8"));
    ok(`${f}: JSON 유효`);
  } catch (e) {
    fail(`${f}: JSON 파싱 실패 — ${e.message}`);
  }
}

// 3) icon.svg 형태 확인
try {
  const svg = readFileSync(join(ROOT, "icon.svg"), "utf8").trim();
  if (svg.startsWith("<svg") && svg.includes("</svg>")) ok("icon.svg: SVG 형식 정상");
  else fail("icon.svg: <svg>...</svg> 형식이 아님");
} catch (e) {
  fail(`icon.svg: 읽기 실패 — ${e.message}`);
}

if (errors.length) {
  console.error(`\n\x1b[31mlint 실패: ${errors.length}건\x1b[0m`);
  process.exit(1);
}
console.log("\x1b[32mlint 통과\x1b[0m");
