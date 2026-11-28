// ─────────────────────────────────────────────────────────────
// v256 🍳 요리 작업대 (하우징 섬 · 내 텃밭 옆) — 시안 A(도마 + 뚝배기) 기본 · 구이는 시안 B 프라이팬 · 무침/쌈은 나무 볼
//  · 확정: 불 조절은 선택(안 눌러도 완성) · 타이밍을 맞추면 효과 ×1.1 · 재료는 팬/뚝배기/볼 안(타원 클립)에서만 움직여요
//  · 열기: Lv.10 + 텃밭 땅 + 작업대 5,000골드 (BALANCE_HOUSING_FARM.md 3-2 「요리 작업대 Lv10 · 5,000골드」)
//  · 레시피 32종 = 시안 문서 #1~#15(COOKING_IDEAS.md) + #16~#32(README-작물시안.md) 제안값 그대로
//    입문: 처음부터 · 중급: Lv.15 + 단서 · 비밀: 단서(어종 첫 포획 등)가 풀리면 공개
//  · 효과 = 레시피 값 × 물고기 등급(×1·1.2·1.5·1.9·2.4·3.0) × 크기(×0.8~1.5) × ★(×1~1.8) × 불 맞춤(×1.1)
//    기존 음식 가방(S.food)·포만감·효과 합산/상한(⭐50 💰16 🎁8 🎣25 🍀10)·집 「요리 효과 시간 +%」를 그대로 써요
//  · 안전: 「요리 시작」을 누르는 순간 재료를 빼고 완성 요리를 가방에 한 번에 넣고 저장 (중간에 닫아도 요리는 가방에)
//  · 저장: S.ck2 = {b:1(작업대), made:{레시피id:횟수}, n:총 횟수}
// ─────────────────────────────────────────────────────────────
(function(){'use strict';
const W=window;const $=id=>document.getElementById(id);
const G=k=>{const h=W.__nkHF;if(!h)return undefined;try{return h[k];}catch(e){return undefined;}};
const CKA=()=>(W.NK89&&W.NK89.cook)||null;
const FD=()=>W.NK_FARM_DATA,FU=()=>W.NK_FARM_UI;
const IMG='img/cook2/';
const LV_MIN=10,BENCH_COST=5000,MID_LV=15;
const GM=[1,1.2,1.5,1.9,2.4,3.0],QN=['보통','좋은','훌륭한','일품','명품','전설의'];
const GC=['#9aa6b4','#4fb67f','#4a98e0','#f0a022','#b45fe8','#7a5cff','#ff5fa2'],GN=['일반','고급','희귀','전설','신화','초월','슈퍼'];
const FX={xp:['⭐','경험치'],pouch:['💰','골드 주머니'],box:['🎁','상자 확률'],bite:['🎣','빠른 입질'],luck:['🍀','행운']};
const CAP={xp:50,pouch:16,box:8,bite:25,luck:10};
const SEA=['godeungeo','jeonjaengi','nollaemi','ureok','gamseong','galchi','gwangeo','chamdom','bogeo','doldom','bangeo','darangeo'];
const num=n=>(+n||0).toLocaleString('ko-KR');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R1=v=>Math.round(v*10)/10;
// ── 레시피 (m: pot 뚝배기 · pan 프라이팬 · mix 나무 볼) ──
const TAGN={any:'아무 물고기',fw:'민물 물고기',sea:'바다 물고기',trout:'송어류',mandarin:'쏘가리'};
const RS=[
 [1,'파 생선구이','입문','pan',['any'],['onion'],[['xp',8]],20],
 [2,'고추 생선구이','입문','pan',['any'],['chili'],[['pouch',3]],20],
 [3,'감자 생선전','입문','pan',['any'],['potato'],[['box',1.5]],20],
 [4,'딸기 생선 샐러드','입문','mix',['any'],['strawberry'],[['luck',2]],20],
 [5,'민물 매운탕','중급','pot',['fw','fw'],['chili','onion'],[['pouch',4],['xp',6]],30,'fw30'],
 [6,'바다 생선 조림','중급','pot',['sea'],['potato','chili'],[['pouch',4],['box',2]],30,'sea1'],
 [7,'피쉬앤칩스','중급','pan',['sea'],['potato','potato'],[['box',2.5],['bite',5]],30,'crop:potato'],
 [8,'송어 딸기 샐러드','중급','mix',['trout'],['strawberry','onion'],[['luck',3],['xp',6]],30,'dex:trout'],
 [9,'모둠회 무침','중급','mix',['sea','sea'],['onion','chili'],[['xp',10],['luck',2]],30,'sea5'],
 [10,'빙어 튀김','중급','pan',['ice_smelt'],['potato'],[['box',2],['bite',6]],25,'dex:ice_smelt'],
 [11,'장어 파구이','비밀','pan',['eel'],['onion','chili'],[['xp',12],['pouch',3]],40,'dex:eel'],
 [12,'쏘가리 매운탕','비밀','pot',['mandarin'],['chili','onion','potato'],[['pouch',5],['box',2.5]],40,'dex:mandarin'],
 [13,'가물치 보양탕','비밀','pot',['snakehead'],['onion','potato'],[['xp',12],['bite',8]],45,'dex:snakehead'],
 [14,'복어 맑은탕','비밀','pot',['bogeo'],['onion','onion'],[['luck',3],['xp',12]],40,'dex:bogeo'],
 [15,'참치 딸기 포케','비밀','mix',['darangeo'],['strawberry','onion'],[['luck',3],['box',2.5]],45,'dex:darangeo'],
 [16,'콘 생선구이','입문','pan',['any'],['corn'],[['bite',5]],20],
 [17,'깻잎 생선쌈','입문','mix',['any'],['perilla'],[['luck',1.5]],20],
 [18,'무 생선지리','입문','pot',['any'],['radish'],[['xp',7]],20],
 [19,'마늘 버터구이','중급','pan',['sea'],['garlic'],[['pouch',3.5]],25,'crop:garlic'],
 [20,'당근 생선볶음밥','중급','pan',['any'],['carrot','onion'],[['bite',4],['xp',5]],30,'crop:carrot'],
 [21,'민물 지리탕','중급','pot',['fw'],['dropwort','radish'],[['xp',9]],30,'crop:dropwort'],
 [22,'토마토 생선 스튜','중급','pot',['sea'],['tomato','garlic'],[['box',2],['pouch',2.5]],30,'crop:tomato'],
 [23,'호박 생선 수프','중급','pot',['fw'],['pumpkin','onion'],[['box',2.5],['xp',5]],30,'crop:pumpkin'],
 [24,'배추 생선찜','중급','pot',['fw'],['cabbage','chili'],[['xp',8],['pouch',3]],30,'crop:cabbage'],
 [25,'생강 생선조림','중급','pot',['sea'],['ginger','radish'],[['pouch',4],['xp',6]],35,'crop:ginger'],
 [26,'콘 피쉬앤칩스','중급','pan',['sea'],['corn','potato'],[['box',2],['bite',7]],30,'crop:corn'],
 [27,'어죽','비밀','pot',['fw'],['perilla','chili','dropwort'],[['pouch',4],['luck',2]],40,'fw50'],
 [28,'장어 생강구이','비밀','pan',['eel'],['ginger','onion'],[['xp',12],['pouch',4]],40,'dex:eel'],
 [29,'복어 미나리 지리','비밀','pot',['bogeo'],['dropwort','radish'],[['luck',3],['xp',12]],45,'dex:bogeo'],
 [30,'참치 마늘 스테이크','비밀','pan',['darangeo'],['garlic','tomato'],[['pouch',4],['box',2.5]],45,'dex:darangeo'],
 [31,'당근호박 생선죽','중급','pot',['fw'],['carrot','pumpkin'],[['bite',4],['box',2.5]],30,'crop:pumpkin'],
 [32,'배추깻잎 쌈밥','중급','mix',['sea'],['cabbage','perilla'],[['xp',8],['luck',1.5]],30,'crop:cabbage']];
const RC=RS.map(r=>({id:r[0],n:r[1],lv:r[2],m:r[3],f:r[4],c:r[5],fx:r[6],min:r[7],clue:r[8]||''}));const RB={};RC.forEach(r=>RB[r.id]=r);
// 국물 색 (뚝배기 안 타원 위에 살짝 덮어요)
const BROTH=r=>r.c.includes('tomato')?'#d9472b':r.c.includes('chili')||r.id===27?'#d8552e':r.c.includes('pumpkin')?'#f0a43a':(r.c.includes('radish')||r.c.includes('dropwort')||r.id===14)?'#e9dfc4':'#e2954a';
// ── 상태 ──
const S_=()=>G('S');const lv=()=>{try{return +G('myLv')()||1;}catch(e){return 1;}};
const saveG=()=>{try{G('save')();}catch(e){}};const hudG=()=>{try{G('hud')();}catch(e){}};
const toastG=(h,ms)=>{try{G('toast')(h,ms||2000);}catch(e){}};const mini=(h,ms)=>{try{G('mini')(h,ms||1800);}catch(e){toastG(h,ms);}};
function C2(make){const S=S_();if(!S)return null;let z=S.ck2;if(!z||typeof z!=='object'){if(!make)return null;z=S.ck2={b:0,made:{},n:0};}if(!z.made||typeof z.made!=='object')z.made={};z.n=z.n|0;return z;}
const owned=()=>{const z=C2();return !!(z&&z.b);};
const crops=()=>{const S=S_();if(!S.crops||typeof S.crops!=='object')S.crops={};return S.crops;};
const CR=k=>{try{return FD().CR[k];}catch(e){return null;}};
const cropN=k=>{const c=CR(k);return c?c.n:k;};
const FI=k=>{try{return G('FI')(k);}catch(e){return null;}};
const fishImg=f=>{const F=FI(f.k);return (F&&F.img)||('img/fish/'+f.k+'.png');};
const isSea=k=>SEA.includes(k);const isFw=k=>!isSea(k)&&!/^(sky_|moon)/.test(k)&&!!FI(k);
function fishOk(tag,k){if(tag==='any')return !!FI(k);if(tag==='fw')return isFw(k);if(tag==='sea')return isSea(k);if(tag==='trout')return k==='trout'||k==='sakura_trout';if(tag==='mandarin')return k==='mandarin'||k==='maple_mandarin';return k===tag;}
const tagName=t=>TAGN[t]||((FI(t)||{}).n)||t;
const tagImg=t=>({any:'img/fish/crucian.png',fw:'img/fish/carp.png',sea:(FI('ureok')||{}).img||'img/fish/crucian.png',trout:'img/fish/trout.png'})[t]||((FI(t)||{}).img)||'img/fish/crucian.png';
const dex=()=>{const S=S_();return (S&&S.dex)||{};};
function clueOk(c){if(!c)return true;const d=dex();if(c.startsWith('dex:')){const k=c.slice(4);if(k==='trout')return !!((d.trout&&d.trout.n)||(d.sakura_trout&&d.sakura_trout.n));if(k==='mandarin')return !!((d.mandarin&&d.mandarin.n)||(d.maple_mandarin&&d.maple_mandarin.n));return !!(d[k]&&d[k].n);}
 if(c.startsWith('crop:')){const cr=CR(c.slice(5));return !!cr&&lv()>=cr.lv;}
 if(c==='fw30'||c==='fw50'){let n=0;for(const k in d)if(isFw(k))n+=d[k].n|0;return n>=(c==='fw30'?30:50);}
 if(c==='sea1'||c==='sea5'){let n=0;for(const k in d)if(isSea(k)&&d[k].n)n++;return n>=(c==='sea1'?1:5);}return true;}
function clueTxt(c){if(!c)return '처음부터';if(c.startsWith('dex:'))return tagName(c.slice(4))+' 첫 포획';if(c.startsWith('crop:')){const cr=CR(c.slice(5));return (cr?cr.n:'')+' 심을 수 있을 때'+(cr?' (Lv.'+cr.lv+')':'');}return {fw30:'민물 물고기 30마리 잡기',fw50:'민물 물고기 50마리 잡기',sea1:'바다 물고기 처음 잡기',sea5:'바다 물고기 5종 잡기'}[c]||c;}
function known(r){if(r.lv==='입문')return true;if(r.lv==='중급')return lv()>=MID_LV&&clueOk(r.clue);return clueOk(r.clue);}
function lockTxt(r){if(r.lv==='중급'&&lv()<MID_LV)return 'Lv.'+MID_LV+'부터 · '+clueTxt(r.clue);return clueTxt(r.clue);}
const cropLvOk=r=>r.c.every(k=>{const c=CR(k);return c&&(lv()>=c.lv||(crops()[k]|0)>0);});
// 가진 물고기 (잠근 물고기는 빼요 · 그릴과 같은 목록)
function fishList(){try{const L=CKA().ckList();return L.slice();}catch(e){const S=S_();return (S.tank||[]).filter(f=>!f.lock&&FI(f.k));}}
function haveFor(r){const fl=fishList(),used=new Set();for(const t of r.f){const f=fl.filter(x=>!used.has(x.id)&&fishOk(t,x.k)).sort((a,b)=>(a.g|0)-(b.g|0)||a.cm-b.cm)[0];if(!f)return false;used.add(f.id);}const need={};r.c.forEach(k=>need[k]=(need[k]|0)+1);for(const k in need)if((crops()[k]|0)<need[k])return false;return true;}
// ── 효과 (game-v2 ckEff 가 레시피 음식이면 여기로 와요) ──
function eff(f){const r=RB[f.r|0];if(!r)return null;const g=Math.max(0,Math.min(5,f.g|0)),sr=Math.max(0,Math.min(1,+f.sr||0)),st=Math.max(0,Math.min(4,f.st|0)),sk=1+.2*st,q=f.q>1?1.1:1;const mul=GM[g]*(.8+.7*sr)*sk*q;
 return {e:r.fx.map(([t,v])=>({t,v:R1(v*mul)})),min:r.min+3*st,mul:R1(mul),sk};}
function name(f){const r=RB[f.r|0];return r?r.n:'요리';}
function qual(f){const r=RB[f.r|0];const g=Math.max(0,Math.min(5,f.g|0));return QN[g]+(f.q>1?' · 불 맞춤':'')+(r?' · '+r.min+'분':'');}
const srOf=f=>{const F=FI(f.k);if(!F)return 0;return Math.max(0,Math.min(1,(f.cm-(F.min||0))/Math.max(1,(F.max||f.cm)-(F.min||0))));};
function preview(r,fishes){if(!fishes.length)return null;const g=Math.round(fishes.reduce((a,f)=>a+Math.min(5,f.g|0),0)/fishes.length),sr=fishes.reduce((a,f)=>a+srOf(f),0)/fishes.length,st=Math.round(fishes.reduce((a,f)=>a+(f.st|0),0)/fishes.length);return {r:r.id,g,sr,st,q:1};}
// ═════════════ 화면 ═════════════
let EL=null,OPEN=false,REC=null,PH='pick',TAB='all',SL=[],BUSY=false,RUN=null,BOOK=false,BKT='all',BKSEL=null,LASTF=null;
const isMob=()=>innerWidth<820||innerWidth/innerHeight<1.05;
function foodN(){try{return CKA().ckFood().length;}catch(e){return 0;}}function foodMax(){try{return CKA().ckFoodMax();}catch(e){return 10;}}
function fullN(){try{return CKA().ckS().n|0;}catch(e){return 0;}}
function ensure(){if(EL)return EL;EL=document.createElement('div');EL.id='ck2';EL.className='modal ck2';EL.innerHTML=`<div class="c2bg"></div><div class="c2hd"></div><div class="c2pan"></div><div class="c2mid"><div class="c2stage"><div class="c2sc"></div></div><div class="c2slots"></div><div class="c2btns"></div></div><div class="c2rec"></div><div class="c2book"></div><div class="c2done"></div>`;document.body.appendChild(EL);
 EL.addEventListener('click',onClick);addEventListener('resize',()=>{if(OPEN)layout();});addEventListener('keydown',e=>{if(!OPEN)return;if(e.key==='Escape'){if(BOOK){BOOK=false;renderBook();}else if(PH==='pick'||PH==='done')close();e.stopPropagation();}else if((e.code==='Space'||e.code==='Enter')&&PH!=='pick'&&PH!=='done'){e.preventDefault();e.stopImmediatePropagation();act();}else if(/^(Key[WASD]|Arrow)/.test(e.code)){e.stopPropagation();}},true);
 return EL;}
function open(){if(!owned()){askBuy();return;}ensure();if(RUN&&PH!=='pick'&&PH!=='done'){}else{PH='pick';RUN=null;const dn=EL.querySelector('.c2done');if(dn)dn.classList.remove('on');if(!REC||!known(RB[REC]))REC=pickDefault();autoFill(true);}
 try{document.querySelectorAll('.modal.show').forEach(m=>{if(m!==EL&&m.id!=='start')m.classList.remove('show');});}catch(e){}
 EL.classList.add('show');OPEN=true;document.body.classList.add('ck2Open');EL.classList.toggle('mob',isMob());render();layout();watch();}
function close(){if(!EL)return;EL.classList.remove('show');OPEN=false;document.body.classList.remove('ck2Open');BOOK=false;if(RUN&&PH!=='done'){/* 요리는 이미 가방에 들어갔어요 */finishSilent();}}
function watch(){clearInterval(watch.iv);watch.iv=setInterval(()=>{if(!EL)return;if(OPEN&&!EL.classList.contains('show')){OPEN=false;document.body.classList.remove('ck2Open');if(RUN&&PH!=='done')finishSilent();}if(!OPEN)clearInterval(watch.iv);},400);}
function pickDefault(){const L=RC.filter(r=>known(r));const can=L.find(r=>haveFor(r));return (can||L.find(r=>cropLvOk(r))||L[0]||RC[0]).id;}
function autoFill(quiet){const r=RB[REC];SL=r.f.map(t=>({t:'f',tag:t,v:null})).concat(r.c.map(k=>({t:'c',k,v:null})));const fl=fishList(),used=new Set();
 SL.forEach(s=>{if(s.t==='f'){const f=fl.filter(x=>!used.has(x.id)&&fishOk(s.tag,x.k)).sort((a,b)=>(a.g|0)-(b.g|0)||a.cm-b.cm)[0];if(f){used.add(f.id);s.v=f.id;}}});
 const left=Object.assign({},crops());SL.forEach(s=>{if(s.t==='c'&&(left[s.k]|0)>0){left[s.k]--;s.v=s.k;}});if(!quiet&&!SL.every(s=>s.v))mini('🧺 모자란 재료가 있어요',1400);}
const slotFish=()=>{const fl=fishList();return SL.filter(s=>s.t==='f'&&s.v).map(s=>fl.find(f=>f.id===s.v)).filter(Boolean);};
const ready=()=>SL.length&&SL.every(s=>s.v)&&slotFish().length===SL.filter(s=>s.t==='f').length;
// ── 그리기 ──
const pill=(e,t,cls)=>`<div class="c2pill ${cls||''}"><span class="e">${e}</span>${t}</div>`;
function hdHTML(){const S=S_(),mob=isMob();const made=Object.keys(C2().made).length;return `<button type="button" class="c2back" data-a="close" aria-label="닫기">←</button><div class="c2ttl">🍳 요리 작업대${mob?'':`<small>${REC&&RB[REC]?({pot:'도마 & 뚝배기',pan:'도마 & 프라이팬',mix:'도마 & 나무 볼'})[RB[REC].m]:''}</small>`}</div><div class="c2sp"></div>${mob?'':pill('🍲',`포만감 ${fullN()}/8`)}${pill('🍢',`${foodN()}/${foodMax()}`,'c2fd')}${mob?'':pill('🪙',num(S.coins))}<button type="button" class="c2bookb" data-a="book"><span class="e">📖</span>${mob?`${made}/32`:`레시피북 ${made}/32`}</button>`;}
function tileFish(f,on,dim){const g=Math.min(6,f.g|0);return `<button type="button" class="c2t ${on?'pick':''} ${dim?'dim':''}" data-f="${f.id}" style="--gc:${GC[g]}"><span class="gb">${GN[g]}</span><span class="im"><img src="${esc(fishImg(f))}" alt=""></span><span class="lb">${esc((FI(f.k)||{}).n||'')}</span><span class="l2">${f.cm}cm${f.st?' · ★'+((f.st|0)+1):''}</span><i class="gd"></i></button>`;}
function tileCrop(k,n,on,dim){const c=CR(k);return `<button type="button" class="c2t ${on?'pick':''} ${dim?'dim':''}" data-c="${k}" style="--gc:#86c36a"><span class="qty">×${n}</span><span class="im"><img src="img/farm/item_${k}.webp" alt=""></span><span class="lb">${esc(c?c.n:k)}</span><span class="l2">${c?esc(c.eff):''}</span><i class="gd"></i></button>`;}
function panHTML(){const r=RB[REC];const fl=fishList();const pickF=new Set(SL.filter(s=>s.t==='f'&&s.v).map(s=>s.v));const pickC={};SL.forEach(s=>{if(s.t==='c'&&s.v)pickC[s.v]=(pickC[s.v]|0)+1;});
 const need=t=>r.f.some(x=>fishOk(x,t));const fs=fl.map(f=>({f,ok:need(f.k)})).sort((a,b)=>(b.ok-a.ok)||((a.f.g|0)-(b.f.g|0))||(a.f.cm-b.f.cm)).slice(0,60);
 const cs=Object.keys(crops()).filter(k=>(crops()[k]|0)>0&&CR(k));cs.sort((a,b)=>(r.c.includes(b)-r.c.includes(a))||(CR(a).lv-CR(b).lv));
 const fH=fs.length?fs.map(o=>tileFish(o.f,pickF.has(o.f.id),!o.ok)).join(''):'<p class="c2e">어항에 쓸 물고기가 없어요<br><small>잠근 물고기는 안 보여요</small></p>';
 const cH=cs.length?cs.map(k=>tileCrop(k,crops()[k]|0,!!pickC[k],!r.c.includes(k))).join(''):'<p class="c2e">작물이 없어요<br><small>텃밭에서 수확해요</small></p>';
 return `<div class="c2h3">🧺 재료 바구니<span class="r">${PH==='pick'?'누르면 올라가요':'요리 중'}</span></div><div class="c2tabs">${[['all','전체'],['fish','🐟 물고기'],['crop','🌱 작물']].map(([k,t])=>`<button type="button" class="${TAB===k?'on':''}" data-tab="${k}">${t}</button>`).join('')}</div><div class="c2grid">${TAB!=='crop'?`<div class="c2sec"><span>🐟 물고기</span><span>${fl.length}</span></div><div class="c2gr">${fH}</div>`:''}${TAB!=='fish'?`<div class="c2sec"><span>🌱 작물</span><span>텃밭에서 수확</span></div><div class="c2gr">${cH}</div>`:''}</div>`;}
function fxLine(f,mulTxt){return f.map(e=>`<div class="f"><span>${FX[e.t][0]} ${FX[e.t][1]}</span><b>+${e.v}%</b></div>`).join('');}
function recHTML(){const r=RB[REC];const mob=isMob();const fishes=slotFish();const pv=preview(r,fishes.length?fishes:[{k:'crucian',g:0,cm:30}]);const E=pv?eff(pv):null;const g=pv?pv.g:0;
 if(PH!=='pick'&&RUN){const st=RUN.steps;const g=RUN.food.g|0;return `<div class="c2h3">⏳ 조리 중<span class="r">${esc(r.n)}</span></div><div class="c2steps">${st.map((s,i)=>`<div class="st ${i<RUN.si?'done':i===RUN.si?'now':''}"><span class="nb">${i<RUN.si?'✓':i+1}</span>${s}<span class="pc" data-pc="${i}"></span></div>`).join('')}</div>${`<div class="c2sec"><span>완성되면 받는 효과</span><span>${RUN.bonus?'불 맞춤 ×1.1 ✨':''}</span></div><div class="c2fx">${fxLine(eff(RUN.food).e)}</div><div class="c2mul"><span class="badge" style="--gc:${GC[g]}">${GN[g]} 물고기</span> 효과 ×${GM[g]}${RUN.bonus?' · 불 맞춤 ×1.1':''}</div>`}`;}
 const needH=SL.map(s=>{let img,nm,ok=!!s.v;if(s.t==='f'){const f=s.v&&fishList().find(x=>x.id===s.v);img=f?fishImg(f):tagImg(s.tag);nm=f?((FI(f.k)||{}).n+' '+f.cm+'cm'):tagName(s.tag);}else{img='img/farm/item_'+s.k+'.webp';nm=cropN(s.k)+(s.v?'':` <small>(가방 ${crops()[s.k]|0})</small>`);}return `<div class="n ${ok?'':'miss'}"><img src="${esc(img)}" alt="">${nm}${ok?'<span class="ok">✓</span>':'<span class="no"></span>'}</div>`;}).join('');
 const lvB=`<span class="badge lv-${r.lv}">${r.lv}</span>`;const mode=({pot:'🍲 뚝배기',pan:'🍳 프라이팬',mix:'🥗 나무 볼'})[r.m];
 if(mob)return `<div class="c2rm"><div class="rc-img"><img src="${IMG}d${r.id}.webp" alt=""></div><div class="c2rmi"><div class="nm">${lvB} ${esc(r.n)}</div><div class="fx">${E?E.e.map(e=>`${FX[e.t][0]}+${e.v}%`).join(' '):''} · ⏱${r.min}분 <span class="c2mode">${mode}</span></div></div><button type="button" class="c2chg" data-a="book">바꾸기</button></div>`;
 return `<div class="c2h3">📖 고른 레시피<button type="button" class="r c2lnk" data-a="book">바꾸기 ›</button></div><div class="rc-top"><div class="rc-img"><img src="${IMG}d${r.id}.webp" alt=""></div><div><div>${lvB} <span class="c2mode">${mode}</span></div><div class="rc-nm">${esc(r.n)}</div><div class="rc-t">⏱ ${r.min}분 지속</div></div></div><div class="need">${needH}</div><div class="c2sec"><span>예상 효과</span><span>${ready()?'재료 다 모였어요!':'재료를 채워요'}</span></div><div class="c2fx">${E?fxLine(E.e):''}</div><div class="c2mul"><span class="badge" style="--gc:${GC[g]}">${GN[g]} 물고기</span> 효과 ×${GM[g]} · 불 맞추면 ×1.1</div>`;}
function slotsHTML(){if(PH!=='pick'){return `<div class="c2gauge ${RUN&&RUN.gz?'on':''}"><div class="gl"><span>${RUN?RUN.gl[0]:''}</span><span>${RUN?RUN.gl[1]:''}</span><span>${RUN?RUN.gl[2]:''}</span></div><div class="gb"><i class="zone"></i><i class="ndl"></i></div><div class="gt">${RUN?RUN.gt:''}</div></div>`;}
 return SL.map((s,i)=>{let img='',gc='#d9b88e';if(s.v){if(s.t==='f'){const f=fishList().find(x=>x.id===s.v);if(f){img=fishImg(f);gc=GC[Math.min(6,f.g|0)];}}else img='img/farm/item_'+s.k+'.webp';}return `<div class="c2slot ${s.v?'on':''}" style="--gc:${gc}">${s.v?`<img src="${esc(img)}" alt=""><button type="button" class="x" data-x="${i}" aria-label="빼기">×</button>`:`<span class="plus">${s.t==='f'?'🐟':'🌱'}</span><small>${esc(s.t==='f'?tagName(s.tag):cropN(s.k))}</small>`}<i class="gd"></i></div>`;}).join('');}
function btnHTML(){const r=RB[REC];if(PH==='pick'){const full=foodN()>=foodMax();const lab={pot:'🍲 썰고 끓이기',pan:'🍳 썰고 굽기',mix:'🥗 썰고 버무리기'}[r.m];return `<button type="button" class="c2b sub" data-a="clear">↺ 모두 빼기</button>${ready()?'':'<button type="button" class="c2b sub" data-a="auto">✨ 자동 채우기</button>'}<button type="button" class="c2b" data-a="start" ${!ready()||full||BUSY?'disabled':''}>${full?'가방 음식이 가득 찼어요':lab+' 시작'}</button>`;}
 if(!RUN)return '';if(PH==='chop')return `<button type="button" class="c2b sub" data-a="autochop">⏩ 알아서 썰기</button><button type="button" class="c2b" data-a="act">🔪 탭해서 썰기</button>`;
 if(PH==='cook'){const t={pot:'🔥 불 맞추기',pan:'🍳 지금 뒤집기',mix:'🥢 한 번에 버무리기'}[r.m];return `<button type="button" class="c2b" data-a="act" ${RUN.tried?'disabled':''}>${RUN.tried?(RUN.bonus?'✨ 딱 좋아요! ×1.1':'괜찮아요, 그대로 완성돼요'):t}</button>`;}
 return '';}
function render(){if(!EL)return;EL.classList.toggle('mob',isMob());EL.dataset.ph=PH;EL.querySelector('.c2hd').innerHTML=hdHTML();EL.querySelector('.c2pan').innerHTML=PH==='pick'||!isMob()?panHTML():'';EL.querySelector('.c2rec').innerHTML=recHTML();EL.querySelector('.c2slots').innerHTML=slotsHTML();EL.querySelector('.c2btns').innerHTML=btnHTML();if(PH==='pick')scenePick();renderBook();}
function partial(){if(!EL)return;EL.querySelector('.c2rec').innerHTML=recHTML();EL.querySelector('.c2btns').innerHTML=btnHTML();EL.querySelector('.c2hd').innerHTML=hdHTML();}
// ── 장면 (1000×620 설계 좌표 → 화면에 맞춰 늘림) ──
const SW=1000,SH=620;
/* 그릇 안쪽 바닥 타원(그림 픽셀 기준) → 장면 좌표로 계산 */const VIMG={pot:[640,493,329,210,205,120],pan:[600,520,252,160,165,92],bowl:[560,456,285,185,220,120]};
const vdef=(img,x,y,w)=>{const [iw,ih,cx,cy,rx,ry]=VIMG[img],k=w/iw;return {img,x,y,w,h:ih*k,e:[x+cx*k,y+cy*k,rx*k,ry*k]};};
const VES={pot:vdef('pot',490,140,470),pan:vdef('pan',480,108,480),mix:vdef('bowl',520,180,420)};
const BOARD={x:30,y:300,w:480,h:289},KNIFE={x:420,y:318,w:118};
const P=(x,y,w,h)=>`left:${x/SW*100}%;top:${y/SH*100}%;width:${w/SW*100}%;${h!=null?'height:'+(h/SH*100)+'%;':''}`;
function layout(){if(!EL)return;const mob=isMob();EL.classList.toggle('mob',mob);EL.style.setProperty('--pw',Math.round(Math.max(214,Math.min(290,innerWidth*.2)))+'px');EL.style.setProperty('--stH',Math.round(Math.min(innerWidth*.6,innerHeight*.33))+'px');const st=EL.querySelector('.c2stage'),sc=EL.querySelector('.c2sc');const r=st.getBoundingClientRect();if(!r.width||!r.height)return;let w=r.width,h=w*SH/SW;if(h>r.height){h=r.height;w=h*SW/SH;}sc.style.width=Math.floor(w)+'px';sc.style.height=Math.floor(h)+'px';sc.style.left=Math.round((r.width-Math.floor(w))/2)+'px';sc.style.top=Math.round((r.height-Math.floor(h))/2)+'px';sc.style.fontSize=(w/SW*16)+'px';
 /* v256 휴대폰: 배경의 조리대 앞선(그림 높이 33.6%)이 도마·뚝배기 바닥 쪽에 오도록 배경을 위로 올려요 */const bg=EL.querySelector('.c2bg');if(bg){if(mob){const y0=r.top+(r.height-Math.floor(h))/2+h*.5;const T=Math.max(0,(.336*innerHeight-y0)/(1-.336));bg.style.top=-Math.round(T)+'px';}else bg.style.top='';}}
function boardPos(n,i){const x0=BOARD.x+100,x1=BOARD.x+BOARD.w-120;const cx=n<=1?(x0+x1)/2:x0+(x1-x0)*i/(n-1);return [cx,BOARD.y+BOARD.h*.46];}
function itemsOnBoard(){const fl=fishList();return SL.filter(s=>s.v).map(s=>{if(s.t==='f'){const f=fl.find(x=>x.id===s.v);return f?{t:'f',img:fishImg(f),k:f.k}:null;}return {t:'c',img:'img/farm/item_'+s.k+'.webp',k:s.k};}).filter(Boolean);}
function scenePick(){const sc=EL.querySelector('.c2sc');const r=RB[REC];const V=VES[r.m];const its=itemsOnBoard();
 sc.innerHTML=`<img class="c2prop board" src="${IMG}board.webp" style="${P(BOARD.x,BOARD.y,BOARD.w)}" alt=""><img class="c2prop ves" src="${IMG}${V.img}.webp" style="${P(V.x,V.y,V.w)}" alt="">${r.m==='pot'?`<div class="c2in" style="${inBox(V)}"><i class="broth" style="--bc:${BROTH(r)}"></i></div>`:''}<img class="c2prop knife" src="${IMG}knife.webp" style="${P(KNIFE.x,KNIFE.y,KNIFE.w)}" alt="">${its.map((it,i)=>{const [cx,cy]=boardPos(its.length,i);const w=it.t==='f'?140:96;return `<img class="c2item" src="${esc(it.img)}" style="${P(cx-w/2,cy-w*.42,w)}" alt="">`;}).join('')}${its.length?'':`<div class="c2hint" style="${P(BOARD.x+60,BOARD.y+BOARD.h*.38,BOARD.w-120)}">재료를 올려 주세요</div>`}`;}
const inBox=V=>{const [cx,cy,rx,ry]=V.e;return P(cx-rx,cy-ry,rx*2,ry*2);};
// ── 클릭 ──
function onClick(e){const t=e.target.closest('[data-a],[data-f],[data-c],[data-x],[data-tab],[data-bk],[data-bkt]');if(!t||!EL.contains(t))return;const d=t.dataset;
 if(d.tab){TAB=d.tab;render();return;}if(d.bkt){BKT=d.bkt;renderBook();return;}if(d.bk){const id=+d.bk;BKSEL=id;renderBook();return;}
 if(d.f&&PH==='pick'){putFish(+d.f);return;}if(d.c&&PH==='pick'){putCrop(d.c);return;}if(d.x!=null&&PH==='pick'){SL[+d.x].v=null;render();return;}
 const a=d.a;if(a==='close'){if(BOOK){BOOK=false;renderBook();return;}close();return;}if(a==='book'){if(PH!=='pick'&&PH!=='done')return;BOOK=true;BKSEL=REC;renderBook();return;}if(a==='bkclose'){BOOK=false;renderBook();return;}
 if(a==='bkuse'){const r=RB[BKSEL];if(!r||!known(r))return;REC=r.id;BOOK=false;PH='pick';autoFill(true);render();layout();return;}
 if(a==='clear'){SL.forEach(s=>s.v=null);render();return;}if(a==='auto'){autoFill(false);render();return;}if(a==='start'){start();return;}if(a==='act'||a==='stage'){act();return;}if(a==='autochop'){if(RUN)RUN.auto=true;return;}
 if(a==='again'){EL.querySelector('.c2done').classList.remove('on');RUN=null;PH='pick';autoFill(true);render();layout();return;}if(a==='eat'){close();try{G('openFood')();}catch(e){}return;}if(a==='doneclose'){EL.querySelector('.c2done').classList.remove('on');RUN=null;PH='pick';autoFill(true);render();layout();return;}}
function putFish(id){const f=fishList().find(x=>x.id===id);if(!f)return;const i=SL.findIndex(s=>s.t==='f'&&s.v===id);if(i>=0){SL[i].v=null;render();return;}const j=SL.findIndex(s=>s.t==='f'&&!s.v&&fishOk(s.tag,f.k));if(j<0){const k=SL.findIndex(s=>s.t==='f'&&fishOk(s.tag,f.k));if(k>=0){SL[k].v=id;render();return;}mini(`🐟 이 레시피에는 <b>${esc(RB[REC].f.map(tagName).join(' · '))}</b>이 필요해요`,1600);return;}SL[j].v=id;render();}
function putCrop(k){const i=SL.findIndex(s=>s.t==='c'&&s.k===k&&!s.v);const have=crops()[k]|0,used=SL.filter(s=>s.t==='c'&&s.v===k).length;if(i<0){if(SL.some(s=>s.t==='c'&&s.k===k)){const j=SL.map((s,ix)=>[s,ix]).reverse().find(([s])=>s.t==='c'&&s.v===k);if(j){j[0].v=null;render();}return;}mini(`🌱 이 레시피에는 ${esc(cropN(k))}이(가) 안 들어가요`,1400);return;}if(used>=have){mini(`🌱 ${esc(cropN(k))}이(가) 모자라요`,1400);return;}SL[i].v=k;render();}
// ── 요리 시작: 재료를 빼고 완성 요리를 가방에 넣고 한 번 저장 (중복·모자람 다시 검사) ──
function start(){if(BUSY||PH!=='pick')return false;const r=RB[REC];const S=S_();if(!r||!known(r)){mini('📖 아직 모르는 레시피예요',1400);return false;}
 if(foodN()>=foodMax()){mini('🍢 가방 음식이 가득 찼어요 · 먼저 먹어요',1600);return false;}if(!ready()){mini('🧺 재료를 다 채워 주세요',1400);return false;}
 const ids=SL.filter(s=>s.t==='f').map(s=>s.v);if(new Set(ids).size!==ids.length)return false;const tank=S.tank||[];const fishes=ids.map(id=>tank.find(f=>f.id===id&&!f.lock));if(fishes.some(f=>!f))return false;if(!r.f.every((t,i)=>fishOk(t,fishes[i].k)))return false;
 const need={};r.c.forEach(k=>need[k]=(need[k]|0)+1);const cs=crops();for(const k in need)if((cs[k]|0)<need[k]){mini(`🌱 ${esc(cropN(k))}이(가) 모자라요`,1400);return false;}
 BUSY=true;try{const its=itemsOnBoard();const pv=preview(r,fishes);const food={id:S.nid++,k:fishes[0].k,g:pv.g,cm:fishes[0].cm,vr:null,st:pv.st,sr:Math.round(pv.sr*1000)/1000,q:1,r:r.id,t:Date.now()};
  S.tank=tank.filter(f=>!ids.includes(f.id));for(const k in need)cs[k]=Math.max(0,(cs[k]|0)-need[k]);CKA().ckFood().push(food);S.newFood=(S.newFood||0)+1;const z=C2(true);const first=!z.made[r.id];z.made[r.id]=(z.made[r.id]|0)+1;z.n++;saveG();try{G('updBag')();}catch(e){}hudG();
  LASTF=food;run(r,food,first,its);}finally{BUSY=false;}return true;}
// ── 조리 연출 ──
const STEPS={pot:['🔪 재료 썰기','🍲 뚝배기에 끓이기','🍽 그릇에 담기'],pan:['🔪 재료 손질','🍳 노릇하게 굽기','🍽 접시에 담기'],mix:['🔪 재료 썰기','🥢 볼에 버무리기','🍽 그릇에 담기']};
const GL={pot:['약불','딱 좋아요','센불'],pan:['날것','노릇노릇','탐'],mix:['살살','딱 좋아요','너무 세게']};
function run(r,food,first,its){RUN={r,food,first,its,steps:STEPS[r.m],si:0,chop:0,need:its.length*3,auto:false,lastTap:performance.now(),t0:0,dur:r.m==='mix'?4200:7000,tried:false,bonus:false,gz:false,gl:GL[r.m],gt:'안 눌러도 완성돼요',ndl:0,flip:false};
 PH='chop';render();sceneChop();layout();loop();}
function sceneChop(){const sc=EL.querySelector('.c2sc');const r=RUN.r,V=VES[r.m];const its=RUN.its;
 sc.innerHTML=`<img class="c2prop board" src="${IMG}board.webp" style="${P(BOARD.x,BOARD.y,BOARD.w)}" alt=""><img class="c2prop ves" src="${IMG}${V.img}.webp" style="${P(V.x,V.y,V.w)}" alt=""><div class="c2in" id="c2in" style="${inBox(V)}">${r.m==='pot'?`<i class="broth" style="--bc:${BROTH(r)}"></i>`:r.m==='pan'?'<i class="oil"></i>':''}</div>${its.map((it,i)=>{const [cx,cy]=boardPos(its.length,i);const w=it.t==='f'?140:96;return `<div class="c2cut" data-i="${i}" style="${P(cx-w/2,cy-w*.42,w,w*.84)}">${[0,1,2,3].map(j=>`<i style="--j:${j};background-image:url('${esc(it.t==='f'?IMG+'fil_raw.webp':it.img)}')"></i>`).join('')}<img class="whole" src="${esc(it.img)}" alt=""></div>`;}).join('')}<img class="c2prop knife" id="c2knife" src="${IMG}knife.webp" style="${P(KNIFE.x,KNIFE.y,KNIFE.w)}" alt=""><div class="c2sfx" id="c2sfx"></div><button type="button" class="c2tap" data-a="stage" aria-label="썰기"></button>`;}
function chopOnce(){if(!RUN||PH!=='chop')return;const n=RUN.its.length;const i=Math.min(n-1,Math.floor(RUN.chop/3));RUN.chop++;const k=RUN.chop-i*3;const el=EL.querySelector(`.c2cut[data-i="${i}"]`);if(el){el.dataset.k=Math.min(3,k);el.classList.add('k');}
 const kn=$('c2knife');if(kn&&el){const sc=EL.querySelector('.c2sc').getBoundingClientRect(),er=el.getBoundingClientRect();const x=(er.left+er.width*(.25+.22*(k-1))-sc.left)/sc.width*SW-KNIFE.w*.25,y=(er.top-sc.top)/sc.height*SH-KNIFE.w*.55;kn.style.left=x/SW*100+'%';kn.style.top=y/SH*100+'%';kn.classList.remove('dn');void kn.offsetWidth;kn.classList.add('dn');}
 sfxTxt(['통!','통!','탁!'][k-1]||'통!');chopSnd();if(RUN.chop>=RUN.need)setTimeout(()=>{if(RUN&&PH==='chop')toCook();},380);updSteps();}
function sfxTxt(t){const s=$('c2sfx');if(!s)return;const b=document.createElement('b');b.textContent=t;b.style.left=(18+Math.random()*16)+'%';b.style.top=(40+Math.random()*10)+'%';s.appendChild(b);setTimeout(()=>b.remove(),700);}
// 그릇 안 재료: (u,v) = 타원 기준 좌표 (-1~1) · 반지름 r, 크기 hw/hh(타원 반지름 대비 반폭·반높이) → 모서리까지 타원 안
const PIECES={pot:[[-.42,-.18],[.38,-.22],[-.12,.3],[.3,.26],[.05,-.36],[-.45,.18],[.48,.05],[0,0]],pan:[[-.56,.28],[.56,-.26],[.55,.3],[-.55,-.24]],mix:[[-.3,-.2],[.32,-.16],[-.08,.28],[.28,.26],[0,-.34],[-.4,.1],[.4,.08],[0,.05]]};
const CKH=p=>`<img class="c2pc fil ck" data-p="0c" src="${IMG}fil_ck.webp" style="left:${(p.u-p.hw+1)/2*100}%;top:${(p.v-p.hh+1)/2*100}%;width:${p.hw*100}%;height:${p.hh*100}%;opacity:0" alt="">`;
function vesselHTML(){const r=RUN.r,its=RUN.its,V=VES[r.m];const [cx,cy,rx,ry]=V.e;let h='';const pcs=[];
 if(r.m==='pan'){/* 생선 살은 가운데 · 작물 조각은 가장자리 (모서리까지 타원 안) */const fw=1.06,fh=fw*262/360*rx/ry;pcs.push({u:0,v:.04,hw:fw/2,hh:fh/2,img:IMG+'fil_raw.webp',fil:1});let j=0;its.filter(i=>i.t==='c').forEach(it=>{for(let q=0;q<2&&j<4;q++,j++){const p=PIECES.pan[j];pcs.push({u:p[0]*.82,v:p[1]*.82,hw:.16,hh:.16*rx/ry,img:it.img});}});}
 else{let j=0;its.forEach(it=>{const m=it.t==='f'?2:2;for(let q=0;q<m&&j<8;q++,j++){const p=PIECES[r.m][j];const s=it.t==='f'?(r.m==='mix'?.28:.27):.2;const sc=r.m==='mix'?.85:1;pcs.push({u:p[0]*sc,v:p[1]*sc,hw:s,hh:s*rx/ry*(it.t==='f'?.73:1),img:it.t==='f'?IMG+'fil_raw.webp':it.img,fil:it.t==='f'?1:0,ph:Math.random()*6.28});}});}
 RUN.pcs=pcs;
 h+=pcs.map((p,i)=>`<img class="c2pc ${p.fil?'fil':''}" data-p="${i}" src="${esc(p.img)}" style="left:${(p.u-p.hw+1)/2*100}%;top:${(p.v-p.hh+1)/2*100}%;width:${p.hw*100}%;height:${p.hh*100}%" alt="">`+(r.m==='pan'&&i===0?CKH(pcs[0]):'')).join('');
 if(0)h+=`<img class="c2pc fil ck" data-p="0c" src="${IMG}fil_ck.webp" style="left:${(pcs[0].u-pcs[0].hw+1)/2*100}%;top:${(pcs[0].v-pcs[0].hh+1)/2*100}%;width:${pcs[0].hw*100}%;height:${pcs[0].hh*100}%;opacity:0" alt="">`;
 if(r.m==='pot')for(let i=0;i<12;i++){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*.62;h+=`<i class="bub" style="left:${(Math.cos(a)*d+1)/2*100}%;top:${(Math.sin(a)*d+1)/2*100}%;--d:${(Math.random()*1.2).toFixed(2)}s;--s:${(.6+Math.random()*.8).toFixed(2)}"></i>`;}
 if(r.m==='pan')for(let i=0;i<14;i++){const a=Math.random()*6.28,d=Math.sqrt(Math.random())*.7;h+=`<i class="siz" style="left:${(Math.cos(a)*d+1)/2*100}%;top:${(Math.sin(a)*d+1)/2*100}%;--d:${(Math.random()*.9).toFixed(2)}s"></i>`;}
 return h;}
function toCook(){if(!RUN)return;PH='cook';RUN.si=1;RUN.t0=performance.now();RUN.gz=true;
 EL.querySelectorAll('.c2cut').forEach(e=>e.classList.add('gone'));const kn=$('c2knife');if(kn){kn.classList.remove('dn');kn.style.left=KNIFE.x/SW*100+'%';kn.style.top=KNIFE.y/SH*100+'%';}
 const box=$('c2in');if(box){box.insertAdjacentHTML('beforeend',vesselHTML());box.classList.add('on');}
 const sc=EL.querySelector('.c2sc');sc.insertAdjacentHTML('beforeend',`<div class="c2steam ${RUN.r.m}" style="${inBox(VES[RUN.r.m])}"><i></i><i></i><i></i></div><div class="c2word" style="${(()=>{const [cx,cy,rx,ry]=VES[RUN.r.m].e;return P(cx+rx*.35,cy-ry*2.2,260);})()}">${({pot:'보글보글',pan:'지글지글',mix:'조물조물'})[RUN.r.m]}</div>`);
 try{if(RUN.r.m==='pan')CKA().ckSndStart();else if(RUN.r.m==='pot')bubSnd(true);}catch(e){}
 EL.querySelector('.c2slots').innerHTML=slotsHTML();EL.querySelector('.c2btns').innerHTML=btnHTML();EL.querySelector('.c2rec').innerHTML=recHTML();if(isMob())EL.querySelector('.c2pan').innerHTML='';}
function act(){if(!RUN)return;if(PH==='chop'){RUN.lastTap=performance.now();chopOnce();return;}if(PH!=='cook'||RUN.tried)return;const k=RUN.ndl;const okZ=k>=.38&&k<=.62;RUN.tried=true;
 if(okZ){RUN.bonus=true;const f=CKA().ckFood().find(x=>x.id===RUN.food.id);if(f){f.q=1.1;RUN.food.q=1.1;saveG();}sfxWord('✨ 딱 좋아요! ×1.1');}else sfxWord(k<.38?'조금 일러요 · 그대로 완성돼요':'조금 늦었어요 · 그대로 완성돼요');
 if(RUN.r.m==='pan')flip();EL.querySelector('.c2btns').innerHTML=btnHTML();EL.querySelector('.c2rec').innerHTML=recHTML();const g=EL.querySelector('.c2gauge');if(g)g.classList.add(okZ?'hit':'miss');}
function sfxWord(t){const sc=EL.querySelector('.c2sc');const b=document.createElement('div');b.className='c2pop';b.textContent=t;sc.appendChild(b);setTimeout(()=>b.remove(),1500);}
function flip(){if(!RUN||RUN.flip)return;RUN.flip=true;RUN.flipT=performance.now();try{CKA().ckSndFlip&&CKA().ckSndFlip();}catch(e){}}
// 매 프레임: 썰기 자동 · 조리 진행 · 재료 흔들림(타원 안) · 게이지 바늘
function loop(){cancelAnimationFrame(loop.r);const step=()=>{if(!RUN){return;}const now=performance.now();
 if(PH==='chop'){if((RUN.auto&&now-RUN.lastTap>330)||now-RUN.lastTap>1500){RUN.lastTap=now;chopOnce();}}
 else if(PH==='cook'){const k=Math.min(1,(now-RUN.t0)/RUN.dur);RUN.k=k;const r=RUN.r;
  // 게이지: 냄비·볼은 좌우로 오가요 · 팬은 앞면 익는 정도(0→1)
  if(r.m==='pan'){RUN.ndl=RUN.flip?RUN.ndl:Math.min(1,k/.55);if(!RUN.flip&&k>=.58){RUN.tried=true;flip();EL.querySelector('.c2btns').innerHTML=btnHTML();}}else RUN.ndl=.5+.5*Math.sin((now-RUN.t0)/1000*2.6-1.2);
  const nd=EL.querySelector('.c2gauge .ndl');if(nd)nd.style.left=(RUN.ndl*100)+'%';
  const box=$('c2in');if(box&&RUN.pcs){const T=(now-RUN.t0)/1000;RUN.pcs.forEach((p,i)=>{const el=box.querySelector(`[data-p="${i}"]`);if(!el)return;let du=0,dv=0,rot=0,sy=1;
    if(r.m==='pot'){du=Math.sin(T*1.7+(p.ph||i))*.035;dv=Math.cos(T*2.1+(p.ph||i))*.045;rot=Math.sin(T*1.3+i)*8;}
    else if(r.m==='mix'){const a=T*1.6+(p.ph||i);const rr=Math.hypot(p.u,p.v),a0=Math.atan2(p.v,p.u);du=Math.cos(a0+T*.9)*rr-p.u;dv=Math.sin(a0+T*.9)*rr-p.v;rot=Math.sin(T*3+i)*18;void a;}
    else if(r.m==='pan'){if(p.fil){if(RUN.flip){const q=Math.min(1,(now-RUN.flipT)/520);sy=Math.abs(Math.cos(q*Math.PI));dv=-Math.sin(q*Math.PI)*.08;}du=Math.sin(T*3)*.008;}else{du=Math.sin(T*2.4+i)*.02;dv=Math.cos(T*2+i)*.02;}}
    el.style.transform=`translate(${du*50/p.hw}%,${dv*50/p.hh}%) rotate(${rot.toFixed(1)}deg) scaleY(${sy.toFixed(3)})`;});
   if(r.m==='pan'){const raw=box.querySelector('[data-p="0"]'),ck=box.querySelector('[data-p="0c"]');const c=RUN.flip?Math.min(1,.55+(k-.58)*1.1):Math.min(.55,k*.95);if(ck){ck.style.opacity=c.toFixed(2);ck.style.transform=raw?raw.style.transform:'';}}
   if(r.m==='pot'){box.querySelectorAll('.c2pc.fil').forEach(e=>e.style.filter=`sepia(${(k*.5).toFixed(2)}) brightness(${(1-k*.08).toFixed(2)})`);}}
  const pc=EL.querySelector('[data-pc="1"]');if(pc)pc.textContent=Math.round(k*100)+'%';
  if(k>=1){RUN.si=2;plate();return;}}
 loop.r=requestAnimationFrame(step);};loop.r=requestAnimationFrame(step);}
function updSteps(){const pc=EL&&EL.querySelector('[data-pc="0"]');if(pc&&RUN)pc.textContent=Math.round(RUN.chop/RUN.need*100)+'%';}
function plate(){const r=RUN.r;PH='plate';try{CKA().ckSndStop();}catch(e){}bubSnd(false);const sc=EL.querySelector('.c2sc');const V=VES[r.m];const [cx,cy,rx,ry]=V.e;
 sc.insertAdjacentHTML('beforeend',`<div class="c2plate" style="${P(cx-170,cy-150,340,270)}"><i class="glow"></i><img src="${IMG}d${r.id}.webp" alt=""></div>`);EL.querySelector('.c2rec').innerHTML=recHTML();EL.querySelector('.c2btns').innerHTML='';
 setTimeout(()=>done(),950);}
function done(){if(!RUN)return;PH='done';const r=RUN.r,f=CKA().ckFood().find(x=>x.id===RUN.food.id)||RUN.food;const E=eff(f);const g=Math.min(5,f.g|0);let hx=0;try{hx=W.NK_HX.v('cook')||0;}catch(e){}const min=Math.round(E.min*(1+hx/100));
 const d=EL.querySelector('.c2done');d.innerHTML=`<div class="c2card">${RUN.first?'<div class="rib">📖 레시피북에 새로 등록!</div>':''}<div class="dimg"><i class="rays"></i><img src="${IMG}d${r.id}.webp" alt=""></div><div class="q">✨ 완성 · ${QN[g]} 요리${f.q>1?' · 불 맞춤':''}</div><div class="nm">${QN[g]} ${esc(r.n)}</div><div class="fxs">${E.e.map(e=>`<span class="fxc">${FX[e.t][0]} ${FX[e.t][1]} <b>+${e.v}%</b></span>`).join('')}</div><div class="meta"><span class="badge" style="--gc:${GC[g]}">${GN[g]} ×${GM[g]}</span>${f.q>1?'<span class="badge" style="--gc:#f08a3c">불 맞춤 ×1.1</span>':''}<span>⏱ ${min}분${hx?` <small>(집 +${hx}%)</small>`:''}</span><span>🍢 가방 ${foodN()}/${foodMax()}</span></div><div class="btns"><button type="button" class="c2b sub" data-a="again">한 번 더</button><button type="button" class="c2b" data-a="eat">🍢 가방에서 먹기</button></div></div>`;
 d.classList.add('on');partial();try{G('coin')();}catch(e){}}
function finishSilent(){if(!RUN)return;try{CKA().ckSndStop();}catch(e){}bubSnd(false);mini(`🍢 <b>${esc(RUN.r.n)}</b> 완성! 가방에 넣어 뒀어요`,1800);RUN=null;PH='pick';cancelAnimationFrame(loop.r);if(EL){const d=EL.querySelector('.c2done');d&&d.classList.remove('on');}}
// ── 레시피북 ──
function renderBook(){if(!EL)return;const b=EL.querySelector('.c2book');if(!BOOK){b.classList.remove('on');b.innerHTML='';return;}const z=C2(true);const L=RC.filter(r=>BKT==='all'||r.lv===BKT);const sel=RB[BKSEL]||RB[REC];const kn=known(sel);
 const card=r=>{const k=known(r),m=z.made[r.id]|0,can=k&&haveFor(r);return `<button type="button" class="bk-c ${r.id===sel.id?'sel':''} ${k?'':'lk'}" data-bk="${r.id}"><span class="badge lv-${r.lv}">${r.lv}</span>${m?'<span class="mk">✓</span>':''}<span class="im">${k?`<img src="${IMG}d${r.id}.webp" alt="">`:'<b>?</b>'}</span><span class="nm">${k?esc(r.n):'???'}</span>${can?'<span class="can">만들 수 있어요</span>':''}</button>`;};
 const need=sel.f.map(t=>`<div class="n"><img src="${esc(tagImg(t))}" alt="">${esc(tagName(t))}</div>`).join('')+sel.c.map(k=>`<div class="n"><img src="img/farm/item_${k}.webp" alt="">${esc(cropN(k))}<small>가방 ${crops()[k]|0}</small></div>`).join('');
 b.innerHTML=`<div class="bk"><div class="bkL"><div class="c2h3">📖 나의 레시피 노트<span class="r">${Object.keys(z.made).length}/32 만들어 봄</span><button type="button" class="c2x" data-a="bkclose" aria-label="닫기">×</button></div><div class="c2tabs">${[['all','전체'],['입문','입문'],['중급','중급'],['비밀','비밀']].map(([k,t])=>`<button type="button" class="${BKT===k?'on':''}" data-bkt="${k}">${t}</button>`).join('')}</div><div class="bkg">${L.map(card).join('')}</div></div>
 <div class="bkR"><div class="rc-top"><div class="rc-img">${kn?`<img src="${IMG}d${sel.id}.webp" alt="">`:'<b>?</b>'}</div><div><span class="badge lv-${sel.lv}">${sel.lv}</span><div class="rc-nm">${kn?esc(sel.n):'???'}</div><div class="rc-t">${kn?`${sel.fx.map(([t,v])=>FX[t][0]+'+'+v+'%').join(' ')} · ⏱${sel.min}분`:'🔒 '+esc(lockTxt(sel))}</div></div></div>${kn?`<div class="need">${need}</div><div class="c2mul">물고기 등급 효과: 일반 ×1 · 고급 ×1.2 · 희귀 ×1.5 · 전설 ×1.9 · 신화 ×2.4 · 초월 ×3</div><button type="button" class="c2b" data-a="bkuse">✨ 이 레시피로 재료 채우기</button>`:`<p class="c2e">단서: ${esc(lockTxt(sel))}</p>`}</div></div>`;b.classList.add('on');}
// ── 소리 (짧게) ──
let AC=null;const ac=()=>{try{if(G('S')&&G('S').vol===0)return null;AC=AC||new (W.AudioContext||W.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC;}catch(e){return null;}};
function chopSnd(){const a=ac();if(!a)return;try{const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(70,t+.09);g.gain.setValueAtTime(.32,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.13);}catch(e){}}
let BUB=null;function bubSnd(on){try{if(!on){if(BUB){clearInterval(BUB);BUB=null;}return;}const a=ac();if(!a)return;clearInterval(BUB);BUB=setInterval(()=>{if(!OPEN||PH!=='cook'){clearInterval(BUB);BUB=null;return;}const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sine';const f=300+Math.random()*500;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.9,t+.06);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.08);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.09);},140);}catch(e){}}
// ═════════════ 3D 작업대 (내 텃밭 왼쪽 앞) ═════════════
const T=W.THREE;const BL=[-4.4,-5.4];// 집터 안 자리 (집 앞마당과 텃밭 사이 왼쪽)
const MY={g:null,lot:0,own:-1,hit:null};
function benchMesh(own){const g=new T.Group();g.name='ck2Bench';const wood=new T.MeshStandardMaterial({color:0xb07a48,roughness:.85}),woodD=new T.MeshStandardMaterial({color:0x7a5030,roughness:.9});
 if(!own){const post=new T.Mesh(new T.BoxGeometry(.12,1.1,.12),woodD);post.position.y=.55;g.add(post);const cv=document.createElement('canvas');cv.width=256;cv.height=128;const c=cv.getContext('2d');c.fillStyle='#e9cfa4';c.fillRect(0,0,256,128);c.strokeStyle='#8a5a32';c.lineWidth=10;c.strokeRect(5,5,246,118);c.fillStyle='#5a3a20';c.font='bold 44px sans-serif';c.textAlign='center';c.fillText('🍳 요리',128,58);c.font='bold 30px sans-serif';c.fillText('작업대 자리',128,100);const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;const sg=new T.Mesh(new T.BoxGeometry(.95,.48,.05),[woodD,woodD,woodD,woodD,new T.MeshStandardMaterial({map:tx,roughness:.9}),woodD]);sg.position.set(0,1.1,0);g.add(sg);return g;}
 const top=new T.Mesh(new T.BoxGeometry(1.9,.1,.85),wood);top.position.y=.9;g.add(top);[[-.85,-.35],[.85,-.35],[-.85,.35],[.85,.35]].forEach(([x,z])=>{const l=new T.Mesh(new T.BoxGeometry(.09,.88,.09),woodD);l.position.set(x,.44,z);g.add(l);});
 const shelf=new T.Mesh(new T.BoxGeometry(1.75,.05,.7),woodD);shelf.position.y=.32;g.add(shelf);
 const board=new T.Mesh(new T.BoxGeometry(.62,.04,.4),new T.MeshStandardMaterial({color:0xd9b27a,roughness:.8}));board.position.set(-.45,.97,.05);g.add(board);
 const knife=new T.Mesh(new T.BoxGeometry(.32,.012,.05),new T.MeshStandardMaterial({color:0xdfe3ea,metalness:.7,roughness:.3}));knife.position.set(-.38,1.0,.12);knife.rotation.y=.4;g.add(knife);
 const stove=new T.Mesh(new T.CylinderGeometry(.24,.27,.22,20),new T.MeshStandardMaterial({color:0xc8643a,roughness:.9}));stove.position.set(.5,1.06,0);g.add(stove);
 const glow=new T.Mesh(new T.CircleGeometry(.17,16),new T.MeshBasicMaterial({color:0xff7a2a,toneMapped:false}));glow.rotation.x=-Math.PI/2;glow.position.set(.5,1.175,0);g.add(glow);
 const prof=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI/2;prof.push(new T.Vector2(.08+Math.sin(a)*.2,-Math.cos(a)*.16));}prof.push(new T.Vector2(.29,0));const pot=new T.Mesh(new T.LatheGeometry(prof,24),new T.MeshStandardMaterial({color:0x4a3328,roughness:.7,side:T.DoubleSide}));pot.position.set(.5,1.36,0);g.add(pot);
 const soup=new T.Mesh(new T.CircleGeometry(.26,24),new T.MeshStandardMaterial({color:0xe0874a,roughness:.4}));soup.rotation.x=-Math.PI/2;soup.position.set(.5,1.33,0);g.add(soup);
 [[-.15,.2],[.15,-.15],[.05,.05]].forEach(([x,z],i)=>{const c=new T.Mesh(new T.SphereGeometry(.05,8,6),new T.MeshStandardMaterial({color:[0x6fbf4a,0xd8402e,0xf2c14e][i],roughness:.6}));c.position.set(-.45+x,1.02,.05+z);g.add(c);});
 const jar=new T.Mesh(new T.CylinderGeometry(.08,.08,.2,12),new T.MeshStandardMaterial({color:0xf2e6cc,roughness:.6}));jar.position.set(.05,1.05,-.25);g.add(jar);
 g.userData.steam=[];return g;}
function syncBench(){const fu=FU();if(!fu||!fu.ready||!fu.ready())return;const lot=fu.lot();const own=owned()?1:0;if(MY.g&&(MY.lot!==lot||MY.own!==own)){G('scene').remove(MY.g);MY.g=null;}if(!lot||MY.g)return;const s=fu.slot(lot);if(!s)return;
 const g=benchMesh(own);const [x,z]=fu.lw(s,BL[0],BL[1]);g.position.set(x,0,z);g.rotation.y=s.ry;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const hit=new T.Mesh(new T.BoxGeometry(2.2,1.8,1.2),new T.MeshBasicMaterial({visible:false}));hit.position.y=.9;hit.name='ck2Hit';g.add(hit);MY.hit=hit;G('scene').add(g);MY.g=g;MY.lot=lot;MY.own=own;}
function benchPos(){if(!MY.g)return null;return MY.g.position;}
const API={
 open,close,get open_(){return OPEN;},RC,RB,eff,name,qual,known,haveFor,clueOk,start,act,
 block(x,z){if(!MY.g||!MY.own)return false;const p=MY.g.position,c=Math.cos(MY.g.rotation.y),sn=Math.sin(MY.g.rotation.y),dx=x-p.x,dz=z-p.z;const lx=dx*c-dz*sn,lz=dx*sn+dz*c;return Math.abs(lx)<1.1&&Math.abs(lz)<.6;},
 tap(RCs){if(MY.hit&&RCs.intersectObject(MY.hit,false).length){const me=G('me');if(me&&me.o.position.distanceTo(MY.g.position)>9){mini('🍳 작업대 가까이 가서 눌러 주세요',1400);return true;}open();return true;}return false;},
 act(p){const b=benchPos();if(!b)return null;if(Math.hypot(p.x-b.x,p.z-b.z)>3.4)return null;if(owned())return `🍳 요리 작업대 <i>${Object.keys(C2().made).length}/32</i>`;if(lv()<LV_MIN)return null;return `🍳 요리 작업대 놓기 <i><span class="hfC">🪙</span>${num(BENCH_COST)}</i>`;},
 askBuy:()=>askBuy(),buy:()=>buy(),MY,
 // 확인용: 지금 그릇 안 재료가 타원 밖으로 나갔는지 (모서리 4개의 타원 값 최대, 1 이하면 안)
 meas(){const box=$('c2in');if(!box||!RUN||!RUN.pcs)return null;const b=box.getBoundingClientRect();const cx=b.left+b.width/2,cy=b.top+b.height/2,rx=b.width/2,ry=b.height/2;let mx=0,n=0;box.querySelectorAll('.c2pc').forEach(e=>{if(getComputedStyle(e).opacity==='0')return;const r=e.getBoundingClientRect();if(!r.width)return;n++;[[r.left,r.top],[r.right,r.top],[r.left,r.bottom],[r.right,r.bottom]].forEach(([x,y])=>{const v=Math.pow((x-cx)/rx,2)+Math.pow((y-cy)/ry,2);if(v>mx)mx=v;});});return {max:Math.round(Math.sqrt(mx)*1000)/1000,n,clip:getComputedStyle(box).clipPath,ph:PH,m:RUN.r.m};},
 get PH(){return PH;},get RUN(){return RUN;},set REC(v){REC=v;},get REC(){return REC;},SL:()=>SL,render:()=>{render();layout();},layout};
W.NK_COOK2=API;
function askBuy(){if(owned()){open();return;}const S=S_();if(lv()<LV_MIN){mini(`🍳 요리 작업대는 Lv.${LV_MIN}부터 놓을 수 있어요`,1600);return;}const fu=FU();if(!fu||!fu.lot()){mini('🌱 먼저 텃밭 땅을 사요 · 작업대는 내 텃밭 옆에 놓여요',1800);return;}
 const cb=G('confirmBox');const msg=`<h3>🍳 요리 작업대 놓기</h3><p>내 텃밭 옆에 <b>도마 · 뚝배기 · 프라이팬</b>이 있는 작업대를 놓을까요?<br><b>🪙 ${num(BENCH_COST)}</b> 골드 · 한 번만 사면 계속 써요<br><small class="muted">텃밭 작물 + 어항 물고기로 요리해 음식 가방에 넣어요</small></p>`;cb?cb(msg,()=>buy()):buy();}
function buy(){const S=S_();if(owned())return true;if(lv()<LV_MIN)return false;const fu=FU();if(!fu||!fu.lot())return false;if((S.coins|0)<BENCH_COST){mini(`🪙 골드가 모자라요 (${num(BENCH_COST)} 필요)`,1600);return false;}
 S.coins-=BENCH_COST;const z=C2(true);z.b=1;z.bt=Date.now();saveG();try{G('cloud')();}catch(e){}hudG();syncBench();mini('🍳 요리 작업대를 놓았어요! 작업대를 눌러 요리해요',2000);try{G('coin')();}catch(e){}return true;}
// ── 부팅 (하우징 섬에서만 작업대를 그려요 · 요리 화면 자체는 어디서든 열 수 있게 API로 둬요) ──
function boot(){syncBench();setInterval(()=>{try{syncBench();if(MY.g&&MY.own){const T0=performance.now()/1000;const gl=MY.g.children.find(o=>o.geometry&&o.geometry.type==='CircleGeometry'&&o.material.color&&o.material.color.getHex()===0xff7a2a);if(gl)gl.material.color.setHSL(.06,1,.5+.08*Math.sin(T0*5));}}catch(e){if(!boot._e){boot._e=1;console.warn('[cook2]',e);}}},700);}
const HB=!!W.__nkHOUSEBOOT;
const iv=setInterval(()=>{try{if(!HB){clearInterval(iv);return;}if(!W.__nkHouseReady||!FU()||!FU().ready||!FU().ready())return;clearInterval(iv);boot();}catch(e){clearInterval(iv);console.warn('[cook2] boot',e);}},300);
})();
