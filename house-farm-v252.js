// ─────────────────────────────────────────────────────────────
// v252 🏡 하우징 섬 + 🌱 농사 (사용자 승인 t178u: 영상 시안 그대로)
//  · 하우징 섬 = 안1 미국 주택가(메이플길·파인길) 집터 50칸 · 집터·텃밭은 내 화면 기준(개인 인스턴스)
//  · v253: 섬도 실시간 방(21)에 들어가요 — 다른 낚시꾼이 보이고 채팅·이모트를 나눠요.
//          다른 사람 텃밭은 그 사람 집터가 내 집터와 겹치지 않을 때만 보여요 (같은 집터면 숨겨요 · 같은 집터를 여러 명이 고르면 먼저 보인 1명)
//  · v253: 텃밭 크게 보기는 다가가면 자동이 아니라 텃밭을 눌러야 켜져요 (움직이거나 텃밭 밖을 누르면 꺼져요)
//  · v254: 크게 보기 아래 씨앗 바 — 씨앗을 고른 채로 빈 칸을 쓱 그으면 심기 · 다 자란 칸을 그으면 수확 · 빈 칸 모두 심기 · 모두 수확
//  · 가는 길: 호숫가 「🏡 하우징 섬」 → 무료 전용 배 → 섬 선착장 / 돌아올 때는 늘 출발한 호숫가 서버로
//  · 농사: Lv.10, 집터 옆 농사 땅(2,500골드·4칸) → 텃밭 5단계(4·6·9·16·25칸) · 작물 14종 · 실제 시간으로 자라요(서버 시각 기준)
//  · 저장: S.farm(땅·칸·씨앗) · S.crops(수확한 작물 = 나중에 요리 재료)
//  집·꾸미기·우편함 바로가기·친구 집 방문은 다음 단계예요.
// ─────────────────────────────────────────────────────────────
(function(){'use strict';
const W=window;const $=id=>document.getElementById(id);
const GC={},GN={miniToast:'mini'};const G=k=>{if(GC[k])return GC[k];const h=W.__nkHF;if(!h)return undefined;try{return h[GN[k]||k];}catch(e){return undefined;}};// game-v2 다리(window.__nkHF)로 읽기
const LOG=(...a)=>{try{if(W.__nkFarmLog)console.log('[farm]',...a);}catch(e){}};
// ── 작물 14종 (README-작물시안 · data.py 제안값) dur=초, seed=씨앗값, y=칸당 수확, sell=판매(개당, 0=판매 불가)
const CROPS=[
 {k:'onion',n:'파',lv:10,dur:1800,seed:15,y:2,sell:30,eff:'⭐ 경험치'},
 {k:'chili',n:'고추',lv:12,dur:5400,seed:50,y:2,sell:100,eff:'💰 골드 주머니'},
 {k:'perilla',n:'깻잎',lv:15,dur:2400,seed:10,y:2,sell:25,eff:'🍀 행운'},
 {k:'potato',n:'감자',lv:18,dur:10800,seed:40,y:3,sell:60,eff:'🎁 상자'},
 {k:'corn',n:'옥수수',lv:20,dur:7200,seed:25,y:3,sell:40,eff:'🎣 빠른 입질'},
 {k:'radish',n:'무',lv:22,dur:7200,seed:30,y:2,sell:70,eff:'⭐ 경험치'},
 {k:'carrot',n:'당근',lv:25,dur:5400,seed:20,y:2,sell:55,eff:'🎣 빠른 입질'},
 {k:'garlic',n:'마늘',lv:28,dur:14400,seed:40,y:3,sell:80,eff:'💰 골드 주머니'},
 {k:'dropwort',n:'미나리',lv:30,dur:3600,seed:15,y:2,sell:35,eff:'⭐ 경험치'},
 {k:'tomato',n:'토마토',lv:33,dur:9000,seed:30,y:3,sell:55,eff:'🎁 상자'},
 {k:'strawberry',n:'딸기',lv:35,dur:21600,seed:0,y:2,sell:0,eff:'🍀 행운',box:1},
 {k:'pumpkin',n:'호박',lv:40,dur:14400,seed:60,y:2,sell:160,eff:'🎁 상자'},
 {k:'cabbage',n:'배추',lv:45,dur:10800,seed:40,y:2,sell:110,eff:'⭐ 경험치'},
 {k:'ginger',n:'생강',lv:50,dur:18000,seed:60,y:3,sell:130,eff:'💰 골드 주머니'}];
const CR={};CROPS.forEach(c=>{c.xp=Math.max(3,Math.round(c.dur/600)+2);CR[c.k]=c;});
// 텃밭 단계 (BALANCE_HOUSING_FARM.md 3-2)
const STAGES=[null,{lv:10,cost:2500,n:4},{lv:14,cost:6500,n:6},{lv:20,cost:22000,n:9},{lv:37,cost:120000,n:16},{lv:52,cost:300000,n:25}];
const LV_MIN=10,OX=-760,BERRY_P=.025;
const IMG=(k,s)=>'img/farm/'+k+'_s'+s+'.webp',ICO=k=>'img/farm/item_'+k+'.webp';
const fmt=s=>{s=Math.max(0,Math.ceil(s));if(s<60)return s+'초';if(s<3600){const m=Math.floor(s/60),r=s%60;return m+'분'+(r&&m<10?' '+r+'초':'');}const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h+'시간'+(m?' '+m+'분':'');};
const fmtD=s=>{const h=Math.floor(s/3600),m=Math.round(s%3600/60);return h?(h+'시간'+(m?' '+m+'분':'')):m+'분';};
const num=n=>(+n||0).toLocaleString('ko-KR');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const coinI='<span class="hfC">🪙</span>';
// ── 게임 상태 ──
const S_=()=>G('S');const lv=()=>{try{return +G('myLv')()||1;}catch(e){return 1;}};
const saveG=()=>{try{G('save')();}catch(e){}};const hudG=()=>{try{G('hud')();}catch(e){}};
const toastG=(h,ms)=>{try{G('toast')(h,ms||2200);}catch(e){}};const mini=(h,ms)=>{if(barOn()){hint(h,ms||2000);return;}try{G('miniToast')(h,ms||2000);}catch(e){toastG(h,ms);}};
const sfx=k=>{try{W.__nkHF.coin();}catch(e){}};
function F(){const S=S_();if(!S)return null;if(S.farm&&typeof S.farm==='object'){const f=S.farm;f.plots=Array.isArray(f.plots)?f.plots:[];f.seeds=f.seeds||{};f.lv=Math.max(1,Math.min(5,f.lv|0||1));return f;}return null;}
function crops(){const S=S_();if(!S.crops||typeof S.crops!=='object')S.crops={};return S.crops;}
// ── 시계: 서버 시각 기준 (기기 시계를 바꿔도 덜 흔들리게) ──
let SKEW=null;try{const v=sessionStorage.getItem('nk_farmSkew');if(v!=null&&v!=='')SKEW=+v;}catch(e){}
function now(){const RT=W.NK_RT;if(RT&&RT.mode==='on'&&Number.isFinite(+RT.clockSkew))return Date.now()-RT.clockSkew;return Date.now()-(SKEW||0);}
async function syncClock(){try{const t0=Date.now();const r=await fetch(location.pathname+'?t='+t0,{method:'HEAD',cache:'no-store'});const d=r.headers.get('date');const t1=Date.now();if(!d)return;const sv=Date.parse(d)+500;if(!Number.isFinite(sv))return;SKEW=Math.round((t0+t1)/2-sv);if(Math.abs(SKEW)<1500)SKEW=0;try{sessionStorage.setItem('nk_farmSkew',String(SKEW));}catch(e){}LOG('skew',SKEW);}catch(e){}}
/* v255: 집 1단계부터 성장 시간 −2/4/6/8/10% (NK_HX) */const growK=()=>{try{return 1-((W.NK_HX&&W.NK_HX.v('grow'))||0)/100;}catch(e){return 1;}};const durOf=c=>c.dur*growK();
function plotInfo(p){if(!p||!p.c||!CR[p.c])return {st:0};const c=CR[p.c];const du=durOf(c);let el=(now()-(+p.t0||0))/1000;if(el<0)el=0;const k=Math.min(1,el/du);return {c,st:k>=1?3:k<.45?1:2,k,left:du-el};}
const nPlots=()=>{const f=F();return f?STAGES[f.lv].n:0;};
const unlocked=c=>lv()>=c.lv;
// ── 오래된 칸 자리 정리 · 타임스탬프 이상값 ──
function sanitize(){const f=F();if(!f)return;const n=nPlots(),t=now();f.plots.length=Math.max(f.plots.length,0);for(let i=0;i<f.plots.length;i++){const p=f.plots[i];if(!p)continue;if(!CR[p.c]){f.plots[i]=null;continue;}if(!(+p.t0>0)||+p.t0>t+86400e3)p.t0=t;}if(f.plots.length>25)f.plots.length=25;void n;}
W.NK_FARM_DATA={CROPS,CR,STAGES,now,plotInfo,F,crops};

// ═════════════ 호숫가: 「🏡 하우징 섬」 버튼 ═════════════
const HB=!!W.__nkHOUSEBOOT;
function islandOn(){try{const u=G('uiOpt');if(typeof u==='function'&&String(u('houseIsl','on'))==='off')return false;}catch(e){}return true;}
function curCh(){try{const RT=W.NK_RT;const v=+(RT&&RT.serverId&&RT.serverId())||+G('CFG').ch||1;return v>=1&&v<=4?v:1;}catch(e){return 1;}}
function sailFx(txt){let el=$('hfSail');if(!el){el=document.createElement('div');el.id='hfSail';el.innerHTML='<div class="hfs-sky"></div><div class="hfs-sea"><i></i><i></i><i></i></div><div class="hfs-boat">⛵</div><b></b>';document.body.appendChild(el);}el.querySelector('b').textContent=txt;requestAnimationFrame(()=>el.classList.add('on'));}
function houseSwitch(to){const S=S_();if(!S)return;
 try{if(G('mySeat'))G('standUp')();}catch(e){}try{const fi=G('fishing');if(fi&&fi.state!=='off')G('endFish')();}catch(e){}
 const SS=sessionStorage;const tips=to?['집터를 골라 농사 땅을 사면 그 자리가 내 집터가 돼요','작물은 게임을 꺼 둔 동안에도 자라요','다 자란 작물은 시들지 않아요','딸기 씨앗은 상자에서 가끔 나와요','Lv.35부터 집을 지을 수 있어요 (곧 열려요)']:['많은 어종을 크게 낚으면 이 주의 낚시왕!','어항이 가득 차면 상점에 팔아요','배 위에서도 멈추면 낚시할 수 있어요'];
 try{if(to){SS.setItem('nk_house','1');SS.setItem('nk_houseFrom',String(curCh()));}else{SS.removeItem('nk_house');const f=+SS.getItem('nk_houseFrom')||1;const CFG=G('CFG');if(CFG)CFG.ch=f;try{localStorage.setItem('nk_cfg',JSON.stringify(Object.assign({},JSON.parse(localStorage.getItem('nk_cfg')||'{}'),{ch:f})));}catch(_){}}
  SS.setItem('nk_autogo',String(Date.now()));SS.setItem('nk_autoTxt',to?'⛵ 하우징 섬으로 가는 중…':'🏞 호숫가로 돌아가요…');SS.setItem('nk_autoTip',tips[Math.random()*tips.length|0]);}catch(e){}
 try{S.vehRide=0;}catch(e){}saveG();sailFx(to?'⛵ 무료 배를 타고 하우징 섬으로 가요…':'⛵ 호숫가로 돌아가요…');setTimeout(()=>location.reload(),1300);}
function askGo(){if(lv()<LV_MIN){toastG('🏡 하우징 섬은 Lv.'+LV_MIN+'부터 갈 수 있어요',2000);return;}
 const cb=G('confirmBox');const html='<h3>🏡 하우징 섬</h3><p>선착장의 <b>무료 전용 배</b>를 타고 하우징 섬으로 갈까요?<br><small class="muted">섬에서 집터를 골라 농사 땅을 사고 작물을 키울 수 있어요. 돌아올 때는 지금 호숫가로 와요.</small></p>';
 if(cb)cb(html,()=>houseSwitch(true));else if(confirm('하우징 섬으로 갈까요?'))houseSwitch(true);}
function lakeBtn(){let b=$('houseBtn');const st=G('started'),am=G('anyModal');const show=!HB&&islandOn()&&st&&!G('SKYBOOT')&&!G('SEABOOT')&&!(am&&am())&&lv()>=LV_MIN&&!W.NK_PREV&&!(W.NK_SPEC||document.body.classList.contains('watch'));
 if(!show){if(b)b.style.display='none';return;}if(!b){b=document.createElement('button');b.id='houseBtn';b.type='button';b.innerHTML='🏡 하우징 섬';b.onclick=askGo;document.body.appendChild(b);}b.style.display='';}
if(!HB)setInterval(()=>{try{lakeBtn();}catch(e){}},500);

// 딸기 씨앗: 상자를 열 때 2.5%로 한 번 더 굴려 1개 (Lv.35 · 농사 땅이 있을 때)
W.__nkBoxFxWrap=function(orig){return function(list){try{const f=F();if(f&&lv()>=CR.strawberry.lv&&Array.isArray(list)){let n=0;list.forEach(()=>{if(Math.random()<BERRY_P)n++;});if(n){f.seeds.strawberry=(f.seeds.strawberry|0)+n;saveG();setTimeout(()=>mini('🍓 딸기 씨앗 '+n+'개를 얻었어요 · 하우징 섬 텃밭에 심을 수 있어요',3200),2600);}}}catch(e){}return orig.apply(this,arguments);};};
{const iv2=setInterval(()=>{const h=W.__nkHF;if(!h)return;clearInterval(iv2);try{h.wrapBoxFx(W.__nkBoxFxWrap);}catch(e){console.warn('[farm] boxFx',e);}},200);}

if(!HB){return;}
// ═════════════ 하우징 섬 ═════════════
document.body.classList.add('houseB');W.NK_NODUCK=1;
const T=W.THREE;let PADS=null,I=null,ISL=null,LAND=null,SLOTS=[],farmG=null,FB=null,soilKey='',plotsV=[],cropRoot=null,markers=null,boat=null;
const lw=(s,lx,lz)=>{const c=Math.cos(s.ry),sn=Math.sin(s.ry);return [OX+s.x+lx*c+lz*sn,s.z-lx*sn+lz*c];};
const inPoly=(x,z,pts)=>{let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [xi,zi]=pts[i],[xj,zj]=pts[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;};
const segD=(px,pz,a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t);};
const edgeD=(x,z,pts)=>{let m=1e9;for(let i=0;i<pts.length;i++)m=Math.min(m,segD(x,z,pts[i],pts[(i+1)%pts.length]));return m;};
let PIER=null;
function islBlocked(x,z){if(farmG&&F()){const lp=farmLocal(x,z),h=farmHalf()+.35;if(Math.abs(lp[0])<h&&Math.abs(lp[1])<h)return true;}if(rfBlock(x,z))return true;try{if(W.NK_HSTAGE&&W.NK_HSTAGE.block(x,z))return true;}catch(e){}try{if(W.NK_COOK2&&W.NK_COOK2.block(x,z))return true;}catch(e){}return false;}
// v261 섬 안전망: 어떤 이유로든 섬 땅 밖(바다·섬 밖 빈 맵·숫자 오류)에 서 있으면 마지막으로 서 있던 땅으로 돌려놓고, 집·텃밭 안에 갇히면 가장 가까운 빈 땅으로 빼내요
const ISF={lg:null,n:0,un:0,log:[]};
function islSafe(){const me=G('me');if(!me||!me.o||!LAND)return;/* 집 안(실내 칸)은 섬 밖 좌표라 안전망은 쉬어요 — 방 안 안전은 house-room 이 맡아요 */try{if(W.NK_HROOM&&(W.NK_HROOM.inside||W.NK_HROOM.R.busy))return;}catch(e){}const p=me.o.position;const ok=isFinite(p.x)&&isFinite(p.z)&&p.x<-600&&onLand(p.x,p.z);
 if(ok&&!islBlocked(p.x,p.z)){ISF.lg=[p.x,p.z];return;}
 if(ok){/* 집·텃밭 안: 가까운 빈 땅 찾기 */for(let r=.4;r<=8;r+=.4)for(let a=0;a<24;a++){const x=p.x+Math.cos(a/24*6.283)*r,z=p.z+Math.sin(a/24*6.283)*r;if(onLand(x,z)&&!islBlocked(x,z)){p.x=x;p.z=z;ISF.un++;if(ISF.log.length<20)ISF.log.push(['out',+x.toFixed(1),+z.toFixed(1)]);return;}}return;}
 const to=ISF.lg||null;if(ISF.log.length<20)ISF.log.push(['back',+(+p.x).toFixed(1),+(+p.z).toFixed(1)]);ISF.n++;if(to){p.x=to[0];p.z=to[1];p.y=.1;}else{try{spawn();}catch(e){}}}
W.__nkIslSafe=ISF;
function onLand(wx,wz){if(!LAND)return false;const x=wx-OX,z=wz;if(PIER&&x<PIER.x1&&x>PIER.x0&&Math.abs(z-PIER.z)<1.1)return true;return inPoly(x,z,LAND)&&edgeD(x,z,LAND)>1.2;}
function groundY(wx,wz){try{const ry=W.NK_HROOM&&W.NK_HROOM.y(wx,wz);if(ry!=null)return ry;}catch(e){}if(!onLand(wx,wz))return -.2;if(PLZ&&Math.hypot(wx-OX-PLZ[0],wz-PLZ[1])<PLZ[2]+.3)return .17;return .1;}
let PLZ=null;
// v260 광장·정원 켄니 모델: 모델(+부분 메시)마다 InstancedMesh 1개 (모델 데이터가 아직이면 잠깐 뒤 다시)
let PGL=null;function plazaGLB(list,tries){if(!list.length)return;const GL=G('GLB');const need=[...new Set(list.map(q=>q[0]))];if(!GL||need.some(k=>!GL[k])){if((tries|0)<40)setTimeout(()=>plazaGLB(list,(tries|0)+1),500);else console.warn('[farm] glb missing',need.filter(k=>!GL||!GL[k]));if(!GL||need.every(k=>!GL[k]))return;}
 if(PGL){G('scene').remove(PGL);}const grp=new T.Group();grp.name='plazaGLB';grp.position.x=OX;grp.userData.noMerge=1;/* 섬 자리(x -760)에 둬야 큰 맵 숨기기에 안 걸려요 */const by={};list.forEach(q=>{if(GL[q[0]])(by[q[0]]=by[q[0]]||[]).push(q);});
 const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),Sv=new T.Vector3(),Y=new T.Vector3(0,1,0),M2=new T.Matrix4();
 for(const k in by){const sc=GL[k].scene;sc.updateMatrixWorld(true);sc.traverse(m=>{if(!m.isMesh)return;const im=new T.InstancedMesh(m.geometry,m.material,by[k].length);im.receiveShadow=true;im.castShadow=false;
   by[k].forEach((q,i)=>{P.set(q[1],q[2],q[3]);Q.setFromAxisAngle(Y,q[5]||0);Sv.setScalar(q[4]);M.compose(P,Q,Sv).multiply(M2.copy(m.matrixWorld));im.setMatrixAt(i,M);});im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere&&im.computeBoundingSphere();im.frustumCulled=false;grp.add(im);});}
 G('scene').add(grp);PGL=grp;}
// ── 섬 만들기 ──
/* ── 분수 광장: 슈퍼초월급 물고기 황금 동상 (5초마다 다른 슈퍼초월 물고기로 바뀌어요) ──
   · 물고기 그림(img/fish/st_*@2x.png)을 밝기만 써서 '금으로 부은 동상' 색으로 칠해요 (평평한 색 단계 = 섬 로우폴리 화풍) + 빛 줄기가 지나가요
   · 늘 카메라 쪽을 봐서(Y축) 옆에서 얇게 보이지 않아요 · 뒤에 겹 4장으로 가장자리 두께
   · 물: 받침 위 물 왕관 8줄 · 수반 가장자리 금물고기 4곳 · 물결 고리 — 게임 프레임(FHOOK)에서만 움직이고, 멀거나 섬이 안 보이면 쉬어요 */
const STX=[{k:'st_carp',n:'천년 금빛잉어',no:'S01',glow:'#ffd34d'},{k:'st_whale',n:'등불 혹등고래',no:'S02',glow:'#ffb347'},{k:'st_ray',n:'구름 가오리',no:'S03',glow:'#c8ecff'},{k:'st_stur',n:'성운 철갑상어',no:'S04',glow:'#b48cff'},{k:'st_bukang',n:'부산 부캉이',no:'S05',glow:'#ffb347'}];
const ST_FS=`uniform sampler2D map;uniform float op,dk,sh,lf;varying vec2 vUv;
void main(){vec4 t=texture2D(map,vUv,1.2);if(texture2D(map,vUv).a<.42)discard;float l=dot(t.rgb,vec3(.299,.587,.114));l=clamp(pow(l,.85)*1.08,0.,1.);l=mix(l,1.,lf)*(1.-lf*.25)+lf*.12;float q=floor(l*5.+.5)/5.;l=mix(l,q,.6);
vec3 d=vec3(.36,.2,.06),m=vec3(.86,.58,.17),h=vec3(1.,.93,.62);vec3 c=l<.5?mix(d,m,l*2.):mix(m,h,(l-.5)*2.);
float s=smoothstep(.09,0.,abs(vUv.x+vUv.y*.35-sh));c+=vec3(1.,.95,.75)*s*.55*step(.35,l);gl_FragColor=vec4(c*dk,op);}`;
function statueFx(pl){const TH=T,Gp=new TH.Group();Gp.position.set(pl[0],0,pl[1]);Gp.name='plazaStatue';ISL.add(Gp);
 const LIST=((W.NKST&&W.NKST.SP)||[]).map(s=>{const b=STX.find(x=>x.k===s.k)||{};return {k:s.k,n:s.n||b.n,no:s.no||b.no,glow:s.glow||b.glow||'#ffd34d'};}).filter(s=>/^st_/.test(s.k));const SPL=(LIST.length?LIST:STX).slice().sort((a,b)=>String(a.no).localeCompare(String(b.no)));
 const TX={},asp={};const tex=k=>{if(!TX[k]){const t=new TH.TextureLoader().load('img/fish/'+k+'@2x.png',x=>{asp[k]=x.image.width/x.image.height;});t.encoding=TH.sRGBEncoding;t.anisotropy=4;TX[k]=t;}return TX[k];};
 SPL.forEach(s=>tex(s.k));
 const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new TH.CanvasTexture(c);})();
 const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const mk=dk=>new TH.ShaderMaterial({uniforms:{map:{value:null},op:{value:1},dk:{value:dk},sh:{value:-1},lf:{value:0}},vertexShader:VS,fragmentShader:ST_FS,transparent:true,side:TH.DoubleSide});
 const S=new TH.Group(),F=new TH.Group();S.add(F);S.position.set(0,3.02,0);Gp.add(S);const geo=new TH.PlaneGeometry(1,1);
 const front=new TH.Mesh(geo,mk(1)),backM=mk(.62);front.renderOrder=7;F.add(front);const backs=[];for(let i=1;i<=2;i++){const m=new TH.Mesh(geo,backM);m.position.z=-.045*i;F.add(m);backs.push(m);}
 const halo=new TH.Mesh(new TH.PlaneGeometry(1,1),new TH.MeshBasicMaterial({map:dot,color:'#ffd34d',transparent:true,opacity:.4,blending:TH.AdditiveBlending,depthWrite:false}));halo.position.z=-.3;halo.renderOrder=5;S.add(halo);
 // 이름판 (받침 앞)
 const pc=document.createElement('canvas');pc.width=512;pc.height=170;const pt=new TH.CanvasTexture(pc);pt.encoding=TH.sRGBEncoding;const plate=new TH.Mesh(new TH.PlaneGeometry(.76,.27),new TH.MeshBasicMaterial({map:pt}));plate.position.set(0,1.72,1.098);Gp.add(plate);
 const plateTxt=s=>{const x=pc.getContext('2d');x.fillStyle='#3b2c28';x.fillRect(0,0,512,170);x.fillStyle='#f6d27a';x.textAlign='center';x.font='bold 62px sans-serif';x.fillText(s.n||'',256,86);x.font='34px sans-serif';x.fillText((s.no||'')+' · 슈퍼 초월급',256,142);pt.needsUpdate=true;};
 // 반짝이 (바뀔 때 터지고, 평소엔 천천히 올라가요)
 const SPn=70,sv=new Float32Array(SPn*3),SD=[];for(let i=0;i<SPn;i++)SD.push({a:Math.random()*6.28,r:.9+Math.random()*1.5,y:Math.random()*3.2,v:.3+Math.random()*.6,b:0});
 const spG=new TH.BufferGeometry();spG.setAttribute('position',new TH.BufferAttribute(sv,3));const spM=new TH.PointsMaterial({map:dot,color:'#fff0a0',size:.22,transparent:true,depthWrite:false,blending:TH.AdditiveBlending});const sp=new TH.Points(spG,spM);sp.frustumCulled=false;Gp.add(sp);
 // 물
 const EM=[];const WN=680,wpos=new Float32Array(WN*3),wg=new TH.BufferGeometry();wg.setAttribute('position',new TH.BufferAttribute(wpos,3));const wm=new TH.Points(wg,new TH.PointsMaterial({map:dot,color:'#a4ddf0',size:.16,transparent:true,opacity:.95,depthWrite:false}));wm.frustumCulled=false;wm.renderOrder=6;Gp.add(wm);let WO=0;
 const arc=(n,o,v)=>{const P=[];for(let i=0;i<n;i++)P.push({y:-9,end:0,d:Math.random()*1.6});EM.push({off:WO,P,o,v,n});WO+=n;};
 const R0=3.35;for(let i=0;i<4;i++){const a=i/4*Math.PI*2;arc(80,()=>[Math.cos(a)*(R0-.25),.9,Math.sin(a)*(R0-.25)],()=>{const k=1.6+Math.random()*.2;return [-Math.cos(a)*k,1.3+Math.random()*.2,-Math.sin(a)*k,.76];});}
 arc(360,()=>{const a=Math.random()*6.283;return [Math.cos(a)*.95,2.95,Math.sin(a)*.95,a];},o=>{const a=o[3],k=.75+Math.random()*.25;return [Math.cos(a)*k,1.1+Math.random()*.4,Math.sin(a)*k,.76];});
 const ringT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.strokeStyle='#fff';x.lineWidth=7;x.beginPath();x.arc(64,64,54,0,7);x.stroke();return new TH.CanvasTexture(c);})();
 const RG=[];for(let i=0;i<6;i++){const m=new TH.Mesh(new TH.PlaneGeometry(1,1),new TH.MeshBasicMaterial({map:ringT,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.77;m.userData={t:3,p:[0,0]};m.renderOrder=6;Gp.add(m);RG.push(m);}
 // 바뀌기
 const ST={i:0,t:0,ph:0,k:1,cur:null,n:0};
 const setSp=s=>{const t=tex(s.k);front.material.uniforms.map.value=t;backM.uniforms.map.value=t;const LF={st_whale:.42,st_bukang:.42,st_stur:.25,st_ray:.05}[s.k]||0;front.material.uniforms.lf.value=backM.uniforms.lf.value=LF;const a=asp[s.k]||(t.image&&t.image.width?t.image.width/t.image.height:1.7);const Wd=Math.min(3.5,2.3*a),Hd=Wd/a;
  F.scale.set(Wd,Hd,1);F.rotation.z=s.k==='st_ray'?.12:.3;F.position.y=Hd*.5+.05;halo.scale.set(Wd*1.25,Wd*1.25,1);halo.position.y=Hd*.55;halo.material.color.set(s.glow);spM.color.set(s.glow).lerp(new TH.Color('#ffffff'),.45);plateTxt(s);ST.cur=s;};
 setSp(SPL[0]);
 const cv=new TH.Vector3(),wp=new TH.Vector3();let T0=0;
 let LT=0,MS=0;const tick=()=>{const now=performance.now()/1000,rd=LT?Math.min(.5,now-LT):.016;LT=now;if(!ISL||!ISL.visible)return;const cam=G('cam');if(!cam)return;Gp.getWorldPosition(wp);if(cam.position.distanceTo(wp)>90)return;const t0=performance.now();let dt=Math.min(.05,rd);T0+=rd;
  S.rotation.y=Math.atan2(cam.position.x-wp.x,cam.position.z-wp.z);S.position.y=3.02+Math.sin(T0*1.3)*.05;
  // 5초마다: 0.4초 사라짐(반짝이 터짐) → 다음 물고기 → 0.4초 나타남
  ST.t+=rd;if(ST.ph===0&&ST.t>=5&&SPL.length>1){ST.ph=1;ST.t=0;SD.forEach(d=>{d.b=1;});}
  if(ST.ph===1){const q=Math.min(1,ST.t/.4);ST.k=1-q;if(q>=1){ST.i=(ST.i+1)%SPL.length;setSp(SPL[ST.i]);ST.ph=2;ST.t=0;ST.n++;}}
  else if(ST.ph===2){const q=Math.min(1,ST.t/.45);ST.k=q;if(q>=1){ST.ph=0;ST.t=0;}}
  const e=ST.k*ST.k*(3-2*ST.k);front.material.uniforms.op.value=e;backM.uniforms.op.value=e;F.scale.z=1;S.scale.setScalar(.82+.18*e);halo.material.opacity=(.3+Math.sin(T0*2)*.08)*(.4+.6*e)+(ST.ph?.25*(1-e):0);
  const shv=((T0*.45)%2.2)-.4;front.material.uniforms.sh.value=shv;
  for(let i=0;i<SPn;i++){const d=SD[i];if(d.b>0){d.b=Math.max(0,d.b-dt*1.2);}const a=d.a+T0*d.v,r=d.r+(1-d.b)*0+d.b*1.6*(1-d.b)*2;sv[i*3]=Math.cos(a)*r;sv[i*3+1]=2.7+((d.y+T0*.35*d.v)%3.2);sv[i*3+2]=Math.sin(a)*r;}spG.attributes.position.needsUpdate=true;spM.size=.22+(ST.ph?.12:0);
  for(const em of EM){for(let i=0;i<em.n;i++){const q=em.P[i];if(q.d>0){q.d-=dt;wpos[(em.off+i)*3+1]=-9;continue;}if(q.y<q.end){const o=em.o(),v=em.v(o);q.x=o[0];q.y=o[1];q.z=o[2];q.vx=v[0];q.vy=v[1];q.vz=v[2];q.end=v[3];if(Math.random()<.03){const r=RG.find(m=>m.userData.t>2.2);if(r){r.userData.t=0;r.userData.p=[q.x+q.vx*.6,q.z+q.vz*.6];}}}
    q.vy-=5.4*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const j=(em.off+i)*3;wpos[j]=q.x;wpos[j+1]=q.y;wpos[j+2]=q.z;}}wg.attributes.position.needsUpdate=true;
  for(const r of RG){r.userData.t+=dt;const k=Math.min(1,r.userData.t/2.2);r.position.x=r.userData.p[0];r.position.z=r.userData.p[1];const sc=.2+k*1.3;r.scale.set(sc,sc,1);r.material.opacity=(1-k)*.5;}MS=MS*.95+(performance.now()-t0)*.05;};
 try{G('FHOOK').push(()=>{try{tick();}catch(e){if(!tick._e){tick._e=1;console.warn('[farm] statue tick',e);}}});}catch(e){}
 W.__nkStatue={get ms(){return +MS.toFixed(3);},get i(){return ST.i;},get n(){return ST.n;},get cur(){return ST.cur&&ST.cur.k;},list:SPL.map(s=>s.k),G:Gp};}
function buildIsland(){
 const mine=(F()||{}).lot|0;
 const plots=[];for(let i=0;i<50;i++)plots.push({vacant:true,padOut:true});/* v255: 빈 집터 흙판은 따로 — 집이 올라간 집터만 숨겨요 */
 const PV=W.NK_PLAZA_V||'statue';/* v260 분수 광장: 'dev' 다듬은 광장(3단 분수) · 'garden' 정원 · 'old' 예전 · vNEXT 'statue' 슈퍼초월 황금 동상 분수(기본) — 되돌리려면 'dev' */
 I=W.NK_ISLAND50.build(T,{layout:'street',plots,mode:'merged',chunk:28,treeGrid:3.6,plazaV:PV});if((PV==='dev'||PV==='statue')&&I.layout.plaza)PLZ=I.layout.plaza.slice(0,2).concat([I.layout.plaza[2]+.35]);W.__nkPLZ=PLZ;
 try{plazaGLB(I.glb||[]);}catch(e){console.warn('[farm] plaza glb',e);}
 ISL=I.group;ISL.position.x=OX;ISL.userData.noMerge=1;ISL.name='houseIsland';
 ISL.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 G('scene').add(ISL);
 if(PV==='statue'&&I.layout.plaza)try{statueFx(I.layout.plaza);}catch(e){console.warn('[farm] statue',e);}
 LAND=I.layout.lands[0];SLOTS=I.slots;PADS=I.pads||null;
 const pr=I.layout.piers[0];if(pr){const ex=pr.x+Math.sin(pr.ry)*pr.L;PIER={x0:Math.min(pr.x,ex)-.5,x1:Math.max(pr.x,ex)+2,z:pr.z,end:[ex,pr.z],start:[pr.x,pr.z]};}
 // 무료 전용 배 (선착장 끝에 묶여 있어요)
 try{const B=W.NK_HOUSE.Builder(T);B.at(0,0,0,0,()=>{B.boxB('plankD',1.1,.32,2.6,0,-.05,0);B.box('plank',1.0,.06,2.4,0,.28,0);B.box('white',1.16,.08,2.64,0,.3,0);B.box('plank',.95,.06,.3,0,.36,.5);B.box('plank',.95,.06,.3,0,.36,-.6);B.rod('logD',.03,[.5,.4,0],[.95,.55,.5],3);B.rod('logD',.03,[-.5,.4,0],[-.95,.55,-.5],3);B.cylB('red',.12,.12,.08,8,0,.32,1.15);});
  const st=B.done();boat=new T.Mesh(st.geo,W.NK_HOUSE.atlas(T).mat);if(PIER){boat.position.set(OX+PIER.end[0]-.6,.02,PIER.end[1]+1.6);boat.rotation.y=Math.PI/2;}G('scene').add(boat);}catch(e){console.warn('[farm] boat',e);}
 // 빈 집터 표시 (농사 땅 구입 가능) — 점선 사각형 하나로 그려요
 buildMarkers();
 W.__nkHouseY=groundY;
 // 걷기: 섬 땅 위에서만 · 내 텃밭 울타리는 못 들어가요
 /* v261 섬 밖으로 사라지던 문제: 게임 이동은 '지금 자리가 막혀 있으면(갇힘) 다음 자리를 검사하지 않고' 움직여요.
    섬에서는 내 집 창이 열려 있거나, 이웃이 들어와 그 집·텃밭이 내 발밑에 생기면 지금 자리가 막힘 → 땅 검사 없이 집 벽을 뚫고 바다·빈 맵까지 걸어 나갔어요.
    → 지금 서 있는 자리는 땅 위면 늘 '서 있을 수 있음'(갇힘 없음) · 막힌 칸 안에 있을 때는 땅 위로만 빠져나가요 · 집 창이 열린 동안은 안 움직여요 */
 try{W.__nkHF.wrapWalk(_w=>function(x,z){/* 집 안(house-room)이면 방 안 걷기만 */try{if(W.NK_HROOM&&W.NK_HROOM.inside)return W.NK_HROOM.walk(x,z);}catch(e){}if(x<-600){if(!onLand(x,z))return false;const me=G('me'),c=me&&me.o&&me.o.position;if(c&&x===c.x&&z===c.z)return true;
  try{if(W.NK_HSTAGE&&W.NK_HSTAGE.open_)return false;}catch(e){}/* v283: 날아다니는 탈것은 집·나무·울타리 위로 지나가요 (섬 밖 바다로만 못 나가요) */try{if(W.__nkHF.flying&&W.__nkHF.flying())return true;}catch(e){}if(islBlocked(x,z)&&!(c&&islBlocked(c.x,c.z)))return false;return true;}return _w.apply(this,arguments);});}catch(e){console.warn('[farm] walk',e);}
 try{const cam=G('cam');cam.far=Math.max(cam.far,700);cam.updateProjectionMatrix();}catch(e){}
 LOG('island',JSON.stringify(I.info));}
function farmLocal(x,z){const s=SLOTS[(F().lot|0)-1];const [fx,fz]=lw(s,0,-9.0);const dx=x-fx,dz=z-fz,c=Math.cos(s.ry),sn=Math.sin(s.ry);return [dx*c-dz*sn,dx*sn+dz*c];}
function farmHalf(){const n=Math.round(Math.sqrt(nPlots()))||2;const cols=nPlots()===6?3:n;return cols*1.14/2+.55;}
// 숨기기: 호숫가 풍경은 섬에서 안 보여요 (새로 생기는 것도 1초마다)
const HID=[];function hideLake(){const sc=G('scene');if(!sc)return;const keep=new Set([ISL,boat,cropRoot,markers&&markers.g,farmG]);try{const VW=G('VW'),PW=G('PETW');if(VW&&VW.me)keep.add(VW.me);if(PW&&PW.me)keep.add(PW.me);}catch(e){}
 const chs=new Set();try{(G('chars')||[]).forEach(c=>{if(c&&c.o){chs.add(c.o);if(c.tag)chs.add(c.tag);}});}catch(e){}
 const B=new T.Box3();sc.children.forEach(o=>{if(!o.visible||keep.has(o)||chs.has(o)||o.isLight||o.isCamera)return;if(o===G('bob')||o===G('line'))return;try{B.setFromObject(o);if(B.isEmpty())return;if(B.max.x>-400&&B.min.x<400){o.visible=false;HID.push(o);}}catch(e){}});}

// ═════════════ 텃밭 ═════════════
const TL=new T.TextureLoader();const TEX={};
function tex(k,s){const n=k+'_s'+s;if(TEX[n])return TEX[n];const t=TL.load(IMG(k,s),x=>{x.userData.ok=1;});t.encoding=T.sRGBEncoding;t.anisotropy=4;return TEX[n]=t;}
function cvTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
let shTex,ringTex,dotTex,dashTex;
function mkTex(){shTex=cvTex(128,128,x=>{const g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(40,24,10,.55)');g.addColorStop(.55,'rgba(40,24,10,.32)');g.addColorStop(1,'rgba(40,24,10,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
 ringTex=cvTex(128,128,x=>{const g=x.createRadialGradient(64,64,30,64,64,62);g.addColorStop(0,'rgba(255,230,120,0)');g.addColorStop(.6,'rgba(255,225,110,.9)');g.addColorStop(1,'rgba(255,220,100,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
 dotTex=cvTex(32,32,x=>{const g=x.createRadialGradient(16,16,0,16,16,15);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);});
 dashTex=cvTex(256,256,x=>{x.fillStyle='rgba(255,250,235,.30)';x.beginPath();x.roundRect?x.roundRect(10,10,236,236,26):x.rect(10,10,236,236);x.fill();x.setLineDash([22,14]);x.strokeStyle='#fff';x.lineWidth=8;x.beginPath();x.roundRect?x.roundRect(10,10,236,236,26):x.rect(10,10,236,236);x.stroke();});}
const UT={value:0};
function windMat(cut,tint){const m=new T.MeshBasicMaterial({alphaTest:.35,side:T.DoubleSide,color:tint,fog:true});
 m.userData.u={uT:UT,uPh:{value:0},uAmp:{value:.045},uCut:{value:cut?1:0}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
  s.vertexShader='uniform float uT,uPh,uAmp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat hw=pow(uv.y,1.6);transformed.x+=(sin(uT*2.1+uPh)*1.0+sin(uT*3.7+uPh*1.9)*.35)*uAmp*hw;transformed.z+=sin(uT*1.6+uPh*.7)*uAmp*.5*hw;');
  s.fragmentShader='uniform float uCut;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\nif(uCut>.5){vec3 cc=diffuseColor.rgb;float l=dot(cc,vec3(.3,.59,.11));if(vUv.y<.4&&cc.r>cc.g*1.05&&l<.2)discard;}\n#endif');};
 m.customProgramCacheKey=()=>'hfwind'+(cut?1:0);return m;}
let PG=null,PTS=null,PTSG=null;const PARTS=[];// 파티클 {x,y,z,vx,vy,vz,t,life,r,g,b}
function lotOf(n){return SLOTS[n-1];}
function farmPos(){const f=F();const s=lotOf(f.lot);return {s,p:lw(s,0,-9.0)};}
function buildFarmObj(rise){const f=F();if(!f)return;const sc=G('scene');
 if(!farmG){farmG=new T.Group();farmG.name='myFarm';sc.add(farmG);}
 const {s,p}=farmPos();farmG.position.set(p[0],0,p[1]);farmG.rotation.y=s.ry;
 soilKey='';refreshSoil(true);
 if(!cropRoot){cropRoot=new T.Group();cropRoot.name='farmCrops';sc.add(cropRoot);}
 while(plotsV.length)disposePlot(plotsV.pop());
 for(let i=0;i<nPlots();i++)plotsV.push(mkPlot(i));
 if(rise){farmG.userData.rise=performance.now();}
 updMarkers();}
function refreshSoil(force){const f=F();if(!f||!farmG)return;const n=nPlots();const st=[];for(let i=0;i<n;i++){const p=f.plots[i];st.push(p&&p.c?'watered':'tilled');}const key=n+':'+st.join(',');if(!force&&key===soilKey)return;soilKey=key;
 if(FB){farmG.remove(FB.group);FB.group.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
 FB=W.NK_FARM.build(T,{style:'fence',size:n,plots:st.map(s=>({state:s}))});FB.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});farmG.add(FB.group);}
function plotWorld(i){const v=new T.Vector3();const [x,z]=FB.plotPos(i);v.set(x,.16,z);farmG.updateMatrixWorld(true);return farmG.localToWorld(v);}
// v253: 칸마다 새로 만들던 그림자·반짝 고리·누르기 상자 지오메트리/재질을 함께 써요 (25칸 × 넓히기·다시 만들기 때 GPU 자원이 쌓이지 않게)
let SHG=null,RGG=null,HTG=null,SHM=null,RGM=null,HTM=null;
function shared(){if(SHG)return;SHG=new T.PlaneGeometry(1,1);RGG=new T.PlaneGeometry(1.25,1.25);HTG=new T.BoxGeometry(1.05,.5,1.05);SHM=new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false});RGM=new T.MeshBasicMaterial({map:ringTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending});HTM=new T.MeshBasicMaterial({visible:false});}
const SHARED=o=>o===SHG||o===RGG||o===HTG||o===PG||o===SHM||o===RGM||o===HTM;
// v253: 25칸 그리기 비용 줄이기 — 작물·그림자·반짝 고리를 칸마다 따로 그리지 않고 같은 그림끼리 한 번에(InstancedMesh) 그려요
//   (v252: 심은 칸 하나에 그림자·앞장·옆장 2·고리 = 최대 5번 → 25칸이면 드로우콜 +80 안팎)
function mkPlot(i){shared();const gr=new T.Group();cropRoot.add(gr);const w=plotWorld(i);gr.position.copy(w);
 const hit=new T.Mesh(HTG,HTM);hit.position.y=.25;hit.userData.plot=i;gr.add(hit);
 const ry=(farmG.rotation.y||0)+(((i*37)%11)/11-.5)*.5;
 return {i,gr,hit,ph:i*1.73,ry,key:'',pop:0,lift:0,h:0,vis:false,ring:false};}
function windMatI(cut,tint){const m=new T.MeshBasicMaterial({alphaTest:.35,side:T.DoubleSide,color:tint,fog:true});
 m.userData.u={uT:UT,uAmp:{value:.045},uCut:{value:cut?1:0}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
  s.vertexShader='uniform float uT,uAmp;\nattribute float iph;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat hw=pow(uv.y,1.6);transformed.x+=(sin(uT*2.1+iph)*1.0+sin(uT*3.7+iph*1.9)*.35)*uAmp*hw;transformed.z+=sin(uT*1.6+iph*.7)*uAmp*.5*hw;');
  s.fragmentShader='uniform float uCut;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n#ifdef USE_MAP\nif(uCut>.5){vec3 cc=diffuseColor.rgb;float l=dot(cc,vec3(.3,.59,.11));if(vUv.y<.4&&cc.r>cc.g*1.05&&l<.2)discard;}\n#endif');};
 m.customProgramCacheKey=()=>'hfwindI'+(cut?1:0);return m;}
