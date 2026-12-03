import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  CAP,
  SERVERS,
  allowPose,
  defaultWorld,
  normalizeWorld,
  originAllowed,
  parseClient,
  quantizeKey,
  reduce,
  lakeTargets,
  mergeGrant,
  mergeNoticeLog,
  grantUntilFor,
  clientGrantUntil,
  resolveGrantNick,
  pickQuietDeck,
  joinMapPlan,
  mergeSanc,
  nickProblem,
  nickTaken,
  sanitizeBalance,
  sanitizeEvent,
  sanitizeGift,
  sanitizeNotice,
  sanitizeNick,
  sanitizeProf,
  ackRecover,
  mergeLosses,
  mergeRecover,
  pushCue,
  sanitizeCue,
  sanitizeItem,
  sanitizeLoss,
  sanitizePlay,
  sanitizeSt,
  sanitizeRecover,
  sanitizeStage,
  sanitizeWorld,
  seasonSlot,
  sharedBot,
  sharedDucks,
  sanitizePose,
  duckSpeed,
  sharedWeather,
  stageEffect,
  worldFraction,
} from "../src/protocol.js";

test("4 servers, 100 real users each", () => {
  assert.equal(SERVERS.length, 4);
  assert.deepEqual(SERVERS.map((s) => s.id), [1, 2, 3, 4]);
  assert.equal(CAP, 100);
});

test("nick and chat are trimmed and stripped", () => {
  assert.equal(sanitizeNick("  <b>호수</b>  "), "b호수/b");
  assert.equal(sanitizeNick("<>"), "낚시꾼");
  assert.equal(sanitizeNick("가나다라마바사아자차카"), "가나다라마바사아자차");
  const chat = parseClient(JSON.stringify({ t: "chat", text: "  안녕<b>  " }));
  assert.equal(chat.text, "안녕b");
  assert.equal(chat.text.includes("<"), false);
  assert.equal(parseClient("{"), null);
  assert.equal(parseClient(JSON.stringify({ t: "nope" })), null);
  assert.equal(parseClient("x".repeat(901)), null);
});

test("sanitizeNick strips markup", () => {
  assert.equal(sanitizeNick("  <script> "), "script");
  assert.equal(sanitizeNick("물고기왕자"), "물고기왕자");
});

test("parseClient keeps pose fields and drops junk", () => {
  const pose = parseClient(JSON.stringify({
    t: "pose", nick: "민물", x: 1.25, z: -3, y: 0.4, d: 1, fish: "cast", anim: "walk", seat: 4, ki: 2, lv: 9,
  }));
  assert.equal(pose.t, "pose");
  assert.equal(pose.seat, 4);
  assert.equal(parseClient(JSON.stringify({ t: "emote", text: "" })), null);
  assert.equal(parseClient(JSON.stringify({ t: "emote", text: "🐟" })).text, "🐟");
});

test("seat key collides only when sitting on the same spot", () => {
  assert.equal(quantizeKey(1.22, -3.1), quantizeKey(1.05, -3.2));
  assert.notEqual(quantizeKey(0, 0), quantizeKey(1.6, 0));
});

test("second sitter is denied and chat is rate limited", () => {
  const hello = parseClient(JSON.stringify({
    t: "hello", nick: "하나", x: 3, z: 4, y: 0.66, d: 0, fish: "off", anim: "sit", seat: 2, ki: 1, lv: 4,
  }));
  const a = reduce({ id: "a", ready: false }, hello, 1000, []);
  assert.equal(a.first, true);
  assert.equal(a.att.seatKey, quantizeKey(3, 4));
  assert.equal(a.pub.nick, "하나");

  const moved = parseClient(JSON.stringify({
    t: "pose", x: 3.4, z: 4.2, y: 0.66, fish: "off", anim: "sit", seat: 2,
  }));
  const a2 = reduce(a.att, moved, 1200, []);
  assert.equal(a2.att.seatKey, a.att.seatKey, "small sit fidget keeps the claimed spot");

  const b = reduce({ id: "b", ready: false }, hello, 1000, [{ id: "a", seatKey: a2.att.seatKey }]);
  assert.equal(b.denied, true);
  assert.equal(b.att.seat, null);
  assert.equal(b.att.seatKey, null);
  assert.equal(b.pub.anim, "idle");

  const chat = parseClient(JSON.stringify({ t: "chat", text: "안녕" }));
  const c1 = reduce(a.att, chat, 2000, []);
  assert.equal(c1.event.text, "안녕");
  const c2 = reduce(c1.att, chat, 2100, []);
  assert.equal(c2.drop, true);
  const c3 = reduce(c1.att, chat, 2000 + 700, []);
  assert.equal(c3.drop, false);
});

test("pose throttle keeps important state changes", () => {
  const base = { fish: "off", anim: "idle", seat: null, lastPose: 1000 };
  const still = { fish: "off", anim: "idle", seat: null };
  assert.equal(allowPose(1050, base, still), false);
  assert.equal(allowPose(1090, base, still), true);
  assert.equal(allowPose(1039, base, { fish: "cast", anim: "holding-right", seat: null }), false);
  assert.equal(allowPose(1040, base, { fish: "cast", anim: "holding-right", seat: null }), true);
});

test("world clock matches for every joiner and admin pin is shared", () => {
  const now = 1_700_000_000_000;
  const plain = normalizeWorld(null, now);
  assert.equal(plain.dayLen, 150);
  assert.equal(plain.auto, true);
  const joinedEarly = worldFraction(now, plain);
  const joinedLate = worldFraction(now, plain);
  assert.equal(joinedEarly, joinedLate);
  const halfDay = worldFraction(now + 75_000, plain);
  assert.ok(Math.abs(halfDay - ((joinedEarly + 0.5) % 1)) < 1e-9);

  const pinned = sanitizeWorld({
    dayLen: 600, auto: true, t0: now, off: 0.4, freezeT: 0.4,
    wxOv: "snow", wxUntil: 0, seasonOv: "summer", seasonLen: 120,
    seasonOff: 1, seasonT0: now, seasonLink: 1, mapTheme: "xmas",
  }, plain, { bump: true, now });
  assert.equal(pinned.rev, plain.rev + 1);
  assert.equal(pinned.wxOv, "snow");
  assert.equal(pinned.mapTheme, "xmas");
  assert.equal(pinned.seasonOv, "summer");
  assert.equal(pinned.seasonLen, 120);
  assert.equal(pinned.seasonLink, 1);
  assert.ok(Math.abs(worldFraction(now, pinned) - 0.4) < 1e-9);
  assert.ok(Math.abs(worldFraction(now + 300_000, pinned) - 0.9) < 1e-9);
  assert.ok(Math.abs(worldFraction(now + 600_000, pinned) - 0.4) < 1e-9);
  const frozen = sanitizeWorld({ auto: false, freezeT: 0.75 }, pinned, { bump: true, now });
  assert.equal(worldFraction(now + 999_999, frozen), 0.75);
  assert.equal(seasonSlot(now, pinned), 1);
  assert.equal(seasonSlot(now + 120_000, pinned), 2);

  const bad = sanitizeWorld({
    dayLen: 1, wxOv: "hack", mapTheme: "nope", seasonOv: "fall", seasonSpd: 3, off: 99,
  }, pinned, { bump: true, now });
  assert.equal(bad.dayLen, 30);
  assert.equal(bad.wxOv, "snow");
  assert.equal(bad.mapTheme, "xmas");
  assert.equal(bad.seasonOv, "summer");
  assert.equal(bad.seasonSpd, 8);
  assert.equal(bad.off, 10);

  const expired = normalizeWorld({ ...pinned, wxOv: "storm", wxUntil: now - 1000, rev: 4 }, now);
  assert.equal(expired.wxOv, "auto");
  assert.equal(expired.wxUntil, 0);
  assert.equal(defaultWorld().dayLen, 150);
});

test("world set message is parsed and junk world is dropped", () => {
  const ok = parseClient(JSON.stringify({ t: "world", world: { dayLen: 300, wxOv: "aurora" } }));
  assert.equal(ok.t, "world");
  assert.equal(ok.world.dayLen, 300);
  assert.equal(parseClient(JSON.stringify({ t: "world" })), null);
  assert.equal(parseClient(JSON.stringify({ t: "world", world: ["nope"] })), null);
});

