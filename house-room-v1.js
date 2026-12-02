// ─────────────────────────────────────────────
// 🏠 집 안에 들어가기 (하우징 섬)
//  · 내 집 문 앞에 서면 「🚪 들어가기」 (문을 눌러도 돼요) → 집 안
//  · 집 안 = 섬 밖 '실내 칸' 좌표 (집터 번호마다 9.6m 칸, z 104/120 줄 · 서버 위치 범위 x -900~1000, z ±130 안)
//    그냥 걸으면 기존 위치 방송(pose)으로 같은 칸 안 움직임이 서로 보여요 · pose ex.hin = 들어간 집 번호
//  · 바깥 섬은 숨기고 따뜻한 어두운 배경 + 방 조명 · 카메라는 꾸미기 미리보기와 같은 대각선
//  · 나가기: 「🚪 나가기」 또는 앞쪽 문 매트 → 문 앞
//  · 저장 데이터는 바꾸지 않아요 (들어가 있는 상태는 저장 안 함 → 새로 열면 섬)
// ─────────────────────────────────────────────
(function(){'use strict';const W=window;
const G=k=>{const h=W.__nkHF;if(!h)return undefined;try{return h[k];}catch(e){return undefined;}};
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HS=()=>W.NK_HSTAGE,FU=()=>W.NK_FARM_UI;
// 실내 칸
const anchor=lot=>{const i=Math.max(1,Math.min(50,lot|0))-1;return [-885+(i%25)*9.6,104+((i/25)|0)*16];};
const lotAt=(x,z)=>{const r=Math.abs(z-104)<4?0:Math.abs(z-120)<4?1:-1;if(r<0)return 0;const c=Math.round((x+885)/9.6);if(c<0||c>24)return 0;const lot=r*25+c+1;const [ax,az]=anchor(lot);return Math.abs(x-ax)<Math.min(4.75,RWH+.4)&&Math.abs(z-az)<RDH+.5?lot:0;};
/* v284: 방이 1.5배 (9×7.5m) — 걷는 범위·문 매트·카메라도 같이 */const RWH=((W.NK_HOUSE&&W.NK_HOUSE.ROOM_W)||6)/2,RDH=((W.NK_HOUSE&&W.NK_HOUSE.ROOM_D)||5)/2;
const FY=.1,RX=RWH-.3,RZ0=-RDH+.3,RZ1=RDH-.18,SPAWN=[0,RDH*.58];
const R={in:false,lot:0,host:true,owner:'',st:1,deco:{},root:null,room:null,key:'',boxes:[],hid:[],t:0,mat:0,busy:false,door:null,doorHit:null};
const doorLocal=st=>[0,(st>=2?3.25:1.75)+.95];
function myDoor(){const h=HS();const g=h&&h.MY&&h.MY.g;if(!g)return null;const st=(h.H()||{}).st|0;const d=doorLocal(st);const v=new THREE.Vector3(d[0],0,d[1]);g.localToWorld(v);return [v.x,v.z,g.rotation.y];}
function lotDoor(lot){/* v282: 이웃 집 문 = 그 집 모형(PH)의 문 */try{const h=HS();if(h&&h.PH)for(const r of h.PH.values())if(r&&(r.lot|0)===lot&&r.g){const d=doorLocal(r.st|0);const v=new THREE.Vector3(d[0],0,d[1]);r.g.localToWorld(v);return [v.x,v.z,r.g.rotation.y];}}catch(e){}try{const s=FU().slot(lot);if(!s)return null;const [x,z]=FU().lw(s,0,(W.NK_HSTAGE&&W.NK_HSTAGE.HZ)||5.5);return [x,z,0];}catch(e){return null;}}
// 가구 상자 (방 기준 xz) — 바닥 소품 중 높이 0.15m 넘는 것만
function furnBoxes(st,deco){const N=W.NK_HOUSE,out=[];try{const open=N.openSlots(N.ROOM_SLOTS,st);for(const s of open){const it=deco[s.id];if(!it||!N.ITEMS[it]||s.t!=='floor')continue;const b=N.Builder(THREE);N.ITEMS[it].fn(b);const r=b.done();r.geo.computeBoundingBox();const bb=r.geo.boundingBox;r.geo.dispose();if(bb.max.y<.15)continue;
  const c=Math.cos(s.ry),sn=Math.sin(s.ry);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [px,pz] of [[bb.min.x,bb.min.z],[bb.max.x,bb.min.z],[bb.min.x,bb.max.z],[bb.max.x,bb.max.z]]){const x=s.p[0]+px*c+pz*sn,z=s.p[2]-px*sn+pz*c;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  out.push([x0+.06,x1-.06,z0+.06,z1-.06,it]);}}catch(e){console.warn('[room] boxes',e);}return out;}
const PR=.22;
function okLocal(lx,lz){if(Math.abs(lx)>RX||lz<RZ0||lz>RZ1)return false;for(const b of R.boxes)if(lx>b[0]-PR&&lx<b[1]+PR&&lz>b[2]-PR&&lz<b[3]+PR)return false;return true;}
// 걷기 (house-farm 이 섬 걷기 대신 불러요)
function walk(x,z){if(!R.in)return true;try{if(HS()&&HS().open_)return false;}catch(e){}const me=G('me'),c=me&&me.o&&me.o.position;if(c&&x===c.x&&z===c.z)return true;
 const [ax,az]=anchor(R.lot),lx=x-ax,lz=z-az;if(okLocal(lx,lz))return true;
 /* 막힌 곳에 서 있으면(가구가 새로 생김 등) 방 가운데 쪽으로만 빠져나가요 */if(c&&!okLocal(c.x-ax,c.z-az)&&Math.abs(lx)<RX+.6&&lz>RZ0-.6&&lz<RZ1+.6){const d0=Math.hypot(c.x-ax-SPAWN[0],c.z-az-SPAWN[1]),d1=Math.hypot(lx-SPAWN[0],lz-SPAWN[1]);return d1<d0;}return false;}
function y(wx,wz){return lotAt(wx,wz)?FY:null;}
// 방 만들기
function mkRoom(){const T=THREE,N=W.NK_HOUSE;const root=new T.Group();root.name='houseRoom';const [ax,az]=anchor(R.lot);root.position.set(ax,0,az);
 /* v284: 방이 넓어져 카메라가 멀어졌어요 — 배경 상자·바닥을 넓혀 바다가 틈으로 보이지 않게 */const bg=new T.Mesh(new T.BoxGeometry(90,40,90),new T.MeshBasicMaterial({color:'#3a2c26',side:T.BackSide,fog:false}));bg.position.y=15;root.add(bg);
 const fl=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshBasicMaterial({color:'#4a3830',fog:false}));fl.rotation.x=-Math.PI/2;fl.position.y=.03;fl.renderOrder=-4;root.add(fl);/* 바다(y 0)보다 위 — 바다가 방 둘레로 비치지 않게 */
 const L=new T.PointLight('#ffd9a0',.9,17,1.6);L.position.set(.4,FY+2.8,.6);root.add(L);const L2=new T.PointLight('#ffd9a0',.55,12,1.6);L2.position.set(-RWH*.55,FY+2.6,-RDH*.4);root.add(L2);
 // 문 매트 (앞쪽 가운데)
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#a64a3a';x.fillRect(0,0,256,128);x.strokeStyle='#e8c995';x.lineWidth=8;x.strokeRect(10,10,236,108);x.fillStyle='#fff3dc';x.font='bold 40px sans-serif';x.textAlign='center';x.fillText('🚪 나가기',128,80);
 const mt=new T.CanvasTexture(c);mt.encoding=T.sRGBEncoding;const mat=new T.Mesh(new T.PlaneGeometry(1.15,.58),new T.MeshStandardMaterial({map:mt,roughness:.9}));mat.rotation.x=-Math.PI/2;mat.position.set(0,FY+.012,RDH-.22);root.add(mat);
 G('scene').add(root);return root;}
function buildFurn(){const N=W.NK_HOUSE;if(R.room){R.root.remove(R.room);R.room.traverse(o=>{if(o.geometry&&o.geometry!==N._shared)try{o.geometry.dispose();}catch(e){}});R.room=null;}
 const B=N.buildRoom(THREE,{style:'A',stage:R.st,deco:R.deco,mode:'merge'});const g=B.group;g.position.y=FY;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});R.root.add(g);R.room=g;R.boxes=furnBoxes(R.st,R.deco);R.key=R.st+JSON.stringify(R.deco);}