const POOL={};let SHI=null,RGI=null;const _o=new T.Object3D();
function pool(key,side,tx,st){const n=key+(side?'s':'m');let q=POOL[n];if(q)return q;const cap=side?50:25;const g=PG.clone();g.setAttribute('iph',new T.InstancedBufferAttribute(new Float32Array(cap),1));
 const m=windMatI(side,side?0xc9d2bd:0xfbf6ef);m.map=tx;m.userData.u.uAmp.value=st===1?.025:.05;const im=new T.InstancedMesh(g,m,cap);im.count=0;im.frustumCulled=false;im.renderOrder=side?1:0;im.name='hfCrop';cropRoot.add(im);
 return POOL[n]=q={im,g,n:0};}
function instInit(){if(SHI)return;SHI=new T.InstancedMesh(SHG,SHM,25);RGI=new T.InstancedMesh(RGG,RGM,25);[SHI,RGI].forEach(m=>{m.count=0;m.frustumCulled=false;cropRoot.add(m);});}
function disposePlot(P){cropRoot.remove(P.gr);P.gr.traverse(o=>{if(o.geometry&&!SHARED(o.geometry))o.geometry.dispose();if(o.material&&!SHARED(o.material))o.material.dispose();});}
function burst(w,kind){for(let k=0;k<(kind==='buy'?70:kind==='harv'?16:22);k++){const a=Math.random()*6.283,sp=kind==='buy'?2.2+Math.random()*1.4:.6+Math.random()*1.2;const c=kind==='grow'?[.75,.95,.55]:kind==='buy'?[.93,.88,.78]:[.42,.27,.15];const sh=.75+.25*Math.random();
 PARTS.push({x:w.x+(kind==='buy'?Math.cos(a)*2.6:0),y:w.y+.05,z:w.z+(kind==='buy'?Math.sin(a)*2.6:0),vx:Math.cos(a)*sp*.9,vy:(kind==='grow'?.9:1.6)+Math.random()*1.4,vz:Math.sin(a)*sp*.9,t:0,life:kind==='grow'?.6:.8,r:c[0]*sh,g:c[1]*sh,b:c[2]*sh,fl:kind==='grow'});}}
