// v87: Cloudflare 에 올릴 사이트 만들기 (_site/)
// - 저장소 파일을 그대로 복사하고 (workers·.github·tools·site 제외)
// - nakmeong.html 의 스크립트 41개 → 1개, CSS 7개 → 1개로 묶어요 (파일 이름에 내용 해시 → 오래 캐시해도 안전)
// - _headers: 묶음 파일은 1년 캐시, HTML 은 매번 새로 확인
// 사용: node tools/build-site.mjs   (저장소의 nakmeong.html 은 그대로 — GitHub Pages 백업 주소는 예전처럼 동작)
import { readFile, writeFile, mkdir, cp, rm, readdir, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";

const ROOT = path.resolve(new URL("..", import.meta.url).pathname);
const OUT = path.join(ROOT, "_site");
const SKIP = new Set([".git", ".github", "workers", "tools", "site", "guide-site", "_site", "node_modules"]);
const MAX = 25 * 1024 * 1024;
// v133: 테스트 기능 키가 서버 목록에 빠졌는지 경고만 (배포는 막지 않아요)
try { execFileSync(process.execPath, [path.join(ROOT, "tools", "check-lab-keys.mjs")], { stdio: "inherit" }); } catch { /* 경고용 */ }

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
let files = 0, skipped = [];
async function copyDir(src, dst) {
  for (const e of await readdir(src, { withFileTypes: true })) {
    if (SKIP.has(e.name) && src === ROOT) continue;
    if (e.name === "node_modules") continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) { await mkdir(d, { recursive: true }); await copyDir(s, d); }
    else if (e.isFile()) {
      const st = await stat(s);
      if (st.size > MAX) { skipped.push(path.relative(ROOT, s)); continue; }
      await cp(s, d); files++;
    }
  }
}
await copyDir(ROOT, OUT);

