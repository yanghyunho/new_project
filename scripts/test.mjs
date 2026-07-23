// test.mjs — 핵심 구조/기능 존재 여부 스모크 테스트 (의존성 없음)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import assert from "node:assert/strict";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(ROOT, "index.html"), "utf8");
const manifest = JSON.parse(readFileSync(join(ROOT, "manifest.json"), "utf8"));

let passed = 0;
function it(name, fn) {
  try {
    fn();
    console.log(`  \x1b[32m✓\x1b[0m ${name}`);
    passed++;
  } catch (e) {
    console.log(`  \x1b[31m✗\x1b[0m ${name}\n      ${e.message}`);
    process.exitCode = 1;
  }
}

console.log("\x1b[1mtest\x1b[0m");

it("룰렛 캔버스와 SPIN 버튼이 있다", () => {
  assert.match(html, /id="wheel"/);
  assert.match(html, /id="spinBtn"/);
});

it("핵심 함수가 정의돼 있다 (draw/spin)", () => {
  assert.match(html, /function draw\s*\(/);
  assert.match(html, /function spin\s*\(/);
});

it("기본 메뉴가 2개 이상이다", () => {
  const m = html.match(/const DEFAULTS\s*=\s*\[([^\]]*)\]/);
  assert.ok(m, "DEFAULTS 배열을 찾지 못함");
  const count = m[1].split(",").filter((s) => s.trim()).length;
  assert.ok(count >= 2, `기본 메뉴가 ${count}개 (2개 이상이어야 함)`);
});

it("강화 기능 훅이 연결돼 있다 (confetti/vibrate/직전제외)", () => {
  assert.match(html, /launchConfetti\s*\(/);
  assert.match(html, /navigator\.vibrate/);
  assert.match(html, /lastWinnerName/);
});

it("PWA 매니페스트가 name/short_name/icons 를 갖는다", () => {
  assert.ok(manifest.name, "name 없음");
  assert.ok(manifest.short_name, "short_name 없음");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length, "icons 없음");
});

if (process.exitCode) console.error(`\n\x1b[31mtest 실패\x1b[0m (${passed}건 통과)`);
else console.log(`\x1b[32mtest 통과\x1b[0m (${passed}건)`);