// 바깥 숨기기 / 되돌리기
function hideOut(on){const sc=G('scene');if(!sc)return;if(on){const keep=new Set([R.root]);try{(G('chars')||[]).forEach(c=>{if(c&&c.o){keep.add(c.o);if(c.tag)keep.add(c.tag);}});}catch(e){}R.hid=[];sc.children.forEach(o=>{if(keep.has(o)||o.isLight||o.isCamera||!o.visible)return;if(o.type==='Sprite'||o.isSprite)return;o.visible=false;R.hid.push(o);});}
 else{R.hid.forEach(o=>{o.visible=true;});R.hid=[];}}
function fade(mid){let f=$('hrFade');if(!f){f=document.createElement('div');f.id='hrFade';document.body.appendChild(f);}f.classList.add('on');setTimeout(()=>{try{mid();}catch(e){console.warn('[room]',e);}setTimeout(()=>f.classList.remove('on'),60);},260);}
function ui(){let top=$('hrTop'),bar=$('hrBar');if(!R.in){if(top)top.remove();if(bar)bar.remove();document.body.classList.remove('hrIn');return;}
 document.body.classList.add('hrIn');if(!top){top=document.createElement('div');top.id='hrTop';document.body.appendChild(top);}
 if(!bar){bar=document.createElement('div');bar.id='hrBar';bar.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;if(a==='out')exit();else if(a==='deco'){try{HS().open('deco');}catch(_){}}else if(a==='inv'){try{W.NK_HROOM.inviteUI&&W.NK_HROOM.inviteUI();}catch(_){}}else if(a==='lock'){try{G('mini')('🔒 꾸미기는 집주인만 할 수 있어요',1600);}catch(_){}}});document.body.appendChild(bar);}
 const n=1+visitors().length;top.innerHTML=R.host?`<b>🏠 ${esc(R.owner)}님의 집</b><span>👥 ${n}명</span>`:`<b>🏠 ${esc(R.owner)}님의 집에 놀러 왔어요</b><span>👥 ${n}명</span>`;
 const h=R.host?`${W.NK_HROOM.inviteUI?'<button data-a="inv" class="inv">👥 친구 초대</button>':''}<button data-a="deco" class="deco">🪴 꾸미기</button><button data-a="out" class="out">🚪 나가기</button>`:`<button data-a="lock" class="deco off">🔒 꾸미기는 집주인만</button><button data-a="out" class="out">🚪 나가기</button>`;if(bar._h!==h)bar.innerHTML=bar._h=h;}
