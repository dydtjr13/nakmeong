// ─────────────────────────────────────────────────────────────
// v255 🏠 하우징 「집 단계」 — A 통나무집 5단계 · 꾸미기 칸 · 단계 효과 · 우체통 하루 선물
//  · 확정 사양: BALANCE_HOUSING_FARM.md (t175u~t177u) — 해금 Lv.35 · 단계 Lv 35/45/55/70/85
//    비용 300만/400만/550만/750만/1,000만 골드 × HOUSE_COST_MUL · 꾸미기 칸 5/9/14/19/23 (바닥/벽/마당)
//  · 효과 표는 game-v2.js 의 NK_HX (골드 주머니 +0.5/1/1.5/2/3% 등, 5단계 총합 = 문서 값, 1단계부터 작게)
//  · 집터 = 내 텃밭 땅을 산 집터 (개인 인스턴스: 내 화면에서는 늘 내 집터에 내 집)
//  · 섬 멀티(lake-21): 다른 사람 집은 외형 단계만(pose ex hh) 가볍게 — 내 집터와 겹치면 숨겨요
//  · 진주로는 단계·칸·효과를 팔지 않아요 (이 파일에는 진주 결제가 없어요)
//  · 저장: S.house = {v:1, st:0~5, deco:{f1:'rug',…,y1:'bench'}, own:{rug:1}, md:마지막 우체통 날짜, hist:[…]}
// ─────────────────────────────────────────────────────────────
(function(){'use strict';
const W=window;const $=id=>document.getElementById(id);
const G=k=>{const h=W.__nkHF;if(!h)return undefined;try{return h[k];}catch(e){return undefined;}};
const FU=()=>W.NK_FARM_UI,FD=()=>W.NK_FARM_DATA;
const HB=!!W.__nkHOUSEBOOT;
const num=n=>(+n||0).toLocaleString('ko-KR');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const coinI='<span class="hsC">🪙</span>';
const LV_MIN=35;
const mul=()=>{let v=+W.HOUSE_COST_MUL;if(!(v>0&&v<100)||v===1){const v2=+W.NK_HOUSE_COST_MUL;if(v2>0&&v2<100)v=v2;}return v>0&&v<100?v:1;};// HOUSE_COST_MUL (기본 1 · 이벤트 때 운영에서 바꿔요)
W.HOUSE_COST_MUL=W.HOUSE_COST_MUL||1;
const STG=[null,
 {lv:35,cost:3000000,n:'통나무 오두막',d:'통나무 벽 · 판자 지붕 · 그루터기'},
 {lv:45,cost:4000000,n:'데크 통나무집',d:'앞 데크 · 빨간 지붕 · 덧문과 꽃 상자'},
 {lv:55,cost:5500000,n:'굴뚝 통나무집',d:'돌 굴뚝 · 현관 지붕 · 장작 헛간'},
 {lv:70,cost:7500000,n:'다락 통나무집',d:'다락 지붕창 · 흰 울타리 · 돌길 · 채소 상자'},
 {lv:85,cost:10000000,n:'호숫가 통나무 저택',d:'전구 줄 · 랜턴 · 물고기 풍향계 · 정원'}];
const SLOTN=[0,5,9,14,19,23];
const SCL=[1,.98,1,1.02,1.05,1.08];// 단계마다 집이 조금씩 커져요 (5단계 = 1단계의 1.1배)
const costOf=i=>Math.round(STG[i].cost*mul()/1000)*1000;
// 꾸미기 소품 26종 (BALANCE 문서 house.jpg ③ 확정 값, 골드) — 한 번 사면 계속 보유 · 판매/환불 없음
const PRICE={plant:10000,rug:15000,chair:20000,crate:20000,lanternF:25000,plantTall:30000,table:40000,bookshelf:50000,bed:60000,rodRack:60000,stove:80000,fishTank:120000,
 shelf:15000,painting:20000,net:25000,bunting:30000,trophy:150000,
 barrel:10000,smallTree:15000,birdbath:20000,bench:25000,flowerBed:30000,dryRack:35000,lampPost:40000};
const ZN={floor:'바닥',wall:'벽',yard:'마당'};
// v260 마당 소품에서 뺀 것 (산 사람은 산 값 그대로 골드로 돌려줘요) · 실내는 시안 배치 고정 (NK_HOUSE.ROOM_FIXED)
const RETIRED={mailbox:10000,sign:10000};
const FIXED=()=>(W.NK_HOUSE&&W.NK_HOUSE.ROOM_FIXED)||{};
const YFIXED=()=>(W.NK_HOUSE&&W.NK_HOUSE.YARD_FIXED)||{};
const ROOMSEQ=()=>W.NK_HOUSE.ROOM_SLOTS;
// v261 꾸미기 = 가격 단계: 싼 장식부터 단계를 나누고, 앞 단계를 모두 사면 다음 단계가 열려요. 사면 알아서 제자리(ROOM_FIXED·YARD_FIXED)에 놓여요
//  · 집 단계는 놓을 수 있는 개수만 정해요 (실내 4/7/10/13/15 · 마당 1/2/4/6/8 = 꾸미기 칸 5/9/14/19/23)
const TIERS={room:[['rug','shelf','painting'],['chair','net','lanternF'],['plantTall','bunting','table'],['bookshelf','bed','rodRack'],['stove','fishTank','trophy']],
 yard:[['barrel','smallTree'],['birdbath','bench'],['flowerBed','dryRack'],['lampPost']]};
const zoneOf=k=>TIERS.room.some(t=>t.includes(k))?'room':TIERS.yard.some(t=>t.includes(k))?'yard':null;
const ownd=(h,k)=>!!h&&(h.own[k]|0)>0;
function capOf(zone,stage){const N=W.NK_HOUSE;if(!stage)return 0;let n=0;TIERS[zone].forEach(t=>n+=t.length);return Math.min(n,N.openSlots(zone==='yard'?N.YARD_SLOTS:N.ROOM_SLOTS,stage).length);}// 마당 5단계 = 8칸이지만 장식은 7종이라 7
function zoneCount(h,zone){let n=0;TIERS[zone].forEach(t=>t.forEach(k=>{if(ownd(h,k))n++;}));return n;}
// 열린 단계 수 (0부터): 0단계는 늘 열려 있고, 앞 단계를 모두 가지면 다음 단계가 열려요
function tierOpen(h,zone){const L=TIERS[zone];let i=0;while(i<L.length-1&&L[i].every(k=>ownd(h,k)))i++;return i;}
function tierOf(zone,k){return TIERS[zone].findIndex(t=>t.includes(k));}
function canBuy(h,k){const z=zoneOf(k);if(!h||!h.st)return {ok:false,why:'집을 먼저 지어요'};if(!z||!PRICE[k])return {ok:false,why:'살 수 없는 장식이에요'};if(ownd(h,k))return {ok:false,own:1,why:'이미 놓여 있어요'};
 const ti=tierOf(z,k);if(ti>tierOpen(h,z))return {ok:false,lk:1,why:`${ti}단계 장식을 모두 사면 열려요`};
 const cap=capOf(z,h.st);if(zoneCount(h,z)>=cap)return {ok:false,cap:1,why:h.st<5?`집 ${h.st+1}단계가 되면 ${z==='yard'?'마당':'집 안'}에 ${capOf(z,h.st+1)}개까지 놓을 수 있어요`:'더 놓을 자리가 없어요'};
 if((S_().coins||0)<PRICE[k])return {ok:false,poor:1,why:'골드가 모자라요'};return {ok:true,z,ti};}
// 효과 줄 (값은 NK_HX)
const FX=[
 {k:'pouch',i:'💰',n:'골드 주머니 확률',f:v=>`+${v}%`,d:'물고기를 낚을 때 따로 한 번 더 굴려요'},
 {k:'tank',i:'🐟',n:'어항 칸',f:v=>`+${v}칸`},
 {k:'food',i:'🍢',n:'음식 가방 칸',f:v=>`+${v}칸`},
 {k:'xp',i:'⭐',n:'낚시 경험치',f:v=>`+${v}%`},
 {k:'box',i:'🎁',n:'행운 상자 확률',f:v=>`+${v}%`,d:'원래 확률의 몇 % 만큼 더'},
 {k:'cook',i:'🔥',n:'그릴 음식 효과 시간',f:v=>`+${v}%`},
 {k:'grow',i:'🌱',n:'텃밭 성장 시간',f:v=>`−${v}%`},
 {k:'mail',i:'📬',n:'우체통 하루 선물',f:v=>['','행운 상자 1','행운 상자 1','행운 상자 1','고급↑ 상자 1','희귀↑ 상자 1'][v]||'–'},
 {k:'slot',i:'🪑',n:'꾸미기 칸',f:v=>`${v}칸`}];
const MAILBOX=[null,null,null,null,'lv1','lv2'];// 1~3단계: 낚시 상자와 같은 행운 상자 · 4단계: 고급 이상 · 5단계: 희귀 이상
function fxVal(k,st){if(!st)return 0;if(k==='mail')return st;if(k==='slot')return capOf('room',st)+capOf('yard',st);try{const t=W.NK_HX.table()[k];return t?t[st]||0:0;}catch(e){return 0;}}

// ── 상태 ──
const S_=()=>G('S');
const lv=()=>{try{return +G('myLv')()||1;}catch(e){return 1;}};
function H(make){const S=S_();if(!S)return null;let h=S.house;if(!h||typeof h!=='object'){if(!make)return null;h=S.house={v:1,st:0,deco:{},own:{},md:0,hist:[]};}
 h.st=Math.max(0,Math.min(5,h.st|0));if(!h.deco||typeof h.deco!=='object')h.deco={};if(!h.own||typeof h.own!=='object')h.own={};if(!Array.isArray(h.hist))h.hist=[];
 const N=W.NK_HOUSE;if(N&&N.ROOM_FIXED){if(!h.m260)mig260(h,S);if(N.YARD_FIXED&&!h.m261)mig261(h,S);roomSync(h);}if(N){for(const s in h.deco){const it=h.deco[s];if(!N.ITEMS[it]||!PRICE[it])delete h.deco[s];}for(const k in h.own){if(!PRICE[k]&&!RETIRED[k])delete h.own[k];else h.own[k]=Math.max(0,Math.min(30,h.own[k]|0));}}
 return h;}
// v260 옮기기: 실내는 칸마다 정해진 가구라 예전 자유 배치는 비우고, 가진 가구는 제자리에 자동으로 놓아요.
//  · 고정 배치에 없는 실내 소품(화분·나무 상자)과 같은 가구 2개째부터, 마당 우체통·문패 팻말은 산 값 그대로 골드로 돌려줘요 (한 번만: h.m260)
function mig260(h,S){const FX_=FIXED(),need=new Set(Object.values(FX_));let back=0,n=0;const N=W.NK_HOUSE;
 N.ROOM_SLOTS.forEach(sl=>{delete h.deco[sl.id];});
 for(const k in h.own){const c=Math.max(0,h.own[k]|0);if(!c)continue;const it=N.ITEMS[k];
  if(RETIRED[k]){back+=RETIRED[k]*c;n+=c;delete h.own[k];continue;}
  if(it&&it.slot!=='yard'&&PRICE[k]){if(!need.has(k)){back+=PRICE[k]*c;n+=c;delete h.own[k];}else if(c>1){back+=PRICE[k]*(c-1);n+=c-1;h.own[k]=1;}}}
 for(const sid in h.deco)if(RETIRED[h.deco[sid]])delete h.deco[sid];
 if(back>0&&S){S.coins=(S.coins||0)+back;h.rf260={g:back,n,t:Date.now()};}h.m260=1;MIGD=1;}
// v261 옮기기: 마당도 소품마다 제자리라, 같은 마당 소품 2개째부터는 산 값 그대로 골드로 돌려줘요 (가진 소품은 모두 유지 · 한 번만: h.m261)
function mig261(h,S){let back=0,n=0;TIERS.yard.forEach(t=>t.forEach(k=>{const c=h.own[k]|0;if(c>1){back+=PRICE[k]*(c-1);n+=c-1;h.own[k]=1;}}));
 W.NK_HOUSE.YARD_SLOTS.forEach(sl=>{delete h.deco[sl.id];});if(back>0&&S){S.coins=(S.coins||0)+back;h.rf261={g:back,n,t:Date.now()};}h.m261=1;MIGD=1;}
let MIGD=0;
// 가진 장식은 늘 제자리에 (실내 ROOM_FIXED · 마당 YARD_FIXED)
function roomSync(h){const FX_=FIXED(),YF=YFIXED();W.NK_HOUSE.ROOM_SLOTS.forEach(sl=>{const k=FX_[sl.id];if(k&&(h.own[k]|0)>0)h.deco[sl.id]=k;else delete h.deco[sl.id];});
 if(W.NK_HOUSE.YARD_FIXED)W.NK_HOUSE.YARD_SLOTS.forEach(sl=>{const k=YF[sl.id];if(k&&(h.own[k]|0)>0)h.deco[sl.id]=k;else delete h.deco[sl.id];});}
const roomNo=id=>ROOMSEQ().findIndex(x=>x.id===id)+1;
const st=()=>{const h=H();return h?h.st:0;};
const myLot=()=>{try{return FU()?FU().lot():0;}catch(e){return 0;}};
const saveG=()=>{try{G('save')();}catch(e){}};const hudG=()=>{try{G('hud')();}catch(e){}};
const cloudG=()=>{try{const f=G('cloud');if(f)f();}catch(e){}};
const toastG=(h,ms)=>{try{G('toast')(h,ms||2200);}catch(e){}};const mini=(h,ms)=>{try{G('mini')(h,ms||2000);}catch(e){toastG(h,ms);}};
const nowS=()=>{try{return FD().now();}catch(e){return Date.now();}};
const kday=()=>Math.floor((nowS()+9*3600e3)/864e5);// 한국 시각 날짜 (서버 시각 기준)
function slotsOf(stage){const N=W.NK_HOUSE;if(!N||!stage)return [];return N.openSlots(N.ROOM_SLOTS,stage).concat(N.openSlots(N.YARD_SLOTS,stage));}
function allSlots(){const N=W.NK_HOUSE;return N.ROOM_SLOTS.concat(N.YARD_SLOTS);}
function slotOpenAt(id){for(let s=1;s<=5;s++)if(slotsOf(s).some(x=>x.id===id))return s;return 6;}
const slotName=s=>{const t=s.t;return ZN[t]+' '+String(s.id).slice(1);};
const placed=(k,except)=>{const h=H();if(!h)return 0;let n=0;for(const s in h.deco)if(h.deco[s]===k&&s!==except)n++;return n;};
function yardOf(h){const o={};if(!h||!h.st)return o;for(const sl of W.NK_HOUSE.YARD_SLOTS)if(h.deco[sl.id])o[sl.id]=h.deco[sl.id];return o;}// v261 가진 마당 소품은 모두 제자리에

// ═════════════ 3D: 내 집 · 다른 사람 집 ═════════════
const T=W.THREE;
const HZ=-1.4;// 집터 안 집 자리 (island-v2 LOT.houseZ)
const MY={g:null,key:'',lot:0,hit:null,rise:0};
const PH=new Map();// 사람 id → {lot,st,g,hit,nick}
let HITG=null,HITM=null;
function hitBox(stage){if(!HITG){HITG=new T.BoxGeometry(1,1,1);HITM=new T.MeshBasicMaterial({visible:false});}const m=new T.Mesh(HITG,HITM);const w=stage>=4?7.6:stage>=2?5.0:4.4,d=stage>=4?6.2:stage>=2?4.8:3.6,h=stage>=3?5.6:4.6;m.scale.set(w,h,d);m.position.set(0,h/2,stage>=4?.9:stage>=2?.6:0);m.name='hsHit';return m;}
function dropG(g,own){if(!g)return;const sc=G('scene');if(sc)sc.remove(g);g.traverse(o=>{if(o.name==='hsSign'&&o.userData.sgn){try{o.userData.sgn[0].dispose();o.userData.sgn[1].dispose();}catch(e){}}if(o.isPoints&&o.geometry)o.geometry.dispose();if(own&&o.isMesh&&o.name==='house'&&o.geometry)o.geometry.dispose();});}
function placeAt(g,lot){const s=FU().slot(lot);if(!s)return false;const [x,z]=FU().lw(s,0,HZ);g.position.set(x,0,z);g.rotation.y=s.ry;return true;}
function padSet(lot,on){try{const P=FU().pads();if(P&&lot)P.set(lot,on);}catch(e){}}
// v259 🪧 집 이름 팻말 — 집터 대문 왼쪽(우편함 반대편, 집터 좌표 -1.9, 6.45)에 집주인 닉네임. 내 집·다른 사람 집 모두
function signTex(nick){const c=document.createElement('canvas');c.width=320;c.height=112;const x=c.getContext('2d');x.fillStyle='#7a4e2a';x.fillRect(0,0,320,112);x.fillStyle='#c48f58';x.fillRect(8,8,304,96);x.strokeStyle='#5a3618';x.lineWidth=4;x.strokeRect(10,10,300,92);
 const t=String(nick||'낚시꾼').slice(0,10);x.fillStyle='#2e1a0a';x.textAlign='center';x.textBaseline='middle';let fs=46;x.font=`900 ${fs}px sans-serif`;while(fs>18&&x.measureText(t).width>270){fs-=2;x.font=`900 ${fs}px sans-serif`;}x.fillText(t,160,46);x.font='800 26px sans-serif';x.fillStyle='#3a2210';x.fillText('의 집',160,86);
 const tx=new T.CanvasTexture(c);tx.anisotropy=4;return tx;}
let SGG=null;
function mkSign(g,nick,stage){const k=SCL[stage]||1;if(!SGG){SGG={post:new T.CylinderGeometry(.05,.06,1.25,6),board:new T.PlaneGeometry(.96,.34),back:new T.BoxGeometry(1.02,.4,.05),pm:new T.MeshStandardMaterial({color:0x6b4423,roughness:.9,flatShading:true})};SGG.post.translate(0,.625,0);}
 const o=new T.Group();o.name='hsSign';o.userData.nick=nick;const tx=signTex(nick);const fm=new T.MeshStandardMaterial({map:tx,roughness:.85});o.userData.sgn=[tx,fm];
 const post=new T.Mesh(SGG.post,SGG.pm);post.position.x=-.55;const post2=new T.Mesh(SGG.post,SGG.pm);post2.position.x=.55;const bk=new T.Mesh(SGG.back,SGG.pm);bk.position.set(0,1.12,0);const f1=new T.Mesh(SGG.board,fm);f1.position.set(0,1.12,.027);const f2=new T.Mesh(SGG.board,fm);f2.position.set(0,1.12,-.027);f2.rotation.y=Math.PI;
 [post,post2,bk,f1,f2].forEach(m=>{m.name='hsSignM';o.add(m);});o.position.set(-1.9/k,0,(6.45-HZ)/k);o.scale.setScalar(1/k);g.add(o);return o;}
function signSync(g,nick,stage){if(!g)return;let o=g.getObjectByName('hsSign');if(o&&o.userData.nick===nick)return;if(o){g.remove(o);try{o.userData.sgn[0].dispose();o.userData.sgn[1].dispose();}catch(e){}}mkSign(g,nick,stage);}
const myNick=()=>{const S=G('S');return String((S&&S.nick)||'나').slice(0,10);};
function syncMine(force){const fu=FU();if(!fu||!fu.ready||!fu.ready())return;const h=H(),lot=myLot();const s=h?h.st:0;
 const yard=yardOf(h);const key=s&&lot?lot+':'+s+':'+JSON.stringify(yard):'';if(!force&&key===MY.key)return;
 if(MY.g){dropG(MY.g,MY.own);MY.g=null;MY.hit=null;}if(MY.lot&&MY.lot!==lot)padSet(MY.lot,true);
 MY.key=key;MY.lot=lot;if(!key)return;
 const hasYard=Object.keys(yard).length>0;const B=W.NK_HOUSE.build(T,{style:'A',stage:s,yard:hasYard?yard:null,all:1});MY.own=hasYard;
 const g=B.group;g.name='myHouse';g.scale.setScalar(SCL[s]);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});MY.hit=hitBox(s);g.add(MY.hit);
 if(!placeAt(g,lot))return;try{mkSign(g,myNick(),s);}catch(e){}G('scene').add(g);MY.g=g;padSet(lot,false);}