test("notice, event, balance, grant and gift are bounded", () => {
  const now = 1_700_000_000_000;
  const note = sanitizeNotice({ msg: "  점검 <b>안내</b>  ", min: 10, ch: "2" }, now);
  assert.equal(note.msg, "점검 b안내/b");
  assert.equal(note.ch, 2);
  assert.equal(note.until, now + 10 * 60000);
  assert.deepEqual(lakeTargets(note.ch), [2]);
  assert.deepEqual(lakeTargets("all"), [1, 2, 3, 4]);
  assert.equal(sanitizeNotice({ off: true, ch: "all", id: "abc" }, now).off, true);
  const ev = sanitizeEvent({ coin: 2, box: 1.5, from: now, to: now + 3600000 }, now);
  assert.deepEqual(ev, { coin: 2, box: 1.5, from: now, to: now + 3600000 });
  assert.equal(sanitizeEvent({ coin: 1, box: 1 }, now), null);
  const bal = sanitizeBalance({ boxBase: 0.2, txp: 0.01, tiers: [1, 2], caps: { luck: 30 }, fish: { carp: { w: 4, base: 12 } }, extra: "no" });
  assert.equal(bal.fish.carp.w, 4);
  assert.equal(bal.extra, undefined);
  assert.equal(sanitizeBalance(null), null);
  const grants = mergeGrant({}, { nick: "달빛", until: now + 60000 }, now);
  assert.equal(grants["달빛"], now + 60000);
  assert.deepEqual(mergeGrant(grants, { nick: "달빛", revoke: true }, now), {});
  const sanc = mergeSanc({}, { nick: "민물", mute: now + 5000, ban: 0, why: "도배" }, now);
  assert.equal(sanc["민물"].why, "도배");
  assert.equal(mergeSanc(sanc, { nick: "민물", mute: 0, ban: 0 }, now)["민물"], undefined);
  const gift = sanitizeGift({ id: "g1", nick: "*", c: 10, s: 0, b: 1, bt: 2, x: 0, msg: "점검", servers: [1, 9, 2] }, now);
  assert.equal(gift.nick, "*");
  assert.deepEqual(gift.servers, [1, 2]);
  assert.equal(sanitizeGift({ nick: "달빛", c: 0 }, now), null);
  assert.equal(gift.pearl, 0);
  const pg = sanitizeGift({ id: "gP", nick: "*", pearl: 1280, c: 0 }, now);
  assert.equal(pg.pearl, 1280);
  assert.equal(pg.c, 0);
  assert.equal(sanitizeGift({ nick: "달빛", pearl: 0, c: 0 }, now), null);
  assert.equal(sanitizeProf({ enabled: false, words: ["금칙"], allow: [] }).enabled, false);
  const ops = parseClient(JSON.stringify({ t: "notice", notice: { msg: "안녕", min: 5, ch: "all" } }));
  assert.equal(ops.t, "notice");
  assert.equal(parseClient(JSON.stringify({ t: "event", event: null })).event, null);
  assert.equal(parseClient("x".repeat(50000)), null);
});

test("bots 0 is kept and ambSeed stays stable", () => {
  const now = 1_700_000_000_000;
  const made = sanitizeWorld({ bots: 0, ambSeed: 42 }, null, { now });
  assert.equal(made.bots, 0);
  assert.equal(made.ambSeed, 42);
  assert.equal(made.seasonSpd, 8);
  const again = sanitizeWorld({}, made, { bump: true, now });
  assert.equal(again.bots, 0);
  assert.equal(again.ambSeed, 42);
  const zero = sanitizeWorld({ bots: 0 }, { bots: 9, ambSeed: 7 }, { now });
  assert.equal(zero.bots, 0);
  assert.equal(zero.ambSeed, 7);
});

test("same lake seed yields the same weather ducks and bots", () => {
  const now = 1_700_000_000_000 + 86_400_000;
  const world = { ambSeed: 99, dayLen: 150, auto: true, off: 0, t0: 0, wxOv: "auto", wxUntil: 0 };
  const a = sharedWeather(now, world);
  const b = sharedWeather(now, world);
  assert.equal(a.k, b.k);
  assert.equal(a.until, b.until);
  const forced = sharedWeather(now, { ...world, wxOv: "snow", wxUntil: now + 60000 });
  assert.equal(forced.k, "snow");
  const ducks = sharedDucks(now, world, { max: 9, every: 300000 });
  const ducks2 = sharedDucks(now, world, { max: 9, every: 300000 });
  assert.deepEqual(ducks, ducks2);
  assert.ok(ducks.length <= 9);
  assert.ok(ducks.length > 0);
  const late = sharedDucks(now + 120000, world, { max: 9, every: 300000 });
  assert.equal(late.length, ducks.length);
  assert.equal(late[0].v, ducks[0].v);
  assert.equal(late[0].s, ducks[0].s);
  const bot = sharedBot(3, now, world);
  assert.deepEqual(bot, sharedBot(3, now, world));
  assert.notDeepEqual(sharedBot(4, now, world).x, bot.x);
});

test("reserved and duplicate nicks are rejected", () => {
  assert.equal(nickProblem("호수관리자"), "reserved");
  assert.equal(nickProblem("GM낚시"), "reserved");
  assert.equal(nickProblem("gm"), "reserved");
  assert.equal(nickProblem("운영자님"), "reserved");
  assert.equal(nickProblem("달빛"), "");
  assert.equal(nickTaken("달빛", "me", [{ id: "other", nick: "달빛" }]), true);
  assert.equal(nickTaken("달빛", "me", [{ id: "me", nick: "달빛" }]), false);
  assert.equal(nickTaken("노을", "me", [{ id: "other", nick: "달빛" }]), false);
});

test("origin allow list matches the pages hosts", () => {
  assert.equal(originAllowed("https://fishcozy.com", "fishcozy-realtime.mi1ku.workers.dev"), true);
  assert.equal(originAllowed("https://www.fishcozy.com", "x"), true);
  assert.equal(originAllowed("https://dydtjr13.github.io", "x"), true);
  assert.equal(originAllowed("http://fishcozy.com", "x"), true);
  assert.equal(originAllowed("http://www.fishcozy.com", "x"), true);
  assert.equal(originAllowed("http://dydtjr13.github.io", "x"), true);
  assert.equal(originAllowed("http://localhost:8787", "x"), true);
  assert.equal(originAllowed("http://127.0.0.1:5500", "x"), true);
  assert.equal(originAllowed("null", "x"), true);
  assert.equal(originAllowed("https://evil.example", "fishcozy-realtime.mi1ku.workers.dev"), false);
  assert.equal(originAllowed("http://evil.example", "x"), false);
  assert.equal(originAllowed("http://fishcozy.com.evil.example", "x"), false);
  assert.equal(originAllowed("", "127.0.0.1"), true);
  assert.equal(originAllowed("", "fishcozy-realtime.mi1ku.workers.dev"), false);
});

test("stage keeps deck layout and only reloads when the map changes", () => {
  const now = 1_700_000_000_000;
  const stage = sanitizeStage({ lay: "b", deckW: "W2", decks: 30, chN: 2, bots: 4 }, null, { bump: true, now });
  assert.equal(stage.lay, "b");
  assert.equal(stage.deckW, "W2");
  assert.equal(stage.decks, 30);
  assert.equal(stage.chN, 2);
  assert.equal(stage.bots, 4);
  assert.equal(stage.rev, 1);
  const legacy = sanitizeStage({ lay: "o", decks: 99, chN: 0, bots: 80 }, stage, { bump: true, now });
  assert.equal(legacy.lay, "o");
  assert.equal(legacy.decks, 20);
  assert.equal(legacy.chN, 1);
  assert.equal(legacy.bots, 49);
  assert.equal(legacy.rev, 2);
  const boot = { lay: "a", deckW: "", decks: 25, bots: 9, chN: 4 };
  assert.equal(stageEffect(boot, stage).reload, true);
  assert.equal(stageEffect(boot, { lay: "a", deckW: "", decks: 25, bots: 3, chN: 4 }).reload, false);
  assert.equal(stageEffect(boot, { lay: "a", deckW: "", decks: 25, bots: 3, chN: 4 }).bots, true);
  assert.equal(stageEffect(boot, { lay: "a", deckW: "", decks: 25, bots: 9, chN: 2 }).channels, true);
  assert.equal(parseClient(JSON.stringify({ t: "stage", stage: { lay: "c", bots: 1 } })).t, "stage");
  assert.equal(parseClient(JSON.stringify({ t: "stage", stage: [] })), null);
});