function peerOk(p){try{const f=W.NK_HROOM.peerOk;return !f||!!f(p);}catch(e){return true;}}
function visitors(){const out=[];try{const RT=W.NK_RT;if(!(RT&&RT.status&&RT.status()==='on'))return out;for(const p of RT.peers()||[])if(p&&p.ex&&Math.round(+p.ex.hin)===R.lot&&peerOk(p))out.push(p);}catch(e){}return out;}
// 들어가기
function enter(o){o=o||{};if(R.in||R.busy)return false;const h=HS();const own=!o.lot;const lot=own?((G('S').farm||{}).lot|0):o.lot|0;if(!lot)return false;
 const hh=own?(h&&h.H())||{}:null;const st=own?(hh.st|0):(o.st|0);if(st<1){try{G('mini')('🏠 집을 지으면 들어갈 수 있어요',1600);}catch(e){}return false;}
 try{if(G('anyModal')&&G('anyModal')())return false;}catch(e){}try{G('endFish')();}catch(e){}try{G('standUp')();}catch(e){}try{FU()&&FU().zoom&&FU().zoom(false);}catch(e){}
 R.busy=true;fade(()=>{R.lot=lot;R.host=own;R.st=st;R.deco=own?Object.assign({},hh.deco||{}):(o.deco||{});R.owner=own?(G('S').nick||(W.NK_RT&&W.NK_RT.nick)||'나'):(o.nick||'이웃');R.door=own?myDoor():(lotDoor(lot)||null);try{const q=G('me').o.position;R.from=[q.x,q.z,0];}catch(e){R.from=null;}
  R.root=mkRoom();buildFurn();const me=G('me');const [ax,az]=anchor(lot);me.o.position.set(ax+SPAWN[0]+(own?0:-.85),FY,az+SPAWN[1]);/* v282: 손님은 집주인 옆에 */try{me.dir=Math.PI;}catch(e){}R.in=true;R.t=0;R.mat=0;hideOut(true);ui();R.busy=false;
  try{G('mini')(own?'🏠 집 안이에요 · 문 매트를 밟거나 🚪 나가기':'🏠 놀러 왔어요 · 꾸미기는 집주인만 할 수 있어요',2200);}catch(e){}});return true;}
