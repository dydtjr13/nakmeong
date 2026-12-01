// fishcozy-board-api 배포 (Cloudflare Workers Script API)
// D1 바인딩 유지 + 이미 설정된 시크릿(ADMIN_KEY)은 keep_bindings 로 보존한다.
// 사용: CLOUDFLARE_API_TOKEN=... node scripts/deploy.mjs
import { readFile } from "node:fs/promises";
import { collectModules } from "./modules.mjs";

const ACCOUNT = "0dd46e415e6622db15aec7a31865b350";
const SCRIPT = "fishcozy-board-api";
const D1_ID = "a0e990c1-470b-46a1-8525-3a8a68804f17";
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) {
  console.error("CLOUDFLARE_API_TOKEN 이 없습니다.");
  process.exit(1);
}
const metadata = {
  main_module: "index.js",
  compatibility_date: "2026-11-01",
  bindings: [{ type: "d1", name: "DB", id: D1_ID }],
  keep_bindings: ["secret_text", "secret_key"],
  observability: { enabled: true },
};
// v52: 관리자 비밀번호 — GitHub 보안 비밀 ADMIN_PASSWORD 가 있으면 워커 시크릿으로 올린다(코드·로그에 남지 않음).
//      없으면 이미 워커에 있던 시크릿을 그대로 둔다(keep_bindings).
if (!metadata.keep_bindings) metadata.keep_bindings = ["secret_text"];
const PW = process.env.ADMIN_PASSWORD || "";
if (PW) {
  if (PW.length < 12) { console.error("ADMIN_PASSWORD 는 12자 이상으로 해 주세요."); process.exit(1); }
  metadata.bindings.push({ type: "secret_text", name: "ADMIN_PASSWORD", text: PW });
  if (process.env.ADMIN_ID) metadata.bindings.push({ type: "secret_text", name: "ADMIN_ID", text: process.env.ADMIN_ID });
  console.log("관리자 비밀번호 시크릿 포함");
} else console.log("ADMIN_PASSWORD 없음 → 기존 워커 시크릿 유지");
// v166: 네이버 로그인 Client Secret — GitHub 보안 비밀 NAVER_SECRET 이 있으면 워커 시크릿으로 (코드·로그에 남지 않음)
// v167: 카카오 로그인 클라이언트 시크릿 — GitHub 보안 비밀 KAKAO_SECRET
if (process.env.KAKAO_SECRET) { metadata.bindings.push({ type: "secret_text", name: "KAKAO_SECRET", text: process.env.KAKAO_SECRET }); console.log("KAKAO_SECRET → 워커 시크릿"); }
if (process.env.NAVER_SECRET) { metadata.bindings.push({ type: "secret_text", name: "NAVER_SECRET", text: process.env.NAVER_SECRET }); console.log("NAVER_SECRET → 워커 시크릿"); }
// v276: 올릴 모듈을 손으로 적지 않고 index.js 에서 시작해 상대 경로 import 를 따라가며 모아요.
const dir = new URL("../src/", import.meta.url);
const modules = await collectModules(dir, "index.js");
console.log("올릴 모듈:", modules.join(", "));
const form = new FormData();
form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
for (const name of modules) {
  const code = await readFile(new URL(name, dir));
  form.append(name, new Blob([code], { type: "application/javascript+module" }), name);
}
const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers/scripts/${SCRIPT}`, {
  method: "PUT",
  headers: { Authorization: `Bearer ${token}` },
  body: form,
});
const body = await res.json().catch(() => ({}));
if (!res.ok || !body.success) {
  console.error("배포 실패", res.status, JSON.stringify(body.errors || body, null, 2));
  process.exit(1);
}
console.log("배포 성공", JSON.stringify({ id: body.result?.id, modified_on: body.result?.modified_on }));