function mkParts(){const N=400;PTSG=new T.BufferGeometry();PTSG.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));PTSG.setAttribute('color',new T.BufferAttribute(new Float32Array(N*3),3));
 PTS=new T.Points(PTSG,new T.PointsMaterial({size:.11,map:dotTex,alphaTest:.3,vertexColors:true,sizeAttenuation:true,transparent:true,depthWrite:false}));PTS.frustumCulled=false;G('scene').add(PTS);}
// 빈 집터 표시: 점선 판 (내 땅이 없을 때만)
function buildMarkers(){const g=new T.Group();g.name='lotMarks';const geo=new T.PlaneGeometry(5.4,5.4);geo.rotateX(-Math.PI/2);const mat=new T.MeshBasicMaterial({map:dashTex,transparent:true,depthWrite:false,opacity:.85});
 const im=new T.InstancedMesh(geo,mat,SLOTS.length);const O=new T.Object3D();SLOTS.forEach((s,i)=>{const [x,z]=lw(s,0,-9.0);O.position.set(x,.075,z);O.rotation.set(0,s.ry,0);O.updateMatrix();im.setMatrixAt(i,O.matrix);});im.instanceMatrix.needsUpdate=true;im.renderOrder=2;g.add(im);
 G('scene').add(g);markers={g,im,mat};updMarkers();}
