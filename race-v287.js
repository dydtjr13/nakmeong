// v279 🏁 하우징 섬 레이싱 — 기록 도전 (테스트 기능 「🏁 하우징 섬 레이싱」)
//  · 코스: 하우징 섬 바깥 고리길(메이플길) 3바퀴 · 시계 방향(북쪽 길에서 동쪽으로 출발)
//  · 조작: PC ↑/W 가속 · ↓/S 브레이크 · ←→/A D 핸들 · Shift 드리프트 · Space 부스터 / 휴대폰: 이동 조이스틱(위 가속·아래 브레이크·좌우 핸들) · 드리프트 · 부스터
//  · v281 드리프트: 미끄러지며 돌고, 오래 할수록 파랑 → 주황 불꽃 · 놓으면 미니 터보
//  · 차: v283 가진 땅 탈것(눈썰매·루돌프·큰 강아지·산타 썰매·자동차) 중에서 골라요. 하나도 없으면 빌려 주는 빨간 자동차 · 보유 목록은 바꾸지 않아요
//  · v284 휴대폰: 원래 이동 조이스틱 그대로 (위 가속 · 아래 브레이크 · 좌우 핸들) + 드리프트·부스터 버튼 / 경주 밖에서는 코인·부스터 발판을 숨겨요
//  · v283 크기: 경주 땐 차와 사람을 함께 0.68배로 (도로 폭에 맞게)
//  · 보상: 하루 처음 3번 완주 🪙 500 · ⭐ XP 30 / 최고 기록은 S.raceRec.best 에 저장
(function(){'use strict';
const W=window;
const H=()=>W.__nkHF;
const OX=-760,ZA=-26,ZB=26,ROAD=2.8,LAPS=3,SC=.68,WALL=ROAD+1.35,WALL_IN=WALL-.75;/* v287 양옆 벽 (경주 중에만) */
W.__nkRaceSc=SC;
const START_X=-30;/* 출발선 (섬 기준 x) */
// ── 코스 중심선 (housing/island-v2.js 의 rrp 와 같은 모양) ──
function rrp(x0,z0,x1,z1,r,n){const o=[];[[x1-r,z0+r,-90],[x1-r,z1-r,0],[x0+r,z1-r,90],[x0+r,z0+r,180]].forEach(([cx,cz,a0])=>{for(let i=0;i<=n;i++){const a=(a0+i*90/n)*Math.PI/180;o.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}});return o;}
const PTS=rrp(-85,ZA,85,ZB,11,10).map(p=>[p[0]+OX,p[1]]);
const N=PTS.length,SEG=[],CUM=[0];let LEN=0;
for(let i=0;i<N;i++){const a=PTS[i],b=PTS[(i+1)%N],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);SEG.push({a,dx,dz,l});LEN+=l;CUM.push(LEN);}
function near(x,z,hint){/* 가까운 구간 → {s(길이 위치), d(중심선과 거리), i} */let best=null;const scan=(i)=>{const g=SEG[i];let t=((x-g.a[0])*g.dx+(z-g.a[1])*g.dz)/(g.l*g.l);t=Math.max(0,Math.min(1,t));const px=g.a[0]+g.dx*t,pz=g.a[1]+g.dz*t,d=Math.hypot(x-px,z-pz);if(!best||d<best.d)best={d,s:CUM[i]+g.l*t,i,px,pz};};
 if(hint==null){for(let i=0;i<N;i++)scan(i);}else{for(let k=-6;k<=6;k++)scan((hint+k+N)%N);}return best;}
const S0=near(START_X+OX,ZA).s;/* 출발선 위치 */
const rel=s=>((s-S0)%LEN+LEN)%LEN;
const at=r=>{/* 출발선 기준 r 미터 앞 점 · 방향 */const s=(r+S0)%LEN;let i=0;while(i<N-1&&CUM[i+1]<s)i++;const g=SEG[i],t=(s-CUM[i])/g.l;return {x:g.a[0]+g.dx*t,z:g.a[1]+g.dz*t,dir:Math.atan2(g.dx,g.dz),nx:g.dz/g.l,nz:-g.dx/g.l};};
// ── 상태 ──
const R={st:'off',v:0,dir:Math.PI/2,mdir:Math.PI/2,dr:0,dsgn:0,dch:0,fx:[],fxT:0,t0:0,t:0,lap:1,laps:[],lapT0:0,cp:0,lastS:0,hint:null,boost:0,gauge:30,steer:0,brake:false,thr:false,wrongT:0,offT:0,bumpT:0,car:'',coins:[],coinN:0,camP:null,camL:null,msgT:0};
W.__nkRaceState=R;
const onNow=()=>{try{return !!(H()&&H().HOUSEBOOT&&W.__nkRaceOn&&W.__nkRaceOn());}catch(e){return false;}};
const S_=()=>H().S;
const mob=()=>('ontouchstart' in W)||navigator.maxTouchPoints>0;
const fmt=t=>{t=Math.max(0,t);const m=Math.floor(t/60),s=t-m*60;return String(m).padStart(2,'0')+':'+s.toFixed(2).padStart(5,'0');};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
function RS(){/* 설정 이름 race 와 겹치지 않게 raceRec 에 저장해요 */const S=S_();if(!S.raceRec||typeof S.raceRec!=='object')S.raceRec={};const r=S.raceRec;if(r.day!==today()){r.day=today();r.n=0;}return r;}
// ── 3D: 출발 아치 · 체크무늬 선 · 부스터 발판 · 코인 ──
let G3=null;const PADS=[60,175,290].map(r=>at(r)),COINR=[];[30,105,140,215,250,330,365,395].forEach(r=>{for(let k=0;k<4;k++)COINR.push({r:r+k*3.2,side:(r%2?1:-1)*1.2});});
function cvTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const T=new (W.THREE.CanvasTexture)(c);T.anisotropy=4;return T;}
function build3D(){const T=W.THREE;if(G3||!T)return;const sc=H().scene;if(!sc)return;G3=new T.Group();G3.name='raceTrack';G3.userData.noMerge=1;
 const L=c=>new T.MeshLambertMaterial({color:c});const st=at(0);
 // 체크무늬 출발선
 const chk=cvTex(64,16,(x)=>{for(let i=0;i<16;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#26262c':'#ffffff';x.fillRect(i*4,j*4,4,4);}});chk.magFilter=T.NearestFilter;
 const line=new T.Mesh(new T.PlaneGeometry(ROAD*2,1.3),new T.MeshLambertMaterial({map:chk}));line.rotation.x=-Math.PI/2;line.rotation.z=st.dir;line.position.set(st.x,.135,st.z);G3.add(line);
 // 아치 (기둥 두 개 + 깃발 띠)
 const nx=st.nx,nz=st.nz;[-1,1].forEach(s=>{const p=new T.Mesh(new T.BoxGeometry(.45,6.6,.45),L('#e8573a'));p.position.set(st.x+nx*s*WALL,3.3,st.z+nz*s*WALL);G3.add(p);const b=new T.Mesh(new T.SphereGeometry(.38,14,10),L('#ffd34d'));b.position.set(p.position.x,6.75,p.position.z);G3.add(b);});
 const ban=cvTex(512,96,(x,w,h)=>{x.fillStyle='#fff8ec';x.fillRect(0,0,w,h);for(let i=0;i<32;i++){x.fillStyle=i%2?'#26262c':'#fff';x.fillRect(i*16,0,16,12);x.fillStyle=i%2?'#fff':'#26262c';x.fillRect(i*16,h-12,16,12);}x.fillStyle='#e8573a';x.font='900 46px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('메이플길 그랑프리',w/2,h/2+2);});
 const bm=new T.MeshLambertMaterial({map:ban});const bw=WALL*2+.6;const banner=new T.Mesh(new T.PlaneGeometry(bw,1.15),bm);banner.position.set(st.x-Math.sin(st.dir)*.25,6.15,st.z-Math.cos(st.dir)*.25);banner.rotation.y=st.dir+Math.PI;G3.add(banner);
 const banner2=banner.clone();banner2.rotation.y=st.dir;banner2.position.set(st.x+Math.sin(st.dir)*.25,6.15,st.z+Math.cos(st.dir)*.25);G3.add(banner2);
 // 부스터 발판
 const arr=cvTex(64,64,(x)=>{x.fillStyle='#ff8a2a';x.fillRect(0,0,64,64);x.fillStyle='#fff3c4';for(let k=0;k<2;k++){x.beginPath();x.moveTo(8,14+k*22);x.lineTo(32,2+k*22);x.lineTo(56,14+k*22);x.lineTo(56,22+k*22);x.lineTo(32,10+k*22);x.lineTo(8,22+k*22);x.fill();}});
 R.pads=[];PADS.forEach(p=>{const m=new T.Mesh(new T.PlaneGeometry(3.2,2.4),new T.MeshBasicMaterial({map:arr,transparent:true,opacity:.95}));m.rotation.x=-Math.PI/2;m.rotation.z=p.dir+Math.PI;m.position.set(p.x,.14,p.z);m.visible=false;G3.add(m);R.pads.push(m);});
 // 코인
 const cg=new T.CylinderGeometry(.42,.42,.1,18);cg.rotateZ(Math.PI/2);const cm=new T.MeshLambertMaterial({color:'#ffcf3a',emissive:'#6a4500'});
 R.coins=COINR.map(c=>{const p=at(c.r);const m=new T.Mesh(cg,cm);m.position.set(p.x+p.nx*c.side,.85,p.z+p.nz*c.side);m.visible=false;G3.add(m);return {m,on:false};});
 // v287 양옆 벽: 빨강·하양 줄무늬 낮은 벽 (경주 중에만 보여요) — 한 덩어리 모양으로 합쳐요 (섬 정리 기능이 크기를 제대로 재도록)
 {const step=1.7,n=Math.ceil(LEN/step),base=new T.BoxGeometry(.34,.6,step*1.08).toNonIndexed(),bp=base.attributes.position.array,bn=base.attributes.normal.array,vc=bp.length/3;
  const pos=new Float32Array(n*2*bp.length),nor=new Float32Array(n*2*bp.length),col=new Float32Array(n*2*bp.length),o=new T.Object3D(),v=new T.Vector3(),nm=new T.Matrix3(),cA=new T.Color('#e8473a'),cB=new T.Color('#fff6ea');let k=0;
  for(let j=0;j<n;j++){const q=at(j*step);for(const sd of [-1,1]){o.position.set(q.x+q.nx*sd*WALL,.3,q.z+q.nz*sd*WALL);o.rotation.set(0,q.dir,0);o.updateMatrix();nm.getNormalMatrix(o.matrix);const c=j%2?cA:cB;
   for(let t=0;t<vc;t++){v.set(bp[t*3],bp[t*3+1],bp[t*3+2]).applyMatrix4(o.matrix);pos.set([v.x,v.y,v.z],k*3);v.set(bn[t*3],bn[t*3+1],bn[t*3+2]).applyMatrix3(nm).normalize();nor.set([v.x,v.y,v.z],k*3);col.set([c.r,c.g,c.b],k*3);k++;}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.computeBoundingBox();g.computeBoundingSphere();base.dispose();
  const im=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));im.receiveShadow=true;im.visible=false;G3.add(im);R.walls=im;}
 sc.add(G3);}
function coinsReset(){if(R.walls)R.walls.visible=true;R.coins.forEach(c=>{c.on=true;c.m.visible=true;});(R.pads||[]).forEach(m=>m.visible=true);}
function trackIdle(){/* v284: 경주가 끝나면 도로 위 코인·부스터 발판을 치워요 (v287 벽도) */if(R.walls)R.walls.visible=false;R.coins.forEach(c=>{c.on=false;c.m.visible=false;});(R.pads||[]).forEach(m=>m.visible=false);}
// ── 화면 ──
let css=false;function addCss(){if(css)return;css=true;const st=document.createElement('style');st.textContent=`
#raceBtn{position:fixed;z-index:56;background:#d9482fe8;color:#fff;border:2px solid #fff8;border-radius:999px;padding:6px 14px;font:800 13px/1.2 system-ui,sans-serif;white-space:nowrap;box-shadow:0 4px 14px #0003;cursor:pointer;bottom:calc(310px + env(safe-area-inset-bottom));left:calc(14px + env(safe-area-inset-left))}
@media (hover:hover) and (pointer:fine){#raceBtn{bottom:auto;left:auto;top:calc(188px + env(safe-area-inset-top));right:calc(16px + env(safe-area-inset-right))}}
body.hfOpen #raceBtn{visibility:hidden}
body.raceOn #raceBtn,body.raceOn #ssBtn,body.raceOn #emoFab,body.raceOn #mStat,body.raceOn #chatBtn,body.raceOn #wxCard,body.raceOn #tq25,body.raceOn #bMore,body.raceOn #mMain,body.raceOn #fishBtn,body.raceOn #chat,body.raceOn #rtPill,body.raceOn #equip,body.raceOn #mSys,body.raceOn #txBell,body.raceOn #evx,body.raceOn #evPill,body.raceOn #gev,body.raceOn #ribbons,body.raceOn #houseBack,body.raceOn #hfBag,body.raceOn #hsBtn,body.raceOn #hfAct,body.raceOn #vehBtn,body.raceOn #ckHud,body.raceOn .gdcard,body.raceOn #gq,body.raceOn #tq,body.raceOn #prompt,body.raceOn #npcCard,body.raceOn #qCard{visibility:hidden!important}
#raceHud{position:fixed;inset:0;z-index:70;pointer-events:none;font:800 14px/1.2 system-ui,'Noto Sans KR',sans-serif;color:#fff;display:none}
body.raceOn #raceHud{display:block}
#raceHud .rp{position:absolute;background:rgba(25,30,55,.74);border-radius:14px;padding:7px 12px;white-space:nowrap;box-shadow:0 2px 8px #0003}
#raceHud .tl{left:calc(14px + env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top));display:flex;gap:8px;flex-wrap:nowrap}
#raceHud .tl .rp{position:static}#raceHud .lap b{color:#ffd34d;font-size:20px}#raceHud .tm{font-variant-numeric:tabular-nums}#raceHud .bst{background:rgba(60,140,90,.8)}
#raceHud .map{right:calc(14px + env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));background:rgba(255,255,255,.86);padding:6px 8px 3px}
#raceHud .map svg{display:block;width:190px;height:auto}
#raceHud .x{pointer-events:auto;position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(112px + env(safe-area-inset-top));background:rgba(25,30,55,.6);color:#fff;border:2px solid #fff8;border-radius:999px;padding:5px 12px;font:800 12px/1.2 system-ui,sans-serif;white-space:nowrap;cursor:pointer}
#raceHud .msg{position:absolute;left:50%;top:calc(92px + env(safe-area-inset-top));transform:translateX(-50%);background:linear-gradient(90deg,#ff9a2e,#ffd34d);color:#4a2a10;border-radius:999px;padding:7px 16px;font-size:16px;white-space:nowrap;opacity:0;transition:opacity .25s}
#raceHud .msg.on{opacity:1}#raceHud .msg.bad{background:linear-gradient(90deg,#ff6b6b,#ff9a8a);color:#fff}
#raceHud .cd{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font-size:110px;font-weight:900;color:#fff;text-shadow:0 6px 0 #e8573a,0 10px 24px #0006;white-space:nowrap}
#raceHud .dft{position:absolute;right:calc(120px + env(safe-area-inset-right));bottom:calc(96px + env(safe-area-inset-bottom));padding:5px 12px;border-radius:999px;font-size:14px;white-space:nowrap;background:rgba(25,30,55,.7);opacity:0;transition:opacity .15s}
#raceHud .dft.on{opacity:1}#raceHud .dft.b1{background:linear-gradient(90deg,#3aa8ff,#7fd8ff)}#raceHud .dft.b2{background:linear-gradient(90deg,#ff7a1a,#ffc04d);color:#4a2a10}
#raceHud.m .dft{right:calc(18px + env(safe-area-inset-right));bottom:calc(178px + env(safe-area-inset-bottom))}
#raceHud .spd{position:absolute;right:calc(120px + env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom));text-align:right;text-shadow:0 2px 6px #0008}
#raceHud .spd b{display:block;font-size:48px;line-height:1}
#raceHud .gg{left:calc(14px + env(safe-area-inset-left));bottom:calc(20px + env(safe-area-inset-bottom));width:240px}
#raceHud .bar{height:10px;border-radius:6px;background:#ffffff40;overflow:hidden;margin-top:6px}#raceHud .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffb347,#ff5d5d);transition:width .15s}
#raceHud .gg small{display:block;font-size:11.5px;opacity:.85;margin-top:6px}
#raceHud .bb{pointer-events:auto;position:absolute;border-radius:50%;display:grid;place-items:center;color:#fff;font:900 13px/1.1 system-ui,sans-serif;white-space:nowrap;border:3px solid #fffc;background:rgba(25,30,55,.62);touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;text-align:center}
#raceHud .boost{right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));width:90px;height:90px;border-width:4px;background:radial-gradient(circle at 35% 30%,#ffb347,#ff6a2a)}
#raceHud .boost.off{filter:grayscale(.75) brightness(.85)}
#raceHud .boost.on{box-shadow:0 0 0 6px #ffd34d88}
#raceHud .brk{display:none}
#raceHud.m .brk{display:grid}
#raceHud.m .l{left:calc(12px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));width:72px;height:72px;font-size:28px}
#raceHud.m .r{left:calc(94px + env(safe-area-inset-left));bottom:calc(18px + env(safe-area-inset-bottom));width:72px;height:72px;font-size:28px}
#raceHud.m .brk{right:calc(116px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));width:66px;height:66px;font-size:12px;background:rgba(58,120,200,.7)}
#raceHud.m .bb.down{background:rgba(255,255,255,.45)}
#raceHud.m .spd{right:calc(18px + env(safe-area-inset-right));bottom:calc(116px + env(safe-area-inset-bottom));text-align:center;width:90px}
#raceHud.m .spd b{font-size:34px}
#raceHud.m .gg{left:calc(14px + env(safe-area-inset-left));top:calc(132px + env(safe-area-inset-top));bottom:auto;width:150px;font-size:12px}
#raceHud.m .gg small{display:none}
#raceHud.m .map svg{width:120px}
#raceHud.m .tl{flex-direction:column;align-items:flex-start;gap:6px}
#raceHud.m .x{top:calc(80px + env(safe-area-inset-top))}
#raceHud.m .cd{font-size:90px}
#raceDlg{position:fixed;inset:0;z-index:90;display:none;align-items:center;justify-content:center;background:rgba(20,25,45,.45);padding:16px}
#raceDlg.on{display:flex}
#raceDlg .cdx{background:#fffaf2;border-radius:22px;padding:18px 20px;width:520px;max-width:100%;box-shadow:0 12px 40px #0006;color:#4a3520;font:14px/1.4 system-ui,'Noto Sans KR',sans-serif;max-height:100%;overflow:auto}
#raceDlg .hd{display:flex;justify-content:space-between;align-items:center;gap:10px}
#raceDlg .hd b{font-size:20px;white-space:nowrap}#raceDlg .hd span{font-size:12.5px;color:#8a7358;white-space:nowrap}
#raceDlg .md{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
#raceDlg .m{border:2px solid #eadcc8;border-radius:14px;padding:9px 4px;text-align:center;background:#fff}
#raceDlg .m.on{border-color:#ff8a3d;background:#fff3e6}#raceDlg .m.dis{opacity:.5}
#raceDlg .m b{display:block;font-size:14px;white-space:nowrap}#raceDlg .m small{font-size:11px;color:#8a7358;white-space:nowrap}
#raceDlg .row{font-weight:800;font-size:13.5px;margin:8px 0 6px;white-space:nowrap}
#raceDlg .vp{display:flex;gap:6px;flex-wrap:wrap}#raceDlg .vc{border:2px solid #eadcc8;background:#fff;border-radius:12px;padding:6px 10px;font:800 13px/1.2 system-ui,sans-serif;color:#5a4630;white-space:nowrap;cursor:pointer}#raceDlg .vc.on{border-color:#ff8a3d;background:#fff3e6;color:#c2541c}
#raceDlg .rw{display:flex;gap:6px;flex-wrap:wrap}#raceDlg .rw span{background:#f4ecdf;border-radius:10px;padding:5px 9px;font-size:12.5px;font-weight:700;white-space:nowrap}
#raceDlg .how{font-size:12px;color:#7a6448;background:#f8f1e5;border-radius:12px;padding:8px 10px;margin-top:10px}
#raceDlg .how div{white-space:nowrap}
#raceDlg .bt{display:flex;gap:8px;margin-top:14px}
#raceDlg .bt button{flex:1;border:0;border-radius:14px;padding:12px;font:900 16px/1.2 system-ui,sans-serif;color:#fff;background:linear-gradient(90deg,#ff8a3d,#ff5d5d);cursor:pointer;white-space:nowrap}
#raceDlg .bt button.sub{flex:none;background:#efe3d0;color:#6b5236;padding:12px 16px}
#raceDlg .res{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}
#raceDlg .res div{background:#fff;border:1.5px solid #efe1c6;border-radius:12px;padding:8px 10px;white-space:nowrap}
#raceDlg .res div b{display:block;font-size:18px;font-variant-numeric:tabular-nums}
#raceDlg .big{font-size:34px;font-weight:900;text-align:center;margin:8px 0 2px;font-variant-numeric:tabular-nums;white-space:nowrap}
#raceDlg .nb{color:#e8573a;text-align:center;font-weight:900;white-space:nowrap}
@media (max-width:420px){#raceDlg .cdx{padding:16px 14px}#raceDlg .hd b{font-size:18px}#raceDlg .m b{font-size:12.5px}#raceDlg .m small{font-size:10px}#raceDlg .how{font-size:11px}#raceDlg .big{font-size:30px}}
`;document.head.appendChild(st);}
const $=id=>document.getElementById(id);
function mapSvg(){const xs=PTS.map(p=>p[0]),zs=PTS.map(p=>p[1]);const x0=Math.min(...xs)-4,x1=Math.max(...xs)+4,z0=Math.min(...zs)-4,z1=Math.max(...zs)+4;const w=120,h=w*(z1-z0)/(x1-x0);R.mapK={x0,z0,k:w/(x1-x0),h};
 const d=PTS.map((p,i)=>(i?'L':'M')+((p[0]-x0)*R.mapK.k).toFixed(1)+' '+((p[1]-z0)*R.mapK.k).toFixed(1)).join(' ')+'Z';const st=at(0);const sx=(st.x-x0)*R.mapK.k,sz=(st.z-z0)*R.mapK.k;
 return `<svg viewBox="0 0 ${w} ${h.toFixed(1)}"><path d="${d}" fill="none" stroke="#fff" stroke-width="6"/><path d="${d}" fill="none" stroke="#6b6f7a" stroke-width="3.4"/><path d="M${sx} ${sz-4}V${sz+4}" stroke="#26262c" stroke-width="2.2" stroke-dasharray="1.3 1.3"/><circle id="raceDot" r="3.4" fill="#ff5d5d" stroke="#fff" stroke-width="1.4" cx="${sx}" cy="${sz}"/></svg>`;}
let hud=null;
function hudMake(){if(hud)return;addCss();hud=document.createElement('div');hud.id='raceHud';if(mob())hud.classList.add('m');
 hud.innerHTML=`<div class="tl"><div class="rp lap">🏁 바퀴 <b data-r="lap">1</b> / ${LAPS}</div><div class="rp tm">⏱ <span data-r="t">00:00.00</span></div><div class="rp bst">🏆 <span data-r="best">--:--.--</span></div></div>
 <div class="rp map">${mapSvg()}</div><button type="button" class="x" data-r="x">✕ 그만하기</button>
 <div class="msg" data-r="msg"></div><div class="cd" data-r="cd"></div>
 <div class="rp gg"><div>🔥 부스터 게이지 · 🪙 <span data-r="coin">0</span></div><div class="bar"><i data-r="gg"></i></div><small>↑ W 가속 · ↓ S 브레이크·후진 · ← → 핸들 · Shift 드리프트 · Space 부스터</small></div>
 <div class="dft" data-r="dft"></div><div class="spd"><b data-r="spd">0</b>km/h</div>
 <div class="bb brk" data-k="d">드리프트</div><div class="bb boost" data-k="boost">🔥<br>부스터</div>`;
 document.body.appendChild(hud);
 hud.querySelector('[data-r="x"]').onclick=()=>askQuit();
 const press=(k,on)=>{if(k==='l')T.l=on;else if(k==='r')T.r=on;else if(k==='b')T.b=on;else if(k==='d')T.d=on;else if(k==='boost'&&on)useBoost();};
 hud.querySelectorAll('.bb').forEach(b=>{const k=b.dataset.k;const dn=e=>{e.preventDefault();b.classList.add('down');press(k,true);try{b.setPointerCapture(e.pointerId);}catch(_){}};const up=e=>{b.classList.remove('down');press(k,false);};
  b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);b.addEventListener('contextmenu',e=>e.preventDefault());});}
const T={l:false,r:false,b:false,d:false};
const q=k=>hud&&hud.querySelector(`[data-r="${k}"]`);
function msg(t,bad,ms){const m=q('msg');if(!m)return;m.textContent=t;m.classList.toggle('bad',!!bad);m.classList.add('on');R.msgT=performance.now()+(ms||1600);}
// ── 시작 창 · 결과 창 ──
function dlg(html){addCss();let d=$('raceDlg');if(!d){d=document.createElement('div');d.id='raceDlg';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d&&R.st!=='done')dlgClose();});}d.innerHTML=`<div class="cdx">${html}</div>`;d.classList.add('on');return d;}
function dlgClose(){const d=$('raceDlg');if(d)d.classList.remove('on');}
function lobby(){const r=RS(),best=r.best?fmt(r.best):'아직 없어요',left=Math.max(0,3-(r.n|0));
 const d=dlg(`<div class="hd"><b>🏁 메이플길 그랑프리</b><span>${LAPS}바퀴 · 약 ${Math.round(LEN)}m</span></div>
 <div class="md"><div class="m on"><b>⏱ 기록 도전</b><small>혼자 달려 최고 기록</small></div><div class="m dis"><b>👥 함께 달리기</b><small>준비 중</small></div><div class="m dis"><b>👻 고스트 대결</b><small>준비 중</small></div></div>
 <div class="row">🚗 탈것 고르기</div><div class="vp">${vehChips()}</div>
 <div class="row">🏆 내 최고 기록: ${best}</div>
 <div class="row">🎁 완주 보상 (오늘 ${left}번 남음)</div><div class="rw"><span>🪙 500</span><span>⭐ XP 30</span><span>✨ 최고 기록 깨면 표시</span></div>
 <div class="how">${mob()?'<div>🕹 이동 조이스틱: 위 가속 · 아래 브레이크·후진 · 좌우 핸들</div><div>🌀 드리프트 누른 채 핸들 · 놓으면 미니 터보</div>':'<div>↑ W 가속 · ↓ S 브레이크·후진 · ← → A D 핸들 · Space 부스터</div><div>🌀 Shift 누른 채 핸들 = 드리프트 · 놓으면 미니 터보</div>'}<div>양옆 벽에 부딪히면 살짝 튕겨요 · 아래로 당기면 후진</div></div>
 <div class="bt"><button type="button" class="sub" data-a="x">닫기</button><button type="button" data-a="go">🏁 출발선으로 가기</button></div>`);
 d.querySelectorAll('[data-vk]').forEach(b=>b.onclick=()=>{RS().car=b.dataset.vk;d.querySelectorAll('[data-vk]').forEach(x=>x.classList.toggle('on',x===b));});
 d.querySelector('[data-a="x"]').onclick=dlgClose;d.querySelector('[data-a="go"]').onclick=()=>{dlgClose();start();};}
const VICO={car:'🚗',sled:'🛷',rudolph:'🦌',dog:'🐕',santa:'🎅'};
function vehList(){let L=[];try{L=(W.NK89&&W.NK89.raceVehs)?W.NK89.raceVehs():[];}catch(e){}if(!L.length)L=[{k:'car.red',base:'car',n:'빌린 빨간 자동차',rent:1}];return L;}
function vehPick(){const L=vehList(),r=RS();let v=L.find(x=>x.k===r.car);if(!v){const d=(W.NK89&&W.NK89.raceCar)?W.NK89.raceCar():'';v=L.find(x=>x.k===d)||L[0];}return v;}
function vehChips(){const L=vehList(),cur=vehPick();return L.map(v=>`<button type="button" class="vc ${v.k===cur.k?'on':''}" data-vk="${v.k}">${VICO[v.base]||'🚗'} ${v.n}</button>`).join('');}
// ── 경주 ──
function start(){const h=H();if(!h||!h.me)return;build3D();hudMake();try{h.standUp&&h.standUp();}catch(e){}try{h.endFish&&h.endFish();}catch(e){}
 R.car=vehPick().k;R.sc0=h.me.o.scale.x||1;
 const g=at(-7);const p=h.me.o.position;p.set(g.x,p.y,g.z);R.dir=g.dir;h.me.dir=g.dir;h.me.o.rotation.y=g.dir;
 R.v=0;R.mdir=g.dir;R.dr=0;R.dch=0;T.d=false;R.lap=1;R.laps=[];R.cp=0;R.hint=null;R.boost=0;R.gauge=30;R.coinN=0;R.wrongT=0;R.offT=0;R.lastS=rel(near(g.x,g.z).s);R.camP=null;R.camL=null;T.l=T.r=T.b=false;coinsReset();
 try{document.querySelectorAll('.modal.show').forEach(m=>{if(m.id!=='start')m.classList.remove('show');});const hb=document.getElementById('hfBagP');if(hb)hb.classList.remove('on');}catch(e){}document.body.classList.add('raceOn');tags(false);R.st='count';R.cd0=performance.now();q('best').textContent=RS().best?fmt(RS().best):'--:--.--';q('lap').textContent='1';q('t').textContent='00:00.00';
 try{h.setYaw&&h.setYaw(g.dir+Math.PI);}catch(e){}}
function useBoost(){if(R.st!=='run')return;if(R.gauge<50){msg('🔥 게이지가 반 이상 차야 써요',true,1200);return;}R.gauge-=50;R.boost=Math.max(R.boost,1.6);msg('🔥 부스터!',false,900);}
function tags(on){/* 내 머리 위 이름표(me.tag)는 경주 중 숨겨요 — 앞이 가려서 (게임이 visible 을 다시 켜서 재질을 꺼요) */try{const me=H().me;if(me&&me.tag&&me.tag.material)me.tag.material.visible=!!on;}catch(e){}}
function end(quiet){const h=H();R.st='off';trackIdle();R.dr=0;T.d=false;try{if(h.me&&R.sc0)h.me.o.scale.setScalar(R.sc0);}catch(e){}tags(true);document.body.classList.remove('raceOn');try{h.setCamOv(null);}catch(e){}T.l=T.r=T.b=false;if(!quiet)dlgClose();}
function askQuit(){if(R.st==='off')return;const cb=H().confirmBox;const go=()=>{end(true);msg('');};if(cb)cb('<h3>🏁 그만할까요?</h3><p>지금 경주는 기록되지 않아요.</p>',go);else go();}
function finish(){const total=(performance.now()-R.t0)/1000;R.st='done';trackIdle();const r=RS();const nb=!r.best||total<r.best;if(nb)r.best=+total.toFixed(2);let rw='';
 if((r.n|0)<3){r.n=(r.n|0)+1;try{const S=S_();S.coins=(S.coins|0)+500;H().addXP&&H().addXP(30,'레이싱 완주');H().hud&&H().hud();H().coin&&H().coin();}catch(e){}rw=`<div class="rw" style="justify-content:center;margin-top:8px"><span>🪙 +500</span><span>⭐ XP +30</span><span>오늘 ${3-r.n}번 남음</span></div>`;}
 else rw='<div class="rw" style="justify-content:center;margin-top:8px"><span>오늘 보상은 다 받았어요 · 기록은 계속 재요</span></div>';
 try{H().save&&H().save();}catch(e){}
 const lapsH=R.laps.map((t,i)=>`<div>${i+1}바퀴<b>${fmt(t)}</b></div>`).join('');const bl=Math.min(...R.laps);
 setTimeout(()=>{document.body.classList.remove('raceOn');
  const d=dlg(`<div class="hd"><b>🏁 완주!</b><span>메이플길 그랑프리 · 기록 도전</span></div><div class="big">${fmt(total)}</div>${nb?'<div class="nb">✨ 최고 기록!</div>':`<div class="nb" style="color:#8a7358">🏆 최고 ${fmt(r.best)}</div>`}
  <div class="res">${lapsH}<div>가장 빠른 바퀴<b>${fmt(bl)}</b></div><div>모은 코인<b>🪙 ${R.coinN}</b></div></div>${rw}
  <div class="bt"><button type="button" class="sub" data-a="x">닫기</button><button type="button" data-a="go">🔁 다시 달리기</button></div>`);
  d.querySelector('[data-a="x"]').onclick=()=>{end();};d.querySelector('[data-a="go"]').onclick=()=>{end();start();};},900);}
// 차 모양: 경주 중에는 경주 차를 보여요 (game-v2 의 탈것 표시가 이 값을 써요)
W.__nkRaceVeh=()=>(R.st==='count'||R.st==='run'||R.st==='done')?R.car:'';
// 움직임: game-v2 이동 대신 자동차처럼
W.__nkRaceMove=(dt,mx,my)=>{if(R.st!=='count'&&R.st!=='run'&&R.st!=='done')return null;const h=H(),me=h&&h.me;if(!me)return null;
 const now=performance.now();
 if(R.st==='count'){const k=(now-R.cd0)/1000;const n=3-Math.floor(k);const cd=q('cd');if(cd)cd.textContent=k<3?String(n):k<3.7?'출발!':'';if(k>=3&&R.st==='count'){R.st='run';R.t0=now;R.lapT0=now;}if(R.st==='count'){me.dir=R.dir;return {moving:false};}}
 if(R.st==='run'){const cd=q('cd');if(cd&&(now-R.cd0)/1000>3.7&&cd.textContent)cd.textContent='';}
 const m=mob();/* v287 조작감: 조이스틱은 가운데 미세 조정이 쉽게(곡선), 키보드는 부드럽게 꺾여요 */
 const kb=(T.r?1:0)-(T.l?1:0),ax=Math.abs(mx)<.08?0:Math.sign(mx)*Math.pow(Math.min(1,(Math.abs(mx)-.08)/.92),1.35);const steer=Math.max(-1,Math.min(1,ax+kb));
 const thr=R.st==='done'?0:(my>.2?1:0),brk=R.st==='done'?1:(my<-.2?1:0);
 const p=me.o.position;const nr=near(p.x,p.z,R.hint);R.hint=nr.i;const off=nr.d>ROAD+.5;
 if(R.boost>0)R.boost-=dt;const vmax=R.boost>0?34:off?12:24;
 // 가속 · 브레이크 · 후진 (벽 앞에서 멈춰도 아래로 당기면 뒤로 빠져요)
 if(R.boost>0)R.v+=(vmax-R.v)*Math.min(1,dt*3.2);
 else if(thr)R.v+=(R.v<0?24:R.v<vmax?(R.v<10?16:12):-18)*dt;
 else if(brk)R.v+=(R.v>.3?-30:R.st==='run'?-9:-30)*dt;
 else R.v-=Math.sign(R.v)*Math.min(Math.abs(R.v),(R.v>0?4:8)*dt);
 if(R.v>vmax&&R.boost<=0)R.v=Math.max(vmax,R.v-18*dt);R.v=Math.max(R.st==='run'?-7:0,R.v);if(R.st==='done')R.v=Math.max(0,R.v);
 const sr=Math.max(-1,Math.min(1,R.v/6));R.steer+=(steer-R.steer)*Math.min(1,dt*(kb&&!ax?7:12));
 // 빠를수록 핸들이 조금 덜 꺾여서 직진이 안정돼요
 const turn=2.25-.65*Math.min(1,Math.abs(R.v)/24);
 // 드리프트: 누른 채 핸들 → 차는 안쪽으로 더 돌고, 실제 움직이는 방향(mdir)은 늦게 따라와서 옆으로 미끄러져요
 if(R.st==='run'&&!R.dr&&T.d&&R.v>9&&Math.abs(steer)>.3){R.dr=1;R.dsgn=Math.sign(steer);R.dch=0;}
 if(R.dr&&(!T.d||R.v<6||R.st!=='run')){const c=R.dch;R.dr=0;if(R.st==='run'){if(c>=1.6){R.boost=Math.max(R.boost,1.1);msg('🔥 주황 터보!',false,900);}else if(c>=.8){R.boost=Math.max(R.boost,.6);msg('💨 파랑 터보!',false,800);}}}
 if(R.dr){R.dir-=(R.dsgn*.95+R.steer*.6)*2.05*sr*dt;R.v-=2.6*dt;let a=R.dir-R.mdir;a=Math.atan2(Math.sin(a),Math.cos(a));R.mdir+=a*Math.min(1,dt*2.3);R.dch+=dt*(Math.abs(a)>.12?1:.35);if(off)R.dch=Math.max(0,R.dch-dt*2);}
 else{R.dir-=R.steer*turn*sr*dt*(R.boost>0?.85:1);
  // 손을 떼면 길 방향으로 살짝 맞춰 줘요 (도로 위 · 앞으로 갈 때만)
  if(Math.abs(steer)<.05&&R.v>6&&!off&&R.st==='run'){const g=SEG[nr.i],td=Math.atan2(g.dx,g.dz);let e=td-R.dir;e=Math.atan2(Math.sin(e),Math.cos(e));if(Math.abs(e)<.5)R.dir+=e*Math.min(1,dt*1.6);}
  let a=R.dir-R.mdir;a=Math.atan2(Math.sin(a),Math.cos(a));R.mdir+=a*Math.min(1,dt*14);}
 let nx=p.x+Math.sin(R.mdir)*R.v*dt,nz=p.z+Math.cos(R.mdir)*R.v*dt;
 let n2=near(nx,nz,nr.i);
 if(n2.d>WALL_IN){/* v287 양옆 벽: 벽 안쪽으로 되돌리고, 벽 쪽으로 가던 힘만 살짝 튕겨내요 (벽을 따라 미끄러지며 계속 달릴 수 있어요) */
  const ox=(nx-n2.px)/n2.d,oz=(nz-n2.pz)/n2.d;nx=n2.px+ox*WALL_IN;nz=n2.pz+oz*WALL_IN;
  let vx=Math.sin(R.mdir)*R.v,vz=Math.cos(R.mdir)*R.v;const vn=vx*ox+vz*oz;
  if(vn>0){vx-=(1+.3)*vn*ox;vz-=(1+.3)*vn*oz;const sp=Math.hypot(vx,vz)*.94;const sg=R.v<0?-1:1;R.v=sg*sp;if(sp>.2){const md=Math.atan2(vx*sg,vz*sg);let e=md-R.dir;e=Math.atan2(Math.sin(e),Math.cos(e));R.mdir=md;R.dir+=e*.55;}
   if(R.dr&&vn>5){R.dr=0;R.dch=0;}if(vn>5&&now-R.bumpT>900){R.bumpT=now;msg('💥 쿵!',true,700);try{H().sfx&&H().sfx('bump');}catch(e){}}}
  n2=near(nx,nz,n2.i);}
 p.x=nx;p.z=nz;me.dir=R.dir;me.o.rotation.y=R.dir+(R.dr?R.dsgn*.1:0);
 if(R.st==='run'){
  // 진행 · 바퀴
  const s=rel(n2.s),ls=R.lastS;R.lastS=s;
  if(s>LEN*.24&&s<LEN*.5&&R.cp===0)R.cp=1;else if(s>LEN*.5&&s<LEN*.75&&R.cp===1)R.cp=2;else if(s>LEN*.75&&R.cp===2)R.cp=3;
  if(ls>LEN*.85&&s<LEN*.15){if(R.cp===3){const lt=(now-R.lapT0)/1000;R.laps.push(lt);R.lapT0=now;R.cp=0;if(R.laps.length>=LAPS){finish();}else{R.lap++;q('lap').textContent=String(R.lap);msg(R.lap===LAPS?'🏁 마지막 바퀴!':`${R.lap}바퀴째 · 지난 바퀴 ${fmt(lt)}`,false,1800);coinsReset();}}}
  else if(ls<LEN*.15&&s>LEN*.85){R.cp=0;}
  // 반대 방향
  const ds=((s-ls+LEN*1.5)%LEN)-LEN*.5;if(R.v>4&&ds<-.02)R.wrongT+=dt;else R.wrongT=Math.max(0,R.wrongT-dt*2);if(R.wrongT>.8&&now>R.msgT)msg('↩ 반대 방향이에요',true,1000);
  if(off&&R.v>8){R.offT+=dt;if(R.offT>.6&&now>R.msgT)msg('🌿 도로 밖은 느려져요',true,900);}else R.offT=0;
  // 부스터 발판 · 코인
  for(const pd of PADS){if(Math.hypot(nx-pd.x,nz-pd.z)<2&&R.boost<1.2){R.boost=1.8;msg('⚡ 부스터 발판!',false,900);}}
  for(const c of R.coins){if(c.on&&Math.hypot(nx-c.m.position.x,nz-c.m.position.z)<1.5){c.on=false;c.m.visible=false;R.coinN++;R.gauge=Math.min(100,R.gauge+12);try{H().coin&&H().coin();}catch(e){}}}
  R.gauge=Math.min(100,R.gauge+3*dt);
 }
 return {moving:Math.abs(R.v)>.3};};
// 카메라: 차 뒤에서 따라가요
function fxTick(dt){/* 드리프트 연기 · 불꽃 */const Tm=W.THREE,sc=H().scene,me=H().me;if(!Tm||!sc||!me)return;
 if(!R.fxG){R.fxG=new Tm.Group();R.fxG.name='raceFx';sc.add(R.fxG);const g=new Tm.IcosahedronGeometry(.32,0),sg=new Tm.OctahedronGeometry(.13,0);for(let i=0;i<36;i++){const sp=i%3===2;const m=new Tm.Mesh(sp?sg:g,new Tm.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}));m.visible=false;m.userData={t:0,life:0,sp,vx:0,vy:0,vz:0};R.fxG.add(m);R.fx.push(m);}}
 if(R.dr&&R.v>6){R.fxT-=dt;if(R.fxT<=0){R.fxT=.035;const p=me.o.position,fx=Math.sin(R.dir),fz=Math.cos(R.dir);for(const sd of [-1,1]){const m=R.fx.find(x=>!x.visible&&!x.userData.sp);if(m){m.visible=true;const u=m.userData;u.t=0;u.life=.7;m.position.set(p.x-fx*1.2+fz*sd*.6,.3,p.z-fz*1.2-fx*sd*.6);u.vx=(Math.random()-.5)*.8;u.vy=.9+Math.random()*.6;u.vz=(Math.random()-.5)*.8;m.material.color.set('#c9c3ba');m.scale.setScalar(.7);}}
  if(R.dch>=.8){for(const sd of [-1,1]){const m=R.fx.find(x=>!x.visible&&x.userData.sp);if(m){m.visible=true;const u=m.userData;u.t=0;u.life=.35;m.position.set(p.x-fx*1.1+fz*sd*.55,.25,p.z-fz*1.1-fx*sd*.55);u.vx=(Math.random()-.5)*3-fx*2;u.vy=1.5+Math.random()*2;u.vz=(Math.random()-.5)*3-fz*2;m.material.color.set(R.dch>=1.6?'#ff8a1a':'#3ab4ff');m.scale.setScalar(1);}}}}}
 for(const m of R.fx){if(!m.visible)continue;const u=m.userData;u.t+=dt;const k=u.t/u.life;if(k>=1){m.visible=false;m.material.opacity=0;continue;}m.position.x+=u.vx*dt;m.position.y+=u.vy*dt;m.position.z+=u.vz*dt;if(u.sp){u.vy-=7*dt;m.material.opacity=1-k;}else{m.scale.setScalar(.7+k*1.9);m.material.opacity=.72*(1-k);}}}