test("play, cue, recover and loss stay bounded to the target nick", () => {
  const now = 1_700_000_000_000;
  const play = sanitizePlay({ moveOn: true, move: 0.5, duckOn: 0, tutOff: 1, duckKinds: "base,nope,pirate" }, null, { bump: true, now });
  assert.equal(play.moveOn, true);
  assert.equal(play.move, 0.5);
  assert.equal(play.duckOn, 0);
  assert.equal(play.tutOff, 1);
  assert.equal(play.duckKinds, "base,pirate");
  assert.equal(play.duckEvery, undefined);
  const next = sanitizePlay({ duckEvery: 20, move: 9 }, play, { bump: true, now });
  assert.equal(next.duckEvery, 20);
  assert.equal(next.move, 1);
  assert.equal(next.duckOn, 0);
  assert.equal(next.rev, play.rev + 1);
  const cue = sanitizeCue({ id: "c1", kind: "tut", act: "jump", i: 3, nick: "*" }, now);
  assert.equal(cue.act, "jump");
  assert.equal(pushCue([], cue, now).length, 1);
  assert.equal(pushCue([cue], cue, now).length, 1);
  assert.equal(sanitizeCue({ kind: "duck", n: 9 }, now).n, 8);
  assert.equal(sanitizeCue({ kind: "tut", act: "nope" }, now), null);
  const rod = sanitizeItem("rod", { id: 4, k: "silver", tier: 2, q: 0.8, br: 0.4, star: 1, enh: 3, extra: [{ k: "luck", v: 2.25 }, { k: "<>", v: 1 }] });
  assert.equal(rod.extra.length, 1);
  assert.equal(rod.extra[0].v, 2.25);
  const rec = sanitizeRecover({ id: "rc1", nick: "달빛", cat: "fish", obj: { id: 7, k: "carp", cm: 12.2, g: 1, v: 30 }, refund: true, coins: 15 }, now);
  assert.equal(rec.nick, "달빛");
  assert.equal(rec.refund, true);
  assert.equal(sanitizeRecover({ nick: "*", cat: "fish", obj: { k: "carp" } }, now), null);
  const pending = mergeRecover([], rec, now);
  assert.equal(ackRecover(pending, "rc1", "민물").length, 1);
  assert.equal(ackRecover(pending, "rc1", "달빛").length, 0);
  const loss = sanitizeLoss({ id: "L1", who: "해커", type: "sell", cat: "fish", obj: { id: 9, k: "carp", cm: 10, g: 0, v: 1 }, coins: 5, t: now }, now, "민물");
  assert.equal(loss.who, "민물");
  assert.equal(mergeLosses([], [loss, loss], now).length, 1);
  assert.equal(parseClient(JSON.stringify({ t: "play", play: { moveOn: false } })).t, "play");
  assert.equal(parseClient(JSON.stringify({ t: "cue", cue: { kind: "duck", n: 1 } })).t, "cue");
  assert.equal(parseClient(JSON.stringify({ t: "recover", recover: { nick: "달빛" } })).t, "recover");
  assert.equal(parseClient(JSON.stringify({ t: "recoverAck", id: "rc1" })).t, "recoverAck");
  assert.equal(parseClient(JSON.stringify({ t: "loss", loss: { id: "L1" } })).t, "loss");
  assert.equal(parseClient(JSON.stringify({ t: "recoverAck" })), null);
});

test("quiet deck prefers the empty side", () => {
  const spots = [
    { i: 0, x: 10, z: 0 },
    { i: 1, x: -10, z: 0 },
    { i: 2, x: 0, z: 10 },
  ];
  const crowded = pickQuietDeck(spots, [
    { x: 10, z: 0.4 },
    { x: 9.2, z: 0 },
    { deck: 0, x: 80, z: 80 },
  ]);
  assert.notEqual(crowded.i, 0);
  const bySeat = pickQuietDeck(spots, [{ deck: 1, x: 0, z: 0 }, { deck: 2, x: 0, z: 0 }]);
  assert.equal(bySeat.i, 0);
});

test("notice delete drops that item for the lake", () => {
  const now = 1_700_000_000_000;
  const posted = mergeNoticeLog([], { id: "n1", msg: "점검", min: 10, ch: 2, by: "호수" }, now);
  assert.equal(posted.active.msg, "점검");
  assert.equal(posted.active.by, "호수");
  assert.equal(posted.rows.length, 1);
  const gone = mergeNoticeLog(posted.rows, { del: true, id: "n1", ch: 2 }, now);
  assert.equal(gone.rows.length, 0);
  assert.equal(gone.active, null);
  const kept = mergeNoticeLog(posted.rows, { off: true, id: "n1", ch: 2 }, now);
  assert.equal(kept.rows.length, 1);
  assert.equal(kept.rows[0].off, true);
  assert.equal(kept.active, null);
});

test("auto fish grant uses server minutes and nick aliases", () => {
  const now = 1_700_000_000_000;
  const skewed = mergeGrant({}, { nick: "달빛", until: now - 60000, mins: 30 }, now);
  assert.equal(skewed["달빛"], now + 30 * 60000);
  assert.equal(grantUntilFor(skewed, "달빛"), now + 30 * 60000);
  assert.equal(grantUntilFor({ 나: now + 60000, 낚시꾼: now + 120000 }, ""), now + 120000);
  assert.equal(parseClient(JSON.stringify({ t: "grant", nick: "달빛", mins: 15, until: 1 })).mins, 15);
});

test("ducks face along travel and follow admin speed kinds and off", () => {
  const now = 1_700_000_000_000 + 86_400_000;
  const world = { ambSeed: 99 };
  const moving = sharedDucks(now, world, { max: 2, every: 300000 });
  const later = sharedDucks(now + 10000, world, { max: 2, every: 300000 });
  assert.equal(moving[0].head, moving[0].yaw);
  assert.notEqual(later[0].x, moving[0].x);
  // v47: 진행 방향을 바라본다 (4초 전 위치 → 지금 위치)
  const back = sharedDucks(now - 4000, world, { max: 2, every: 300000 });
  const dir = Math.atan2(moving[0].x - back[0].x, moving[0].z - back[0].z);
  assert.ok(Math.abs(Math.atan2(Math.sin(dir - moving[0].head), Math.cos(dir - moving[0].head))) < 0.01);
  const stopped = sharedDucks(now, world, { max: 2, every: 300000, speed: 0 });
  const still = sharedDucks(now + 20000, world, { max: 2, every: 300000, speed: 0 });
  assert.equal(stopped[0].x, still[0].x);
  assert.equal(stopped[0].z, still[0].z);
  const pirates = sharedDucks(now, world, { max: 3, every: 300000, kinds: ["pirate"] });
  assert.ok(pirates.every((d) => d.v === "pirate"));
  assert.deepEqual(sharedDucks(now, world, { on: 0, max: 4 }), []);
});

test("turning ducks on spawns one at a time from that moment", () => {
  const now = 1_700_000_000_000 + 5_000_000;
  const world = { ambSeed: 99 };
  const opt = { max: 9, every: 10000, since: now };
  const born = sharedDucks(now, world, opt);
  assert.equal(born.length, 1);
  assert.ok(born[0].age < 50);
  assert.equal(born[0].head, born[0].yaw);
  assert.equal(sharedDucks(now + 9999, world, opt).length, 1);
  assert.equal(sharedDucks(now + 10000, world, opt).length, 2);
  assert.equal(sharedDucks(now + 80000, world, opt).length, 9);
  const stopped = sharedDucks(now, world, { ...opt, speed: 0 });
  assert.equal(stopped[0].head, stopped[0].yaw);
  const later = sharedDucks(now + 10000, world, opt);
  assert.notEqual(later[0].x, born[0].x);
  assert.equal(later[0].head, later[0].yaw);
  assert.deepEqual(sharedDucks(now, world, { on: 0, since: now, max: 9 }), []);
});

test("duckSince resets only when ducks go from off to on", () => {
  const now = 1_700_000_000_000;
  const off = sanitizePlay({ duckOn: 0 }, null, { bump: true, now });
  assert.equal(off.duckOn, 0);
  assert.equal(off.duckSince, 0);
  const on = sanitizePlay({ duckOn: 1 }, off, { bump: true, now: now + 5000 });
  assert.equal(on.duckOn, 1);
  assert.equal(on.duckSince, now + 5000);
  const tuned = sanitizePlay({ duckEvery: 30, duckSince: 1 }, on, { bump: true, now: now + 9000 });
  assert.equal(tuned.duckSince, now + 5000);
  assert.equal(tuned.duckEvery, 30);
  const again = sanitizePlay({ duckOn: 0 }, tuned, { bump: true, now: now + 12000 });
  assert.equal(again.duckSince, 0);
  const firstOn = sanitizePlay({ duckOn: 1 }, {}, { bump: true, now });
  assert.equal(firstOn.duckSince, undefined);
});