function updMarkers(){if(!markers)return;markers.g.visible=!F();}
// v253: 다른 사람 텃밭이 보이는 집터는 점선 표시를 숨겨요
let mkHid='';function markHide(set){if(!markers)return;const k=[...set].sort((a,b)=>a-b).join(',');if(k===mkHid)return;mkHid=k;const O=new T.Object3D();SLOTS.forEach((s,i)=>{const [x,z]=lw(s,0,-9.0);O.position.set(x,.075,z);O.rotation.set(0,s.ry,0);O.scale.setScalar(set.has(s.n)?0:1);O.updateMatrix();markers.im.setMatrixAt(i,O.matrix);});markers.im.instanceMatrix.needsUpdate=true;}
// ── 매 프레임 ──
const v3=new T.Vector3();
function proj(x,y,z){const cam=G('cam');v3.set(x,y,z).project(cam);return [(v3.x+1)/2*innerWidth,(1-v3.y)/2*innerHeight,v3.z];}
const back=u=>{u=Math.max(0,Math.min(1,u));const c1=1.9,c3=c1+1;return 1+c3*Math.pow(u-1,3)+c1*Math.pow(u-1,2);};
let lastT=performance.now();
function frame(){const t=performance.now(),dt=Math.min(.1,(t-lastT)/1000);lastT=t;UT.value=t/1000;const f=F();const cam=G('cam');if(!cam)return;
 // 텃밭 솟아오르기
 if(farmG&&farmG.userData.rise){const u=(t-farmG.userData.rise)/550;const sy=u<1?Math.max(.01,back(u)):1;farmG.scale.set(1,sy,1);if(cropRoot)cropRoot.visible=u>=1;if(u>=1)farmG.userData.rise=0;}
 if(f&&FB&&cropRoot){refreshSoil(false);instInit();for(const k in POOL)POOL[k].n=0;let nS=0,nR=0;
  for(const P of plotsV){const p=f.plots[P.i];const inf=plotInfo(p);const x=P.gr.position.x,z=P.gr.position.z,y0=P.gr.position.y;
   let vis=inf.st>0;if(P.harvT){const u=(t-P.harvT)/380;if(u>=1){P.harvT=0;vis=false;}else{vis=true;P.lift=Math.sin(u*Math.PI*.5)*.7;P.sc=1+.25*u;}}else{P.lift=0;P.sc=1;}
   const key=vis?(P.harvT?P.key:(inf.c.k+inf.st)):'';
   if(key!==P.key&&!P.harvT){if(P.key&&key&&P.key[0]!==undefined){const prevSt=+P.key.slice(-1),ns=inf.st;if(ns>prevSt){P.pop=t;if(ns>1)burst(P.gr.position,'grow');}}else if(key)P.pop=t;P.key=key;}
   const done=inf.st===3&&!P.harvT;P.ring=done;P.vis=false;
   if(done&&nR<25){_o.position.set(x,y0+.01,z);_o.rotation.set(-Math.PI/2,0,0);_o.scale.set(1,1,1);_o.updateMatrix();RGI.setMatrixAt(nR++,_o.matrix);}
   if(!vis)continue;const k=P.key.replace(/\d$/,''),st=+P.key.slice(-1);const tx=tex(k,st);const im=tx.image;if(!im||!im.width)continue;P.vis=true;
   const K=1.14/450,w=im.width*K,h=im.height*K;let pop=1;if(P.pop){const u=(t-P.pop)/420;pop=u<1?(st===1?back(u):.82+.18*back(u)):1;if(u>=1)P.pop=0;}
   const s=(P.sc||1)*pop;const yl=y0+P.lift;
   const dx=cam.position.x-x,dz=cam.position.z-z,dy=cam.position.y-y0;const yaw=Math.atan2(dx,dz),el=Math.atan2(dy,Math.hypot(dx,dz));
   // 위에서 내려다봐도 눕지 않게: 앞장을 카메라 쪽으로 기울이고(최대 0.55), 뒷장은 고정 각도로 엇갈려요
   const M=pool(P.key,false,tx,st);_o.rotation.order='YXZ';_o.rotation.set(Math.min(.55,.4*el),yaw,0);_o.scale.set(w*s,h*s,1);_o.position.set(x+Math.sin(yaw)*.02,yl,z+Math.cos(yaw)*.02);_o.updateMatrix();M.im.setMatrixAt(M.n,_o.matrix);M.g.attributes.iph.array[M.n]=P.ph;M.n++;
   if(st>1){const Sd=pool(P.key,true,tx,st);[[1.05,-1,1.3],[-1.05,1,2.6]].forEach(([da,fl,ph])=>{_o.rotation.set(Math.min(.35,.2*el),P.ry+da,0);_o.scale.set(w*s*.88*fl,h*s*.9,1);_o.position.set(x-Math.sin(yaw)*.05,yl,z-Math.cos(yaw)*.05);_o.updateMatrix();Sd.im.setMatrixAt(Sd.n,_o.matrix);Sd.g.attributes.iph.array[Sd.n]=P.ph+ph;Sd.n++;});}
   _o.rotation.order='XYZ';_o.rotation.set(-Math.PI/2,0,0);_o.scale.set(w*s*.95,(st===1?.45:.7)*w*s,1);_o.position.set(x,y0+.012,z);_o.updateMatrix();SHI.setMatrixAt(nS++,_o.matrix);P.h=h*s;}
  for(const k in POOL){const q=POOL[k];q.im.count=q.n;q.im.visible=q.n>0;if(q.n){q.im.instanceMatrix.needsUpdate=true;q.g.attributes.iph.needsUpdate=true;}}
  SHI.count=nS;SHI.visible=nS>0;SHI.instanceMatrix.needsUpdate=true;RGI.count=nR;RGI.visible=nR>0;RGI.instanceMatrix.needsUpdate=true;}
 else if(SHI){SHI.visible=RGI.visible=false;for(const k in POOL)POOL[k].im.visible=false;}
 // 반짝이 (다 자란 칸) + 파티클
 if(PTS){const pos=PTSG.attributes.position.array,col=PTSG.attributes.color.array;let n=0;const N=pos.length/3;const add=(x,y,z,r,g,b)=>{if(n>=N)return;pos[n*3]=x;pos[n*3+1]=y;pos[n*3+2]=z;col[n*3]=r;col[n*3+1]=g;col[n*3+2]=b;n++;};
  for(let i=PARTS.length-1;i>=0;i--){const q=PARTS[i];q.t+=dt;if(q.t>q.life){PARTS.splice(i,1);continue;}q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.vy-=(q.fl?1.2:4.9)*dt;if(q.y<.12&&!q.fl){q.y=.12;q.vx*=.8;q.vz*=.8;}add(q.x,q.y,q.z,q.r,q.g,q.b);}
  if(f)for(const P of plotsV){if(!P.ring)continue;const tt=t/1000;for(let k=0;k<3;k++){const a=tt*1.1+k*2.094+P.i,ph=(tt*1.3+k*.37+P.i*.21)%1;add(P.gr.position.x+Math.cos(a)*.38,P.gr.position.y+.25+ph*.75,P.gr.position.z+Math.sin(a)*.38,1,.95,.6);}}
  for(let k=n;k<N;k++)pos[k*3+1]=-99;PTSG.attributes.position.needsUpdate=true;PTSG.attributes.color.needsUpdate=true;}
 if(RGM)RGM.opacity=.45+.3*Math.sin(t/250);
 if(markers&&markers.g.visible)markers.mat.opacity=.7+.25*Math.sin(t/200);
 try{rfFrame(t);}catch(e){}
 try{farmCam(dt);}catch(e){}
 chips(t);}
// ── 텃밭 카메라: v253부터 텃밭을 누르거나 씨앗 창을 열면 텃밭이 한눈에 보이게 (움직이거나 텃밭 밖을 누르면 원래대로) ──
//    (v252는 가까이 멈춰 있으면 저절로 켜져서, 텃밭 앞에서 조금만 움직여도 시점이 계속 바뀌었어요)
const FC={k:0,cur:null,lp:null,ly:null,idle:0,cool:0,mine:false,req:false,mvT:0};
const zoomOn=()=>FC.req||panelOpen();
function zoomSet(on){FC.req=!!on;if(on){FC.mvT=0;}}
function followPose(){const h=W.__nkHF;const pp=h.me.o.position,yw=h.yaw,pt=h.pitch,ds=h.dist;const dd=pt<0?ds*Math.max(.3,1+pt*1.1):ds;return [pp.x+Math.sin(yw)*Math.cos(pt)*dd,pp.y+1.6+Math.sin(pt)*dd,pp.z+Math.cos(yw)*Math.cos(pt)*dd,pp.x,pp.y+1.6,pp.z];}
function farmPose(fp,km){km=km||1;const cam=GC.cam,c=farmG.position;const n=nPlots(),cols=n===6?3:Math.round(Math.sqrt(n)),rows=n===6?2:cols;const Wd=Math.max(cols,rows)*1.14+1.6;
 let dx=fp[0]-c.x,dz=fp[2]-c.z;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;const vf=cam.fov*Math.PI/180,asp=innerWidth/innerHeight,hf=2*Math.atan(Math.tan(vf/2)*asp),el=.84;
 const mob=innerWidth<700,po=panelOpen();let D=Math.max(6.2,Wd*1.2/(2*Math.tan(vf/2)),Wd*(mob?1.08:1.25)/(2*Math.tan(hf/2)));if(po&&!mob)D*=1.12;D*=km;
 let tx=c.x,ty=.35,tz=c.z;
 if(po&&!mob){const vw=2*D*Math.tan(hf/2),sh=(384/2)/innerWidth*vw;tx+=dz*sh;tz+=-dx*sh;}
 if(po&&mob){const vh=2*D*Math.tan(vf/2),sh=vh*.27;tx+=dx*sh/Math.sin(el)*.9;tz+=dz*sh/Math.sin(el)*.9;D*=1.05;}
 /* v254: 씨앗 바가 열려 있으면 바 위의 빈 곳(위 HUD ~ 바 사이) 가운데에 텃밭이 오게 */
 if(!po&&BARG.on){const H=innerHeight,top=BARG.top,bot=BARG.bot,free=Math.max(120,H-top-bot);const need=Wd*.98/(2*Math.tan(vf/2))*(H/free);if(need>D)D=Math.min(need,D*1.9);const vh=2*D*Math.tan(vf/2),u=((top+(H-bot))/2-H/2)/H;tx-=dx*vh*u/Math.sin(el);tz-=dz*vh*u/Math.sin(el);}
 return [tx+dx*Math.cos(el)*D,ty+Math.sin(el)*D,tz+dz*Math.cos(el)*D,tx,ty,tz];}
// 텃밭 카메라일 때 내 이름표가 카메라 바로 앞에서 크게 보이지 않게 잠깐 숨겨요
function tagHook(){const o=W.__nkTagY;if(o&&o.__hf)return;const fn=c=>{if(o)try{o(c);}catch(e){}try{const h=W.__nkHF;if(h&&c===h.me&&FC.hid)c.tag.position.y-=500;}catch(e){}};fn.__hf=1;W.__nkTagY=fn;}
// 내 캐릭터가 화면 아래에 잘려 보이지 않도록 다 들어올 때까지 조금씩 멀리 (최대 1.7배)
const _fc={c:null,v:null};
function fitPose(fp){const tp=farmPose(fp);const me=W.__nkHF.me.o.position;if(!_fc.c){_fc.c=new T.PerspectiveCamera();_fc.v=new T.Vector3();}const C=_fc.c,cam=GC.cam;C.fov=cam.fov;C.aspect=innerWidth/innerHeight;C.near=.1;C.far=500;C.updateProjectionMatrix();
 C.position.set(tp[0],tp[1],tp[2]);C.lookAt(tp[3],tp[4],tp[5]);C.updateMatrixWorld();C.matrixWorldInverse.copy(C.matrixWorld).invert();
 let ok=true;for(const hy of [0,1.2,2.6]){_fc.v.set(me.x,me.y+hy,me.z).applyMatrix4(C.matrixWorldInverse);if(-_fc.v.z<5){ok=false;break;}_fc.v.set(me.x,me.y+hy,me.z).project(C);if(_fc.v.y<-.82||Math.abs(_fc.v.x)>.95){ok=false;break;}}
 FC.ok=ok;return tp;}