function peerTick(){const RT=W.NK_RT;const ps=RT&&RT.status&&RT.status()==='on'&&RT.peers?RT.peers():[];const mine=myLot();const used=new Set();if(mine)used.add(mine);const want=new Map();
 [...ps].filter(p=>p&&p.id&&p.ex&&p.ex.hh&&p.ex.hfl).sort((a,b)=>String(a.id)<String(b.id)?-1:1).forEach(p=>{const lot=Math.round(+p.ex.hfl),s=Math.round(+p.ex.hh);if(!(lot>=1&&lot<=50)||!(s>=1&&s<=5)||used.has(lot))return;if(want.size>=16)return;used.add(lot);want.set(p.id,{lot,st:s,nick:String(p.nick||'낚시꾼').slice(0,10)});});
 for(const [id,r] of PH){const w=want.get(id);if(!w||w.lot!==r.lot||w.st!==r.st){dropG(r.g,false);if(r.lot!==mine)padSet(r.lot,true);PH.delete(id);}}
 for(const [id,w] of want){if(PH.has(id)){const r=PH.get(id);r.nick=w.nick;try{signSync(r.g,w.nick,r.st);}catch(e){}continue;}const B=W.NK_HOUSE.build(T,{style:'A',stage:w.st});const g=B.group;g.name='peerHouse';g.scale.setScalar(SCL[w.st]);const hit=hitBox(w.st);g.add(hit);if(!placeAt(g,w.lot))continue;try{mkSign(g,w.nick,w.st);}catch(e){}G('scene').add(g);padSet(w.lot,false);PH.set(id,{lot:w.lot,st:w.st,g,hit,nick:w.nick});}}