function camTick(dt){try{fxTick(dt);}catch(e){}if(R.st!=='count'&&R.st!=='run'&&R.st!=='done')return;const h=H(),me=h.me;if(!me)return;if(me.tag&&me.tag.material&&me.tag.material.visible)me.tag.material.visible=false;{const k=(R.sc0||1)*SC;if(Math.abs(me.o.scale.x-k)>1e-3)me.o.scale.setScalar(k);}const p=me.o.position;let da=R.dir-R.mdir;da=Math.atan2(Math.sin(da),Math.cos(da));const cdir=R.mdir+da*.35;/* 드리프트 땐 미끄러지는 방향 쪽에서 비스듬히 봐요 */const sx=Math.sin(cdir),sz=Math.cos(cdir);const bk=(R.boost>0?8.8:7.6)*.78,up=(mob()&&innerHeight>innerWidth?4.8:4.0)*.78;
 const want=[p.x-sx*bk,p.y+up,p.z-sz*bk],look=[p.x+sx*7,p.y+1.1,p.z+sz*7];if(!R.camP){R.camP=want.slice();R.camL=look.slice();}const k=Math.min(1,dt*6),kl=Math.min(1,dt*9);
 for(let i=0;i<3;i++){R.camP[i]+=(want[i]-R.camP[i])*k;R.camL[i]+=(look[i]-R.camL[i])*kl;}try{h.setCamOv([...R.camP,...R.camL]);}catch(e){}}