function farmCam(dt){const h=W.__nkHF;if(!h||!h.me)return;tagHook();const me=h.me.o.position;const f=F();
 const mv=FC.lp?Math.hypot(me.x-FC.lp[0],me.z-FC.lp[1]):0;FC.lp=[me.x,me.z];if(mv>.015)FC.idle=0;else FC.idle+=dt;
 FC.ly=h.yaw;
 // 움직이면(조이스틱·키) 크게 보기를 꺼요 — 순간 흔들림은 무시 (0.12초 넘게 움직일 때)
 if(FC.req&&!panelOpen()){if(mv>.015)FC.mvT+=dt;else FC.mvT=0;if(FC.mvT>.12)zoomSet(false);}
 const near=f&&farmG&&!farmG.userData.rise&&me.distanceTo(farmG.position)<16;if(FC.req&&!near)zoomSet(false);
 const busy=h.camOv&&!FC.mine;
 const want=!busy&&near&&zoomOn()&&!(h.anyModal&&h.anyModal());
 FC.k=Math.max(0,Math.min(1,FC.k+(want?1:-1)*dt/.65));
 const hideMe=FC.k>.35&&!FC.ok;if(hideMe!==!!FC.hid){FC.hid=hideMe;try{h.me.o.visible=!hideMe;}catch(e){}}
 if(FC.k<=0){if(FC.mine){h.setCamOv(null);FC.mine=false;}FC.cur=null;return;}
 const fp=followPose(),tp=fitPose(fp);if(!FC.cur)FC.cur=tp.slice();else{const a=Math.min(1,dt*5);for(let i=0;i<6;i++)FC.cur[i]+=(tp[i]-FC.cur[i])*a;}
 const e=FC.k*FC.k*(3-2*FC.k);const o=[];for(let i=0;i<6;i++)o[i]=fp[i]+(FC.cur[i]-fp[i])*e;h.setCamOv(o);FC.mine=true;}
// ── 칸 위 이름표 (남은 시간·수확!) ──
let chipW=null;const CH=[];
function chips(t){const f=F();if(!chipW){chipW=document.createElement('div');chipW.id='hfChips';document.body.appendChild(chipW);}
 const me=G('me');const md=G('anyModal')&&G('anyModal')();const dd=f&&farmG&&me?me.o.position.distanceTo(farmG.position):1e9;
 // v253: 칸마다 이름표는 크게 볼 때만 (멀리서 25칸 이름표가 화면·말풍선을 덮던 문제) · 평소에는 텃밭 위에 요약 한 줄 + 「눌러서 크게 보기」
 const near=dd<18&&FC.k>.6&&!panelOpen()&&!md;chipW.style.display=near?'':'none';sumTag(f&&dd<24&&FC.k<.2&&!panelOpen()&&!md&&!(W.NK_HSTAGE&&me&&W.NK_HSTAGE.front(me.o.position))/* v255: 집 앞마당에서는 텃밭 요약이 집 지붕을 덮지 않게 */);
 if(!near)return;const mob=innerWidth<700;
 /* v253: 칸 간격이 좁으면(휴대폰 16·25칸) 이름표를 작게 — 다 자람 ✓, 자라는 중은 막대만 (이름표끼리 겹치지 않게) */
 let gap=1e9;if(plotsV.length>1){const pv=plotsV.map(P=>proj(P.gr.position.x,P.gr.position.y,P.gr.position.z));const sd=Math.round(Math.sqrt(plotsV.length));for(let i=0;i<pv.length;i++){const j=i+1,k=i+sd;if(j<pv.length&&(j%sd))gap=Math.min(gap,Math.hypot(pv[i][0]-pv[j][0],pv[i][1]-pv[j][1]));if(k<pv.length)gap=Math.min(gap,Math.hypot(pv[i][0]-pv[k][0],pv[i][1]-pv[k][1]));}}
 const cmp=gap<84;
 for(let i=0;i<plotsV.length;i++){const P=plotsV[i];let e=CH[i];if(!e){e=CH[i]=document.createElement('div');e.className='hfc';chipW.appendChild(e);}
  const inf=plotInfo(f.plots[i]);const hy=P.vis?Math.max(.55,P.h)+.28:.55;const [x,y,z]=proj(P.gr.position.x,P.gr.position.y+hy,P.gr.position.z);
  if(z>1||x<-40||x>innerWidth+40||y<-20||y>innerHeight+20||P.harvT){e.style.display='none';continue;}e.style.display='';
  let cls='hfc',html='';if(inf.st===0){cls+=' e';html='＋';}else if(inf.st===3){cls+=' r';html=cmp?'✓':mob?'수확!':'✨ 수확!';}else{/* v255: 흰 빈 막대 → 작은 원형 시간 표시 (시안 A) */cls+=' g';const kk=Math.round(inf.k*100);html=cmp?`<i class="rg" style="--k:${kk}%"></i>`:`<i class="rg" style="--k:${kk}%"></i><b>${fmt(inf.left)}</b>`;}if(cmp)cls+=' c';
  if(e._c!==cls)e.className=e._c=cls;if(e._h!==html)e.innerHTML=e._h=html;e.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;}
 for(let i=plotsV.length;i<CH.length;i++)CH[i].style.display='none';}
let sumE=null;function sumTag(on){if(!sumE){sumE=document.createElement('div');sumE.id='hfSum';document.body.appendChild(sumE);}if(!on){sumE.style.display='none';return;}
 const r=readyIdx().length,e=emptyIdx().length;const [x,y,z]=proj(farmG.position.x,1.75,farmG.position.z);if(z>1||x<0||x>innerWidth||y<96||y>innerHeight-40){sumE.style.display='none';return;}
 const h=`🌱 내 텃밭${r?` · <b>수확 ${r}</b>`:''}${e?` · 빈 칸 ${e}`:''}<i>🔍 눌러서 크게 보기</i>`;if(sumE._h!==h)sumE.innerHTML=sumE._h=h;sumE.style.display='';/* v254: 화면 가장자리에서 잘리지 않게 안쪽으로 */const hw=(sumE.offsetWidth||120)/2+8;const cx=Math.max(hw,Math.min(innerWidth-hw,x));sumE.style.transform=`translate(${Math.round(cx)}px,${Math.round(y)}px) translate(-50%,-100%)`;}
// ═════════════ UI ═════════════
let panel=null,selCrop=null,selPlot=-1,contCrop=null,contT=0;
const panelOpen=()=>!!(panel&&panel.classList.contains('on'))||!!($('hfBagP')&&$('hfBagP').classList.contains('on'));
function closePanels(){if(panel)panel.classList.remove('on');const b=$('hfBagP');if(b)b.classList.remove('on');document.body.classList.remove('hfOpen');selPlot=-1;}
function seedCard(c){const f=F();const lk=!unlocked(c),box=c.box,have=box?(f.seeds.strawberry|0):0,dis=lk||(box&&!have);
 const sub=lk?`<span class="lk">🔒 Lv.${c.lv}</span>`:box?`<span class="bx">상자 전용 · 보유 ${have}</span>`:`<span class="pr">${coinI}${num(c.seed)}</span>`;
 return `<button type="button" class="hfsd${dis?' dis':''}${selCrop===c.k?' on':''}${lk?' lock':''}" data-k="${c.k}"><img class="ci" src="${IMG(c.k,3)}" alt=""><b>${c.n}</b><small class="tm">⏱ ${fmtD(durOf(c))}</small>${sub}</button>`;}
function openSeed(i){const f=F();if(!f)return;selPlot=i;if(!selCrop||!unlocked(CR[selCrop])||(CR[selCrop].box&&!(f.seeds.strawberry|0)))selCrop=(f.last&&CR[f.last]&&unlocked(CR[f.last])&&!CR[f.last].box)?f.last:'onion';
 if(!panel){panel=document.createElement('div');panel.id='hfSeed';document.body.appendChild(panel);panel.addEventListener('click',onPanel);}
 renderSeed();panel.classList.add('on');document.body.classList.add('hfOpen');}
function renderSeed(){const f=F();const c=CR[selCrop];const st=STAGES[f.lv],nx=STAGES[f.lv+1];
 const can=c&&unlocked(c)&&(!c.box||(f.seeds.strawberry|0)>0)&&(c.box||(S_().coins|0)>=c.seed);
 panel.innerHTML=`<div class="hd"><b>🌱 씨앗 심기</b><span class="sub">${selPlot+1}번 칸 · 텃밭 ${f.lv}단계 ${st.n}칸</span><button type="button" class="x" data-a="x" aria-label="닫기">✕</button></div>
 <div class="gr">${CROPS.map(seedCard).join('')}</div>
 <div class="ft">${c?`<div class="sel"><img class="ci" src="${ICO(c.k)}" alt=""><div><b>${c.n}</b> <small>${c.eff} 요리 재료</small><br><small>⏱ ${fmtD(durOf(c))} · 수확 ${c.y}개 · +${c.xp} XP</small></div></div>`:''}
 <button type="button" class="go" data-a="plant" ${can?'':'disabled'}>${c&&c.box?'심기 (씨앗 1개)':'심기 · '+coinI+num(c?c.seed:0)}</button></div>
 ${nx?`<div class="up">다음 단계: ${nx.n}칸 · Lv.${nx.lv} · ${coinI}${num(nx.cost)} <button type="button" data-a="up">텃밭 넓히기</button></div>`:'<div class="up">텃밭이 가장 넓어요 (25칸)</div>'}`;}
function onPanel(e){const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(a==='x'){closePanels();return;}if(a==='up'){askUp();return;}
 if(a==='plant'){plant(selPlot,selCrop,true);return;}
 if(b.dataset.k){const c=CR[b.dataset.k];if(!unlocked(c)){mini(`🔒 ${c.n} · Lv.${c.lv}에 열려요`,1600);return;}if(c.box&&!(F().seeds.strawberry|0)){mini('🍓 딸기 씨앗은 상자를 열면 가끔 나와요',1800);return;}selCrop=c.k;renderSeed();}}
function plant(i,k,fromPanel){const f=F(),S=S_(),c=CR[k];if(!f||!c||i<0||i>=nPlots())return false;if(f.plots[i]&&f.plots[i].c)return false;if(!unlocked(c))return false;
 if(c.box){if(!(f.seeds.strawberry|0)){mini('🍓 딸기 씨앗이 없어요',1500);return false;}f.seeds.strawberry--;}
 else{if((S.coins|0)<c.seed){if(!BATCH)toastG('🪙 골드가 모자라요',1500);return false;}S.coins-=c.seed;}
 f.plots[i]={c:k,t0:now()};f.last=k;if(!BATCH){saveG();hudG();}else BATCH_D=1;sfx('coin');burst(plotsV[i].gr.position,'plant');
 if(fromPanel){closePanels();const left=emptyIdx();if(left.length&&(!c.box||(f.seeds.strawberry|0)>0)){contCrop=k;contT=performance.now();showCont();}}
 else if(contCrop){contT=performance.now();showCont();}
 return true;}
const emptyIdx=()=>{const f=F();const r=[];for(let i=0;i<nPlots();i++)if(!(f.plots[i]&&f.plots[i].c))r.push(i);return r;};
const readyIdx=()=>{const f=F();const r=[];for(let i=0;i<nPlots();i++)if(plotInfo(f.plots[i]).st===3)r.push(i);return r;};
function showCont(){let e=$('hfCont');if(!e){e=document.createElement('button');e.id='hfCont';e.type='button';document.body.appendChild(e);e.onclick=()=>{contCrop=null;e.classList.remove('on');};}
 const c=CR[contCrop];if(!c){e.classList.remove('on');return;}e.innerHTML=`<img class="ci" src="${ICO(c.k)}" alt=""><span><b>${c.n} 연속 심기</b> · 빈 칸을 누르세요</span><i>✕</i>`;e.classList.add('on');}
function harvest(i,quiet){const f=F(),P=plotsV[i];const inf=plotInfo(f.plots[i]);if(inf.st!==3)return null;const c=inf.c;const n=c.y;const cs=crops();cs[c.k]=(cs[c.k]|0)+n;f.plots[i]=null;f.hv=(f.hv|0)+1;
 P.harvT=performance.now();burst(P.gr.position,'harv');flyIcon(c.k,P.gr.position,n);try{G('addXP')(c.xp,'농사');}catch(e){}if(!BATCH){saveG();hudG();}else BATCH_D=1;sfx('coin');
 if(!quiet)mini(`<img class="hfti" src="${ICO(c.k)}" alt=""> <b>${c.n} ×${n}</b> 획득 · +${c.xp} XP${c.box?' <small>(상자 전용 작물)</small>':''}`,2200);
 return {k:c.k,n,xp:c.xp};}
function flyIcon(k,w,n){const [x,y]=proj(w.x,w.y+.6,w.z);const tg=$('hfBag');const r=tg&&tg.offsetParent?tg.getBoundingClientRect():{left:innerWidth/2,top:innerHeight-60,width:0,height:0};
 const e=document.createElement('img');e.src=ICO(k);e.className='hfFly';e.style.left=x+'px';e.style.top=y+'px';document.body.appendChild(e);
 const p=document.createElement('div');p.className='hfPlus';p.textContent='+'+n;p.style.left=x+'px';p.style.top=y+'px';document.body.appendChild(p);
 requestAnimationFrame(()=>{e.style.transform=`translate(${r.left+r.width/2-x}px,${r.top+r.height/2-y}px) scale(.45)`;e.style.opacity='.2';});
 setTimeout(()=>{e.remove();if(tg){tg.classList.remove('bump');void tg.offsetWidth;tg.classList.add('bump');}bagBtn();},700);setTimeout(()=>p.remove(),1100);}
function harvestAll(){if(hAllBusy)return;const r=readyIdx();if(!r.length)return;hAllBusy=true;BATCH++;const got={};let xp=0;const gap=Math.max(50,Math.min(160,2400/r.length));
 r.forEach((i,k)=>setTimeout(()=>{let h=null;try{h=harvest(i,true);}catch(e){}if(h){got[h.k]=(got[h.k]||0)+h.n;xp+=h.xp;}if(k===r.length-1){batchEnd();hAllBusy=false;barRender(1);setTimeout(()=>result(got,xp),450);}},k*gap));}
function result(got,xp){let e=$('hfRes');if(!e){e=document.createElement('div');e.id='hfRes';document.body.appendChild(e);e.onclick=()=>e.classList.remove('on');}
 e.innerHTML=`<b>🧺 모두 수확 완료!</b><div class="it">${Object.keys(got).map(k=>`<span><img class="ci" src="${ICO(k)}" alt=""><small>${CR[k].n} ×${got[k]}</small></span>`).join('')}</div><small class="xp">+${xp} XP · 가방에 넣었어요</small>`;
 /* v254: 씨앗 바가 떠 있으면 위 HUD와 바 사이 빈 곳 가운데에 */e.style.top=BARG.on?Math.round((BARG.top+(innerHeight-BARG.bot))/2)+'px':'';
 e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),3200);}
function askUp(){const f=F(),nx=STAGES[f.lv+1];if(!nx)return;if(lv()<nx.lv){mini(`⬆ 텃밭 ${f.lv+1}단계는 Lv.${nx.lv}부터예요`,1800);return;}
 const go=()=>{const S=S_();if((S.coins|0)<nx.cost){toastG('🪙 골드가 모자라요',1500);return false;}S.coins-=nx.cost;f.lv++;saveG();hudG();sfx('coin');closePanels();buildFarmObj(true);burst(farmG.position,'buy');mini(`⬆ 텃밭이 ${nx.n}칸으로 넓어졌어요!`,2200);return true;};
 const cb=G('confirmBox');const html=`<h3>⬆ 텃밭 넓히기</h3><p>텃밭을 <b>${f.lv+1}단계 · ${nx.n}칸</b>으로 넓힐까요?<br>${coinI} <b>${num(nx.cost)}</b><br><small class="muted">심어 둔 작물은 그대로예요 · 남는 골드 🪙 ${num(Math.max(0,(S_().coins|0)-nx.cost))}</small></p>`;if(cb)cb(html,go);}