// 집 몸통·데크는 못 지나가요 (집 로컬 좌표 사각형)
function inHouse(g,stage,x,z){const dx=x-g.position.x,dz=z-g.position.z,c=Math.cos(g.rotation.y),sn=Math.sin(g.rotation.y),k=SCL[stage]||1;const lx=(dx*c-dz*sn)/k,lz=(dx*sn+dz*c)/k;
 if(Math.abs(lx)<2.25&&lz>-1.85&&lz<1.75)return true;if(stage>=2&&Math.abs(lx)<2.45&&lz>=1.75&&lz<3.25)return true;if(stage>=3&&lx<-2.0&&lx>-3.6&&Math.abs(lz)<1.45)return true;return false;}
// ── 다른 스크립트가 부르는 곳 ──
let OPEN=false;
const API={
 block(x,z){/* v261: 창이 열려 있을 때 멈추는 건 섬 걷기(house-farm)에서 해요 — 예전엔 여기서 모든 자리를 막아 '갇힘'→자유 이동이 됐어요 */if(MY.g&&inHouse(MY.g,st(),x,z))return true;for(const r of PH.values())if(r.g&&inHouse(r.g,r.st,x,z))return true;return false;},
 tap(RC){if(MY.hit&&RC.intersectObject(MY.hit,false).length){open('house');return true;}for(const r of PH.values()){if(r.hit&&RC.intersectObject(r.hit,false).length){mini(`🏠 <b>${esc(r.nick)}</b>님의 집 · ${r.st}단계 ${STG[r.st].n}`,1800);return true;}}return false;},
 act(p){const lot=myLot();if(!lot)return null;const s=FU().slot(lot);if(!s)return null;const [x,z]=FU().lw(s,0,HZ+2.5);if(Math.hypot(p.x-x,p.z-z)>8.5)return null;const n=st();
  if(n)return `🏠 내 집 <i>${n}단계</i>`;if(lv()>=LV_MIN)return `🏠 집 짓기 <i>${coinI}${num(costOf(1))}</i>`;return null;},
 front(p){if(!MY.g)return false;const dx=p.x-MY.g.position.x,dz=p.z-MY.g.position.z,c=Math.cos(MY.g.rotation.y),sn=Math.sin(MY.g.rotation.y);return dx*sn+dz*c>1.2;},
 open:t=>open(t||'house'),close:()=>close(),get open_(){return OPEN;},
 upgrade:()=>askUp(),place:(id,k,yes)=>place(id,k,yes),buy:(k,yes)=>buyDeco(k,yes),TIERS,tierOpen:z=>tierOpen(H(),z),capOf,canBuy:k=>canBuy(H(),k),clear:id=>clearSlot(id),mail:()=>mail(),
 STG,PRICE,costOf,fxVal,FX,H:()=>H(),MY,PH,sync:f=>syncMine(f),peerTick:()=>peerTick(),snap:(k)=>PV.dataURL(k),PV:()=>PV};