test("autofish grant follows the clicked socket and only that nick", () => {
  const now = 1_700_000_000_000;
  const peers = [{ id: "sock-a", nick: "달빛" }, { id: "sock-b", nick: "민물" }];
  assert.equal(resolveGrantNick({ nick: "옛닉", id: "sock-a" }, peers), "달빛");
  const granted = mergeGrant({}, { nick: "옛닉", id: "sock-a", mins: 20, until: now - 1 }, now, peers);
  assert.equal(granted["달빛"], now + 20 * 60000);
  assert.equal(granted["옛닉"], undefined);
  assert.equal(granted["민물"], undefined);
  assert.equal(clientGrantUntil(granted, ["달빛"], now, 0), now + 20 * 60000);
  assert.equal(clientGrantUntil(granted, ["민물"], now, 0), 0);
  assert.equal(clientGrantUntil(granted, ["옛닉"], now, 0), 0);
  assert.equal(clientGrantUntil({}, ["화면닉"], now, now + 20 * 60000), now + 20 * 60000);
  assert.equal(clientGrantUntil({ 낚시꾼: now + 60000 }, ["나"], now, 0), 0);
  const gone = mergeGrant(granted, { nick: "옛닉", id: "sock-a", revoke: true }, now, peers);
  assert.equal(gone["달빛"], undefined);
  const parsed = parseClient(JSON.stringify({ t: "grant", nick: "달빛", mins: 15, id: "sock a!" }));
  assert.equal(parsed.mins, 15);
  assert.equal(parsed.id, "socka");
});

test("browser duck layout matches the worker", () => {
  const src = readFileSync(new URL("../../../world-sync.js", import.meta.url), "utf8");
  const sandbox = { window: null };
  sandbox.window = sandbox;
  vm.runInNewContext(src, sandbox);
  const now = 1_700_000_000_000 + 80_000;
  const world = { ambSeed: 42 };
  const opt = { max: 4, every: 20000, since: now - 20000, speed: 0.5, kinds: ["pirate"] };
  const plain = (rows) => JSON.parse(JSON.stringify(rows));
  assert.deepEqual(plain(sandbox.NK_SYNC.ducks(now, world, opt)), plain(sharedDucks(now, world, opt)));
  assert.equal(sandbox.NK_SYNC.ducks(now, world, opt).length, 2);
});

test("joining during a map change reloads before enter and does not kick a round", () => {
  const boot = { lay: "a", deckW: "", decks: 25, bots: 9, chN: 4 };
  const next = { lay: "b", deckW: "W1", decks: 30, bots: 9, chN: 4 };
  assert.equal(joinMapPlan(false, boot, next), "reload-before-enter");
  assert.equal(joinMapPlan(true, boot, next), "keep-round");
  assert.equal(joinMapPlan(false, boot, boot), "stay");
});

test("v46: ingest without prev keeps duckSince computed by the origin room", () => {
  const now = 1_700_000_000_000;
  const off = sanitizePlay({ duckOn: 0 }, null, { bump: true, now });
  const stored = sanitizePlay(off, null, { bump: false, now });
  const on = sanitizePlay({ duckOn: 1 }, stored, { bump: true, now: now + 5000 });
  assert.equal(on.duckSince, now + 5000);
  const relayed = sanitizePlay(on, null, { bump: false, now: now + 5001 });
  assert.equal(relayed.duckSince, now + 5000);
  assert.equal(relayed.duckOn, 1);
});

test("v47: ducks drift slowly and stay inside the lake, same on browser and server", async () => {
  const { readFile } = await import("node:fs/promises");
  const vm = await import("node:vm");
  const src = await readFile(new URL("../../../world-sync.js", import.meta.url), "utf8");
  const ctx = { window: {} };
  vm.runInNewContext(src, ctx);
  const SY = ctx.window.NK_SYNC;
  const world = { ambSeed: 4242 };
  const since = 1_700_000_000_000;
  for (const speed of [0, 0.5, 1, 1.5, 2.5]) {
    for (const dt of [0, 1000, 65_000, 3_600_000, 86_400_000]) {
      const opt = { max: 9, every: 30000, speed, rMax: 20, since };
      const a = sharedDucks(since + dt, world, opt);
      const b = JSON.parse(JSON.stringify(SY.ducks(since + dt, world, opt)));
      assert.deepEqual(b, a, `browser/server mismatch speed=${speed} dt=${dt}`);
      for (const d of a) assert.ok(Math.hypot(d.x, d.z) <= 20 * 0.95 + 1e-9, "duck left the lake");
    }
  }
  // 아주 느리게: 10초에 1 이하로만 움직인다
  const o = { max: 1, every: 30000, speed: 0.5, rMax: 20, since };
  const p1 = sharedDucks(since + 600_000, world, o)[0], p2 = sharedDucks(since + 610_000, world, o)[0];
  assert.ok(Math.hypot(p2.x - p1.x, p2.z - p1.z) < 1, "too fast at slowest speed");
  assert.equal(duckSpeed(0), 0);
  assert.ok(duckSpeed(0.5) < duckSpeed(1) && duckSpeed(1) < duckSpeed(1.5) && duckSpeed(1.5) < duckSpeed(2.5));
});

test("v48: duck size keeps rand and fixed sizes as chosen", () => {
  const r = sanitizePlay({ duckSize: "rand" }, null, { bump: true, now: 1 });
  assert.equal(r.duckSize, "rand");
  const f = sanitizePlay({ duckSize: 1 }, r, { bump: true, now: 2 });
  assert.equal(f.duckSize, 1);
  const big = sanitizePlay({ duckSize: 1.3 }, f, { bump: true, now: 3 });
  assert.equal(big.duckSize, 1.3);
  const back = sanitizePlay({ duckSize: "rand" }, big, { bump: true, now: 4 });
  assert.equal(back.duckSize, "rand");
});

test("v52: admin-only ops, auth parsing, nickname hardening, browser id", async () => {
  const { ADMIN_OPS } = await import("../src/protocol.js");
  for (const t of ["world", "notice", "grant", "sanc", "gift", "stage", "play", "recover"]) assert.ok(ADMIN_OPS.has(t), t);
  for (const t of ["hello", "pose", "chat", "emote", "loss", "losses", "recoverAck"]) assert.ok(!ADMIN_OPS.has(t), t);
  const a = parseClient(JSON.stringify({ t: "auth", id: "admin", pw: "x".repeat(300) }));
  assert.equal(a.t, "auth");
  assert.equal(a.pw.length, 128);
  assert.equal(parseClient(JSON.stringify({ t: "auth", out: 1 })).out, true);
  assert.equal(sanitizeNick('a"b<c>d\'e`f&g'), "abcdefg");
  const h = parseClient(JSON.stringify({ t: "hello", nick: "운영자", cid: "abc-123!@#", adm: { id: "admin", pw: "pw" } }));
  assert.equal(h.cid, "abc-123");
  assert.deepEqual(h.adm, { id: "admin", pw: "pw" });
  const p = parseClient(JSON.stringify({ t: "pose", adm: { id: "admin", pw: "pw" } }));
  assert.equal(p.adm, null);
});

test("v53: catch pose carries fish kind and grade only while catching", () => {
  const c = sanitizePose({ fish: "catch", fk: "carp<x>", fg: 9 }, null);
  assert.equal(c.fish, "catch");
  assert.equal(c.fk, "carpx");
  assert.equal(c.fg, 5);
  const o = sanitizePose({ fish: "cast", fk: "carp", fg: 3 }, null);
  assert.equal(o.fk, "");
  assert.equal(o.fg, 0);
});

// v55: 물고기 자랑 · 멋져요
import { cleanBrag as _cb } from "../src/protocol.js";
test("v55 cleanBrag 정리", () => {
  assert.equal(_cb(null), null);
  assert.equal(_cb({ k: "" }), null);
  const b = _cb({ k: "mandarin<x>", g: 9, cm: 48.25, v: -3, at: 5, lk: 3, s: 2, t: 7 });
  assert.equal(b.k, "mandarinx");
  assert.equal(b.g, 5);
  assert.equal(b.cm, 48.3);
  assert.equal(b.v, 0);
  assert.equal(b.lk, 3);
});
test("v55 pose 에 br 이 실려 publicPeer 로 나간다", () => {
  const a = reduce(null, { t: "hello", nick: "자랑꾼", x: 0, z: 0 }, 1000, []).att;
  const r = reduce(a, { t: "pose", x: 0, z: 0, br: { k: "carp", g: 3, cm: 50, v: 100, at: 9, lk: 0 } }, 2000, []);
  assert.equal(r.drop, false);
  assert.equal(r.pub.br.k, "carp");
  const r2 = reduce(r.att, { t: "pose", x: 0, z: 0, br: null }, 3000, []);
  assert.equal(r2.pub.br, null);
});
test("v55 like 는 1.5초에 한 번", () => {
  const a = reduce(null, { t: "hello", nick: "팬" }, 1000, []).att;
  const r = reduce(a, { t: "like", to: "p2" }, 2000, []);
  assert.equal(r.event.t, "like");
  assert.equal(r.event.to, "p2");
  assert.equal(reduce(r.att, { t: "like", to: "p2" }, 2500, []).drop, true);
});

