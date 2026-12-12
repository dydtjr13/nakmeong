/* v266 ESM 카탈로그 — veh-catalog-v266.js 와 같은 내용. 워커 전용 */
const C = (function () {
  const VER = 266;
  const PEARL_WON = 10;
  const items = [
    /* 제외 */
    { k: 'xay61yn8', n: '양양이', how: 'off' },

    /* 진주 6종 — v269: 색마다 따로 사요 (pearlByCol). pearl = 가장 싼 색. 이미 모든 색을 산 사람은 그대로 */
    { k: 'santa', n: '산타 썰매', how: 'pearl', pearl: 330, spd: 95, g: 5 },
    { k: 'jetA', n: '오픈 전투기', how: 'pearl', pearl: 550, pearlByCol: { ace: 550, crimson: 550, aurora: 660 }, spd: 105, g: 5 },
    { k: 'jetB', n: '버블 전투기', how: 'pearl', pearl: 550, pearlByCol: { ace: 550, phoenix: 550, aurora: 660 }, spd: 105, g: 5 },
    { k: 'ufo2', n: '네온 UFO', how: 'pearl', pearl: 550, pearlByCol: { pearl: 550, pastel: 550, cosmic: 660 }, spd: 120, g: 5 },
    { k: 'hyper', n: '프리즘 하이퍼카', how: 'pearl', pearl: 770, pearlByCol: { holo: 770, aurora: 770, nova: 770, void: 990 }, spd: 120, g: 5 },
    { k: 'tfx', n: '트랜스 로봇카', how: 'pearl', pearl: 1100, pearlByCol: { crimson: 1100, gold: 1100, stealth: 1210 }, spd: 125, g: 5 },
    { k: 'hyAur', n: '오로라 글라이더', how: 'pearl', pearl: 990, pearlByCol: { aurora: 990 }, spd: 130, g: 5 },
    { k: 'hySun', n: '선셋 제트', how: 'pearl', pearl: 990, pearlByCol: { sunset: 990 }, spd: 130, g: 5 },
    { k: 'hySak', n: '사쿠라 로드스터', how: 'pearl', pearl: 990, pearlByCol: { sakura: 990 }, spd: 130, g: 5 },

    /* 상자 7종 */
    { k: 'robot', n: '로봇', how: 'box', need: 3, g: 3, p: 0.40, spd: 45, gold: 5000000, goldByCol: { blue: 5000000, red: 5000000, mint: 5000000, pink: 5000000, gold: 8000000, black: 8000000 } },
    { k: 'plane', n: '경비행기', how: 'box', need: 4, g: 4, p: 0.25, spd: 75, gold: 6000000, goldByCol: { red: 6000000, blue: 6000000, yellow: 6000000, rainbow: 10000000 } },
    { k: 'cat', n: '카타마란', how: 'box', need: 4, g: 4, p: 0.20, spd: 45, gold: 8000000, goldByCol: { teal: 8000000, coral: 8000000 } },
    { k: 'turtle2', n: '바다거북', how: 'box', need: 4, g: 4, p: 0.18, spd: 10, spdW: 75, gold: 10000000, goldByCol: { emerald: 10000000, coral: 10000000, gold: 12000000, aurora: 12000000 } },
    { k: 'yacht', n: '요트', how: 'box', need: 5, g: 5, p: 0.12, spd: 50, gold: 12000000, goldByCol: { white: 12000000, navy: 14000000 } },
    { k: 'car', n: '자동차', how: 'box', need: 5, g: 5, p: 0.10, spd: 100, spdRb: 125, gold: 8000000, goldByCol: { mint: 8000000, red: 8000000, black: 8000000, rainbow: 8000000 }, cc: { mint: 50, red: 20, black: 10, rainbow: 1 } },
    { k: 'ufo', n: 'UFO', how: 'box', need: 5, g: 5, p: 0.08, spd: 110, gold: 20000000, goldByCol: { chrome: 20000000, pastel: 20000000 } },

    /* 골드 14종 (시조새·하늘 택시 포함, 노 젓는 보트 50만) */
    { k: 'rowb', n: '노 젓는 보트', how: 'shop', spd: 15, gold: 500000, goldByCol: { orange: 500000 }, g: 5 },
    { k: 'pig', n: '돼지', how: 'shop', spd: 25, gold: 1500000, goldByCol: { pink: 1500000, spot: 1500000 }, g: 5 },
    { k: 'capy', n: '카피바라', how: 'shop', spd: 25, gold: 2000000, goldByCol: { cocoa: 2000000, honey: 2000000 }, g: 5 },
    { k: 'sled', n: '눈썰매', how: 'shop', spd: 40, gold: 2000000, g: 3 },
    { k: 'balloon', n: '열기구', how: 'shop', spd: 25, gold: 2500000, goldByCol: { sun: 2500000, sky: 2500000, mint: 2500000, rainbow: 4500000 }, g: 5 },
    { k: 'elephant', n: '코끼리', how: 'shop', spd: 30, gold: 3500000, goldByCol: { grey: 3500000, pink: 3500000 }, g: 5 },
    { k: 'dog', n: '큰 강아지', how: 'shop', spd: 50, gold: 3500000, g: 4 },
    { k: 'boat', n: '돛단배', how: 'shop', spd: 30, gold: 4000000, goldByCol: { wood: 4000000, mint: 4000000, red: 4000000, navy: 5000000 }, g: 5 },
    { k: 'giraffe', n: '기린', how: 'shop', spd: 40, gold: 4500000, goldByCol: { sun: 4500000, snow: 4500000 }, g: 5 },
    { k: 'rudolph', n: '루돌프', how: 'shop', spd: 50, gold: 5000000, g: 4 },
    { k: 'archae', n: '시조새', how: 'shop', spd: 65, gold: 6000000, goldByCol: { teal: 6000000, crimson: 6000000, gold: 6000000, rainbow: 10000000 }, g: 5 },
    { k: 'turtle', n: '거북이', how: 'shop', spd: 10, spdW: 70, gold: 7000000, goldByCol: { green: 7000000 }, g: 5 },
    { k: 'taxi', n: '하늘 택시', how: 'shop', spd: 50, spdFly: 85, gold: 8000000, goldByCol: { yellow: 8000000, mint: 8000000, pink: 8000000, black: 10000000 }, g: 5 },
    { k: 'jet', n: '기본 전투기', how: 'shop', spd: 90, gold: 8000000, goldByCol: { grey: 8000000, navy: 8000000, black: 10000000, gold: 12000000 }, g: 5 }
  ];

  const byK = Object.create(null);
  items.forEach((e) => { byK[e.k] = e; });

  function goldOf(k, col) {
    const e = byK[k];
    if (!e || e.how === 'off' || e.how === 'pearl') return 0;
    if (col && e.goldByCol && e.goldByCol[col] != null) return +e.goldByCol[col];
    return +(e.gold || 0);
  }
  function quote(k, col, pay) {
    const e = byK[k];
    if (!e || e.how === 'off') return { ok: false, error: 'no' };
    if (pay === 'pearl' || e.how === 'pearl') {
      if (e.how !== 'pearl') return { ok: false, error: 'not-pearl' };
      const byCol = e.pearlByCol && col && e.pearlByCol[col] != null;
      if (e.pearlByCol && col && !byCol) return { ok: false, error: 'no-col' };
      const price = byCol ? +e.pearlByCol[col] : (+e.pearl || 0);
      return { ok: true, k, col: col || null, pay: 'pearl', price, won: price * PEARL_WON, how: 'pearl' };
    }
    if (e.how !== 'shop') return { ok: false, error: 'not-shop' };
    const price = goldOf(k, col);
    return { ok: true, k, col: col || null, pay: 'gold', price, how: 'shop' };
  }
  function publicCat() {
    return {
      ver: VER,
      pearlWon: PEARL_WON,
      items: items.map((e) => Object.assign({}, e, e.goldByCol ? { goldByCol: Object.assign({}, e.goldByCol) } : null, e.pearlByCol ? { pearlByCol: Object.assign({}, e.pearlByCol) } : null, e.cc ? { cc: Object.assign({}, e.cc) } : null))
    };
  }

  return { VER, PEARL_WON, items, byK, goldOf, quote, publicCat };
})();
export default C;
export const VER = C.VER;
export const quote = C.quote.bind(C);
export const publicCat = C.publicCat.bind(C);
export const goldOf = C.goldOf.bind(C);
export const byK = C.byK;
export const items = C.items;
export const PEARL_WON = C.PEARL_WON;