W.NK_HSTAGE=API;

// ═════════════ 미리보기 (작은 렌더러 1개를 계속 써요) ═════════════
const PV={r:null,sc:null,cam:null,root:null,cache:{},view:null,yaw:0,
 init(){if(this.r)return true;try{const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.outputEncoding=T.sRGBEncoding;r.setPixelRatio(Math.min(2,W.devicePixelRatio||1));r.setClearColor(0,0);this.r=r;r.domElement.className='hsPvC';
  const sc=new T.Scene();sc.add(new T.HemisphereLight(0xeaf4ff,0x8a7a60,.95));const d=new T.DirectionalLight(0xfff0dc,1.45);d.position.set(5,9,7);sc.add(d);const d2=new T.DirectionalLight(0xdfeaff,.35);d2.position.set(-6,4,-3);sc.add(d2);this.sc=sc;this.cam=new T.PerspectiveCamera(30,1.5,.1,200);return true;}catch(e){console.warn('[house] pv',e);return false;}},
 ground:null,
 set(obj,withGround){this._k=null;if(this.root){this.sc.remove(this.root);this.root.traverse(o=>{if(o.userData&&o.userData.pvOwn&&o.geometry)o.geometry.dispose();});}this.root=new T.Group();this.root.add(obj);
  if(withGround){if(!this.ground){const g=new T.Group();const m=new T.Mesh(new T.CylinderGeometry(7.4,7.6,.3,40),new T.MeshStandardMaterial({color:0x8fcf62,roughness:.95}));m.position.y=-.15;g.add(m);const m2=new T.Mesh(new T.CylinderGeometry(7.62,7.3,.9,40),new T.MeshStandardMaterial({color:0x9a6b45,roughness:1}));m2.position.y=-.75;g.add(m2);this.ground=g;}this.root.add(this.ground);}
  this.sc.add(this.root);},
 frame(box,az,el,fill,yOff){const cam=this.cam;const c=box.getCenter(new T.Vector3());const sz=box.getSize(new T.Vector3());c.y+=(yOff||0)*sz.y;const R=sz.length()*.5*(fill||1);
  const fov=cam.fov*Math.PI/180;const hf=Math.min(fov,2*Math.atan(Math.tan(fov/2)*cam.aspect));const dd=R/Math.sin(hf/2);cam.position.set(c.x+Math.sin(az)*Math.cos(el)*dd,c.y+Math.sin(el)*dd,c.z+Math.cos(az)*Math.cos(el)*dd);cam.near=Math.max(.05,dd-R*3);cam.far=dd+R*4;cam.lookAt(c);cam.updateProjectionMatrix();},
 render(w,h){const r=this.r;if(r.domElement.width!==Math.round(w*r.getPixelRatio())||r.domElement.height!==Math.round(h*r.getPixelRatio()))r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
  // 미리보기는 늘 낮 (밤이면 바깥 화면 창문 불빛이 같은 재질을 써서 그대로 두고 돌려 놔요)
  let A=null,ei=0,gm=null,op=0;try{A=W.NK_HOUSE.atlas(T).mat;ei=A.emissiveIntensity;A.emissiveIntensity=0;gm=W.NK_HOUSE._glowMat(T);op=gm.uniforms.op.value;gm.uniforms.op.value=0;}catch(e){}
  try{r.render(this.sc,this.cam);}finally{try{if(A)A.emissiveIntensity=ei;if(gm)gm.uniforms.op.value=op;}catch(e){}}},
 houseObj(stage,yard){const B=W.NK_HOUSE.build(T,{style:'A',stage,yard:yard&&Object.keys(yard).length?yard:null,all:1});if(yard&&Object.keys(yard).length)B.group.traverse(o=>{if(o.isMesh&&o.name==='house')o.userData.pvOwn=1;});B.group.traverse(o=>{if(o.isPoints)o.userData.pvOwn=1;});B.group.scale.setScalar(SCL[stage]||1);return B;},
 // 썸네일 (dataURL 캐시)
 dataURL(key){if(this.cache[key])return this.cache[key];if(!this.init())return '';const [kind,a]=key.split(':');let w=200,h=150;
  try{if(kind==='st'){if(!this._b5){const B5=this.houseObj(5);this._b5=new T.Box3().setFromObject(B5.group);B5.group.traverse(o=>{if(o.isPoints&&o.geometry)o.geometry.dispose();});}const B=this.houseObj(+a);this.set(B.group,true);this.cam.aspect=w/h;this.frame(this._b5,.62,.34,.7,-.04);}
   else if(kind==='it'){w=h=128;const it=W.NK_HOUSE.ITEMS[a];const b=W.NK_HOUSE.Builder(T);it.fn(b);const res=b.done();const m=new T.Mesh(res.geo,W.NK_HOUSE.atlas(T).mat);m.userData.pvOwn=1;this.set(m,false);const bx=new T.Box3().setFromObject(m);this.cam.aspect=1;this.frame(bx,.62,it.slot==='wall'?.12:.42,.78);}
   this.render(w,h);const u=this.r.domElement.toDataURL('image/png');this.cache[key]=u;return u;}catch(e){console.warn('[house] snap',key,e);return '';}},
 // 큰 미리보기: 창 안에 렌더러 캔버스를 그대로 붙여요 (끌어서 돌리기)
 live(host,view){if(!this.init())return;this.view=view;const cv=this.r.domElement;if(cv.parentNode!==host){host.insertBefore(cv,host.firstChild);}this.draw();},
 draw(){const v=this.view;if(!v||!this.r)return;const host=this.r.domElement.parentNode;if(!host)return;const w=Math.max(10,host.clientWidth),h=Math.max(10,host.clientHeight);const h0=H();
  if(v.kind==='house'){const s=v.st||1;const k='house'+s+(v.labels||v.ext?'L':'')+JSON.stringify(v.yard||{});if(this._k!==k){const B=this.houseObj(s,v.yard);this.set(B.group,true);this._bx=new T.Box3().setFromObject(B.group);if(v.labels||v.ext)this._bx.union(new T.Box3(new T.Vector3(-5.2,0,-4.4),new T.Vector3(5.2,1.4,5.8)));/* 앞마당 칸 번호가 빈 칸이어도 다 보이게 */this._k=k;}this.cam.aspect=w/h;this.frame(this._bx,.55+this.yaw,.3,v.fill||(v.yard&&Object.keys(v.yard).length?.8:1.02),-.06);/* 마당 소품이 없으면 집만 있어서 꽉 차 보여요 → 조금 멀리 */}
  else if(v.kind==='room'){const k='room'+v.st+JSON.stringify(v.deco||{});if(this._k!==k){const R=W.NK_HOUSE.buildRoom(T,{style:'A',stage:v.st,deco:v.deco||{},mode:'merge',all:1});R.group.traverse(o=>{if(o.isMesh||o.isPoints)o.userData.pvOwn=1;});this.set(R.group,false);this._bx=new T.Box3().setFromObject(R.group);this._k=k;}this.cam.aspect=w/h;this.frame(this._bx,.62+this.yaw*.6,.6,.8,-.1);}
  this.render(w,h);this.labels(v,w,h);},
 labels(v,w,h){const host=this.r.domElement.parentNode;let L=host.querySelector('.hsLbl');if(!L){L=document.createElement('div');L.className='hsLbl';host.appendChild(L);}
  if(!v.labels){L.innerHTML='';return;}const N=W.NK_HOUSE;const list=(v.kind==='room'?N.ROOM_SLOTS:N.YARD_SLOTS).filter(s=>!v.zone||s.t===v.zone);const open=new Set(N.openSlots(list,v.st).map(s=>s.id));const vv=new T.Vector3();let html='';
  const yo=v.kind==='room'?null:new T.Matrix4();/* v256: 아래 안내 글씨(끌어서 돌려 보기)와 번호가 겹치면 번호를 글씨 위로 */const PTS=[];let hr=null;try{const hn=host.querySelector('.hsHint'),hb=host.getBoundingClientRect(),q=hn&&hn.getBoundingClientRect();if(q&&q.width)hr={l:q.left-hb.left-16,r:q.right-hb.left+16,t:q.top-hb.top-16};}catch(e){}
  list.forEach(s=>{if(!open.has(s.id))return;vv.set(s.p[0],s.p[1]+(s.t==='wall'?0:.15),s.p[2]);if(v.kind==='house')vv.multiplyScalar(SCL[v.st]||1);vv.project(this.cam);let x=(vv.x+1)/2*w,y=(1-vv.y)/2*h;if(vv.z>1||x<4||x>w-4||y<4||y>h-4)return;if(hr&&x>hr.l&&x<hr.r&&y>hr.t)y=hr.t;
   PTS.push({s,x,y});});
  /* v256: 번호끼리 겹치면 살짝 벌려요 (지름 24px + 여유) */for(let k=0;k<8;k++){let mv=false;for(let i=0;i<PTS.length;i++)for(let j=i+1;j<PTS.length;j++){const A=PTS[i],B=PTS[j];let dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy);if(d>=27)continue;if(d<.01){dx=1;dy=0;d=1;}const push=(27-d)/2+.5;A.x-=dx/d*push;A.y-=dy/d*push;B.x+=dx/d*push;B.y+=dy/d*push;mv=true;}PTS.forEach(P=>{P.x=Math.max(14,Math.min(w-14,P.x));P.y=Math.max(14,Math.min(h-14,P.y));if(hr&&P.x>hr.l&&P.x<hr.r&&P.y>hr.t)P.y=hr.t;});if(!mv)break;}
  PTS.forEach(({s,x,y})=>{const it=(v.deco||{})[s.id];html+=`<b class="${it?'f':''}${v.sel===s.id?' on':''}" data-slot="${s.id}" style="left:${Math.round(x)}px;top:${Math.round(y)}px">${v.seq?roomNo(s.id):String(s.id).slice(1)}</b>`;});if(L._h!==html)L.innerHTML=L._h=html;}};