function askBuy(n){const S=S_();if(F())return;const s=lotOf(n);if(!s)return;const st=STAGES[1];
 if(lv()<st.lv){mini(`🌱 농사는 Lv.${st.lv}부터예요`,1800);return;}
 const cb=G('confirmBox');const html=`<h3>🌱 농사 땅 구입</h3><p><b>${n}번 집터</b> 옆 빈 땅을 사서 텃밭(${st.n}칸)을 만들까요?<br>${coinI} <b>${num(st.cost)}</b> · Lv.${st.lv} 이상 ✓<br><small class="muted">이 집터가 내 자리로 예약돼요. Lv.35부터 같은 자리에 집을 지을 수 있어요(곧 열려요).${(()=>{const o=[...RF.values()].find(r=>r.lot===n);return o?`<br>지금은 ${esc(o.nick)}님 텃밭이 보이는 자리지만, 내 화면에서는 늘 내 텃밭이 보여요.`:'';})()}</small></p>`;
 cb&&cb(html,()=>{if((S.coins|0)<st.cost){toastG('🪙 골드가 모자라요',1500);return false;}S.coins-=st.cost;S.farm={lot:n,lv:1,plots:[],seeds:{},at:now()};saveG();hudG();sfx('coin');buildFarmObj(true);setTimeout(()=>burst(farmG.position,'buy'),60);
  mini('🌱 텃밭이 생겼어요! 빈 칸(＋)을 눌러 씨앗을 심어 보세요',3000);});}
// ── 가방 (수확한 작물) ──
function bagHTML(){const f=F(),cs=crops();const rows=CROPS.map(c=>{const n=cs[c.k]|0;return `<div class="bi${n?'':' z'}"><img class="ci" src="${ICO(c.k)}" alt=""><b>${c.n}</b><small>×${num(n)}</small>${n&&c.sell?`<button type="button" data-sell="${c.k}">팔기 ${coinI}${num(c.sell*n)}</button>`:c.box?'<em>판매 불가</em>':''}</div>`;}).join('');
 const st=f?STAGES[f.lv]:null,nx=f?STAGES[f.lv+1]:null;
 return `<div class="hd"><b>🧺 작물 가방</b><span class="sub">요리 재료로 쓸 수 있어요 (요리는 곧 열려요)</span><button type="button" class="x" data-a="x" aria-label="닫기">✕</button></div>
 <div class="bg">${rows}</div>
 <div class="up">${f?`🌱 내 텃밭: ${f.lot}번 집터 · ${f.lv}단계 ${st.n}칸 · 🍓 딸기 씨앗 ${f.seeds.strawberry|0}개${nx?` <button type="button" data-a="up">넓히기 (Lv.${nx.lv} · ${coinI}${num(nx.cost)})</button>`:''}`:'아직 농사 땅이 없어요 · 마음에 드는 집터의 빈 땅(점선)에서 살 수 있어요'}</div>`;}
function openBag(){if(document.body.classList.contains('raceOn'))return;/* v287 경주 중엔 안 열려요 */let e=$('hfBagP');if(!e){e=document.createElement('div');e.id='hfBagP';document.body.appendChild(e);e.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.a==='x'){closePanels();return;}if(b.dataset.a==='up'){askUp();return;}if(b.dataset.sell){sell(b.dataset.sell);}});}
 if(panel)panel.classList.remove('on');e.innerHTML=bagHTML();e.classList.add('on');document.body.classList.add('hfOpen');}
function sell(k){const c=CR[k],cs=crops(),n=cs[k]|0;if(!n||!c.sell)return;const sum=n*c.sell;const cb=G('confirmBox');
 cb&&cb(`<h3>🪙 작물 팔기</h3><p><b>${c.n} ×${n}</b>을(를) ${coinI} <b>${num(sum)}</b>에 팔까요?<br><small class="muted">요리 재료로 쓰려면 남겨 두세요</small></p>`,()=>{const S=S_();cs[k]=0;S.coins=(S.coins|0)+sum;try{S.earned=(S.earned||0)+sum;}catch(e){}saveG();hudG();sfx('coin');const b=$('hfBagP');if(b&&b.classList.contains('on'))b.innerHTML=bagHTML();bagBtn();});}
// ── 섬 버튼: 호숫가로 · 작물 가방 · 모두 수확 · 땅 사기 ──
function bagBtn(){const b=$('hfBag');if(!b)return;const n=Object.values(crops()).reduce((a,v)=>a+(v|0),0);const t=`🧺 작물 가방 <i>${num(n)}</i>`;if(b._t!==t)b.innerHTML=b._t=t;}
function hudBtns(){const st=G('started'),am=G('anyModal');const show=st&&!(am&&am());
 let back_=$('houseBack');if(!back_){back_=document.createElement('button');back_.id='houseBack';back_.type='button';back_.innerHTML='⛵ 호숫가로';back_.onclick=()=>{const cb=G('confirmBox');const ch=+sessionStorage.getItem('nk_houseFrom')||1;cb?cb(`<h3>⛵ 호숫가로</h3><p>무료 배를 타고 출발했던 호숫가(${ch}번 서버)로 돌아갈까요?</p>`,()=>houseSwitch(false)):houseSwitch(false);};document.body.appendChild(back_);}
 let bag=$('hfBag');if(!bag){bag=document.createElement('button');bag.id='hfBag';bag.type='button';bag.onclick=()=>{$('hfBagP')&&$('hfBagP').classList.contains('on')?closePanels():openBag();};document.body.appendChild(bag);bagBtn();}
 back_.style.display=bag.style.display=show?'':'none';
 // 아래 가운데 버튼: 모두 수확 / 땅 사기
 let act=$('hfAct');if(!act){act=document.createElement('button');act.id='hfAct';act.type='button';act.onclick=()=>{const a=act.dataset.a;if(a==='room'){try{W.NK_HROOM.enter();}catch(e){}return;}if(a==='house'){try{W.NK_HSTAGE.open();}catch(e){}return;}if(a==='cook'){try{W.NK_COOK2.open();}catch(e){}return;}if(a==='all')harvestAll();else if(a==='buy')askBuy(+act.dataset.n);};document.body.appendChild(act);}
 const f=F(),me=G('me');let a='',html='';
 if(show&&me&&!panelOpen()){const p=me.o.position;
  const hAct=()=>{try{const q=W.NK_HSTAGE&&W.NK_HSTAGE.act(p);if(q){a='house';html=q;return true;}}catch(e){}return false;};
  /* v256: 요리 작업대 바로 앞이면 작업대 버튼이 먼저 */const cAct=()=>{try{const q=W.NK_COOK2&&W.NK_COOK2.act(p);if(q){a='cook';html=q;return true;}}catch(e){}return false;};
  const rAct=()=>{try{const q=W.NK_HROOM&&W.NK_HROOM.act(p);if(q){a='room';html=q;return true;}}catch(e){}return false;};
  if(rAct()){}else if(cAct()){}else
  if(f&&farmG&&p.distanceTo(farmG.position)<14){const r=readyIdx();if(r.length&&!(p.distanceTo(farmG.position)>8&&hAct())){a='all';html=`🧺 모두 수확 <i>${r.length}칸</i>`;}else if(!r.length)hAct();}
  else if(hAct()){}
  else if(!f){let best=0,bd=9;SLOTS.forEach((s,i)=>{const [x,z]=lw(s,0,-9.0);const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=s.n;}});if(best){a='buy';act.dataset.n=best;html=`🌱 ${best}번 집터 농사 땅 사기 <i>${coinI}${num(STAGES[1].cost)}</i>`;}}}
 act.dataset.a=a;const chg=act._h!==html||act._w!==innerWidth*1e4+innerHeight||act._t!==(performance.now()/250|0);act._t=performance.now()/250|0;if(act._h!==html)act.innerHTML=act._h=html;act.classList.toggle('on',!!a);
 /* v256: 가운데 버튼이 왼쪽 버튼(내 집·작물 가방·호숫가로)과 겹치면 그 줄 위로 올려요 */if(chg){act._w=innerWidth*1e4+innerHeight;act.style.bottom='';if(a){try{const q=act.getBoundingClientRect();let top=1e9,hit=false;['hsBtn','hfBag','houseBack'].forEach(id=>{const e=$(id);if(!e||!e.getClientRects().length)return;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return;const r=e.getBoundingClientRect();if(r.right>q.left-4&&r.left<q.right+4){top=Math.min(top,r.top);if(r.bottom>q.top-4&&r.top<q.bottom+4)hit=true;}});if(hit&&top<1e9)act.style.bottom=Math.round(innerHeight-top+8)+'px';}catch(e){}}}
 const ce=$('hfCont');if(ce&&ce.classList.contains('on')&&(!contCrop||performance.now()-contT>9000||!emptyIdx().length)){ce.classList.remove('on');contCrop=null;}}
// ── 탭: 칸 누르기 / 빈 땅 누르기 ──
const RC=new T.Raycaster(),NV=new T.Vector2();let down=null;
function onDown(e){if(e.button>0)return;down={x:e.clientX,y:e.clientY,t:performance.now()};}
function onUp(e){if(!down)return;const d=down;down=null;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>9||performance.now()-d.t>600)return;tapAt(e.clientX,e.clientY);}
function farmHitBox(){if(!farmG)return null;let b=farmG.userData.hitBox;const n=nPlots();if(!b||b.userData.n!==n){if(b){farmG.remove(b);b.geometry.dispose();}const h=farmHalf()*2+.3;b=new T.Mesh(new T.BoxGeometry(h,1.2,h),HTM||new T.MeshBasicMaterial({visible:false}));b.position.y=.6;b.userData.n=n;farmG.add(b);farmG.userData.hitBox=b;}return b;}
function tapAt(cx,cy){const cam=G('cam');NV.set(cx/innerWidth*2-1,-(cy/innerHeight)*2+1);RC.setFromCamera(NV,cam);const f=F();
 /* 집 문을 누르면 집 안으로 */try{if(W.NK_HROOM&&W.NK_HROOM.tap(RC)){if(FC.req)zoomSet(false);return true;}}catch(e){}
 /* v255: 집을 누르면 집 창 */try{if(W.NK_HSTAGE&&W.NK_HSTAGE.tap(RC)){if(FC.req)zoomSet(false);return true;}}catch(e){}
 /* v256: 요리 작업대를 누르면 요리 화면 */try{if(W.NK_COOK2&&W.NK_COOK2.tap(RC)){if(FC.req)zoomSet(false);return true;}}catch(e){}
 if(f&&plotsV.length&&farmG){const me=G('me');const far=me&&me.o.position.distanceTo(farmG.position)>16;
  const hits=RC.intersectObjects(plotsV.map(P=>P.hit),false);const fb=farmHitBox();const onFarm=hits.length||(fb&&RC.intersectObject(fb,false).length);
  // v253: 크게 보기가 꺼져 있으면 텃밭을 누를 때 먼저 크게 보여 줘요 (그다음부터 칸을 눌러 심기·수확)
  if(onFarm&&!zoomOn()){if(far){mini('🌱 텃밭 가까이 가서 눌러 주세요',1400);return true;}zoomSet(true);return true;}
  if(hits.length){tapPlot(hits[0].object.userData.plot);return true;}
  if(onFarm)return true;
  if(FC.req&&!panelOpen()){if(rfTap())return true;zoomSet(false);return true;}}
 if(rfTap())return true;
 if(!f&&markers){const h=RC.intersectObject(markers.im,false);if(h.length&&h[0].instanceId!=null){askBuy(SLOTS[h[0].instanceId].n);return true;}}
 return false;}
function tapPlot(i){const f=F();const me=G('me');if(me&&farmG&&me.o.position.distanceTo(farmG.position)>16){mini('🌱 텃밭 가까이 가서 눌러 주세요',1400);return;}
 const inf=plotInfo(f.plots[i]);if(inf.st===3){harvest(i);return;}if(inf.st===0){if(contCrop&&performance.now()-contT<9000&&plant(i,contCrop,false))return;if(barSel&&barOn())selCrop=barSel;openSeed(i);return;}
 mini(`<img class="hfti" src="${ICO(inf.c.k)}" alt=""> ${inf.c.n} · ${inf.st===1?'새싹':'자라는 중'} · ${fmt(inf.left)} 남았어요`,1600);}
W.NK_FARM_UI={tapAt,tapPlot,openSeed,openBag,harvestAll,plant,plantAll:k=>plantAll(k),askBuy,houseSwitch,plotsV:()=>plotsV,farmG:()=>farmG,proj,zoom:zoomSet,zoomOn,FC,RF:()=>RF,farmCode,barOn:()=>barOn(),barSel:k=>{if(k)barPick(k);return barSel;},SW:()=>SW,batch:()=>BATCH,BARG:()=>BARG,/* v255 집 */lot:()=>{const f=F();return f?f.lot|0:0;},slot:n=>lotOf(n),lw:(s,x,z)=>lw(s,x,z),pads:()=>PADS,closePanels:()=>closePanels(),panelOpen:()=>panelOpen(),ready:()=>!!ISL};

// ═════════════ v254 씨앗 바 + 쓱 긋기 (조작 시안 A) ═════════════
// 크게 보기 상태에서 아래에 씨앗 바가 떠요. 씨앗을 고른 채로 빈 칸을 쓱 그으면(마우스는 누른 채 끌기) 지나간 칸에 심고,
// 다 자란 칸을 그으면 수확해요. 긋는 동안 카메라·캐릭터는 움직이지 않아요. 여러 칸을 한 번에 처리할 때는 저장을 끝에 한 번만 해요.
var BATCH=0,BATCH_D=0,hAllBusy=false,pAllBusy=false,bar=null,barSel=null,barKey='',SW=null,hintE=null,trail=null,fing=null;
var BARG={on:false,top:0,bot:0};
function barOn(){return !!(bar&&bar.classList.contains('on'));}
function batchEnd(){BATCH=Math.max(0,BATCH-1);if(!BATCH&&BATCH_D){BATCH_D=0;saveG();hudG();}}
function hint(h,ms){if(!hintE){hintE=document.createElement('div');hintE.id='hfHint';document.body.appendChild(hintE);}hintE.innerHTML=h;hintE.classList.remove('on');void hintE.offsetWidth;hintE.classList.add('on');clearTimeout(hintE._t);hintE._t=setTimeout(()=>hintE.classList.remove('on'),ms||2400);}
function seedOk(c){const f=F();if(!c||!unlocked(c))return false;if(c.box)return (f.seeds.strawberry|0)>0;return true;}
function barPick(k){const c=CR[k];if(!c)return;if(!unlocked(c)){hint(`🔒 ${c.n} · Lv.${c.lv}에 열려요`,1600);return;}if(c.box&&!(F().seeds.strawberry|0)){hint('🍓 딸기 씨앗은 상자를 열면 가끔 나와요',1800);return;}barSel=k;barRender(1);}
function barCard(c){const f=F();const lk=!unlocked(c),box=c.box,have=box?(f.seeds.strawberry|0):0;
 const sub=lk?`<small class="lk">🔒 Lv.${c.lv}</small>`:box?`<small>🍓 ${have}개</small>`:`<small>${coinI}${num(c.seed)}</small>`;
 return `<button type="button" class="sd${barSel===c.k?' on':''}${lk?' lock':''}${box&&!have?' dis':''}" data-k="${c.k}"><img class="ci" src="${IMG(c.k,3)}" alt=""><b>${c.n}</b>${sub}</button>`;}