function exit(silent){if(!R.in||R.busy)return;R.busy=true;fade(()=>{hideOut(false);try{G('setCamOv')(null);}catch(e){}if(R.root){G('scene').remove(R.root);R.root.traverse(o=>{try{o.geometry&&o.geometry.dispose();}catch(e){}});}R.root=R.room=null;R.boxes=[];
  const me=G('me');const d=(R.host?myDoor():lotDoor(R.lot))||R.door||R.from;if(me&&d){me.o.position.set(d[0]+Math.sin(d[2])*.6,.1,d[1]+Math.cos(d[2])*.6);}const wasHost=R.host;R.in=false;R.lot=0;R.host=true;ui();R.busy=false;try{W.NK_HROOM.onExit&&W.NK_HROOM.onExit(wasHost);}catch(e){}});}
// 매 프레임: 카메라 · 문 매트 · 장식 바뀜
const cv={};function frame(dt){if(!R.in||R.busy)return;const me=G('me');if(!me)return;R.t+=dt||.016;const p=me.o.position,[ax,az]=anchor(R.lot);
 /* 혹시 칸 밖으로 나갔으면 가운데로 */if(!isFinite(p.x)||!isFinite(p.z)||Math.abs(p.x-ax)>RX+1||p.z-az<RZ0-1||p.z-az>RZ1+1){p.x=ax+SPAWN[0];p.z=az+SPAWN[1];}
 p.y=Math.max(p.y,FY);
 const port=innerHeight>innerWidth,k=(port?1.8:1)*1.28,f=port?.4:.6,tx=ax+(p.x-ax)*f+(port?.25:0),tz=az+(p.z-az)*f*.9-.1,d=8.2*k;
 const want=[tx+d*.6,FY+d*(port?.86:.74),tz+d*.86,tx,FY+.85,tz];if(!cv.c)cv.c=want.slice();else{const a=Math.min(1,(dt||.016)*4);for(let i=0;i<6;i++)cv.c[i]+=(want[i]-cv.c[i])*a;}try{G('setCamOv')(cv.c.slice());}catch(e){}
 const onMat=R.t>1&&Math.abs(p.x-ax)<.62&&p.z-az>RDH-.48;R.mat=onMat?R.mat+(dt||.016):0;if(R.mat>.3){exit();return;}
 if(R.host){const hh=HS()&&HS().H();if(hh){const key=(hh.st|0)+JSON.stringify(hh.deco||{});if(key!==R.key){R.st=hh.st|0;R.deco=Object.assign({},hh.deco||{});buildFurn();}}}
 {const nw=performance.now();if(nw-(R._u||0)>700){R._u=nw;ui();}}/* v282: 느린 기기에서도 사람 수가 늦지 않게 (시계 기준) */}