// 끌어서 돌리기
let drag=null;
function pvDown(e){if(!e.target.closest('.hsPv')||e.target.closest('[data-slot]'))return;drag={x:e.clientX,y0:PV.yaw,id:e.pointerId,moved:0};}
function pvMove(e){if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>3)drag.moved=1;PV.yaw=Math.max(-1.1,Math.min(1.1,drag.y0-dx*.006));if(!pvMove._r){pvMove._r=requestAnimationFrame(()=>{pvMove._r=0;PV.draw();});}}
function pvUp(e){if(drag&&e.pointerId===drag.id)drag=null;}

// ═════════════ 집 창 ═════════════
let win=null,TAB='house',ZONE='room',SEL=null;
function open(tab){if(!HB&&!W.__nkHouseReady){return;}const h=H();TAB=tab||'house';if(!win){win=document.createElement('div');win.id='hsWin';win.innerHTML='<div class="hsCard" role="dialog" aria-label="내 집"></div>';document.body.appendChild(win);
  win.addEventListener('click',onClick);win.addEventListener('pointerdown',pvDown);addEventListener('pointermove',pvMove,{passive:true});addEventListener('pointerup',pvUp);addEventListener('pointercancel',pvUp);
  win.addEventListener('pointerdown',e=>{if(e.target===win)close();});addEventListener('resize',()=>{if(OPEN)requestAnimationFrame(()=>PV.draw());});addEventListener('keydown',e=>{if(OPEN&&e.key==='Escape'){if(SEL){SEL=null;render();}else close();}});}
 try{FU().closePanels();FU().zoom(false);}catch(e){}
 OPEN=true;document.body.classList.add('hsOpen');win.classList.add('on');PV.yaw=0;SEL=null;render();}
function close(){OPEN=false;SEL=null;if(win)win.classList.remove('on');document.body.classList.remove('hsOpen');}
function effRows(cur,nx){return FX.map(f=>{const a=fxVal(f.k,cur),b=nx?fxVal(f.k,nx):null;const av=cur?f.f(a):'–',bv=b!=null?f.f(b):'';const up=nx&&b!==a;
  return `<tr class="${up?'up':''}"><th><span class="i">${f.i}</span>${f.n}</th><td class="a">${av}</td>${nx?`<td class="b">${up?`<em>→</em> ${bv}`:'<small>그대로</small>'}</td>`:''}</tr>`;}).join('');}