function hudTick(){if(!hud||(R.st!=='run'&&R.st!=='count'))return;const now=performance.now();if(R.st==='run')q('t').textContent=fmt((now-R.t0)/1000);q('spd').textContent=String(Math.round(Math.abs(R.v)*3.6));
 q('gg').style.width=R.gauge.toFixed(0)+'%';q('coin').textContent=String(R.coinN);const b=hud.querySelector('.boost');b.classList.toggle('off',R.gauge<50);b.classList.toggle('on',R.boost>0);
 {const d=q('dft');if(d){const on=!!R.dr;d.classList.toggle('on',on);d.classList.toggle('b1',on&&R.dch>=.8&&R.dch<1.6);d.classList.toggle('b2',on&&R.dch>=1.6);if(on)d.textContent=R.dch>=1.6?'🔥 주황 터보 준비!':R.dch>=.8?'💨 파랑 터보 준비':'🌀 드리프트';}}
 if(now>R.msgT){const m=q('msg');m&&m.classList.remove('on');}
 const dot=$('raceDot');if(dot&&R.mapK){const p=H().me.o.position;dot.setAttribute('cx',((p.x-R.mapK.x0)*R.mapK.k).toFixed(1));dot.setAttribute('cy',((p.z-R.mapK.z0)*R.mapK.k).toFixed(1));}
 for(const c of R.coins)if(c.on)c.m.rotation.y+=.05;}
