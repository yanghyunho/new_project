#!/usr/bin/env node
// Claude Code PreToolUse 훅 — "프리커밋" 게이트.
// Bash 도구 호출을 가로채, 명령이 `git commit` 이면 lint → build → test 를 돌리고
// 하나라도 실패하면 exit 2 로 커밋 도구 호출을 차단한다.
//
// settings.json 배선:
//   hooks.PreToolUse[matcher="Bash"].hooks[].command =
//     node "$CLAUDE_PROJECT_DIR/.claude/hooks/precommit.mjs"
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// 이 스크립트는 .claude/hooks/ 안에 있으므로 프로젝트 루트는 두 단계 위.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// 1) 훅 페이로드를 stdin(fd 0) 에서 읽는다.
//    선행 BOM(﻿) 제거 후 파싱한다. 파싱 실패는 조용히 넘기지 않고 알린다.
let payload = {};
try {
  const raw = readFileSync(0, "utf8").replace(/^﻿/, "").trim();
  if (raw) payload = JSON.parse(raw);
} catch (e) {
  console.error(`[pre-commit] 훅 입력 파싱 실패 → 통과 처리: ${e.message}`);
  process.exit(0);
}

const toolName = payload?.tool_name ?? "";
const command = payload?.tool_input?.command ?? "";

// 2) Bash 의 `git commit` 명령에만 반응한다.
const isCommit =
  toolName === "Bash" &&
  /(?:^|[\s;&|(])git\s+(?:-c\s+\S+\s+)*commit(?=$|[\s;&|)])/.test(command);
if (!isCommit) process.exit(0);

// git 의 --no-verify 처럼 의도적 우회는 허용한다.
if (/--no-verify\b/.test(command)) {
  console.error("[pre-commit] --no-verify 감지 → 검사 건너뜀");
  process.exit(0);
}

// 3) 검사 실행 (순서대로, 하나라도 실패하면 중단).
const steps = [
  ["lint", "scripts/lint.mjs"],
  ["build", "scripts/build.mjs"],
  ["test", "scripts/test.mjs"],
];

for (const [name, script] of steps) {
  const r = spawnSync(process.execPath, [join(ROOT, script)], {
    cwd: ROOT,
    encoding: "utf8",
  });
  if (r.status !== 0) {
    const out = `${r.stdout || ""}${r.stderr || ""}`.trim();
    console.error(
      `\n[pre-commit] ❌ '${name}' 실패 — 커밋을 중단합니다.\n` +
        `${out}\n\n` +
        `수정 후 다시 커밋하세요. (의도적으로 건너뛰려면 커밋 명령에 --no-verify 추가)`
    );
    process.exit(2); // exit 2 → Claude 가 이 도구 호출을 차단
  }
}

console.error("[pre-commit] ✅ lint · build · test 통과 — 커밋 진행");
process.exit(0);