function render(){if(!win)return;const card=win.querySelector('.hsCard');const h=H(),s=h?h.st:0,lot=myLot(),L=lv();const nx=s<5?s+1:0;
 const tabs=`<div class="hsTabs"><button type="button" data-a="tab" data-t="house" class="${TAB==='house'?'on':''}">🏠 집</button><button type="button" data-a="tab" data-t="deco" class="${TAB==='deco'?'on':''}"${s?'':' disabled'}>🪑 꾸미기${s?` <i>${countPlaced()}/${capOf('room',s)+capOf('yard',s)}</i>`:''}</button></div>`;
 const hd=`<div class="hsHd"><b>🏠 ${s?esc(STG[s].n):'내 집'}</b><span class="sub">${lot?`${lot}번 집터`:'집터 없음'}${s?` · ${s}단계`:''}</span><button type="button" class="x" data-a="close" aria-label="닫기">✕</button></div>`;
 let body='';
 if(TAB==='house'){
  const strip=`<div class="hsStrip">${[1,2,3,4,5].map(i=>{const lk=L<STG[i].lv;return `<button type="button" class="hsSt${i===s?' cur':''}${i<s?' done':''}${i===nx?' nx':''}${lk&&i>s?' lk':''}" data-a="peek" data-s="${i}"><img src="${PV.dataURL('st:'+i)}" alt=""><b>${i}단계</b><small>${i<=s?(i===s?'지금':'완료'):lk?`🔒 Lv.${STG[i].lv}`:`Lv.${STG[i].lv}`}</small></button>`;}).join('')}</div>`;
  let act='';
  if(!lot)act=`<div class="hsNote">🌱 집터가 아직 없어요. 섬의 빈 집터(점선)에서 <b>농사 땅</b>을 사면 그 자리가 내 집터로 예약돼요. 집도 그 자리에 지어요.</div>`;
  else if(!nx)act=`<div class="hsNote ok">✨ 5단계까지 모두 지었어요! 꾸미기 장식 ${capOf('room',5)+capOf('yard',5)}개를 모아 보세요.</div>`;
  else{const c=costOf(nx),okL=L>=STG[nx].lv,okC=(S_().coins||0)>=c;act=`<div class="hsUp"><div class="t"><b>${s?`⬆ ${nx}단계 · ${esc(STG[nx].n)}`:'🔨 1단계 · 통나무 오두막 짓기'}</b><small>${esc(STG[nx].d)}</small></div><button type="button" class="go" data-a="up"${okL&&okC?'':' disabled'}>${s?'업그레이드':'집 짓기'} · ${coinI}${num(c)}</button>${!okL?`<small class="why">🔒 Lv.${STG[nx].lv}부터 (지금 Lv.${L})</small>`:!okC?`<small class="why">🪙 ${num(c-(S_().coins||0))} 골드가 더 필요해요</small>`:''}</div>`;}
  const md=h&&s?(h.md===kday()):true;const mailB=s?`<button type="button" class="hsMail${md?' done':''}" data-a="mail"${md?' disabled':''}>📬 ${md?'오늘 우체통 선물을 받았어요':'오늘의 우체통 선물 받기'} <small>${FX[7].f(s)}</small></button>`:'';
  body=`<div class="hsBody house"><div class="hsPv" data-v="house"><span class="hsBadge">${s?`${s}단계 · ${esc(STG[s].n)}`:'짓기 전 · 1단계 모습'}</span><small class="hsHint">↔ 끌어서 돌려 보기</small></div>
   <div class="hsSide">${strip}${act}<div class="hsFx"><div class="cap"><b>집 효과</b><small>${nx?`지금 → ${nx}단계`:'5단계 (최대)'}</small></div><table>${effRows(s,nx)}</table><small class="ft">효과는 낚시하는 모든 맵에서 적용돼요 · 진주로는 단계·효과를 살 수 없어요</small></div>${mailB}</div></div>`;}
 else{
  const N=W.NK_HOUSE;if(ZONE!=='yard')ZONE='room';const zn={room:'🛋 집 안',yard:'🌳 앞마당'};
  const zt=`<div class="hsZone">${['room','yard'].map(z=>`<button type="button" data-a="zone" data-z="${z}" class="${ZONE===z?'on':''}">${zn[z]} <i>${zoneCount(h,z)}/${capOf(z,s)}</i></button>`).join('')}</div>`;
  /* v261 가격 단계: 싼 장식부터 단계별로 · 앞 단계를 모두 사면 다음 단계가 열려요 · 사면 알아서 제자리에 */
  const z=ZONE,TL=TIERS[z],to=tierOpen(h,z),cap=capOf(z,s),cnt=zoneCount(h,z),full=cnt>=cap,coins=S_().coins||0;
  const capTxt=full?(s<5?`<b>${zn[z].slice(2)} ${cnt}/${cap}개</b> · 집 ${s+1}단계가 되면 ${capOf(z,s+1)}개까지 놓을 수 있어요`:`<b>${zn[z].slice(2)} ${cnt}/${cap}개</b> · 모두 놓았어요`):`지금 <b>${zn[z].slice(2)} ${cnt}/${cap}개</b>${s<5?` · 집 ${s+1}단계가 되면 ${capOf(z,s+1)}개까지`:''}`;
  const tiers=TL.map((t,i)=>{const lk=i>to,done=t.every(k=>ownd(h,k)),ps=t.map(k=>PRICE[k]),lo=Math.min(...ps),hi=Math.max(...ps);
   const its=t.map(k=>{const it=N.ITEMS[k],own=ownd(h,k);let ft;
    if(own)ft=`<small class="ok">✓ 놓았어요</small>`;else if(lk)ft=`<small class="lk">🔒 ${coinI}${num(PRICE[k])}</small>`;else if(full)ft=`<small class="lk">${coinI}${num(PRICE[k])}</small>`;
    else ft=`<button type="button" class="buy${coins<PRICE[k]?' poor':''}" data-a="buy" data-k="${k}">${coinI}${num(PRICE[k])}</button>`;
    return `<div class="hsIt2${own?' own':''}${lk?' lk':''}" data-k="${k}"><img src="${PV.dataURL('it:'+k)}" alt=""${own||!lk?'':' class="g"'}><b>${esc(it.n)}</b>${ft}</div>`;}).join('');
   return `<div class="hsTier${lk?' lk':''}${done?' done':''}"><div class="th"><b>${i+1}단계</b><small>${coinI}${num(lo)}${hi>lo?`~${num(hi)}`:''}</small><em>${done?'✓ 모두 샀어요':lk?`🔒 ${i}단계를 모두 사면 열려요`:`${t.filter(k=>ownd(h,k)).length}/${t.length}`}</em></div><div class="gr">${its}</div></div>`;}).join('');
  const open=capOf('room',s)+capOf('yard',s),used=zoneCount(h,'room')+zoneCount(h,'yard');
  body=`<div class="hsBody deco"><div class="hsPv" data-v="deco"><span class="hsBadge">${zn[z].slice(2)} · ${cnt}/${cap}</span><small class="hsHint">↔ 끌어서 돌려 보기</small></div>
   <div class="hsSide">${zt}<div class="hsNote">싼 장식부터 단계별로 열려요. <b>앞 단계를 모두 사면</b> 다음 단계가 열리고, 사면 <b>알아서 제자리</b>에 놓여요.<br>${capTxt}</div>${tiers}</div></div>`;}
 const sk=(()=>{const q=card.querySelector('.hsSide');return q?[TAB+ZONE,q.scrollTop]:null;})();card.innerHTML=hd+tabs+body;/* v261 다시 그려도 보던 자리 그대로 (예전엔 맨 위로 튀어서 아래 사기 버튼이 안 보였어요) */if(sk&&sk[0]===TAB+ZONE){const q=card.querySelector('.hsSide');if(q)q.scrollTop=sk[1];}
 const pv=card.querySelector('.hsPv');if(pv){const v=TAB==='house'?{kind:'house',st:PEEK||s||1,yard:(PEEK&&PEEK!==s)?{}:yardOf(h)}:ZONE==='yard'?{kind:'house',st:s,yard:yardOf(h),fill:.74,ext:1}:{kind:'room',st:s,deco:h.deco};requestAnimationFrame(()=>PV.live(pv,v));}}
let PEEK=0;
function countPlaced(){const h=H();if(!h||!h.st)return 0;return zoneCount(h,'room')+zoneCount(h,'yard');}
function onClick(e){const sl=e.target.closest('.hsLbl [data-slot]');if(sl){SEL=sl.dataset.slot;render();return;}const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
 if(a==='close')close();else if(a==='tab'){TAB=b.dataset.t;SEL=null;PEEK=0;PV.yaw=0;render();}
 else if(a==='zone'){ZONE=b.dataset.z;SEL=null;PV.yaw=0;render();}
 else if(a==='slot'){SEL=SEL===b.dataset.slot?null:b.dataset.slot;render();}
 else if(a==='unsel'){SEL=null;render();}
 else if(a==='clr'){clearSlot(SEL);}
 else if(a==='put'){place(SEL,b.dataset.k);}
 else if(a==='buy'){buyDeco(b.dataset.k);}
 else if(a==='peek'){const i=+b.dataset.s;PEEK=PEEK===i?0:i;render();}
 else if(a==='up')askUp();else if(a==='mail')mail();}