// v55: 초성·밸런스 게임
import * as GM from "../src/game.js";
test("v55 초성 변환 · 정답 정리", () => {
  assert.equal(GM.choseong("쏘가리"), "ㅆㄱㄹ");
  assert.equal(GM.choseong("무지개 송어"), "ㅁㅈㄱ ㅅㅇ");
  assert.equal(GM.normAns(" 쏘 가리! "), "쏘가리");
});
test("v55 초성 게임 판정 · 순위 · 보상", () => {
  const cfg = GM.defaultGame();
  const run = GM.newRun(cfg, "cho", 2, 1000);
  assert.equal(run.cho, "ㅆㄱㄹ");
  assert.equal(GM.publicRun(run, cfg).ans, undefined);
  assert.deepEqual(GM.submitAnswer(run, cfg, "a", "가", "붕어", 2000), { ok: false });
  assert.equal(GM.submitAnswer(run, cfg, "a", "가", "쏘가리", 2100), null); // 0.4초 안 재시도 무시
  const r1 = GM.submitAnswer(run, cfg, "a", "가", "쏘가리", 3000);
  assert.equal(r1.rank, 1); assert.equal(r1.coin, 300);
  const r2 = GM.submitAnswer(run, cfg, "b", "나", "쏘 가리", 4000);
  assert.equal(r2.rank, 2); assert.equal(r2.coin, 200);
  assert.equal(GM.submitAnswer(run, cfg, "a", "가", "쏘가리", 5000), null); // 이미 맞힘
  assert.equal(GM.submitAnswer(run, cfg, "c", "다", "쏘가리", run.end + 1), null); // 시간 끝
  run.done = true;
  assert.equal(GM.publicRun(run, cfg).ans, "쏘가리");
  assert.equal(GM.publicRun(run, cfg).top.length, 2);
});
test("v55 밸런스 선택은 한 번만 바꿀 수 있다", () => {
  const cfg = GM.defaultGame();
  const run = GM.newRun(cfg, "bal", 0, 1000);
  assert.deepEqual(GM.submitPick(run, "a", "l", 1100), { side: "l" });
  assert.deepEqual(GM.submitPick(run, "a", "r", 1200), { side: "r" });
  assert.equal(GM.submitPick(run, "a", "l", 1300), null);
  GM.submitPick(run, "b", "r", 1400);
  run.done = true;
  assert.deepEqual(GM.publicRun(run, cfg).res, { l: 0, r: 2 });
});
test("v55 관리자 설정 정리", () => {
  const g = GM.sanitizeGame({ on: 1, every: 1, dur: 999, rw: { c1: -5 }, choList: [{ a: "<붕어>", c: "물고기" }, { a: "" }], balList: [{ q: "q", l: "a", r: "" }, { q: "q", l: "a", r: "b" }] }, null);
  assert.equal(g.on, 1); assert.equal(g.every, 5); assert.equal(g.dur, 180); assert.equal(g.rw.c1, 0);
  assert.equal(g.choList.length, 1); assert.equal(g.choList[0].a, "붕어");
  assert.equal(g.balList.length, 1);
});

test("v202 xmasEv · 캐릭터 지급", () => {
  assert.equal(sanitizePlay({ xmasEv: "on" }, null).xmasEv, "on");
  assert.equal(sanitizePlay({ xmasEv: "zz" }, null).xmasEv, "auto");
  const g = sanitizeGift({ id: "g9", nick: "달빛", it: [{ t: "chr", k: "xm-rud" }, { t: "zzz", k: "a" }] }, Date.now());
  assert.deepEqual(g.it, [{ t: "chr", k: "xm-rud" }]);
});
test("v201 xpBal 높은 레벨 배율", () => {
  const v = sanitizePlay({ xpBal: { cv: "A", hs: 120, hm: 99, hg: -3 } }, null).xpBal;
  assert.equal(v.hs, 99); assert.equal(v.hm, 50); assert.equal(v.hg, 0);
  const d = sanitizePlay({ xpBal: { cv: "A" } }, null).xpBal;
  assert.equal(d.hs, 90); assert.equal(d.hm, 3); assert.equal(d.hg, 0.5);
});
test("v58 xpBal 정리", () => {
  const v = sanitizePlay({ xpBal: { cv: "B", cm: 9, bx: [1, 2, "x"], gm: [-5], gcap: "300", rc: 1, rp: 150, rl: { carbon: 120, "bad key!": 3 } } }, null).xpBal;
  assert.equal(v.cv, "B"); assert.equal(v.cm, 5); assert.deepEqual(v.bx, [1, 2, 50, 120, 300, 800]);
  assert.equal(v.gm[0], 0); assert.equal(v.gcap, 300); assert.equal(v.rp, 100); assert.deepEqual(v.rl, { carbon: 99 });
  assert.equal(sanitizePlay({ xpBal: null }, { xpBal: { cv: "A" } }).xpBal, undefined);
});

test("v70: uiPos 관리자 처음 화면 배치 정리", async () => {
  const { sanitizePlay } = await import("../src/protocol.js");
  const o = sanitizePlay({ uiPos: { m: { mStat: [10.4, -20, 1.234], "bad id!": [1, 2, 1], tq25: "x" }, pc: {}, zz: { a: [1, 1, 1] } } }, null);
  assert.deepEqual(o.uiPos, { m: { mStat: [10, -20, 1.23] } });
  const big = sanitizePlay({ uiPos: { m: { a: [99999, -99999, 9] } } }, null);
  assert.deepEqual(big.uiPos.m.a, [3000, -3000, 2]);
  const cleared = sanitizePlay({ uiPos: {} }, o);
  assert.equal("uiPos" in cleared, false);
});

test("v79 도배 감지 · 운영자 권한 · 신고", async () => {
  const P = await import("../src/protocol.js");
  let rec, r, t = 1e12;
  for (let i = 0; i < 4; i++) { r = P.spamStep(rec, "안녕" + i, t + i * 1000); rec = r.rec; assert.equal(r.hit, false); }
  r = P.spamStep(rec, "또", t + 4000); assert.equal(r.hit, true); assert.equal(r.ms, 60e3); rec = r.rec;
  for (let k = 0; k < 2; k++) { r = P.spamStep(rec, "같은말", t + 100000 + k * 5000); rec = r.rec; }
  r = P.spamStep(rec, "같은 말", t + 112000); assert.equal(r.hit, true); assert.equal(r.n, 2); rec = r.rec;
  let last;
  for (let s = 0; s < 4; s++) for (let k = 0; k < 3; k++) { last = P.spamStep(rec, "x", t + 200000 + s * 60000 + k * 1000); rec = last.rec; }
  assert.equal(last.n, 6); assert.equal(last.ms, 5 * 60e3); assert.equal(last.flag, true);
  assert.equal(P.opAllowed(["sanc"], "sanc"), true);
  assert.equal(P.opAllowed(["sanc"], "gift"), false);
  assert.equal(P.opAllowed(["look"], "play"), true);
  assert.equal(P.opAllowed(["ev"], "notice"), false);
  const st = P.sanitizeStaff({ "ab12": { n: "물고기", r: "운영자", p: ["dash", "nope", "sanc"] } });
  assert.deepEqual(st.ab12.p, ["dash", "sanc"]);
  const a = P.sanitizeReport({ nick: "나쁜", why: "도배", lines: ["a"] }, t, "착한");
  const list = P.mergeReports([], [a], t);
  const b = P.sanitizeReport({ nick: "나쁜", why: "도배" }, t + 1000, "착한");
  assert.equal(P.mergeReports(list, [b], t + 1000).length, 1);
  assert.equal(P.parseClient(JSON.stringify({ t: "report", id: "abc", why: "욕설·비하" })).t, "report");
});

test("v81 끝난 공지는 다시 읽어도 늘어나지 않고, 고정 공지는 계속", async () => {
  const P = await import("../src/protocol.js");
  const t = 1e12;
  const a = P.sanitizeNotice({ msg: "점검", min: 10 }, t);
  assert.equal(a.until, t + 600000);
  const later = P.mergeNoticeLog([a], null, t + 700000);
  assert.equal(later.rows[0].until, t + 600000);
  assert.equal(later.active, null);
  const f = P.sanitizeNotice({ msg: "고정 공지", fix: true }, t);
  assert.ok(f.fix && f.until > t + 3000 * 864e5);
  assert.ok(P.mergeNoticeLog([f], null, t + 864e5).active);
});