function plantCost(k){const c=CR[k],e=emptyIdx().length;if(!c||!e)return {n:0,cost:0};if(c.box){const n=Math.min(e,F().seeds.strawberry|0);return {n,cost:0};}const n=Math.min(e,Math.floor((S_().coins|0)/c.seed));return {n,cost:n*c.seed,e};}
function barRender(force){if(!bar)return;const f=F();if(!f)return;if(!barSel||!seedOk(CR[barSel]))barSel=(f.last&&seedOk(CR[f.last]))?f.last:'onion';
 const r=readyIdx().length,e=emptyIdx().length,c=CR[barSel],pc=plantCost(barSel),coins=S_().coins|0,lvN=lv(),sb=f.seeds.strawberry|0;
 const key=[barSel,r,e,pc.n,pc.cost,lvN,sb,innerWidth<700].join('|');if(!force&&key===barKey)return;barKey=key;
 const mob=innerWidth<700;{const sc0=bar.querySelector('.sc');if(sc0&&bar._scrolled)bar._sl=sc0.scrollLeft;}/* v261 휠·끌기로 넘긴 자리도 다시 그릴 때 그대로 */
 const pTxt=!e?'빈 칸이 없어요':pc.n?(c.box?`${pc.n}칸 · 씨앗 ${pc.n}개`:`${pc.n}칸 · ${coinI}${num(pc.cost)}`):(c.box?'씨앗이 없어요':'골드가 모자라요');
 bar.innerHTML=`<div class="hd"><b>🌱 씨앗 고르기</b><span>→ 빈 칸을 쓱 그어요</span></div><button type="button" class="x" data-a="x" aria-label="크게 보기 닫기">✕</button>
 <div class="scW"><div class="sc">${CROPS.map(barCard).join('')}</div><button type="button" class="scA l" data-a="sl" aria-label="앞 작물">‹</button><button type="button" class="scA r" data-a="sr" aria-label="다음 작물">›</button></div>
 <button type="button" class="ha" data-a="ha" ${r?'':'disabled'}><span>🧺 모두 수확</span><i>${r}칸</i></button>
 <button type="button" class="pa" data-a="pa" ${e&&pc.n?'':'disabled'}><span>🌱 빈 칸 모두 심기</span><i>${pTxt}</i></button>`;
 if(!bar._scrolled){const on=bar.querySelector('.sd.on');if(on){const sc=bar.querySelector('.sc');sc.scrollLeft=Math.max(0,on.offsetLeft-sc.clientWidth/2+on.offsetWidth/2);}bar._scrolled=1;}
 else if(bar._sl!=null){bar.querySelector('.sc').scrollLeft=bar._sl;}scEdge();}
// v261 PC 작물 바: 화면이 좁으면 옆으로 넘겨요 — 마우스 휠(세로 휠도 가로로)·누른 채 끌기·양끝 ‹ › 버튼 (휴대폰은 손가락으로 밀기 그대로)
function scEdge(){if(!bar)return;const w=bar.querySelector('.scW'),sc=w&&w.querySelector('.sc');if(!sc)return;const mx=sc.scrollWidth-sc.clientWidth;w.classList.toggle('cl',sc.scrollLeft>2);w.classList.toggle('cr',sc.scrollLeft<mx-2);}
function scBind(){if(bar._scB)return;bar._scB=1;bar.addEventListener('scroll',()=>scEdge(),true);addEventListener('resize',()=>scEdge());
 bar.addEventListener('wheel',e=>{const sc=e.target.closest&&e.target.closest('.sc');if(!sc||sc.scrollWidth<=sc.clientWidth+1)return;let d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!d)return;if(e.deltaMode===1)d*=32;else if(e.deltaMode===2)d*=sc.clientWidth;e.preventDefault();sc.scrollLeft+=d;},{passive:false});
 let D=null;bar.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;const sc=e.target.closest('.sc');if(!sc)return;D={x:e.clientX,sl:sc.scrollLeft,sc,mv:0};});
 addEventListener('pointermove',e=>{if(!D)return;const dx=e.clientX-D.x;if(!D.mv&&Math.abs(dx)>6){D.mv=1;D.sc.classList.add('drag');}if(D.mv)D.sc.scrollLeft=D.sl-dx;});
 addEventListener('pointerup',()=>{if(!D)return;if(D.mv){D.sc.classList.remove('drag');bar._noClick=performance.now();}D=null;});
 bar.addEventListener('click',e=>{if(bar._noClick&&performance.now()-bar._noClick<250){e.stopPropagation();e.preventDefault();}},true);}
function onBar(ev){const b=ev.target.closest('button');if(!b)return;const a=b.dataset.a;bar._sl=bar.querySelector('.sc').scrollLeft;
 if(a==='x'){zoomSet(false);return;}if(a==='sl'||a==='sr'){const sc=bar.querySelector('.sc');sc.scrollBy({left:(a==='sl'?-1:1)*Math.max(120,sc.clientWidth*.8),behavior:'smooth'});return;}if(a==='ha'){harvestAll();return;}if(a==='pa'){plantAll(barSel);return;}if(b.dataset.k)barPick(b.dataset.k);}
function plantAll(k){if(pAllBusy)return;const f=F(),S=S_(),c=CR[k];if(!f||!c||!seedOk(c))return;const em=emptyIdx();if(!em.length){hint('빈 칸이 없어요',1400);return;}
 const pc=plantCost(k);if(!pc.n){hint(c.box?'🍓 딸기 씨앗이 없어요':`🪙 골드가 모자라요 · ${c.n} 씨앗은 ${num(c.seed)}골드예요`,1800);return;}
 pAllBusy=true;BATCH++;let n=0;const t=now();
 /* 한 번에 차감·한 번에 저장: 칸마다 다시 확인해서 이미 심긴 칸은 건너뛰어요 */
 for(const i of em){if(n>=pc.n)break;if(f.plots[i]&&f.plots[i].c)continue;if(c.box){if(!(f.seeds.strawberry|0))break;f.seeds.strawberry--;}else{if((S.coins|0)<c.seed)break;S.coins-=c.seed;}f.plots[i]={c:k,t0:t};n++;const P=plotsV[i];setTimeout(()=>{try{burst(P.gr.position,'plant');}catch(e){}},n*45);}
 f.last=k;BATCH_D=1;batchEnd();pAllBusy=false;sfx('coin');barRender(1);
 hint(`<img class="hfti" src="${ICO(k)}" alt=""> <b>${c.n} ${n}칸</b> 심었어요${c.box?'':` · ${coinI}${num(n*c.seed)}`}${n<em.length?` <small>(${c.box?'씨앗':'골드'}이 모자라 ${em.length-n}칸은 비워 뒀어요)</small>`:''}`,2600);}
function barTick(){const f=F();const am=G('anyModal');const want=!!(f&&farmG&&FC.req&&FC.k>.45&&!panelOpen()&&!(am&&am())&&G('started'));
 if(!bar&&want){bar=document.createElement('div');bar.id='hfBar';document.body.appendChild(bar);bar.addEventListener('click',onBar);bar.addEventListener('pointerdown',e=>e.stopPropagation());scBind();bar.querySelector;barRender(1);}
 if(!bar)return;const was=barOn();if(want!==was){bar.classList.toggle('on',want);document.body.classList.toggle('hfBarOn',want);if(want){bar._scrolled=0;barRender(1);let seen=0;try{seen=localStorage.getItem('nk_hfHint')==='1';}catch(e){}/* v276: 쓱 긋기 설명은 처음 한 번만 (다음부터는 안 보여요) */if(!barTick._h&&!seen){barTick._h=1;try{localStorage.setItem('nk_hfHint','1');}catch(e){}hint(innerWidth<700?'씨앗을 고른 채로 빈 칸을 <b>쓱 그으면</b><br>지나간 칸에 모두 심어요 · 다 자란 칸(✓)을<br>그으면 <b>한 번에 수확</b>해요':'씨앗을 고른 채로 빈 칸을 <b>쓱 그으면</b> 지나간 칸에 모두 심어요 · 다 자란 칸(✓)을 그으면 <b>한 번에 수확</b> · 마우스는 누른 채로 끌기',4600);}}else if(SW)swEnd(null);}
 if(want){barRender(0);const r=bar.getBoundingClientRect();BARG.on=true;BARG.bot=innerHeight-r.top+8;BARG.top=innerWidth<700?150:96;}else BARG.on=false;}
// ── 긋기 ──
function plotAt(x,y){const cam=G('cam');NV.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);RC.setFromCamera(NV,cam);const h=RC.intersectObjects(plotsV.map(P=>P.hit),false);return h.length?h[0].object.userData.plot:-1;}
function swDown(e){if(!barOn()||SW||e.button>0||!e.isPrimary)return;const cv=G('R')&&G('R').domElement;if(!cv||e.target!==cv)return;const me=G('me');if(me&&farmG&&me.o.position.distanceTo(farmG.position)>16)return;
 const i=plotAt(e.clientX,e.clientY);if(i<0)return;e.stopPropagation();e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(_){}
 SW={id:e.pointerId,x0:e.clientX,y0:e.clientY,lx:e.clientX,ly:e.clientY,first:i,vis:new Set(),moved:false,pl:0,hv:0,got:{},xp:0,stop:false,pts:[[e.clientX,e.clientY]]};BATCH++;}
function swAct(i){if(SW.vis.has(i))return;SW.vis.add(i);const f=F();const inf=plotInfo(f.plots[i]);
 if(inf.st===3){const h=harvest(i,true);if(h){SW.hv++;SW.got[h.k]=(SW.got[h.k]||0)+h.n;SW.xp+=h.xp;}return;}
 if(inf.st===0&&!SW.stop){const c=CR[barSel];if(!seedOk(c))return;if(!c.box&&(S_().coins|0)<c.seed){SW.stop=true;hint(`🪙 골드가 모자라서 멈췄어요${SW.pl?` · ${c.n} ${SW.pl}칸 심었어요`:''}`,2200);return;}
  if(c.box&&!(f.seeds.strawberry|0)){SW.stop=true;hint('🍓 딸기 씨앗이 다 떨어졌어요',1800);return;}if(plant(i,barSel,false))SW.pl++;}}
function swMove(e){if(!SW||e.pointerId!==SW.id)return;e.stopPropagation();e.preventDefault();const x=e.clientX,y=e.clientY;
 if(!SW.moved&&Math.hypot(x-SW.x0,y-SW.y0)>9){SW.moved=true;swAct(SW.first);}
 if(SW.moved){const d=Math.hypot(x-SW.lx,y-SW.ly),n=Math.max(1,Math.ceil(d/8));for(let k=1;k<=n;k++){const i=plotAt(SW.lx+(x-SW.lx)*k/n,SW.ly+(y-SW.ly)*k/n);if(i>=0)swAct(i);}SW.pts.push([x,y]);if(SW.pts.length>26)SW.pts.shift();drawTrail();}
 SW.lx=x;SW.ly=y;}
function swUp(e){if(!SW||e.pointerId!==SW.id)return;e.stopPropagation();swEnd(e);}
function swEnd(e){const s=SW;SW=null;batchEnd();if(trail)trail.style.display='none';if(fing)fing.style.display='none';if(!s)return;
 if(!s.moved){if(e&&e.type==='pointerup')tapPlot(s.first);return;}
 const c=CR[barSel];const a=[];if(s.pl)a.push(`<img class="hfti" src="${ICO(barSel)}" alt=""> <b>${c.n} ${s.pl}칸</b> 심기`);if(s.hv)a.push(`🧺 <b>${s.hv}칸</b> 수확 · +${s.xp} XP`);
 if(a.length&&!s.stop)hint(a.join(' · '),2200);barRender(1);}
function drawTrail(){if(!trail){trail=document.createElementNS('http://www.w3.org/2000/svg','svg');trail.id='hfTrail';trail.innerHTML='<polyline fill="none"/>';document.body.appendChild(trail);fing=document.createElement('img');fing.id='hfFing';fing.alt='';document.body.appendChild(fing);}
 trail.setAttribute('viewBox',`0 0 ${innerWidth} ${innerHeight}`);trail.style.display='';trail.firstChild.setAttribute('points',SW.pts.map(p=>p.join(',')).join(' '));
 const [x,y]=SW.pts[SW.pts.length-1];const src=IMG(barSel,3);if(fing._s!==src)fing.src=fing._s=src;fing.style.display='';fing.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;}


// ═════════════ v253 멀티: 다른 낚시꾼 텃밭 ═════════════
// 내 텃밭 상태를 짧은 글자로 실어 보내요 (pose.ex · 영문 키 · 값 24자 제한이라 25칸을 13+12칸으로 나눠요)
//   hfl = 집터 번호 · hfv = 텃밭 단계 · hfa/hfb = 칸마다 한 글자 (작물 번호×4 + 자람 단계 0~3)
const EXA='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-.';
const CIDX={};CROPS.forEach((c,i)=>{CIDX[c.k]=i+1;});
function farmCode(){const f=F();if(!f||!(f.lot>0))return null;const n=nPlots();let q='';for(let i=0;i<n;i++){const inf=plotInfo(f.plots[i]);q+=EXA[inf.st&&CIDX[inf.c.k]?CIDX[inf.c.k]*4+inf.st:0];}
 const o={hfl:f.lot|0,hfv:f.lv|0,hfa:q.slice(0,13)||'A'};if(q.length>13)o.hfb=q.slice(13);return o;}