// ── 짓기·업그레이드 (서버 저장 · 비용 차감 · 레벨 제한 · 두 번 눌러도 한 번만) ──
let BUSY=false;
function canUp(){const h=H(true);const s=h.st,nx=s+1;if(nx>5)return {ok:false,why:'이미 5단계예요'};if(!myLot())return {ok:false,why:'집터(농사 땅)가 먼저 있어야 해요'};if(lv()<STG[nx].lv)return {ok:false,why:`Lv.${STG[nx].lv}부터 지을 수 있어요`};const c=costOf(nx);if((S_().coins||0)<c)return {ok:false,why:'골드가 모자라요'};return {ok:true,nx,c,from:s};}
function askUp(){if(BUSY)return;const q=canUp();if(!q.ok){mini('🏠 '+q.why,1800);return;}BUSY=true;const cb=G('confirmBox');const msg=`<h3>${q.from?`⬆ ${q.nx}단계로 업그레이드`:'🔨 집 짓기'}</h3><p><b>${esc(STG[q.nx].n)}</b><br><small>${esc(STG[q.nx].d)}</small></p><p>${coinI} <b>${num(q.c)}</b> 골드를 쓸까요?</p><p><small>꾸미기 칸 ${fxVal('slot',q.from)}→<b>${fxVal('slot',q.nx)}</b> · 골드 주머니 +${fxVal('pouch',q.from)}%→<b>+${fxVal('pouch',q.nx)}%</b></small></p>`;
 const done=()=>{BUSY=false;};const ok=()=>{try{doUp(q);}finally{done();}};if(cb){Promise.resolve(cb(msg,ok,done)).then(done,done);}else ok();}
function doUp(q){const h=H(true),S=S_();if(h.st!==q.from)return false;// 이미 처리됨 (두 번 확인 눌림·다른 창)
 const c=costOf(q.nx);if(lv()<STG[q.nx].lv||(S.coins||0)<c||!myLot())return false;
 S.coins-=c;h.st=q.nx;h.hist.push({st:q.nx,t:Date.now(),c});if(h.hist.length>10)h.hist=h.hist.slice(-10);S.savedAt=Date.now();
 try{G('save')(1);}catch(e){saveG();}cloudG();hudG();try{G('coin')();}catch(e){}
 syncMine(true);MY.rise=performance.now();PEEK=0;if(OPEN)render();
 setTimeout(()=>toastG(`🏠 <b>${q.nx}단계 ${esc(STG[q.nx].n)}</b>${q.from?' 로 업그레이드했어요!':' 을 지었어요!'}<br><small>꾸미기 칸 ${fxVal('slot',q.nx)}칸 · 골드 주머니 +${fxVal('pouch',q.nx)}% · 어항 +${fxVal('tank',q.nx)}칸</small>`,3200),250);
 try{burst();}catch(e){}return true;}
// ── 꾸미기 ──
// v261 사기: 고를 자리 없이, 사면 알아서 제자리에 놓여요 (place는 예전 호출과 맞추려고 남겨 둬요)
function place(id,k,yes){return buyDeco(k,yes);}
let DBUSY=false;
function buyDeco(k,yes){const h=H(),N=W.NK_HOUSE;const q=canBuy(h,k);if(!q.ok){if(q.own)return true;mini((q.poor?'🪙 ':q.lk?'🔒 ':'🪑 ')+q.why,1800);return false;}if(DBUSY)return null;
 const p=PRICE[k],it=N.ITEMS[k];
 const buy=()=>{const h2=H(),S=S_();const q2=canBuy(h2,k);if(!q2.ok)return !!q2.own;S.coins-=p;h2.own[k]=1;roomSync(h2);S.savedAt=Date.now();try{G('save')(1);}catch(e){saveG();}cloudG();hudG();try{G('coin')();}catch(e){}syncMine(true);
  const nt=tierOpen(h2,q2.z);const opened=nt>q2.ti&&TIERS[q2.z][q2.ti].every(x=>ownd(h2,x));if(OPEN)render();
  mini(`🪑 <b>${esc(it.n)}</b>을(를) 제자리에 놓았어요${opened?`<br><small>✨ ${nt+1}단계 장식이 열렸어요</small>`:''}`,opened?2400:1600);return true;};
 if(yes)return buy();const cb=G('confirmBox');const msg=`<h3>🪑 장식 사기</h3><p><b>${esc(it.n)}</b> 을(를) ${coinI} <b>${num(p)}</b> 골드에 살까요?</p><p><small>${q.z==='yard'?'앞마당':'집 안'} 제자리에 알아서 놓여요 · 한 번 사면 계속 놓여 있어요 (판매·환불 없음)</small></p>`;
 if(cb){DBUSY=true;const done=()=>{DBUSY=false;};Promise.resolve(cb(msg,()=>{try{buy();}finally{done();}},done)).then(done,done);}else buy();return null;}
function clearSlot(id){return false;}// v261 장식은 제자리 고정이라 비우기가 없어요
// ── 우체통 하루 선물 ──
function mail(){const h=H();if(!h||!h.st)return false;const d=kday();if(h.md===d){mini('📬 오늘 선물은 이미 받았어요 · 내일 또 와요',1600);return false;}
 h.md=d;const t=MAILBOX[h.st]||Date.now();try{G('boxAdd')(t);}catch(e){const S=S_();S.boxes.push(t);S.newBox=(S.newBox||0)+1;}saveG();hudG();
 toastG(`📬 우체통 선물 · <b>${h.st>=5?'희귀 이상 ':h.st>=4?'고급 이상 ':''}행운 상자</b> 1개!<br><small>가방 › 상자에서 열어요</small>`,2600);if(OPEN)render();return true;}
// ── 짓기 연출: 먼지 ──
function burst(){if(!MY.g)return;const sc=G('scene');const n=60,g=new T.BufferGeometry(),p=new Float32Array(n*3),v=[];for(let i=0;i<n;i++){const a=Math.random()*6.283,r=1.5+Math.random()*2.5;p.set([Math.cos(a)*r,.2+Math.random()*.6,Math.sin(a)*r],i*3);v.push([Math.cos(a)*1.6,1.2+Math.random()*1.6,Math.sin(a)*1.6]);}
 g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.PointsMaterial({color:0xfff2c8,size:.35,transparent:true,opacity:.95,depthWrite:false});const pts=new T.Points(g,m);pts.position.copy(MY.g.position);sc.add(pts);const t0=performance.now();
 const step=()=>{const k=(performance.now()-t0)/1000;if(k>1.4){sc.remove(pts);g.dispose();m.dispose();return;}for(let i=0;i<n;i++){p[i*3]+=v[i][0]*.016;p[i*3+1]+=(v[i][1]-k*3)*.016;p[i*3+2]+=v[i][2]*.016;}g.attributes.position.needsUpdate=true;m.opacity=.95*(1-k/1.4);requestAnimationFrame(step);};requestAnimationFrame(step);}