// v85
import { cleanDeco as _cleanDeco, sanitizePose as _sp, sanitizePlay as _spl } from "../src/protocol.js";
test("v85: 데크 꾸미기 dc 정리", () => {
  assert.deepEqual(_cleanDeco([[0, 55, 70, 0], [2, 200, -5, 9], "x", [1]]), [[0, 55, 70, 0], [2, 100, 0, 7], [1, 0, 0, 0]]);
  assert.equal(_cleanDeco("bad"), null);
  assert.equal(_cleanDeco([[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]]).length, 4);
  const p = _sp({ x: 1, z: 2, dc: [[0, 10, 20, 1]] }, {});
  assert.deepEqual(p.dc, [[0, 10, 20, 1]]);
  assert.deepEqual(_sp({ x: 1 }, p).dc, [[0, 10, 20, 1]]);
});
test("v85: play 새 키", () => {
  const o = _spl({ acctSlot: "on", advNote: "B", mChat: "D", welcome: "A", deckTank: "B", deckDeco: "on", welPos: { x: 200, y: 5, w: 10, fs: 13, op: 2 } }, {});
  assert.equal(o.acctSlot, "on"); assert.equal(o.advNote, "B"); assert.equal(o.mChat, "D"); assert.equal(o.welcome, "A"); assert.equal(o.deckTank, "B"); assert.equal(o.deckDeco, "on");
  assert.deepEqual(o.welPos, { x: 100, y: 5, w: 240, fs: 13, op: 1, sp: 0.45 });
  assert.equal(_spl({ mChat: "Z" }, {}).mChat, "off");
});
import { parseClient as _pc } from "../src/protocol.js";
test("v85: pose 메시지의 dc 를 통과시켜요", () => {
  assert.deepEqual(_pc(JSON.stringify({ t: "pose", x: 1, z: 1, dc: [[0, 1, 2, 3]] })).dc, [[0, 1, 2, 3]]);
});
test("v86: prices · charmBest · train · welPos.sp", () => {
  const o = _spl({ charmBest: "on", train: "B", prices: { r: { bamboo: 10, "x y": 5, carbon: -1 }, d: { parasol: "3000" }, zz: { a: 1 } }, welPos: { sp: 9 } }, {});
  assert.equal(o.charmBest, "on"); assert.equal(o.train, "B");
  assert.deepEqual(o.prices, { r: { bamboo: 10 }, d: { parasol: 3000 } });
  assert.equal(o.welPos.sp, 3);
  assert.equal(_spl({ prices: null }, { prices: { r: { a: 1 } } }).prices, undefined);
});

test("v89: pose ex (어항 디자인 · 기차 좌석) 와 tdef", () => {
  const p = sanitizePose({ x: 1, z: 2, ex: { tk: "glass<b>", ts: 5, BAD: 1, xx: { a: 1 } } }, null);
  assert.deepEqual(p.ex, { tk: "glassb", ts: 5 });
  const q = sanitizePose({ x: 1, z: 2 }, p);
  assert.deepEqual(q.ex, { tk: "glassb", ts: 5 });
  const r = sanitizePose({ x: 1, z: 2, ex: null }, p);
  assert.equal(r.ex, null);
  const pl = sanitizePlay({ tdef: { tm: 9, tf: 3, ac: 0, am: 1, ev: { ms: "e2", po: "r1!" }, bd: "5", at: 123 }, aurora: "B", snowSoft: "zz" }, null, { bump: true });
  assert.deepEqual(pl.tdef, { tm: 5, tf: 3, ac: 0, am: 1, ev: { ms: "e2", po: "r1" }, bd: "5", at: 123 });
  assert.equal(pl.aurora, "B");
  assert.equal(pl.snowSoft, "off");
});

test("v90: petCfg · trCfg · 새 테스트 키 · 부적 열쇠 키 삭제", () => {
  const pl = sanitizePlay({ petCfg: { ph: 9000, pf: "x", rr: 99, mr: 0.02 }, trCfg: { fare: 15, xp: -3, cap: 70 }, pets: "on", trFare: "on", charmBest: "on", charmKey: "on" }, null, { bump: true });
  assert.deepEqual(pl.petCfg, { ph: 9000, pf: 25000, rr: 50, mr: 0.02, dupR: 3000, dupM: 20000 });
  assert.deepEqual(pl.trCfg, { fare: 15, xp: 0, cap: 70 });
  assert.equal(pl.pets, "on"); assert.equal(pl.trFare, "on"); assert.equal(pl.charmBest, "on");
  assert.equal(pl.charmKey, undefined);
  const p = sanitizePose({ x: 1, z: 1, ex: { pt: "fox", ts: 3, tk: "s" } }, null);
  assert.deepEqual(p.ex, { pt: "fox", ts: 3, tk: "s" });
});

test("v92 탈것 설정 · 펫 빛 · 자랑 변이", () => {
  const pl = _spl({ petFx: "on", vehCfg: { p: { car: 0.5, sled: "x" }, s: { carRb: 999 }, cc: { rainbow: 2, bad: 1 } } }, {});
  assert.equal(pl.petFx, "on");
  assert.equal(pl.vehCfg.p.car, 0.5); assert.equal(pl.vehCfg.p.sled, 0);
  assert.equal(pl.vehCfg.s.carRb, 300); assert.equal(pl.vehCfg.s.dog, 50);
  assert.equal(pl.vehCfg.cc.rainbow, 2); assert.equal(pl.vehCfg.cc.bad, undefined);
  const b = _cb({ k: "carp", g: 3, cm: 30, vr: "gold", st: 9 });
  assert.equal(b.vr, "gold"); assert.equal(b.st, 4);
  assert.equal(_cb({ k: "carp", vr: "evil" }).vr, "");
  const p = _sp({ x: 1, z: 1, ex: { vh: "car.rainbow", ps: "0123456789abcdef0123456789" } }, null);
  assert.equal(p.ex.vh, "car.rainbow"); assert.equal(p.ex.ps.length, 24);
});

test("v93 엿보기(pk/pka) · 장비 창 키", () => {
  assert.deepEqual(_pc(JSON.stringify({ t: "pk", to: "abc", k: "tank" })), { t: "pk", to: "abc", k: "tank" });
  const big = { t: "pka", to: "abc", k: "tank", d: { lv: 12, tt: "<b>칭호</b>", fish: Array.from({ length: 150 }, () => ["carp", 3, 41.25, "gold", 9]) } };
  const m = _pc(JSON.stringify(big));
  assert.equal(m.d.fish.length, 120); assert.deepEqual(m.d.fish[0], ["carp", 3, 41.3, "gold", 4, 0]);
  assert.equal(m.d.tt, "b칭호/b");
  assert.equal(_pc(JSON.stringify({ t: "pk" })), null);
  assert.equal(_spl({ eqWin: "B" }, {}).eqWin, "B");
});

test("v94 눈 설정 · 새 테스트 키 · 엿보기 필드", () => {
  const pl = _spl({ snowFx: "on", snowCfg: { soft: { on: true, w: 99, a: 350 }, bad: { on: 1 } }, petFish: "on", profView: "off", timeIco: "C", wearShop: "on" }, {});
  assert.deepEqual(pl.snowCfg, { soft: { on: 1, w: 20, a: 200 } });
  assert.equal(pl.snowFx, "on"); assert.equal(pl.petFish, "on"); assert.equal(pl.profView, "off"); assert.equal(pl.timeIco, "C"); assert.equal(pl.wearShop, "on");
  const m = _pc(JSON.stringify({ t: "pka", to: "a", k: "prof", d: { tankN: 12, rodE: 9, set: "선장|60", msg: "안녕<b>" } }));
  assert.equal(m.d.tankN, 12); assert.equal(m.d.set, "선장|60"); assert.equal(m.d.msg, "안녕b");
  const p = _sp({ x: 1, z: 1, ex: { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, rd: "fire.5" } }, null);
  assert.equal(p.ex.rd, "fire.5");
});
test("v98 ex.nb 네온 글씨(한글 허용) · ex.pf 펫 낚시", () => {
  const p = _sp({ x: 1, z: 1, ex: { nb: "lx9k2a~21FISH ♥ 카페<b>", pf: "fire.a.carp", dk: "mint.lx9" } }, null);
  assert.equal(p.ex.nb, "lx9k2a~21FISH ♥ 카페b"); assert.equal(p.ex.pf, "fire.a.carp"); assert.equal(p.ex.dk, "mint.lx9");
});
test("v200 mbLv · mbLvCfg 합성판 레벨", () => {
  const src = readFileSync(new URL("../src/protocol.js", import.meta.url), "utf8");
  assert.ok(src.includes('"mbLvCfg" in input')); assert.ok(src.includes('"mbLv" in input'));
});
test("v101 pouchCfg", () => {
  const src = readFileSync(new URL("../src/protocol.js", import.meta.url), "utf8");
  assert.ok(src.includes('"pouchCfg" in input'));
});