// 다른 유저: 집 안에 있는 사람은 같은 집 안에서만 보여요 (밖에선 바다 위에 서 있는 것처럼 보이지 않게)
function rhook(r,p){const c=r&&r.c;if(!c||!c.o)return;const hin=Math.round(+(p&&p.ex&&p.ex.hin)||0);let show=R.in?hin===R.lot:!hin;/* v282: 집주인 화면에는 초대한 사람만 */if(show&&R.in&&!peerOk(p))show=false;if(!show){c.o.visible=false;c.o.position.y=-60;c.offline=true;c._hrHid=1;}else if(c._hrHid){c._hrHid=0;c.offline=false;c.o.visible=true;}}
// 문 누르기 (내 집 문 앞 투명 상자)
function doorHit(){const h=HS();const g=h&&h.MY&&h.MY.g;if(!g)return null;if(R.doorHit&&R.doorHit.parent===g)return R.doorHit;const st=(h.H()||{}).st|0;const d=doorLocal(st);const m=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.2,.9),new THREE.MeshBasicMaterial({visible:false}));m.position.set(0,1.1,d[1]-1.05);m.name='roomDoorHit';g.add(m);R.doorHit=m;return m;}
// 바깥 버튼 문구 (문 앞 2.3m)
function act(p){if(R.in)return null;const d=myDoor();if(!d)return null;if(Math.hypot(p.x-d[0],p.z-d[1])>2.3)return null;return '🚪 들어가기';}
function tap(RC){if(R.in)return false;const m=doorHit();if(!m)return false;if(!RC.intersectObject(m,false).length)return false;const me=G('me'),d=myDoor();if(me&&d&&Math.hypot(me.o.position.x-d[0],me.o.position.z-d[1])>12){try{G('mini')('🚪 문 가까이 가면 들어갈 수 있어요',1500);}catch(e){}return true;}enter();return true;}
// pose ex.hin
function wrapEx(){const cur=W.NK_POSE_EX;if(cur&&cur._hin)return;const f=()=>{const o={};if(R.in&&R.lot)o.hin=R.lot;try{if(W.NK_HROOM.exMore)Object.assign(o,W.NK_HROOM.exMore());}catch(e){}const b=(cur&&cur())||{};Object.assign(o,b);return Object.keys(o).length?o:null;};f._hin=1;/* v280: 집 단계(_hh) 등 표시를 이어받아 서로 계속 다시 감싸지 않게 */if(cur)for(const k of Object.keys(cur))if(k[0]==='_'&&f[k]==null)f[k]=cur[k];W.NK_POSE_EX=f;}
// 시작
let booted=false;function boot(){if(booted)return;if(!W.__nkHOUSEBOOT)return;const h=W.__nkHF;if(!h||!h.FHOOK||!W.NK_HOUSE||!W.THREE||W.__nkHouseReady!==1)return setTimeout(boot,500);booted=true;
 /* v282: 집 안에서는 낚시 자리 없음 (바다 가까운 칸이라 바다 낚시 버튼이 뜨던 문제) — __nkPasNow 는 낚시 자리 끄기에만 쓰여요 */{const _pn=W.__nkPasNow;W.__nkPasNow=()=>R.in||(_pn?!!_pn():false);}
 h.FHOOK.push(dt=>{try{frame(dt);}catch(e){if(!frame._e){frame._e=1;console.warn('[room] frame',e);}}});
 try{h.RHOOK&&h.RHOOK.push((r,p)=>{try{rhook(r,p);}catch(e){}});}catch(e){}
 setInterval(()=>{try{wrapEx();doorHit();}catch(e){}},1000);wrapEx();}
function setRoom(st,deco){if(!R.in||R.host)return;R.st=Math.max(1,st|0);R.deco=deco||{};buildFurn();}
W.NK_HROOM={setRoom,get inside(){return R.in;},get lot(){return R.lot;},get host(){return R.host;},get st(){return R.st;},get deco(){return R.deco;},get boxes(){return R.boxes;},anchor,lotAt,walk,y,act,tap,enter,exit,ui,visitors,R};
if(document.readyState==='loading')addEventListener('DOMContentLoaded',()=>setTimeout(boot,800));else setTimeout(boot,800);
})();