// ── 묶기
const htmlPath = path.join(OUT, "nakmeong.html");
let html = await readFile(htmlPath, "utf8");
const scriptRe = /<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g;
const all = [...html.matchAll(scriptRe)];
// 맨 앞(head)의 3개(boot·full·emoji)는 화면이 그려지기 전에 필요해서 그대로 두고, 그 뒤 body 끝의 스크립트를 묶어요
const head = new Set(["boot-v85.js", "full-v23.js", "emoji.js", "i18n-v292.js"]); // v292: 언어(i18n)도 화면 전에 필요해요 (영어 사전은 i18n이 document.write로 불러요)
const body = all.filter((m) => !head.has(m[1]));
// v132: 잘 안 바뀌는 3D 엔진·3D 모델은 vendor 묶음으로 따로 — 게임만 고쳐 배포하면 유저는 app 묶음만 다시 받아요
//  (vendor 파일들은 맨 앞에서 차례로 실행되는 것들이라 순서가 그대로예요)
const VENDOR = ["lib/three.min.js", "lib/GLTFLoader.js", "lib/SkeletonUtils.js", "assets/assets-data.js"];
const vend = body.filter((m) => VENDOR.includes(m[1]));
if (vend.map((m) => m[1]).join() !== body.slice(0, vend.length).map((m) => m[1]).join()) throw new Error("vendor 파일은 스크립트 맨 앞에 차례로 있어야 해요");
let vjs = "";
for (const m of vend) {
  const src = await readFile(path.join(ROOT, m[1]), "utf8");
  vjs += `\n/* ===== ${m[1]} ===== */\n` + src.replace(/\/\/# sourceMappingURL=.*$/gm, "") + "\n;\n";
}
const vh = createHash("sha256").update(vjs).digest("hex").slice(0, 12);
await writeFile(path.join(OUT, `vendor-${vh}.js`), vjs);
let js = "";
for (const m of body.slice(vend.length)) {
  const src = await readFile(path.join(ROOT, m[1]), "utf8");
  js += `\n/* ===== ${m[1]} ===== */\n` + src.replace(/\/\/# sourceMappingURL=.*$/gm, "") + "\n;\n";
}
// 한 파일로 합쳐도 문법이 맞는지 확인 (같은 이름을 두 번 선언하면 여기서 걸려요)
const tmp = path.join(OUT, "__check.js");
await writeFile(tmp, js);
execFileSync(process.execPath, ["--check", tmp], { stdio: "inherit" });
await rm(tmp);
const jh = createHash("sha256").update(js).digest("hex").slice(0, 12);
await writeFile(path.join(OUT, `app-${jh}.js`), js);
let first = true;
html = html.replace(scriptRe, (all, src) => {
  if (head.has(src)) return all;
  if (first) { first = false; return `<script src="vendor-${vh}.js"></script><script src="app-${jh}.js"></script>`; }
  return "";
});
const linkRe = /<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?">/g;
const links = [...html.matchAll(linkRe)];
let css = "";
for (const m of links) css += `\n/* ===== ${m[1]} ===== */\n` + (await readFile(path.join(ROOT, m[1]), "utf8")) + "\n";
const ch = createHash("sha256").update(css).digest("hex").slice(0, 12);
await writeFile(path.join(OUT, `app-${ch}.css`), css);
first = true;
html = html.replace(linkRe, () => { if (first) { first = false; return `<link rel="stylesheet" href="app-${ch}.css">`; } return ""; });
await writeFile(htmlPath, html);
// v88: 주소 끝의 /nakmeong 없애기 — fishcozy.com/ 에서 바로 게임이 열리고, 예전 주소(/nakmeong.html · /nakmeong)는 / 로 넘어가요 (?뒤 값·#은 그대로)
await writeFile(path.join(OUT, "index.html"), html);
// v293 영문 검색: fishcozy.com/en/ — 같은 게임을 영어 제목·설명으로 (검색엔진이 영어 페이지로 알아보게)
{
  const T = "FISH COZY | Free Cozy Fishing Game in Your Browser — No Download";
  const D = "FISH COZY is a free, cozy idle fishing game that runs right in your browser. No download, no install — cast your line, collect fish, decorate your house and fish together with friends online. Play free on PC and mobile.";
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const meta = (re, rep) => { if (!re.test(enHtml)) throw new Error("영문 페이지 바꿀 곳 없음: " + re); enHtml = enHtml.replace(re, rep); };
  let enHtml = html;
  meta(/<html lang="ko">/, '<html lang="en">');
  meta(/<meta charset="utf-8">/, '<meta charset="utf-8"><base href="/">');
  meta(/<title>[^<]*<\/title>/, `<title>${esc(T)}</title>`);
  meta(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(D)}">`);
  meta(/<meta name="keywords" content="[^"]*">/, '<meta name="keywords" content="FISH COZY,fishing game,browser game,free online game,no download game,idle game,cozy game,relaxing game,multiplayer fishing,web game,io game">');
  meta(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="https://fishcozy.com/en/">');
  meta(/<meta property="og:locale" content="ko_KR"><meta property="og:locale:alternate" content="en_US">/, '<meta property="og:locale" content="en_US"><meta property="og:locale:alternate" content="ko_KR">');
  meta(/<meta property="og:site_name" content="[^"]*">/, '<meta property="og:site_name" content="FISH COZY">');
  meta(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://fishcozy.com/en/">');
  meta(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(T)}">`);
  meta(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(D)}">`);
  meta(/<meta property="og:image:alt" content="[^"]*">/, '<meta property="og:image:alt" content="FISH COZY">');
  meta(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(T)}">`);
  meta(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(D)}">`);
  meta(/<meta name="apple-mobile-web-app-title" content="[^"]*">/, '<meta name="apple-mobile-web-app-title" content="FISH COZY">');
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "WebSite", "@id": "https://fishcozy.com/en/#website", name: "FISH COZY", alternateName: "피쉬코지", url: "https://fishcozy.com/en/", inLanguage: "en", description: D, publisher: { "@id": "https://fishcozy.com/#org" } },
    { "@type": "Organization", "@id": "https://fishcozy.com/#org", name: "FISH COZY", alternateName: "피쉬코지", url: "https://fishcozy.com/", logo: "https://fishcozy.com/icons/brand-fishcozy-1024.png" },
    { "@type": "VideoGame", name: "FISH COZY", alternateName: "피쉬코지", url: "https://fishcozy.com/en/", description: D, image: "https://fishcozy.com/icons/brand-fishcozy-1024.png", genre: ["Fishing", "Casual", "Idle", "Simulation"], gamePlatform: ["Web browser", "PC", "Mobile"], playMode: ["SinglePlayer", "MultiPlayer"], inLanguage: ["en", "ko"], isAccessibleForFree: true, applicationCategory: "GameApplication", operatingSystem: "Web Browser", author: { "@id": "https://fishcozy.com/#org" }, publisher: { "@id": "https://fishcozy.com/#org" }, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
  ] };
  meta(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
  meta(/<noscript>[\s\S]*?<\/noscript>/, () => `<noscript><h1>FISH COZY - Free Cozy Fishing Game in Your Browser</h1><p>${esc(D)}</p><p>Please turn on JavaScript to play. <a href="https://fishcozy.com/">한국어</a></p></noscript>`);
  await mkdir(path.join(OUT, "en"), { recursive: true });
  await writeFile(path.join(OUT, "en", "index.html"), enHtml);
}
await writeFile(htmlPath, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>피쉬코지 | 설치없는 낚시게임</title><meta name="robots" content="noindex"><link rel="canonical" href="https://fishcozy.com/"><meta http-equiv="refresh" content="0; url=/"><script>location.replace('/'+location.search+location.hash);</script></head><body><p>피쉬코지로 이동 중… <a href="/">바로 가기</a></p></body></html>`);

// ── 캐시 규칙
await writeFile(path.join(OUT, "_headers"), [
  // v261: 보안 머리글 — 파일 종류 속이기 막기 · 다른 사이트가 게임을 몰래 틀 안에 넣지 못하게(가이드 사이트만 허용) · 카메라/마이크/위치 안 씀
  "/*",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Content-Security-Policy: frame-ancestors 'self' https://fishcozy.com https://*.fishcozy.com",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "/app-*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "/vendor-*",
  "  Cache-Control: public, max-age=31536000, immutable",
  "/*.html",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "/",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "/index.html",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "/en/*",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "/nakmeong",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "/sitemap.xml",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "/robots.txt",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "",
].join("\n"));
console.log(`사이트 ${files}개 파일 · 스크립트 ${body.length}개 → vendor-${vh}.js (${(vjs.length / 1024 / 1024).toFixed(2)}MB) + app-${jh}.js (${(js.length / 1024 / 1024).toFixed(2)}MB) · CSS ${links.length}개 → app-${ch}.css`);
if (skipped.length) console.log("25MB 넘어서 뺀 파일:", skipped.join(", "));