import { sanitizeVmod } from "../src/protocol.js";
test("v108 탈것 편집기 데이터 정리", () => {
  const v = sanitizeVmod({ pig: { seat: [0, 1.4, 0], pal: { pink: { a: "#ff0000", b: "x", c: "#00ff00" } }, groups: { g0: { p: [0, 1, 0], leg: 3.14 }, g1: { p: [0, 0, 0], par: "nope" } }, parts: [{ sh: "box", s: [1, 1, 1], p: [0, 999, 0], c: "a", g: "g0" }, { sh: "evil", s: [1, 1, 1] }, { sh: "ring", s: [0.1, 0.02, 3], p: [0, 0, 0], c: "#ABCDEF", g: "zz" }] }, "BAD!": {} });
  assert.deepEqual(Object.keys(v), ["pig"]);
  assert.equal(v.pig.parts.length, 2);
  assert.equal(v.pig.parts[0].p[1], 20);
  assert.equal(v.pig.pal.pink.b, "#cccccc");
  assert.equal(v.pig.parts[1].c, "#abcdef");
  assert.equal(v.pig.parts[1].g, undefined);
  assert.equal(v.pig.groups.g1.par, undefined);
});

import { sanitizeVbxOne, vbxKey, parseClient as pc109 } from "../src/protocol.js";
test("v109 vbx: 새 탈것 블럭 데이터 정리", () => {
  assert.equal(vbxKey("xbear"), "xbear");
  assert.equal(vbxKey("bear"), null);
  assert.equal(vbxKey("x<a>"), null);
  const d = sanitizeVbxOne({ t: "veh", n: "<b>곰</b>", vu: 9, pal: ["#ABCDEF", "red"], groups: { g1: { p: [0, 1, 0], leg: 0, par: "zz", nm: "다리<1>" } }, vox: { "": "AAAAAA==", g1: "AAAA", g9: "AAAA", bad: "!!!!" }, shop: { how: "box", g: 9, p: 500, spd: 40 } });
  assert.equal(d.n, "b곰/b");
  assert.equal(d.vu, 0.3);
  assert.deepEqual(d.pal, ["#abcdef", "#cccccc"]);
  assert.equal(d.groups.g1.par, undefined);
  assert.equal(d.groups.g1.nm, "다리1");
  assert.deepEqual(Object.keys(d.vox).sort(), ["", "g1"]);
  assert.deepEqual(d.shop, { how: "box", pr: 0, g: 5, p: 100, spd: 40, on: false });
  assert.equal(sanitizeVbxOne({ vox: {} }), null);
  const m = pc109(JSON.stringify({ t: "vbx", k: "xbear", d: null }));
  assert.deepEqual(m, { t: "vbx", k: "xbear", d: null });
  assert.equal(pc109(JSON.stringify({ t: "vbx", k: "bear", d: {} })), null);
});

test("v110 탈것 설정 B · 미션 보상 여러 개", () => {
  const pl = _spl({ vehCfg: { p: { xbear: 0.5, pig: 2 }, s: { robot: 50 }, how: { pig: "box", sled: "shop", bad: "evil" }, g: { pig: 9 }, pr: { sled: 1234567.8 } }, msCfg: { d: [{ t: "catch", n: 5, rw: { co: 100, st: 3, bn: 2, bg: 4 } }, { t: "rare", n: 2, r: "bx", v: 3 }], m: [{ t: "fuse", n: 30, rw: { ess: 5 } }], s: [{ d: 7, rw: { bn: 1, bg: 9 } }] } }, {});
  assert.equal(pl.vehCfg.p.xbear, 0.5); assert.equal(pl.vehCfg.p.sled, 0); assert.equal(pl.vehCfg.s.robot, 50);
  assert.deepEqual(pl.vehCfg.how, { pig: "box", sled: "shop" }); assert.equal(pl.vehCfg.g.pig, 5); assert.equal(pl.vehCfg.pr.sled, 1234568);
  assert.deepEqual(pl.msCfg.d[0].rw, { co: 100, st: 3, bn: 2, bg: 4 }); assert.deepEqual(pl.msCfg.d[1].rw, { bn: 1, bg: 3 });
  assert.deepEqual(pl.msCfg.m[0], { t: "fuse", n: 30, rw: { ess: 5 } }); assert.deepEqual(pl.msCfg.s[0].rw, { bn: 1, bg: 5 });
});

test("v119 taxi fare peek key", () => {
  const a = parseClient(JSON.stringify({ t: "pk", to: "abc12345", k: "tx500" }));
  assert.equal(a.k, "tx500");
  const b = parseClient(JSON.stringify({ t: "pk", to: "abc12345", k: "tx<script>" }));
  assert.equal(b.k, "prof");
  const c = parseClient(JSON.stringify({ t: "pka", to: "abc12345", k: "tx500", d: { ok: 1, why: "fare", x: "y" } }));
  assert.deepEqual(c.d, { ok: 1, why: "fare" });
  const d = parseClient(JSON.stringify({ t: "pk", to: "abc12345", k: "tank" }));
  assert.equal(d.k, "tank");
});

test("v160: 바닷가 마을 위치 x 700 근처도 그대로", () => {
  const p = _sp({ x: 702.4, z: -40 }, null);
  assert.equal(p.x, 702.4);
  assert.equal(_sp({ x: 5000, z: 0 }, null).x, 1000);
});

test("v174 sanitizeSched keeps valid schedule rows and drops bad ones", async () => {
  const { sanitizeSched } = await import("../src/protocol.js");
  const now = Date.UTC(2026, 10, 18);
  const rows = sanitizeSched([
    { id: "a", from: now + 1000, to: now + 86400000, coin: 2, title: "주말" },
    { id: "b", from: now, to: now + 3600000, gift: { c: 3000, b: 3, bt: 2, mode: "first" } },
    { id: "p", from: now, to: now + 3600000, gift: { pearl: 110 } },
    { id: "c", from: now, to: now - 1, coin: 2 },
    { id: "d", from: now, to: now + 1000, coin: 1, box: 1 },
    { id: "a", from: now, to: now + 5000, coin: 3 },
    { id: "e", from: now - 30 * 864e5, to: now - 20 * 864e5, xp: 1.5 },
  ], now);
  assert.deepEqual(rows.map((r) => r.id), ["b", "p", "a"]);
  assert.equal(rows[2].coin, 2);
  assert.equal(rows[0].gift.c, 3000);
  assert.equal(rows[0].gift.mode, "first");
  assert.equal(rows[0].gift.pearl, 0);
  assert.equal(rows[1].gift.pearl, 110);
  assert.equal(rows[1].gift.c, 0);
  assert.equal(sanitizeSched("x", now).length, 0);
});

test("v181 sanitizeSched keeps map weather rows (wx) and cleans them", async () => {
  const { sanitizeSched } = await import("../src/protocol.js");
  const now = Date.UTC(2026, 10, 19, 6);
  const rows = sanitizeSched([
    { id: "w1", from: now, to: now + 36e5, wx: { m: "lake", k: "snow", sn: "crystal" }, coin: 5, gift: { c: 999 } },
    { id: "w2", from: now, to: now + 36e5, wx: { m: "canal", k: "drizzle", sn: "crystal" } },
    { id: "w3", from: now, to: now + 36e5, wx: { m: "mars", k: "snow" } },
    { id: "w4", from: now, to: now + 36e5, wx: { m: "moon", k: "tornado" } },
    { id: "w5", from: now, to: now + 36e5, wx: { m: "moon", k: "meteor" } },
  ], now);
  assert.deepEqual(rows.map((r) => r.id), ["w1", "w2", "w5"]);
  assert.deepEqual(rows[0].wx, { m: "lake", k: "snow", sn: "crystal" });
  assert.equal(rows[0].coin, 1);
  assert.equal(rows[0].gift, null);
  assert.deepEqual(rows[1].wx, { m: "canal", k: "drizzle" });
});

test("v183 sanitizePlay keeps staff-only settings (adm) and graduated lab keys", () => {
  const p = sanitizePlay({ adm: { pipOn: "on", "u25:xp": "A4", "bad key!": "x", long: "y".repeat(80), n: 3, o: { a: 1 } }, labGrad: ["pipOn", "pipOn", "bad key", 5] }, null, { bump: true, now: 1000 });
  assert.deepEqual(p.adm, { pipOn: "on", "u25:xp": "A4", n: 3 });
  assert.deepEqual(p.labGrad, ["pipOn"]);
  const q = sanitizePlay({ adm: {} }, p, { bump: true, now: 2000 });
  assert.deepEqual(q.adm, {});
  assert.deepEqual(q.labGrad, ["pipOn"]);
});

test("v184 super transcend: sanitizeSt and play stOn/stRate", () => {
  assert.deepEqual(sanitizeSt({ k: "st_carp", cm: 249.57 }), { k: "st_carp", cm: 249.6 });
  assert.equal(sanitizeSt({ k: "carp", cm: 30 }), null);
  assert.equal(sanitizeSt({ k: "st_whale", cm: -1 }), null);
  assert.deepEqual(sanitizeSt({ k: "st_bukang", cm: 310.14 }), { k: "st_bukang", cm: 310.1 });
  const p = sanitizePlay({ stOn: "off", stRate: 50 }, null, { bump: true, now: 1 });
  assert.equal(p.stOn, "off");
  assert.equal(p.stRate, 10000);
  assert.equal(sanitizePlay({ stRate: "abc" }, null, { bump: true, now: 1 }).stRate, 300000);
});

