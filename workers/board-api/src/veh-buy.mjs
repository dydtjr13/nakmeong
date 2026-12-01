// v276: 탈것 구매 검증 — 가격은 veh-catalog 만, 잔액·보유는 서버 저장본.
//       순수 함수만 두어 워커와 테스트가 같이 써요.
import { quote, byK } from "./veh-catalog.mjs";

export function parseEcon(dataStr) {
  let o;
  try { o = typeof dataStr === "string" ? JSON.parse(dataStr) : dataStr; } catch { return null; }
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const pearls = Math.max(0, Math.floor(Number(o.pearls) || 0));
  const coins = Math.max(0, Math.floor(Number(o.coins) || 0));
  const vehz = (o.vehz && typeof o.vehz === "object" && !Array.isArray(o.vehz)) ? o.vehz : {};
  return { pearls, coins, vehz, obj: o, savedAt: Math.floor(Number(o.savedAt) || 0) };
}

export function ownsColor(vehz, k, c) {
  const o = vehz && vehz[k];
  if (!o) return false;
  const cs = Array.isArray(o.cs) ? o.cs : (o.c ? [o.c] : []);
  if (!c) return true;
  if (!cs.length) return true;
  return cs.includes(c);
}

export function applyGrant(vehz, k, c, how, at) {
  const next = Object.assign({}, vehz || {});
  const prev = next[k];
  if (!c) {
    next[k] = prev ? Object.assign({}, prev) : { at, how };
    return next;
  }
  if (!prev) {
    next[k] = { at, how, c, cs: [c] };
    return next;
  }
  const cs = Array.isArray(prev.cs) ? prev.cs.slice() : (prev.c ? [prev.c] : []);
  if (!cs.includes(c)) cs.push(c);
  next[k] = Object.assign({}, prev, { c, cs, how: prev.how || how });
  return next;
}

export function unionVehz(clientVehz, ledgerVehz) {
  const out = Object.assign({}, clientVehz || {});
  for (const k of Object.keys(ledgerVehz || {})) {
    const L = ledgerVehz[k];
    if (!L || typeof L !== "object") continue;
    const C = out[k];
    const lcs = Array.isArray(L.cs) ? L.cs : (L.c ? [L.c] : []);
    if (!C) {
      out[k] = L;
      continue;
    }
    const ccs = Array.isArray(C.cs) ? C.cs.slice() : (C.c ? [C.c] : []);
    lcs.forEach((col) => { if (col && !ccs.includes(col)) ccs.push(col); });
    if (ccs.length) {
      const cur = C.c && ccs.includes(C.c) ? C.c : (L.c && ccs.includes(L.c) ? L.c : ccs[0]);
      out[k] = Object.assign({}, C, { cs: ccs, c: cur });
    } else {
      out[k] = Object.assign({}, L, C);
    }
  }
  return out;
}

export function writeEconIntoSave(obj, econ, at) {
  const o = Object.assign({}, obj);
  o.pearls = econ.pearls;
  o.coins = econ.coins;
  o.vehz = econ.vehz;
  if (econ.vehOn) o.vehOn = econ.vehOn;
  o.savedAt = at;
  return JSON.stringify(o);
}

export function applyUnionIntoSave(dataStr, ledgerVehz) {
  const p = parseEcon(dataStr);
  if (!p) return null;
  const vehz = unionVehz(p.vehz, ledgerVehz);
  if (JSON.stringify(vehz) === JSON.stringify(p.vehz)) return dataStr;
  const o = Object.assign({}, p.obj, { vehz });
  return JSON.stringify(o);
}

function fail(error, status) {
  return { ok: false, error, status: status || 400 };
}

export function buyOnce(input) {
  const k = String(input && input.k || "").slice(0, 24);
  const c = String(input && input.c || "").slice(0, 24);
  const pay = input && input.pay === "pearl" ? "pearl" : "gold";
  const econ = input && input.econ;
  const now = Math.floor(Number(input && input.now) || Date.now());
  if (!k || !econ) return fail("bad");

  const q = quote(k, c || null, pay);
  if (q && q.ok && q.pay && q.pay !== pay) return fail("unsaleable");
  if (!q || !q.ok) {
    const item = byK[k];
    if (!item || item.how === "off" || item.how === "box" || (q && (q.error === "not-shop" || q.error === "not-pearl" || q.error === "no"))) {
      return fail("unsaleable");
    }
    if (q && q.error === "no-col") return fail("no-col");
    return fail("unsaleable");
  }
  const price = +q.price;
  if (!(price >= 0) || price !== Math.floor(price)) return fail("unsaleable");

  if (input.clientPrice != null && input.clientPrice !== "" && Number(input.clientPrice) === Number(input.clientPrice)) {
    if (Number(input.clientPrice) !== price) return fail("price");
  }

  if (ownsColor(econ.vehz, k, c)) return fail("owned");

  if (pay === "pearl") {
    if (econ.pearls < price) return fail("funds");
  } else if (econ.coins < price) return fail("funds");

  const next = {
    pearls: pay === "pearl" ? econ.pearls - price : econ.pearls,
    coins: pay === "gold" ? econ.coins - price : econ.coins,
    vehz: applyGrant(econ.vehz, k, c, pay === "pearl" ? "pearl" : "shop", now),
    vehOn: k,
    ver: (econ.ver || 0) + 1,
  };
  return { ok: true, k, col: q.col, pay: q.pay, price, how: q.how, econ: next };
}


// 구매 시각이 저장본 savedAt 보다 늦으면 빠진 보유만 다시 넣어요(옛 창 덮어쓰기 대비).
// 그 뒤에 판 탈것(savedAt 이 더 나중)은 다시 넣지 않아요.
export function reapplyRecentBuys(dataStr, buys) {
  const p = parseEcon(dataStr);
  if (!p) return null;
  const savedAt = p.savedAt || 0;
  let vehz = p.vehz, changed = false;
  for (const b of buys || []) {
    if ((+b.at || 0) <= savedAt) continue;
    const k = String(b.k || "");
    const c = String(b.c || "");
    if (!k) continue;
    if (ownsColor(vehz, k, c)) continue;
    vehz = applyGrant(vehz, k, c, b.pay === "pearl" ? "pearl" : "shop", +b.at || 0);
    changed = true;
  }
  if (!changed) return dataStr;
  return JSON.stringify(Object.assign({}, p.obj, { vehz }));
}

export function validReqId(id) {
  return /^[\w.-]{8,80}$/.test(String(id || ""));
}