function frame(){if(!MY.g)return;if(!(MY.nt>0)||performance.now()-MY.nt>1000){MY.nt=performance.now();try{signSync(MY.g,myNick(),st());}catch(e){}}if(MY.rise){const k=Math.min(1,(performance.now()-MY.rise)/700);const u=k-1;const e=1+2.4*u*u*u+1.4*u*u;const b0=SCL[st()]||1;MY.g.scale.setScalar(b0*(.82+.18*e));if(k>=1){MY.rise=0;MY.g.scale.setScalar(b0);}}}
// ── 섬 버튼: 🏠 내 집 ──
function hudBtn(){let b=$('hsBtn');const st0=G('started'),am=G('anyModal');const ac=$('hfAct');const dup=!!(ac&&ac.dataset.a==='house'&&ac.getClientRects().length&&getComputedStyle(ac).visibility!=='hidden'&&+getComputedStyle(ac).opacity>0);/* 집 앞에서는 가운데 '내 집' 버튼이 있으니 겹치지 않게 숨겨요 */const show=HB&&st0&&!dup&&!(am&&am())&&!OPEN&&!(FU()&&FU().panelOpen&&FU().panelOpen());
 if(!b){b=document.createElement('button');b.id='hsBtn';b.type='button';b.onclick=()=>open('house');document.body.appendChild(b);}
 const s=st();const t=s?`🏠 내 집 <i>${s}단계</i>`:'🏠 내 집';if(b._t!==t)b.innerHTML=b._t=t;b.style.display=show?'':'none';}
// ── pose ex: 다른 사람에게 내 집 단계 (hh) ──
function wrapEx(){try{const s=st();if(!s||!myLot())return;const cur=W.NK_POSE_EX;if(cur&&cur._hh)return;const f=()=>{const o=(cur&&cur())||{};try{const q=st();if(q&&myLot())o.hh=q;}catch(e){}return Object.keys(o).length?o:null;};f._hh=1;/* v280: 다른 모듈 표시(_hin 등)도 이어받아 서로 계속 다시 감싸지 않게 */if(cur)for(const k of Object.keys(cur))if(k[0]==='_'&&f[k]==null)f[k]=cur[k];W.NK_POSE_EX=f;}catch(e){}}
// v259 카메라가 집 몸통 안에 들어가거나, 집이 카메라와 내 캐릭터 사이를 가리면 그 집을 반투명하게 — 집 뒤·옆을 걸을 때 지붕·벽이 화면을 덮던 문제
const HFD={t:0,fm:new Map(),v1:null,v2:null,ray:null,bx:null};
function fdMat(m){let f=HFD.fm.get(m.uuid);if(!f){f=m.clone();f.transparent=true;f.opacity=.3;f.depthWrite=true;HFD.fm.set(m.uuid,f);}return f;}
function fdSet(g,on){const k=on?1:0;if((g.userData.fd||0)===k)return;g.userData.fd=k;g.traverse(o=>{if(!o.isMesh||o.name==='hsHit'||o.name==='hsSignM'||!o.material||Array.isArray(o.material))return;if(on){if(!o.userData.m0)o.userData.m0=o.material;o.material=fdMat(o.userData.m0);}else if(o.userData.m0){o.material=o.userData.m0;}});}
function fdHit(g,stage,cp,pp){if(!HFD.v1){HFD.v1=new T.Vector3();HFD.v2=new T.Vector3();HFD.ray=new T.Ray();HFD.bx=new T.Box3();}
 const c=g.worldToLocal(HFD.v1.copy(cp)),t=g.worldToLocal(HFD.v2.copy(pp));const B=HFD.bx;B.min.set(stage>=3?-3.7:-2.5,0,-2.1);B.max.set(2.5,stage>=3?5.9:4.9,stage>=2?3.3:2.0);
 if(B.containsPoint(c))return true;const d=t.clone().sub(c),L=d.length();if(L<.01)return false;HFD.ray.set(c,d.normalize());const h=HFD.ray.intersectBox(B,HFD.v1.clone());return !!h&&h.distanceTo(c)<L-.2;}
// v259 카메라 당기기: 캐릭터 시선점→카메라 선분이 집 몸통 상자에 걸리면 그 앞까지 당기고, 풀릴 땐 천천히 되돌려요
const HCC={d:1e9,t:0,v:null,o:null,b:null,r:null};
function camClamp(cam,tx,ty,tz){if(!HCC.v){HCC.v=new T.Vector3();HCC.o=new T.Vector3();HCC.b=new T.Box3();HCC.r=new T.Ray();}
 const now=performance.now(),dt=Math.min(.1,(now-(HCC.t||now))/1000);HCC.t=now;const L=[];if(MY.g)L.push([MY.g,st()]);for(const r of PH.values())if(r.g)L.push([r.g,r.st]);
 const tw=HCC.o.set(tx,ty,tz),cw=cam.position.clone(),dir=cw.clone().sub(tw),Lw=dir.length();if(Lw<.05){HCC.d=1e9;return;}dir.normalize();let want=1e9;
 for(const [g,s] of L){if(g.position.distanceTo(tw)>Lw+9)continue;const k=g.scale.x||1;const t=g.worldToLocal(tw.clone()),c=g.worldToLocal(cw.clone());const B=HCC.b;B.min.set((s>=3?-3.7:-2.5)-.3,-1,-2.1-.3);B.max.set(2.5+.3,(s>=3?5.9:4.9)+.3,(s>=2?3.3:2.0)+.3);
  if(B.containsPoint(t))continue;const d=c.clone().sub(t),Ll=d.length();HCC.r.set(t,d.normalize());const h=HCC.r.intersectBox(B,HCC.v);if(!h)continue;const dl=h.distanceTo(t);if(dl<Ll)want=Math.min(want,dl*k);}
 if(want<HCC.d)HCC.d=want;else HCC.d=HCC.d>=1e8?want:HCC.d+(Math.min(want,Lw+.5)-HCC.d)*Math.min(1,dt*5);
 if(HCC.d<Lw){const D=Math.max(2.2,HCC.d-.15);cam.position.copy(tw).addScaledVector(dir,D);}if(want>=1e8&&HCC.d>Lw)HCC.d=1e9;}
W.__nkCamClamp=(cam,x,y,z)=>{if(cam.position.x>-500){HCC.d=1e9;return;}camClamp(cam,x,y,z);};
function houseFade(){const now=performance.now();if(now-HFD.t<100)return;HFD.t=now;const cam=G('cam'),me=G('me');
 const L=[];if(MY.g)L.push([MY.g,st()]);for(const r of PH.values())if(r.g)L.push([r.g,r.st]);if(!L.length)return;
 const ok=cam&&me&&me.o&&!G('camOv');const pp=ok?me.o.position.clone():null;if(pp)pp.y+=1.3;
 for(const [g,s] of L){let on=false;if(ok&&g.position.distanceTo(cam.position)<16)on=fdHit(g,s,cam.position,pp);fdSet(g,on);}}
function migNote(){const h=H();if(!h)return;if(MIGD){MIGD=0;saveG();cloudG();hudG();}const r=h.rf260;if(r&&r.g>0&&!r.s){r.s=1;saveG();setTimeout(()=>toastG(`🪑 집 꾸미기가 바뀌었어요<br><small>놓을 자리가 없어진 소품 ${r.n}개 값 ${coinI}<b>${num(r.g)}</b> 골드를 돌려드렸어요</small>`,4200),1500);}
 const r2=h.rf261;if(r2&&r2.g>0&&!r2.s){r2.s=1;saveG();setTimeout(()=>toastG(`🌳 앞마당 장식은 이제 사면 제자리에 놓여요<br><small>같은 소품 2개째 ${r2.n}개 값 ${coinI}<b>${num(r2.g)}</b> 골드를 돌려드렸어요</small>`,4200),r&&r.g>0?6000:1500);}}
function boot(){H();try{migNote();}catch(e){}syncMine(true);try{G('FHOOK').push(()=>{try{frame();}catch(e){}try{houseFade();}catch(e){}});}catch(e){}
 setInterval(()=>{try{migNote();hudBtn();syncMine();wrapEx();peerTick();}catch(e){if(!boot._e){boot._e=1;console.warn('[house]',e);}}},700);}
const iv=setInterval(()=>{try{if(!HB){clearInterval(iv);return;}if(!W.__nkHouseReady||!FU()||!FU().ready||!FU().ready())return;clearInterval(iv);boot();}catch(e){clearInterval(iv);console.warn('[house] boot',e);}},300);
})();
