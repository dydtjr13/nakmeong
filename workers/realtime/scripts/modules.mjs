// v267: 워커 모듈 목록 — main 모듈에서 시작해 상대 경로 import/export from 을 따라가며 모아요.
// 배포(deploy.mjs)와 테스트가 같이 써요. 바깥 모듈(cloudflare:workers 등)은 빼요.
import { readFile } from "node:fs/promises";

const RE = /(?:^|[\s;])(?:import|export)\s[^'"]*?from\s*['"](\.\/[^'"]+)['"]|(?:^|[\s;])import\s*['"](\.\/[^'"]+)['"]/g;

export function relImports(code) {
  const out = [];
  for (const m of code.matchAll(RE)) out.push((m[1] || m[2]).slice(2));
  return out;
}

export async function collectModules(dir, main) {
  const seen = [];
  const walk = async (name) => {
    if (seen.includes(name)) return;
    seen.push(name);
    const code = await readFile(new URL(name, dir), "utf8");
    for (const dep of relImports(code)) await walk(dep);
  };
  await walk(main);
  return seen;
}