// PC 키: Space 부스터 · 경주 중 Esc 그만하기
addEventListener('keyup',e=>{if(e.code==='ShiftLeft'||e.code==='ShiftRight')T.d=false;},true);
addEventListener('keydown',e=>{if(R.st!=='run'&&R.st!=='count')return;if(e.code==='ShiftLeft'||e.code==='ShiftRight'){T.d=true;return;}if(e.code==='Space'){e.preventDefault();e.stopPropagation();if(!e.repeat)useBoost();}else if(e.code==='Escape'){askQuit();}},true);
// 섬 버튼
function btnTick(){const on=onNow();let b=$('raceBtn');if(!on){if(b)b.style.display='none';if(R.st!=='off')end(true);if(G3)G3.visible=false;return;}
 if(!b){addCss();b=document.createElement('button');b.id='raceBtn';b.type='button';b.textContent='🏁 레이싱';b.onclick=()=>{if(R.st!=='off')return;lobby();};document.body.appendChild(b);}
 const h=H(),am=h.anyModal&&h.anyModal();b.style.display=h.started&&!am&&R.st==='off'?'':'none';if(!G3)build3D();if(G3)G3.visible=true;}
// 시작: 하우징 섬에서만
const iv=setInterval(()=>{const h=H();if(!h)return;if(!h.HOUSEBOOT){clearInterval(iv);return;}if(!h.started||!h.me||!h.scene)return;clearInterval(iv);
 h.PHOOK.push(dt=>{try{camTick(dt);hudTick();}catch(e){console.warn('[race]',e);}});setInterval(()=>{try{btnTick();}catch(e){}},400);btnTick();},300);
W.NK_RACE={R,T,start,end,lobby,near,at,LEN:()=>LEN};
})();
