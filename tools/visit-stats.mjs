// 📈 방문 통계 요약 (숫자만 · 닉네임/기기 번호 없음) — 매일 아침 GitHub Actions 가 실행해요
// D1(fishcozy-board) visits 표에서 어제(한국 시간) 하루 + 최근 7일을 모아
//  ① 로그에 `VISIT_STATS_JSON=...` 한 줄  ② Actions 요약(표)  ③ visit-stats.json 으로 남겨요.
// 저장소가 공개라서 사람을 알아볼 수 있는 값(기기 번호·닉네임·들어온 전체 주소)은 절대 꺼내지 않아요.
// 사용: CLOUDFLARE_API_TOKEN=... node tools/visit-stats.mjs [YYYY-MM-DD]
import { writeFile, appendFile } from "node:fs/promises";

const ACCOUNT = "0dd46e415e6622db15aec7a31865b350";
const D1_ID = "a0e990c1-470b-46a1-8525-3a8a68804f17";
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) { console.error("CLOUDFLARE_API_TOKEN 이 없습니다."); process.exit(1); }

const kstDay = (t) => new Date(t + 9 * 36e5).toISOString().slice(0, 10);
const arg = process.argv[2] || "";
const day = /^\d{4}-\d{2}-\d{2}$/.test(arg) ? arg : kstDay(Date.now() - 864e5); // 기본: 어제(KST)
const from7 = kstDay(Date.parse(day + "T00:00:00+09:00") - 6 * 864e5);

async function q(sql, params = []) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database/${D1_ID}/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ sql, params }),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.success) {
    const msg = (j && j.errors && j.errors.map((e) => e.message).join("; ")) || `HTTP ${r.status}`;
    throw new Error(`D1 조회 실패: ${msg} (토큰에 D1 읽기 권한이 있는지 확인)`);
  }
  return (j.result && j.result[0] && j.result[0].results) || [];
}

// 검색어는 공개 로그에 남으니 길이·문자를 정리해요
const clean = (s) => String(s || "").replace(/[\u0000-\u001f|<>`\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);

const tot = (await q(
  "SELECT COUNT(*) AS u, COALESCE(SUM(n),0) AS v, COALESCE(SUM(mob),0) AS mob, COALESCE(SUM(CASE WHEN lang='en' THEN 1 ELSE 0 END),0) AS en, COALESCE(SUM(CASE WHEN src!='direct' THEN 1 ELSE 0 END),0) AS ext FROM visits WHERE day=?",
  [day]))[0] || {};
// 시간대: 그날 그 기기가 "처음" 게임을 연 시각(한국 시간) 기준
const hourRows = await q(
  "SELECT CAST(strftime('%H', at/1000 + 32400, 'unixepoch') AS INTEGER) AS h, COUNT(*) AS u FROM visits WHERE day=? GROUP BY h ORDER BY h",
  [day]);
const hours = Array.from({ length: 24 }, (_, h) => +((hourRows.find((r) => +r.h === h) || {}).u || 0));
const src = (await q("SELECT src, COUNT(*) AS u FROM visits WHERE day=? GROUP BY src ORDER BY u DESC LIMIT 10", [day]))
  .map((r) => ({ src: clean(r.src) || "-", u: +r.u || 0 }));
const kw = (await q("SELECT src, kw, COUNT(*) AS u FROM visits WHERE day=? AND kw!='' GROUP BY src, kw ORDER BY u DESC LIMIT 10", [day]))
  .map((r) => ({ src: clean(r.src), kw: clean(r.kw), u: +r.u || 0 })).filter((r) => r.kw);
const cc = (await q("SELECT cc, COUNT(*) AS u FROM visits WHERE day=? GROUP BY cc ORDER BY u DESC LIMIT 8", [day]))
  .map((r) => ({ cc: clean(r.cc) || "-", u: +r.u || 0 }));
const days = (await q(
  "SELECT day, COUNT(*) AS u, SUM(n) AS v, SUM(CASE WHEN src!='direct' THEN 1 ELSE 0 END) AS ext FROM visits WHERE day>=? AND day<=? GROUP BY day ORDER BY day DESC",
  [from7, day])).map((r) => ({ day: r.day, u: +r.u || 0, v: +r.v || 0, ext: +r.ext || 0 }));

const out = {
  day, tz: "Asia/Seoul",
  visitors: +tot.u || 0, opens: +tot.v || 0, mobile: +tot.mob || 0, pc: (+tot.u || 0) - (+tot.mob || 0),
  en: +tot.en || 0, external: +tot.ext || 0,
  hours, src, kw, cc, last7: days,
};

console.log("VISIT_STATS_JSON=" + JSON.stringify(out));
await writeFile("visit-stats.json", JSON.stringify(out, null, 2));

if (process.env.GITHUB_STEP_SUMMARY) {
  const nf = (n) => (+n || 0).toLocaleString("en-US");
  let md = `## 📈 방문 통계 ${day} (한국 시간)\n\n방문자 **${nf(out.visitors)}명** · 게임 열기 ${nf(out.opens)}번 · 모바일 ${nf(out.mobile)} / PC ${nf(out.pc)} · 영어 ${nf(out.en)} · 검색·외부 유입 ${nf(out.external)}\n\n`;
  md += "| 시간 | " + hours.map((_, h) => h).join(" | ") + " |\n|" + "---|".repeat(25) + "\n| 명 | " + hours.join(" | ") + " |\n\n";
  md += "| 들어온 곳 | 명 |\n|---|---|\n" + (src.map((r) => `| ${r.src} | ${r.u} |`).join("\n") || "| - | 0 |") + "\n\n";
  md += "| 검색어 | 검색엔진 | 명 |\n|---|---|---|\n" + (kw.map((r) => `| ${r.kw} | ${r.src} | ${r.u} |`).join("\n") || "| (없음) | - | 0 |") + "\n\n";
  md += "| 날짜 | 방문자 | 열기 | 유입 |\n|---|---|---|---|\n" + days.map((r) => `| ${r.day} | ${r.u} | ${r.v} | ${r.ext} |`).join("\n") + "\n";
  await appendFile(process.env.GITHUB_STEP_SUMMARY, md);
}