function farmDecode(q){const out=[];for(let i=0;i<q.length;i++){const c=EXA.indexOf(q[i]);if(c<4){out.push(null);continue;}const cr=CROPS[(c>>2)-1];out.push(cr?{k:cr.k,st:Math.max(1,Math.min(3,c&3))}:null);}return out;}
// 게임 쪽 덧붙이기(NK_POSE_EX)가 섬 스크립트보다 늦게 감쌀 수 있어서, 실어 보낸 값에 텃밭이 빠져 있으면 다시 감싸요
function wrapEx(){try{const c=farmCode();if(!c)return;const cur=W.NK_POSE_EX;const r=cur?cur():null;if(r&&r.hfl===c.hfl)return;W.NK_POSE_EX=()=>{const o=(cur&&cur())||{};try{const q=farmCode();if(q)Object.assign(o,q);}catch(e){}return Object.keys(o).length?o:null;};}catch(e){}}
const RF=new Map();// 사람 id → {lot,lv,q,nick,g,fb,crops:[],hit}
const RMAT={};function rMat(k,st){const n=k+st;if(RMAT[n])return RMAT[n];const m=windMat(false,0xf4efe6);m.map=tex(k,st);m.userData.u.uAmp.value=st===1?.02:.04;return RMAT[n]=m;}
function rfLocal(lot,x,z){const s=SLOTS[lot-1];const [fx,fz]=lw(s,0,-9.0);const dx=x-fx,dz=z-fz,c=Math.cos(s.ry),sn=Math.sin(s.ry);return [dx*c-dz*sn,dx*sn+dz*c];}
function rfHalf(lv){const n=STAGES[lv].n,k=Math.round(Math.sqrt(n))||2,cols=n===6?3:k;return cols*1.14/2+.55;}
function rfBlock(x,z){for(const r of RF.values()){if(!r.g)continue;const lp=rfLocal(r.lot,x,z),h=rfHalf(r.lv)+.35;if(Math.abs(lp[0])<h&&Math.abs(lp[1])<h)return true;}return false;}
function rfDrop(r){if(!r.g)return;G('scene').remove(r.g);r.g.traverse(o=>{if(o.geometry&&!SHARED(o.geometry))o.geometry.dispose();});r.g=null;if(r.tag)r.tag.remove();r.tag=null;}
function rfBuild(r){const s=SLOTS[r.lot-1];if(!s)return;const n=STAGES[r.lv].n;const g=new T.Group();g.name='rfFarm';const [x,z]=lw(s,0,-9.0);g.position.set(x,0,z);g.rotation.y=s.ry;
 const st=[];for(let i=0;i<n;i++)st.push(r.cs[i]?'watered':'tilled');
 const fb=W.NK_FARM.build(T,{style:'fence',size:n,plots:st.map(q=>({state:q}))});fb.group.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});g.add(fb.group);
 shared();const hb=new T.Mesh(new T.BoxGeometry(rfHalf(r.lv)*2+.3,1.2,rfHalf(r.lv)*2+.3),HTM);hb.position.y=.6;g.add(hb);r.hit=hb;
 // 작물: 엇갈린 두 장(위에서 봐도 납작하지 않게) · 같은 작물·단계끼리 한 덩어리로 합쳐 그려요 (텃밭 하나 = 작물 종류 수 + 그림자 1번)
 const BG=T.BufferGeometryUtils,byK={},shs=[],O=new T.Object3D();
 for(let i=0;i<n;i++){const c=r.cs[i];if(!c)continue;const [px,pz]=fb.plotPos(i);const tx=tex(c.k,c.st),im=tx.image;const K=1.14/450,w=(im&&im.width?im.width:300)*K,h=(im&&im.height?im.height:340)*K;
  O.position.set(px,.172,pz);O.rotation.set(-Math.PI/2,0,0);O.scale.set(w*.9,(c.st===1?.45:.7)*w,1);O.updateMatrix();shs.push(SHG.clone().applyMatrix4(O.matrix));
  for(const a of [0,Math.PI/2]){O.position.set(px,.16,pz);O.rotation.set(0,a+((i*37)%11)/11*.6,0);O.scale.set(w,h,1);O.updateMatrix();(byK[c.k+c.st]=byK[c.k+c.st]||{c,L:[]}).L.push(PG.clone().applyMatrix4(O.matrix));}}
 try{if(shs.length){const m=new T.Mesh(BG.mergeBufferGeometries(shs),SHM);g.add(m);}for(const k in byK){const q=byK[k];const m=new T.Mesh(BG.mergeBufferGeometries(q.L),rMat(q.c.k,q.c.st));g.add(m);}}catch(e){console.warn('[farm] rf merge',e);}
 shs.forEach(x=>x.dispose());for(const k in byK)byK[k].L.forEach(x=>x.dispose());
 G('scene').add(g);r.g=g;r.fbKey=n+':'+st.join(',');r.loaded=r.cs.every(c=>!c||(tex(c.k,c.st).image||{}).width);}
function rfSweep(){/* v283: 다른 사람 텃밭이 넓어질 때 예전 텃밭이 남아 겹쳐 보이지 않게 — RF 에 없는 텃밭 그림은 지워요 */const live=new Set();for(const r of RF.values())if(r.g)live.add(r.g);const sc=G('scene');if(!sc)return;const old=[];sc.children.forEach(o=>{if(o.name==='rfFarm'&&!live.has(o))old.push(o);});old.forEach(o=>{sc.remove(o);o.traverse(x=>{if(x.geometry&&!SHARED(x.geometry))x.geometry.dispose();});});}
function rfTick(){const RT=W.NK_RT;const ps=RT&&RT.status&&RT.status()==='on'&&RT.peers?RT.peers():[];const myLot=(F()||{}).lot|0;const used=new Set();if(myLot)used.add(myLot);const want=new Map();
 // 같은 집터를 여러 명이 골랐으면 접속 번호(id) 순서로 1명만 보여요 · 내 집터와 같으면 늘 내 텃밭
 [...ps].filter(p=>p&&p.id&&p.ex&&p.ex.hfl).sort((a,b)=>String(a.id)<String(b.id)?-1:1).forEach(p=>{const lot=Math.round(+p.ex.hfl);if(!(lot>=1&&lot<=SLOTS.length)||used.has(lot))return;used.add(lot);const lv=Math.max(1,Math.min(5,Math.round(+p.ex.hfv)||1));
  const q=(String(p.ex.hfa||'')+String(p.ex.hfb||'')).slice(0,STAGES[lv].n);want.set(p.id,{lot,lv,q,nick:String(p.nick||'낚시꾼').slice(0,10)});});
 for(const [id,r] of RF){const w=want.get(id);if(!w||w.lot!==r.lot||w.lv!==r.lv){rfDrop(r);RF.delete(id);}}
 for(const [id,w] of want){let r=RF.get(id);if(!r){r={lot:w.lot,lv:w.lv,q:null,nick:w.nick};RF.set(id,r);}r.nick=w.nick;if(r.q!==w.q||!r.loaded){r.q=w.q;r.cs=farmDecode(w.q);rfDrop(r);rfBuild(r);}}
 rfSweep();const hide=new Set(used);if(myLot)hide.delete(myLot);markHide(hide);}
// 이름표: 가까운 다른 사람 텃밭 위에 「○○님 텃밭」 (최대 3개)
let rfW=null;
function rfFrame(t){if(!RF.size){if(rfW)rfW.style.display='none';return;}if(!rfW){rfW=document.createElement('div');rfW.id='hfRF';document.body.appendChild(rfW);}
 const me=G('me');if(!me)return;const am=G('anyModal');const off=panelOpen()||(am&&am())||FC.k>.05;rfW.style.display=off?'none':'';if(off)return;
 const L=[...RF.values()].filter(r=>r.g).map(r=>({r,d:me.o.position.distanceTo(r.g.position)})).filter(o=>o.d<26).sort((a,b)=>a.d-b.d).slice(0,3);const on=new Set(L.map(o=>o.r));
 for(const r of RF.values()){if(!on.has(r)&&r.tag)r.tag.style.display='none';}
 for(const {r} of L){if(!r.tag){r.tag=document.createElement('div');r.tag.className='hfRFt';rfW.appendChild(r.tag);}const h=`🌱 <b>${esc(r.nick)}</b>님 텃밭`;if(r.tag._h!==h)r.tag.innerHTML=r.tag._h=h;
  const [x,y,z]=proj(r.g.position.x,1.9,r.g.position.z);if(z>1||x<-60||x>innerWidth+60||y<-20||y>innerHeight+20){r.tag.style.display='none';continue;}r.tag.style.display='';r.tag.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;}}
function rfTap(){for(const r of RF.values()){if(!r.hit)continue;if(RC.intersectObject(r.hit,false).length){const f=F();mini(`🌱 <b>${esc(r.nick)}</b>님의 텃밭이에요${f?` · 내 텃밭은 ${f.lot}번 집터`:''}`,1800);return true;}}return false;}
// ── 시작: 게임이 준비되면 섬을 만들고 그 위로 옮겨요 ──
function spawn(){const me=G('me');const f=F();let x,z,a;
 let hs=0;try{hs=W.NK_HX?W.NK_HX.stage():0;}catch(e){}
 if(f&&lotOf(f.lot)&&hs){/* v255: 집이 있으면 집 앞마당에서 집을 바라보며 시작 */const s=lotOf(f.lot);const mob=innerWidth<760||innerHeight>innerWidth;const lx=mob?0:2.6,lz=mob?7.6:5.2;[x,z]=lw(s,lx,lz);const hp=lw(s,lx,-1.4);/* PC: 문이 캐릭터에 가리지 않게 앞마당 오른쪽 · 휴대폰: 집 전체가 보이게 가운데 조금 뒤 */a=Math.atan2(hp[0]-x,hp[1]-z);}
 else if(f&&lotOf(f.lot)){const s=lotOf(f.lot);[x,z]=lw(s,3.9,-5.2);const fp=lw(s,0,-9.0);a=Math.atan2(fp[0]-x,fp[1]-z);}
 else if(PIER){x=OX+PIER.start[0]+3;z=PIER.start[1];a=Math.PI/2;}else{x=OX-100;z=0;a=Math.PI/2;}
 me.o.position.set(x,.1,z);me.dir=a;me.o.rotation.y=a;/* 선착장 도착: 광장 가로등이 캐릭터를 가리지 않게 카메라를 살짝 비스듬히 */try{W.__nkHF.setYaw(a+Math.PI+(f&&lotOf(f.lot)?0:.5));}catch(e){}if(f&&lotOf(f.lot)&&hs)try{const mob=innerWidth<760||innerHeight>innerWidth;W.__nkHF.setCam(.3,mob?(innerHeight<720?18:16):14);}catch(e){}}
function boot(){GC.cam=G('cam');GC.scene=G('scene');mkTex();PG=new T.PlaneGeometry(1,1);PG.translate(0,.5,0);buildIsland();mkParts();if(F()){sanitize();buildFarmObj(false);}hideLake();setInterval(()=>{try{hideLake();}catch(e){}},1000);
 spawn();try{const S=S_();S.vehRide=0;}catch(e){}
 try{G('FHOOK').push(()=>{try{islSafe();}catch(e){}});}catch(e){}
 const cv=G('R')&&G('R').domElement||$('world');(cv||document).addEventListener('pointerdown',onDown,{passive:true});(cv||document).addEventListener('pointerup',onUp,{passive:true});
 try{G('FHOOK').push(()=>{try{frame();}catch(e){if(!frame._e){frame._e=1;console.warn('[farm] frame',e);}}});}catch(e){setInterval(frame,33);}
 /* v259: 섬 반짝임(깊이 겹침) — 카메라가 높을수록 앞 자르기 면(near)을 멀리 둬서 깊이 정밀도를 올려요. 걸을 때 0.3 안팎, 하늘 탈것 45m에서 2.3 (0.1이면 먼 바닥 층이 서로 번갈아 보였어요) */
 try{G('FHOOK').push(()=>{try{const cam=G('cam');if(!cam||cam.position.x>-500)return;/* v284: 걸을 때 near 를 조금 더 멀리(0.35~) · 15% 넘게 바뀔 때만 바꿔서 이동 중 텃밭·바닥이 반짝이지 않게 */const n=Math.max(.35,Math.min(3,(cam.position.y-.1)*.07));if(Math.abs(n-cam.near)>cam.near*.15){cam.near=n;cam.updateProjectionMatrix();}}catch(e){}});}catch(e){}
 /* v260 섬 하늘 그라데이션 돔 + 바다 깊이 그라데이션 (시안 그대로) — 색은 그때그때 하늘색(낮·노을·밤)에서 만들어요. 바다는 정점 1개짜리 평면 + 픽셀 계산이라 가벼워요 */
 try{const SK={};const T3=W.THREE;const c0=new T3.Color(),c1=new T3.Color(),hsl={h:0,s:0,l:0};
  G('FHOOK').push(()=>{try{const cam=G('cam'),sc=G('scene');if(!cam||!sc)return;const on=cam.position.x<-500;
   if(on&&!SK.dome){const g=new T3.SphereGeometry(650,32,16);SK.u={top:{value:new T3.Color('#3d8fdc')},mid:{value:new T3.Color('#9fd3f5')},hor:{value:new T3.Color('#f3f9ff')}};
    const m=new T3.ShaderMaterial({side:T3.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:SK.u,vertexShader:'varying vec3 vp;void main(){vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 hor;varying vec3 vp;void main(){float h=normalize(vp).y;vec3 c=h<0.0?hor:(h<0.18?mix(hor,mid,h/0.18):mix(mid,top,min(1.0,(h-0.18)/0.6)));gl_FragColor=vec4(c,1.0);}'});
    SK.dome=new T3.Mesh(g,m);SK.dome.renderOrder=-10;SK.dome.frustumCulled=false;sc.add(SK.dome);
    const pg=new T3.PlaneGeometry(800,800,1,1);pg.rotateX(-Math.PI/2);SK.su={k:{value:1}};const sm=new T3.MeshBasicMaterial({color:0xffffff});
    sm.onBeforeCompile=sh=>{sh.uniforms.sk=SK.su.k;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.0)).xyz;');
     sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;uniform float sk;').replace('vec4 diffuseColor = vec4( diffuse, opacity );',
     'vec2 q=vec2(max(max(-877.0-vWp.x,0.0),vWp.x+654.0),max(max(-55.0-vWp.z,0.0),vWp.z-55.0));float d=length(q);vec3 c1=vec3(0.384,0.824,0.839),c2=vec3(0.165,0.624,0.839),c3=vec3(0.102,0.392,0.659);vec3 cc=d<10.0?mix(c1,c2,d/10.0):mix(c2,c3,min(1.0,(d-10.0)/120.0));vec4 diffuseColor=vec4(cc*sk,opacity);');};
    SK.sea=new T3.Mesh(pg,sm);SK.sea.position.set(OX-5,-.072,0);SK.sea.renderOrder=-5;sc.add(SK.sea);}
   if(!SK.dome)return;SK.dome.visible=on;SK.sea.visible=on;if(!on)return;SK.dome.position.copy(cam.position);
   const bg=sc.background&&sc.background.isColor?sc.background:null;if(bg&&!bg.equals(c0)){c0.copy(bg);c0.getHSL(hsl);
    const k=Math.max(.12,Math.min(1.05,hsl.l/.84));/* 낮 하늘색(#b9e4f3 근처)이면 시안 색 그대로, 노을·밤이면 그 하늘색 쪽으로 */const w=Math.max(0,Math.min(1,(hsl.l-.45)/.35));
    SK.u.mid.value.set('#9fd3f5').lerp(c0,1-w*.85);SK.u.top.value.set('#3d8fdc').multiplyScalar(k).lerp(c1.copy(c0).multiplyScalar(.55),1-w);SK.u.hor.value.copy(SK.u.mid.value).lerp(c1.set(0xffffff),.85*w+.15);
    SK.su.k.value=Math.max(.22,Math.min(1,hsl.l/.8));}}catch(e){}});}catch(e){}
 setInterval(()=>{try{barTick();}catch(e){if(!barTick._e){barTick._e=1;console.warn('[farm] bar',e);}}},120);
 window.addEventListener('pointerdown',swDown,true);window.addEventListener('pointermove',swMove,true);window.addEventListener('pointerup',swUp,true);window.addEventListener('pointercancel',swUp,true);
 setInterval(()=>{try{hudBtns();const fi=G('fishing');if(fi&&fi.state!=='off'){G('endFish')();mini('🏡 하우징 섬에서는 낚시를 할 수 없어요',1600);}try{W.NK_HOUSE.setTime(T,+G('NIGHT')||0);}catch(e){}}catch(e){}},300);
 syncClock();
 setInterval(()=>{try{wrapEx();rfTick();}catch(e){if(!rfTick._e){rfTick._e=1;console.warn('[farm] rf',e);}}},700);
 setTimeout(()=>{mini(F()?`🏡 하우징 섬 · ${F().lot}번 집터 내 텃밭`:'🏡 하우징 섬에 왔어요 · 마음에 드는 집터의 빈 땅(점선)에서 농사 땅을 살 수 있어요',3400);},900);
 W.__nkHouseReady=1;}
const iv=setInterval(()=>{try{if(!G('started')||!G('me')||!W.NK_ISLAND50)return;clearInterval(iv);boot();}catch(e){clearInterval(iv);console.warn('[farm] boot',e);}},300);
// 섬에서는 탈것을 타지 않아요 (배가 땅 위에 뜨지 않게)
try{G('PHOOK').push(()=>{try{const S=S_();if(S&&S.vehRide&&W.__nkHouseReady){S.vehRide=0;}}catch(e){}});}catch(e){}
})();