test("v185 gift: rod/wear/charm/bait items", () => {
  const g = sanitizeGift({ nick: "a", it: [{ t: "rod", k: "dragon", g: 9, st: 3, n: 50 }, { t: "wear", k: "hat10" }, { t: "charm", k: "c", g: 5, n: 3 }, { t: "bait", k: "golden", n: 100 }, { t: "evil", k: "x" }] }, 1000);
  assert.equal(g.it.length, 4);
  assert.deepEqual(g.it[0], { t: "rod", k: "dragon", n: 10, g: 5, st: 3 });
  assert.deepEqual(g.it[2], { t: "charm", k: "c", n: 3, g: 5 });
  assert.equal(g.it[3].n, 100);
});

// v195: ✨ 초월 부적 (등급 6 · 진행 보조 px) — 기록·복구·지급·공지
import { sanitizeItem as _si6, sanitizeGift as _sg6, parseClient as _pc6 } from "../src/protocol.js";
test("v195 초월 부적: tier 6 · px 보존 · 지급 g 6 · txc 메시지", () => {
  const c = _si6("charm", { id: 3, tier: 6, opts: [{ k: "luck", v: 30.1 }], px: [{ k: "xp", v: 11.2 }, { k: "boxp", v: 6.4 }, { k: "evil", v: 99 }] });
  assert.equal(c.tier, 6);
  assert.deepEqual(c.px.map((p) => p.k), ["xp", "boxp"]);
  assert.equal(_si6("charm", { id: 3, tier: 9, opts: [] }).tier, 6);
  assert.equal(_si6("charm", { id: 3, tier: 5, opts: [] }).px, undefined);
  const g = _sg6({ id: "g6", nick: "달빛", it: [{ t: "charm", k: "c", g: 6, n: 1 }] }, Date.now());
  assert.equal(g.it[0].g, 6);
  assert.deepEqual(_pc6(JSON.stringify({ t: "txc", how: "syn" })), { t: "txc", how: "syn" });
  assert.equal(_pc6(JSON.stringify({ t: "txc", how: "x" })).how, "box");
});

// v205: 🌈 합성판 무지개 완성 공지 (mbr)
test("v205 합성판 무지개 공지: mbr 메시지", () => {
  assert.deepEqual(_pc6(JSON.stringify({ t: "mbr", k: "carp" })), { t: "mbr", k: "carp" });
  assert.equal(_pc6(JSON.stringify({ t: "mbr", k: "<b>x</b>" })).k, "bxb");
  assert.equal(_pc6(JSON.stringify({ t: "mbr", k: "" })), null);
  assert.equal(_pc6(JSON.stringify({ t: "mbr" })), null);
});

// v206: 👑 슈퍼 초월급 공지(st)·축하(stc) — parseClient 가 걸러서 아무에게도 안 뜨던 문제
test("v206 슈퍼 초월급 공지·축하: st / stc 메시지가 서버까지 가요", () => {
  assert.deepEqual(_pc6(JSON.stringify({ t: "st", k: "st_whale", cm: 812.34 })), { t: "st", k: "st_whale", cm: 812.3 });
  assert.deepEqual(_pc6(JSON.stringify({ t: "st", k: "st_carp", cm: 120, test: 1 })), { t: "st", k: "st_carp", cm: 120, test: 1 });
  assert.equal(_pc6(JSON.stringify({ t: "st", k: "carp", cm: 30 })), null);
  assert.equal(_pc6(JSON.stringify({ t: "st", k: "st_ray", cm: 0 })), null);
  assert.deepEqual(_pc6(JSON.stringify({ t: "stc", a: "9:abc-123:1700000000000" })), { t: "stc", a: "9:abc-123:1700000000000" });
  assert.equal(_pc6(JSON.stringify({ t: "stc", a: "<b>" })).a, "b");
  assert.equal(_pc6(JSON.stringify({ t: "stc", a: "" })), null);
});

test("v243: petRide2/resumePos2 keep on/off only and old keys stay untouched", () => {
  const now = Date.now();
  const prev = sanitizePlay({ petRide: "off", resumePos: "off" }, null, { bump: true, now });
  const next = sanitizePlay({ petRide2: "on", resumePos2: "off" }, prev, { bump: true, now: now + 1000 });
  assert.equal(next.petRide2, "on");
  assert.equal(next.resumePos2, "off");
  assert.equal(next.petRide, "off");
  assert.equal(next.resumePos, "off");
  const bad = sanitizePlay({ petRide2: "maybe" }, null, { bump: true, now });
  assert.ok(bad.petRide2 === undefined || ["on", "off"].includes(bad.petRide2));
});

test("v245: stale guideV2/guideMe are forced off until guideGen>=245", () => {
  const now = Date.now();
  const stale = sanitizePlay({ guideV2: "new", guideMe: "on" }, null, { bump: true, now });
  // input includes the keys so guideGen is stamped 244 — that's a *new* save. Check prev-only path:
  const stored = { guideV2: "new", guideMe: "on", duckOn: 1 };
  const read = sanitizePlay({}, stored, { bump: false, now });
  assert.equal(read.guideV2, "off");
  assert.equal(read.guideMe, "off");
  assert.ok((read.guideGen | 0) < 245);
  const again = sanitizePlay({ moveOn: true }, stored, { bump: true, now });
  assert.equal(again.guideV2, "off");
  assert.equal(again.guideMe, "off");
  const reon = sanitizePlay({ guideV2: "new" }, again, { bump: true, now: now + 1 });
  assert.equal(reon.guideV2, "new");
  assert.equal(reon.guideGen, 245);
  const me = sanitizePlay({ guideMe: "on", guideGen: 245 }, reon, { bump: true, now: now + 2 });
  assert.equal(me.guideMe, "on");
  assert.equal(me.guideGen, 245);
  const staleNew = sanitizePlay({ guideV2: "new", guideMe: "on" }, null, { bump: true, now });
  // explicitly saving the key in this version stamps guideGen and keeps the value
  assert.equal(staleNew.guideV2, "new");
  assert.equal(staleNew.guideMe, "on");
  assert.equal(staleNew.guideGen, 245);
});

// v267: 배포 모듈 목록이 실제 import 를 빠짐없이 담는지 (v266 veh-catalog.mjs 누락 재발 방지)
import { collectModules as _v267collect } from "../scripts/modules.mjs";
test("v267 배포 모듈 목록에 veh-catalog.mjs 등 모든 상대 import 가 들어가요", async () => {
  const dir = new URL("../src/", import.meta.url);
  const mods = await _v267collect(dir, "index.js");
  for (const m of ["index.js", "protocol.js", "game.js", "veh-catalog.mjs"]) assert.ok(mods.includes(m), m + " 누락");
});

test("t195: passenger seat (ex.ps) needs the driver's acceptance (ex.pa)", () => {
  const drv = "d1b2c3d4-0000-4000-8000-000000000001";
  const pas = "p9a8b7c6-0000-4000-8000-000000000002";
  const pose = (ex) => parseClient(JSON.stringify({ t: "hello", nick: "손님", x: 5, z: 6, y: 1.2, d: 0, fish: "cast", anim: "sit", ki: 1, lv: 3, ex }));
  const ps = drv.slice(0, 24);
  // 운전자가 아직 수락 안 함 → ps·pn 지움 (요청 pq 는 그대로)
  const r1 = reduce({ id: pas, ready: false }, pose({ ps, pn: 2, pq: drv.slice(0, 8) + ".2" }), 1000, [{ id: drv, seatKey: null, ex: { vh: "yacht.white" } }]);
  assert.equal(r1.att.ex.ps, undefined);
  assert.equal(r1.att.ex.pn, undefined);
  assert.equal(r1.att.ex.pq, drv.slice(0, 8) + ".2");
  // 수락함 → 그대로
  const r2 = reduce({ id: pas, ready: false }, pose({ ps, pn: 2 }), 1000, [{ id: drv, seatKey: null, ex: { vh: "yacht.white", pa: "xxxxxxx." + pas.slice(0, 7) } }]);
  assert.equal(r2.att.ex.ps, ps);
  assert.equal(r2.att.ex.pn, 2);
  // 운전자가 없음 → 지움, 다른 키가 없으면 ex 는 null
  const r3 = reduce({ id: pas, ready: false }, pose({ ps }), 1000, []);
  assert.equal(r3.att.ex, null);
  // 옆자리 손님이 낚시해도 (fish:"cast") 그대로 전달
  assert.equal(r2.att.fish, "cast");
});
