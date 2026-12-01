import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { buyOnce, parseEcon, unionVehz, applyUnionIntoSave, writeEconIntoSave, validReqId, ownsColor, reapplyRecentBuys } from "../src/veh-buy.mjs";
import { collectModules } from "../scripts/modules.mjs";

function econ(over) {
  return Object.assign({ pearls: 400, coins: 600000, vehz: {}, ver: 0 }, over);
}

test("진주 산타 썰매를 공식 가격으로 사고 잔액·보유가 맞아요", () => {
  const r = buyOnce({ econ: econ(), k: "santa", pay: "pearl", now: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.price, 330);
  assert.equal(r.econ.pearls, 70);
  assert.equal(r.econ.coins, 600000);
  assert.ok(r.econ.vehz.santa);
});

test("골드 노 젓는 보트를 공식 가격으로 사요", () => {
  const r = buyOnce({ econ: econ(), k: "rowb", c: "orange", pay: "gold", now: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.price, 500000);
  assert.equal(r.econ.coins, 100000);
  assert.equal(r.econ.pearls, 400);
  assert.ok(ownsColor(r.econ.vehz, "rowb", "orange"));
});

test("가격 조작은 거절해요", () => {
  const r = buyOnce({ econ: econ(), k: "santa", pay: "pearl", clientPrice: 1, now: 1 });
  assert.equal(r.ok, false);
  assert.equal(r.error, "price");
});

test("잔액 부족은 거절해요", () => {
  const pearl = buyOnce({ econ: econ({ pearls: 329 }), k: "santa", pay: "pearl", now: 1 });
  assert.equal(pearl.ok, false);
  assert.equal(pearl.error, "funds");
  const gold = buyOnce({ econ: econ({ coins: 499999 }), k: "rowb", c: "orange", pay: "gold", now: 1 });
  assert.equal(gold.ok, false);
  assert.equal(gold.error, "funds");
});

test("이미 보유한 색은 거절해요", () => {
  const first = buyOnce({ econ: econ(), k: "santa", pay: "pearl", now: 1 });
  const again = buyOnce({ econ: first.econ, k: "santa", pay: "pearl", now: 2 });
  assert.equal(again.ok, false);
  assert.equal(again.error, "owned");
  const row = buyOnce({ econ: econ({ vehz: { rowb: { at: 1, how: "shop", c: "orange", cs: ["orange"] } } }), k: "rowb", c: "orange", pay: "gold", now: 1 });
  assert.equal(row.ok, false);
  assert.equal(row.error, "owned");
});

test("상자·제외 상품은 판매 불가로 거절해요", () => {
  assert.equal(buyOnce({ econ: econ(), k: "robot", c: "blue", pay: "gold", now: 1 }).error, "unsaleable");
  assert.equal(buyOnce({ econ: econ(), k: "xay61yn8", pay: "gold", now: 1 }).error, "unsaleable");
  assert.equal(buyOnce({ econ: econ(), k: "nope", pay: "gold", now: 1 }).error, "unsaleable");
  // 진주 상품을 골드로 사려 해도 거절
  assert.equal(buyOnce({ econ: econ(), k: "santa", pay: "gold", now: 1 }).error, "unsaleable");
});

test("저장 JSON 이 깨지면 잔액을 0으로 만들지 않아요", () => {
  assert.equal(parseEcon("{"), null);
  assert.equal(parseEcon(""), null);
  assert.equal(parseEcon("null"), null);
  assert.equal(parseEcon("[]"), null);
  const ok = parseEcon('{"nick":"테","pearls":12,"coins":3,"vehz":{"sled":{"how":"shop"}},"tank":[1]}');
  assert.equal(ok.pearls, 12);
  assert.equal(ok.coins, 3);
  assert.ok(ok.obj.tank);
});

test("구매 결과를 저장 JSON 에 넣어도 다른 칸은 남아요", () => {
  const p = parseEcon('{"nick":"테","pearls":400,"coins":600000,"vehz":{},"tank":[{"id":1}],"xp":9}');
  const r = buyOnce({ econ: { pearls: p.pearls, coins: p.coins, vehz: p.vehz, ver: 0 }, k: "santa", pay: "pearl", now: 50 });
  const raw = writeEconIntoSave(p.obj, r.econ, 50);
  const back = JSON.parse(raw);
  assert.equal(back.nick, "테");
  assert.deepEqual(back.tank, [{ id: 1 }]);
  assert.equal(back.xp, 9);
  assert.equal(back.pearls, 70);
  assert.ok(back.vehz.santa);
  assert.equal(back.savedAt, 50);
});

test("저장 병합은 산 탈것을 잃지 않고, 클라이언트 보유는 그대로 둬요", () => {
  const ledger = { santa: { at: 1, how: "pearl" }, rowb: { at: 2, how: "shop", c: "orange", cs: ["orange"] } };
  const client = { pig: { at: 3, how: "shop", c: "pink", cs: ["pink"] }, rowb: { at: 0, how: "shop", c: "orange", cs: ["orange"] } };
  const u = unionVehz(client, ledger);
  assert.ok(u.santa);
  assert.ok(u.pig);
  assert.ok(ownsColor(u, "rowb", "orange"));
  const merged = applyUnionIntoSave(JSON.stringify({ pearls: 1, coins: 2, vehz: client, tank: [1] }), ledger);
  const o = JSON.parse(merged);
  assert.ok(o.vehz.santa && o.vehz.pig);
  assert.deepEqual(o.tank, [1]);
  assert.equal(o.pearls, 1);
});


test("옛 저장본에는 늦게 산 탈것을 다시 넣고, 그 뒤에 판 것은 그대로 둬요", () => {
  const buys = [{ k: "santa", c: "", pay: "pearl", at: 200 }, { k: "rowb", c: "orange", pay: "gold", at: 100 }];
  const stale = reapplyRecentBuys(JSON.stringify({ savedAt: 50, vehz: {}, pearls: 400 }), buys);
  const o = JSON.parse(stale);
  assert.ok(o.vehz.santa);
  assert.ok(ownsColor(o.vehz, "rowb", "orange"));
  assert.equal(o.pearls, 400);
  const afterSell = reapplyRecentBuys(JSON.stringify({ savedAt: 300, vehz: { santa: { how: "pearl" } }, pearls: 70 }), buys);
  const o2 = JSON.parse(afterSell);
  assert.ok(o2.vehz.santa);
  assert.equal(o2.vehz.rowb, undefined);
});

test("요청 번호 형식을 검사해요", () => {
  assert.equal(validReqId("abc"), false);
  assert.equal(validReqId("req-1234"), true);
  assert.equal(validReqId("a".repeat(81)), false);
});

test("배포 모듈 목록에 veh-catalog.mjs 와 veh-buy.mjs 가 들어가요", async () => {
  const dir = new URL("../src/", import.meta.url);
  const mods = await collectModules(dir, "index.js");
  for (const m of ["index.js", "profanity.js", "veh-buy.mjs", "veh-catalog.mjs"]) {
    assert.ok(mods.includes(m), m + " 누락: " + mods.join(","));
  }
});

test("카탈로그 심볼릭 링크가 실시간 워커 파일과 같아요", async () => {
  const a = await readFile(new URL("../src/veh-catalog.mjs", import.meta.url));
  const b = await readFile(new URL("../../realtime/src/veh-catalog.mjs", import.meta.url));
  assert.equal(Buffer.compare(a, b), 0);
});
