// ─────────────────────────────────────────────
// 👥 친구 · 💬 귓속말 · 🚫 차단 — v294
//  · 계정(저장 코드) 기준으로 게시판 API(/fr/*)에 저장하고 서버가 확인해요 (요청·수락·거절·삭제·차단·귓속말)
//  · 실시간 알림: 게시판 API 가 서명한 표를 실시간 워커로 넘겨요 (/push · /fon · ws fk)
//  · 자리: PC = 좌상단 낚싯대·미끼·어항 줄 바로 아래 칩(왼쪽 끝 맞춤) / 휴대폰 = ☰ 메뉴 목록(미션 아래)
//  · 친구 창 = A안(가운데 탭 카드) · 프로필 = P1(좋아요·어항 보기·신고 위에 「친구 추가」「귓속말」 한 줄)
//  · 집 초대 = 내 집 안 + 같은 하우징 섬에 있을 때만(기존 초대 기능) · 같은 서버로 = 호숫가 1~4끼리만(기존 서버 이동)
// ─────────────────────────────────────────────
(function(){'use strict';const W=window;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICON='img/ui/fr-face.png?v294';
// game-v2.js 안쪽 값은 __nkHF 다리로만 읽어요
const G=k=>{const h=W.__nkHF;if(!h)return undefined;try{return h[k];}catch(e){return undefined;}};
const S_=()=>G('S')||{};
const api=()=>{try{const v=G('SV');if(v)return v.api();}catch(e){}return String(W.NK_BOARD_API||localStorage.getItem('nk_board_api')||'https://fishcozy-board-api.mi1ku.workers.dev').replace(/\/$/,'');};
const cid=()=>{try{const v=G('SV');if(v)return v.cid();}catch(e){}try{return localStorage.getItem('nk_cid')||'';}catch(e){return '';}};
const code=()=>{try{return localStorage.getItem('nk_save_code')||'';}catch(e){return '';}};
const myLvl=()=>{try{return G('myLv')()|0;}catch(e){return 0;}};
const myKi=()=>S_().char|0;
const isOn=()=>!!G('started');
const saveG=()=>{try{G('save')(1);}catch(e){}};
const mini=(h,ms)=>{try{G('mini')(h,ms||2200);}catch(e){}};
const tst=(h,ms)=>{try{G('toast')(h,ms||1800);}catch(e){mini(h,ms);}};
const ask=(h,ok)=>{try{(G('confirmBox')||W.confirmBox)(h,ok);}catch(e){if(W.confirm(String(h).replace(/<[^>]+>/g,' ')))ok();}};
const mask=t=>{try{return W.NK_PROF?NK_PROF.mask(String(t)):String(t);}catch(e){return String(t);}};
const RT=()=>{const r=W.NK_RT;try{return r&&r.status&&r.status()==='on'?r:null;}catch(e){return null;}};
const rtBase=()=>{const r=W.NK_RT;return r&&r.base?String(r.base).replace(/\/+$/,''):'';};
const mob=()=>{const b=$('bMore');return !!(b&&getComputedStyle(b).display!=='none');};
const vis=el=>{if(!el)return false;const c=getComputedStyle(el);if(c.display==='none'||c.visibility==='hidden')return false;const r=el.getBoundingClientRect();return r.width>2&&r.height>2;};
const avOf=ki=>{try{const KS=G('KINDS'),K=(KS&&KS[ki|0])||{};return 'img/chars/'+(K.th||'b0')+'.jpg';}catch(e){return 'img/chars/b0.jpg';}};
const PLACE={1:'호숫가 1',2:'호숫가 2',3:'호숫가 3',4:'호숫가 4',7:'🌙 달',20:'⛵ 운하',21:'🏡 하우징 섬'};
const placeOf=o=>{if(!o)return '';const s=o.s|0;if(!s)return '접속 중';let t=PLACE[s]||'접속 중';try{const r=W.NK_RT;if(r&&r.sid===s&&RT())t+=' · 같은 곳';}catch(e){}return t;};
const ago=t=>{if(!t)return '접속 기록 없음';const m=Math.floor((Date.now()-t)/60000);if(m<2)return '방금 전 접속';if(m<60)return m+'분 전 접속';const h=Math.floor(m/60);if(h<24)return h+'시간 전 접속';const d=Math.floor(h/24);return d===1?'어제 접속':d+'일 전 접속';};
const ERR={nocode:'게임이 처음 저장되면(시작하고 15초쯤) 친구 기능을 쓸 수 있어요',notfound:'그 닉네임을 찾지 못했어요',blocked:'차단한(또는 나를 차단한) 사람이라 할 수 없어요',full:'친구는 100명까지예요',tfull:'상대의 친구 목록이 가득 찼어요',outfull:'보낸 요청이 너무 많아요. 대기 중인 요청을 정리해 주세요',slow:'너무 빨라요. 잠시 후 다시 해 주세요',prof:'금칙어가 있어 보내지 않았어요',self:'나 자신이에요',noreq:'이미 처리된 요청이에요',empty:'내용을 적어 주세요'};
const errText=e=>ERR[e&&e.e]||'서버에 연결하지 못했어요. 잠시 후 다시 해 주세요';

const F={me:null,friends:[],inq:[],outq:[],blocks:[],fk:'',fp:'',on:{},onAt:0,at:0,busy:false,keyFor:'',unread:new Map(),seen:new Set(),tab:'list',view:'list',menu:'',q:'',found:null,wsp:null,err:''};
W.NK_FR=F;

async function call(path,body){const c=code();if(!c)throw {e:'nocode'};const a=api();if(!a)throw {e:'net'};let r;try{r=await fetch(a+'/fr/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Owner':cid(),'X-Code':c},body:JSON.stringify(body||{})});}catch(e){throw {e:'net'};}
 const j=await r.json().catch(()=>null);if(!j||!j.ok)throw {e:(j&&j.error)||('http'+r.status)};if(j.friends)take(j);return j;}
function take(j){F.me=j.me||F.me;F.friends=j.friends||[];F.inq=j.inq||[];F.outq=j.outq||[];F.blocks=j.blocks||[];if(j.fk)F.fk=j.fk;F.fp=j.fp||'';F.at=Date.now();
 if(Array.isArray(j.msgs))for(const m of j.msgs){if(F.seen.has(m.id))continue;F.seen.add(m.id);F.unread.set(m.id,1);line({n:m.fn,u:m.fu,x:m.x,at:m.at,id:m.id,late:1});}
 syncChatBlock();key(true);badge();if(isOpen())render();}
function push(px){const b=rtBase();if(!px||!b)return;fetch(b+'/push?tk='+encodeURIComponent(px),{cache:'no-store'}).catch(()=>{});}
async function refresh(){if(F.busy||!code()||!isOn())return;F.busy=true;try{await call('me',{lv:myLvl(),ki:myKi()});F.err='';}catch(e){F.err=e&&e.e||'net';if(isOpen())render();}finally{F.busy=false;}}
async function fon(){const b=rtBase();if(!F.fp||!b){F.on={};return;}try{const j=await fetch(b+'/fon?tok='+encodeURIComponent(F.fp),{cache:'no-store'}).then(r=>r.json());if(j&&j.ok){F.on=j.on||{};F.onAt=Date.now();if(isOpen())render();}else if(j&&j.error==='tok')refresh();}catch(e){}}
function key(force){const r=RT();if(!r||!F.fk)return;if(!force&&F.keyFor===r.id)return;if(r.frKey(F.fk))F.keyFor=r.id;}
// 기존 채팅 차단 목록(S.blocked, 닉네임)과 맞춰요 — 차단한 사람의 공개 채팅도 안 보이게
function syncChatBlock(){try{const S=G('S');if(!S)return;if(!Array.isArray(S.blocked))S.blocked=[];const mine=F.blocks.map(b=>b.nick);const prev=new Set(S.__frBl||[]);let ch=false;for(const n of mine)if(!S.blocked.includes(n)){S.blocked.push(n);ch=true;}for(const n of prev)if(!mine.includes(n)&&S.blocked.includes(n)){S.blocked=S.blocked.filter(x=>x!==n);ch=true;}S.__frBl=mine;if(ch)saveG();}catch(e){}}

// ── 알림 숫자 ──
function count(){return F.inq.length+F.unread.size;}
function badge(){const n=count(),t=n>9?'9+':String(n);
 const c=$('frChip');if(c){const i=c.querySelector('.frN');i.textContent=t;i.classList.toggle('on',n>0);c.setAttribute('aria-label',n?`친구 (새 알림 ${n})`:'친구');}
 const r=$('bFriend');if(r){const i=r.querySelector('.frN');if(i){i.textContent=n?t:'';i.classList.toggle('on',n>0);i.style.display=n?'':'none';}}
 const tb=document.querySelector('#chTabs [data-chf="wsp"] .frN');if(tb){tb.textContent=F.unread.size>9?'9+':String(F.unread.size);tb.classList.toggle('on',F.unread.size>0);}}
function readAll(){if(!F.unread.size)return;const ids=[...F.unread.keys()].filter(x=>/^w/.test(x));F.unread.clear();badge();if(ids.length&&code())call('read',{ids}).catch(()=>{});}

// ── PC 칩 (장비 줄 바로 아래 · 왼쪽 끝 맞춤) · 휴대폰 ☰ 메뉴 줄 ──
function chip(){let c=$('frChip');if(!c){c=document.createElement('button');c.id='frChip';c.type='button';c.innerHTML=`<img src="${ICON}" alt=""><span>친구</span><i class="frN"></i>`;c.onclick=e=>{e.stopPropagation();open();};document.body.appendChild(c);badge();}return c;}
function place(){const c=chip();let show=isOn()&&!mob()&&!document.body.classList.contains('pipOn');let r=null;
 if(show){const eq=$('equip'),ms=$('mStat');if(vis(eq))r=eq.getBoundingClientRect();else if(vis(ms))r=ms.getBoundingClientRect();else show=false;}
 if(show){const L=Math.round(r.left*100)/100,T=Math.round((r.bottom+6)*100)/100;if(c.style.left!==L+'px')c.style.left=L+'px';if(c.style.top!==T+'px')c.style.top=T+'px';const h=r.height>20&&r.height<40?r.height:30;if(c.style.height!==h+'px')c.style.height=h+'px';}
 c.classList.toggle('on',show);
 const sy=$('mSys');let row=$('bFriend');
 if(!mob()||!sy||!isOn()){if(row)row.remove();return;}
 const ms=$('bMs');if(!row){row=document.createElement('button');row.id='bFriend';row.type='button';row.className=ms?ms.className.replace(/\bon\b/,'').trim():'mt';row.innerHTML=`<b class="mi"><img class="fti" src="${ICON}" alt=""></b><small class="ml">친구</small><i class="msn frN"></i>`;row.onclick=e=>{e.stopPropagation();document.body.classList.remove('menu-open');try{$('mSys').classList.remove('open');}catch(_){}open();};badge();}
 /* 메뉴 정리(game-v2 tidy)가 묶음 '놀이 · 모으기'에서 미션 바로 다음 자리로 옮겨요 */const dr=$('mDrop51');if(row.parentNode!==sy&&row.parentNode!==dr){if(ms&&ms.parentNode)ms.parentNode.insertBefore(row,ms.nextSibling);else (dr||sy).appendChild(row);try{W.__nkMenuTidy&&W.__nkMenuTidy();}catch(e){}}}

// ── 친구 창 (A안) ──
const isOpen=()=>{const m=$('frDlg');return !!(m&&m.classList.contains('show'));};
function open(tab){let m=$('frDlg');if(!m){m=document.createElement('div');m.id='frDlg';m.className='modal';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m){close();return;}if(F.menu&&!e.target.closest('.menu,[data-more]')){F.menu='';render();}});}
 F.tab=tab||(F.inq.length&&!F.friends.length?'req':F.tab||'list');F.view=F.tab;F.menu='';render();m.classList.add('show');
 if(F.unread.size)readAll();if(Date.now()-F.at>20000)refresh();fon();clearInterval(F.onT);F.onT=setInterval(()=>{if(!isOpen()){clearInterval(F.onT);return;}fon();},15000);}
function close(){const m=$('frDlg');if(m)m.classList.remove('show');F.menu='';clearInterval(F.onT);}
W.NK_FRIENDS={open,close,refresh,whisperTo:(nick,uid)=>wspSet({nick,uid}),state:F};
function rowHtml(p,kind){const on=F.on[p.uid];const onl=kind==='list'?!!on:false;
 let sub='',acts='';
 if(kind==='list'){sub=onl?'🟢 '+esc(placeOf(on)):'⚪️ '+esc(ago(p.last));
  acts=`<button class="ib wh" data-a="wsp" data-u="${p.uid}">💬 귓속말</button>`;
  if(onl&&canInvite(p))acts+=`<button class="ib hm" data-a="inv" data-u="${p.uid}">🏠 집 초대</button>`;
  if(onl&&canGo(on))acts+=`<button class="ib fs" data-a="go" data-u="${p.uid}" data-s="${on.s|0}">🎣 같이</button>`;
  acts+=`<button class="ib more" data-more="${p.uid}" aria-label="더 보기">⋯</button>`;}
 else if(kind==='inq'){sub=esc(ago2(p.at))+' 받은 요청';acts=`<button class="ib ok" data-a="acc" data-u="${p.uid}">수락</button><button class="ib no" data-a="dec" data-u="${p.uid}">거절</button><button class="ib more" data-more="${p.uid}" aria-label="더 보기">⋯</button>`;}
 else if(kind==='outq'){sub='보낸 지 '+esc(ago2(p.at,1));acts=`<span class="ib wait">대기 중</span><button class="ib can" data-a="cancel" data-u="${p.uid}">취소</button>`;}
 else if(kind==='find'){sub=p.last?esc(ago(p.last)):'';const st=p.st;
  acts=st==='friend'?'<span class="ib wait">친구 ✓</span>':st==='sent'?'<span class="ib wait">요청 보냄</span>':st==='recv'?`<button class="ib ok" data-a="acc" data-u="${p.uid}">수락</button>`:st==='blocked'?`<button class="ib no" data-a="unblock" data-u="${p.uid}">차단 풀기</button>`:`<button class="ib ok" data-a="req" data-u="${p.uid}">친구 추가</button>`;
  if(st!=='blocked')acts+=`<button class="ib wh" data-a="wsp" data-u="${p.uid}">💬</button><button class="ib more" data-more="${p.uid}" aria-label="더 보기">⋯</button>`;}
 else if(kind==='blk'){sub='차단함 · 귓속말·요청·채팅이 서로 안 보여요';acts=`<button class="ib no" data-a="unblock" data-u="${p.uid}">차단 풀기</button>`;}
 const menu=F.menu===p.uid?`<div class="menu">${kind==='list'?`<button data-a="del" data-u="${p.uid}">친구 삭제</button>`:''}<button class="r" data-a="block" data-u="${p.uid}">🚫 차단</button></div>`:'';
 return `<div class="row${kind==='list'&&!onl?' off':''}"><div class="av" style="background-image:url(${avOf(p.ki)})">${kind==='blk'?'':`<i class="${onl?'on':''}"></i>`}</div><div class="meta"><b>${esc(p.nick)}${p.lv?`<span class="lv">Lv.${p.lv|0}</span>`:''}</b><small>${sub}</small></div><div class="acts">${acts}</div></div>${menu}`;}
const ago2=(t,bare)=>{if(!t)return '';const m=Math.floor((Date.now()-t)/60000);const s=m<2?'방금':m<60?m+'분':m<1440?Math.floor(m/60)+'시간':Math.floor(m/1440)+'일';return bare?s:(s==='방금'?'방금':s+' 전');};
function render(){const m=$('frDlg');if(!m)return;const onN=F.friends.filter(p=>F.on[p.uid]).length;
 const nocode=!code();
 const tabs=[['list',`친구 ${F.friends.length}`],['req','요청',F.inq.length],['find','찾기']].map(([k,n,c])=>`<button type="button" data-tab="${k}" class="${F.view===k||(F.view==='blk'&&k==='list')?'on':''}">${n}${c?`<span class="n">${c}</span>`:''}</button>`).join('');
 let body='';
 if(nocode)body=`<div class="empty">👥 친구 기능은 <b>저장된 계정</b>으로 써요.<br>${esc(ERR.nocode)}</div>`;
 else if(F.view==='list'){const on=F.friends.filter(p=>F.on[p.uid]),off=F.friends.filter(p=>!F.on[p.uid]).sort((a,b)=>(b.last||0)-(a.last||0));
  body=`<div class="srow"><input id="frQ" placeholder="닉네임으로 찾기" maxlength="10" autocomplete="off" value=""><button class="go" data-a="find2">찾기</button></div><div class="list">`+
   (F.friends.length?(on.length?`<div class="sec">온라인 <span>${on.length}명</span></div>`+on.map(p=>rowHtml(p,'list')).join(''):'')+(off.length?`<div class="sec">오프라인 <span>${off.length}명</span></div>`+off.map(p=>rowHtml(p,'list')).join(''):''):`<div class="empty">아직 친구가 없어요.<br>「찾기」에서 닉네임으로 찾거나, 다른 유저 프로필에서 <b>친구 추가</b>를 눌러 보세요.</div>`)+`</div>`+
   `<div class="foot"><span>${F.friends.length}/100명${F.err?' · 연결 확인 중':''}</span><button data-a="blkv">🚫 차단 목록 ${F.blocks.length}</button></div>`;}
 else if(F.view==='req'){body=`<div class="list">`+(F.inq.length?`<div class="sec">받은 요청 <span>${F.inq.length}</span></div>`+F.inq.map(p=>rowHtml(p,'inq')).join(''):'')+(F.outq.length?`<div class="sec">보낸 요청 <span>${F.outq.length}</span></div>`+F.outq.map(p=>rowHtml(p,'outq')).join(''):'')+(!F.inq.length&&!F.outq.length?'<div class="empty">받은 요청도 보낸 요청도 없어요</div>':'')+`</div>`;}
 else if(F.view==='find'){const L=F.found;body=`<div class="srow"><input id="frQ" placeholder="닉네임으로 찾기" maxlength="10" autocomplete="off" value="${esc(F.q)}"><button class="go" data-a="find">찾기</button></div><div class="list">`+(L==null?'<div class="empty">친구로 추가할 닉네임을 적고 <b>찾기</b>를 눌러 주세요.<br><small>다른 유저 프로필(우클릭·꾹 누르기)에서도 추가할 수 있어요</small></div>':L==='…'?'<div class="empty">찾는 중…</div>':L.length?`<div class="sec">찾은 사람 <span>${L.length}</span></div>`+L.map(p=>rowHtml(p,'find')).join(''):'<div class="empty">그 닉네임을 찾지 못했어요</div>')+`</div>`;}
 else if(F.view==='blk'){body=`<div class="list">`+(F.blocks.length?`<div class="sec">차단한 사람 <span>${F.blocks.length}</span></div>`+F.blocks.map(p=>rowHtml(p,'blk')).join(''):'<div class="empty">차단한 사람이 없어요</div>')+`</div><div class="foot"><span>차단하면 친구·요청이 정리되고 귓속말·채팅이 서로 안 보여요</span><button data-a="back">← 친구 목록</button></div>`;}
 const wb=F.wsp?`<div class="wbar"><span>🤫 <b>${esc(F.wsp.nick)}</b>님에게 귓속말 중 · 채팅창에 적어요</span><button data-a="wspoff">그만</button></div>`:'';
 const keep=document.activeElement&&document.activeElement.id==='frQ'?{v:document.activeElement.value,s:document.activeElement.selectionStart}:null;
 m.innerHTML=`<div class="frc" role="dialog" aria-label="친구"><div class="hd"><h2><img src="${ICON}" alt="">친구 <span class="sub">${nocode?'':'온라인 '+onN}</span></h2><button class="x" data-a="x" aria-label="닫기">✕</button></div>${nocode?'':`<div class="tabs">${tabs}</div>`}${wb}${body}</div>`;
 const q=$('frQ');if(q){q.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing){e.preventDefault();doFind(q.value);}if(e.key==='Escape')close();};if(keep){q.value=keep.v;q.focus();try{q.setSelectionRange(keep.s,keep.s);}catch(_){}}}
 m.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{F.tab=F.view=b.dataset.tab;F.menu='';render();if(F.view==='list')fon();});
 m.querySelectorAll('[data-more]').forEach(b=>b.onclick=e=>{e.stopPropagation();F.menu=F.menu===b.dataset.more?'':b.dataset.more;render();});
 m.querySelectorAll('[data-a]').forEach(b=>b.onclick=e=>{e.stopPropagation();act(b.dataset.a,b.dataset.u,b);});}
const who=u=>F.friends.find(p=>p.uid===u)||F.inq.find(p=>p.uid===u)||F.outq.find(p=>p.uid===u)||F.blocks.find(p=>p.uid===u)||(Array.isArray(F.found)&&F.found.find(p=>p.uid===u))||{uid:u,nick:'이웃'};
async function doFind(v){const q=String(v||'').trim();F.q=q;F.view=F.tab='find';if(!q){F.found=null;render();return;}F.found='…';render();try{const j=await call('find',{q});F.found=j.list||[];}catch(e){F.found=[];tst(errText(e));}render();}
async function act(a,u,b){const p=u?who(u):null,n=p?`<b>${esc(p.nick)}</b>`:'';
 if(a==='x')return close();
 if(a==='find'||a==='find2'){const q=$('frQ');return doFind(q?q.value:'');}
 if(a==='blkv'){F.view='blk';F.menu='';return render();}
 if(a==='back'){F.view=F.tab='list';return render();}
 if(a==='wspoff'){wspSet(null);return render();}
 if(a==='wsp'){close();wspSet({uid:p.uid,nick:p.nick});return;}
 if(a==='inv'){const pr=peerOf(p.nick);try{if(pr&&W.NK_HINV){W.NK_HINV.invite(pr);}}catch(e){}return;}
 if(a==='go'){const s=+b.dataset.s|0;return ask(`<h3>🎣 같이 낚시</h3><p>${n}님이 있는 <b>호숫가 ${s}</b>(으)로 옮길까요?<br><small>저장하고 다시 들어가요</small></p>`,()=>goServer(s));}
 const run=async(path,okMsg,extra)=>{if(b)b.disabled=true;try{const j=await call(path,Object.assign({uid:u},extra||{}));if(j.px)push(j.px);if(okMsg)mini(okMsg,1800);if(Array.isArray(F.found)){const f=F.found.find(x=>x.uid===u);if(f&&j.st)f.st=j.st;}}catch(e){tst(errText(e));}F.menu='';render();fon();};
 if(a==='req')return run('req',`👥 ${n}님에게 친구 요청을 보냈어요`);
 if(a==='acc')return run('acc',`🎉 ${n}님과 친구가 됐어요`);
 if(a==='dec')return run('dec','요청을 거절했어요');
 if(a==='cancel')return run('cancel','보낸 요청을 취소했어요');
 if(a==='unblock')return run('unblock',`${n}님 차단을 풀었어요`);
 if(a==='del')return ask(`<h3>친구 삭제</h3><p>${n}님을 친구에서 삭제할까요?</p>`,()=>run('del','친구에서 삭제했어요'));
 if(a==='block')return ask(`<h3>🚫 차단</h3><p>${n}님을 차단할까요?<br><small>친구·요청이 정리되고, 귓속말·채팅이 서로 안 보여요</small></p>`,()=>{if(F.wsp&&F.wsp.uid===u)wspSet(null);run('block',`${n}님을 차단했어요`);});}
function peerOf(nick){const r=RT();try{return r?(r.peers()||[]).find(x=>x&&x.nick===nick)||null:null;}catch(e){return null;}}
// 🏠 집 초대: 기존 초대 기능(같은 하우징 섬 · 내 집 안)일 때만 보여요
function canInvite(p){try{const H=W.NK_HROOM,r=W.NK_RT;if(!W.NK_HINV||!H||!H.R||!H.R.in||!H.R.host||!RT()||r.sid!==21)return false;return !!peerOf(p.nick);}catch(e){return false;}}
// 🎣 같이: 서로 호숫가 1~4에 있고 다른 호숫가일 때만 — 기존 서버 이동(저장 후 다시 들어가기)
function canGo(on){try{const r=W.NK_RT;const s=on&&on.s|0;return !!(RT()&&s>=1&&s<=4&&r.sid>=1&&r.sid<=4&&r.sid!==s);}catch(e){return false;}}
function goServer(s){const SK=G('SKYBOOT')||G('SEABOOT')||G('HOUSEBOOT'),ml=G('mapLeave');if(SK&&typeof ml==='function'){ml(s,'');return;}
 try{const f=G('fishing');if(f&&f.state&&f.state!=='off')G('endFish')();}catch(e){}
 try{const C=G('CFG'),V=G('V14');if(C)C.ch=s;if(V&&V.CH)V.CH.me=s;localStorage.setItem('nk_cfg',JSON.stringify(Object.assign({},JSON.parse(localStorage.getItem('nk_cfg')||'{}'),C||{},{ch:s})));}catch(e){}
 saveG();try{sessionStorage.setItem('nk_autogo',String(Date.now()));sessionStorage.setItem('nk_autoTxt','🎣 친구가 있는 호숫가로 가요…');}catch(e){}setTimeout(()=>location.reload(),150);}

// ── 💬 귓속말 (채팅창) ──
/* v298: 채팅창(#log)은 자동 번역을 안 해서 귓속말 표시는 여기서 바꿔요 */const LT=t=>W.NK_LANG==='en'&&typeof W.T==='function'?W.T(t):t;
function line(o){const lg=$('log');if(!lg)return;const S=S_();if(o.n&&Array.isArray(S.blocked)&&S.blocked.includes(o.n))return;const p=document.createElement('div');p.className='lg-chat lg-wsp';
 const x=esc(mask(o.x||''));p.innerHTML=o.mine?`<span class="wspT">${LT('귓속말')}</span><span class="wspA">${LT('나 →')}</span> <b data-wsp="${esc(o.n)}" data-u="${esc(o.u||'')}">${esc(o.n)}</b> ${x}`:`<span class="wspT">${LT('귓속말')}</span><b data-wsp="${esc(o.n)}" data-u="${esc(o.u||'')}">${esc(o.n)}</b><span class="wspA">${LT('→ 나')}</span> ${x}${o.late?` <small style="opacity:.7">${LT('(접속 전)')}</small>`:''}`;
 lg.appendChild(p);lg.scrollTop=1e6;}
function chatUi(){const ch=$('chat'),M=$('msg');if(!ch||!M)return false;const tb=$('chTabs');if(tb&&!tb.querySelector('[data-chf="wsp"]')){const b=document.createElement('button');b.dataset.chf='wsp';b.innerHTML='귓속말<i class="frN"></i>';const sys=tb.querySelector('[data-chf="sys"]');tb.insertBefore(b,sys||null);b.addEventListener('click',()=>{readAll();});badge();}
 if(!$('wspTo')){const t=document.createElement('button');t.id='wspTo';t.type='button';t.title='귓속말 그만 (Esc)';M.parentNode.insertBefore(t,M);t.onclick=e=>{e.stopPropagation();wspSet(null);};}
 if(!W.__frHook){W.__frHook=1;let pend=false;
  // 창(window) 캡처 단계에서 먼저 받아요 — 게임의 채팅 보내기(#msg keydown)보다 앞서서, 귓속말이 전체 채팅으로 새지 않게
  const send=()=>{const M=$('msg');if(!M)return;const v=M.value.trim();if(!v)return;let to=F.wsp,x=v;const cm=/^\/(?:w|귓|ㄱ)\s+(\S{1,10})\s+([\s\S]+)$/i.exec(v);if(cm){const f=F.friends.find(p=>p.nick===cm[1]);to=f?{nick:f.nick,uid:f.uid}:{nick:cm[1]};x=cm[2];}
   if(!to)return;M.value='';whisper(to,x);};
  W.addEventListener('keydown',e=>{const M=e.target;if(!M||M.id!=='msg')return;if(e.key==='Escape'&&F.wsp&&!M.value){e.preventDefault();e.stopImmediatePropagation();wspSet(null);return;}if(e.key!=='Enter')return;const v=M.value.trim();if(!F.wsp&&!/^\/(?:w|귓|ㄱ)\s/i.test(v))return;e.stopImmediatePropagation();e.preventDefault();if(e.isComposing||e.keyCode===229){pend=true;return;}send();},true);
  W.addEventListener('compositionend',e=>{if(!pend||!e.target||e.target.id!=='msg')return;pend=false;e.stopImmediatePropagation();setTimeout(send,0);},true);}
 if(!ch.__frClick){ch.__frClick=1;$('log').addEventListener('click',e=>{const b=e.target.closest('b[data-wsp]');if(!b)return;e.stopPropagation();wspSet({nick:b.dataset.wsp,uid:b.dataset.u||''});},true);}
 return true;}
function wspSet(t){F.wsp=t&&t.nick?{nick:String(t.nick).slice(0,10),uid:t.uid||((F.friends.find(p=>p.nick===t.nick)||{}).uid)||''}:null;chatUi();const b=$('wspTo'),M=$('msg'),ch=$('chat');if(!b||!M)return;
 if(F.wsp){b.textContent=`🤫 ${F.wsp.nick} ✕`;b.classList.add('on');ch.classList.add('wspOn');M.dataset.ph0=M.dataset.ph0||M.placeholder;M.placeholder=`${F.wsp.nick}님에게 귓속말 (Enter)`;try{openChat();M.focus();}catch(e){}}
 else{b.classList.remove('on');ch.classList.remove('wspOn');if(M.dataset.ph0)M.placeholder=M.dataset.ph0;}
 if(isOpen())render();}
function openChat(){/* 휴대폰: 접힌 채팅을 펼쳐요 */try{const b=$('chatBtn');if(b&&mob()&&!document.body.classList.contains('chat-open'))b.click();}catch(e){}}
async function whisper(to,x){x=String(x||'').trim().slice(0,80);if(!x)return;try{if(S_().rtMuteUntil>Date.now()){tst('🔇 채팅이 금지되어 있어요',1600);return;}}catch(e){}
 const sx=mask(x);try{const j=await call('wsp',to.uid?{uid:to.uid,x:sx}:{nick:to.nick,x:sx});line({mine:1,n:j.to.nick,u:j.to.uid,x:j.x});if(F.wsp&&!F.wsp.uid&&F.wsp.nick===j.to.nick)F.wsp.uid=j.to.uid;push(j.px);readAll();}
 catch(e){tst('💬 '+errText(e),2200);}}
addEventListener('nk-rt-fr',ev=>{const m=ev.detail||{};if(m.ty==='fk')return;
 if(m.ty==='wsp'){if(!m.id||F.seen.has(m.id))return;F.seen.add(m.id);{const S=S_();if(m.n&&Array.isArray(S.blocked)&&S.blocked.includes(m.n))return;}line({n:m.n,u:m.u,x:m.x||'',at:m.at,id:m.id});const ch=$('chat');if(!(ch&&ch.dataset.f==='wsp')){F.unread.set(m.id,1);badge();}else readAll();mini(`💬 <b>${esc(m.n)}</b>님의 귓속말`,1600);return;}
 if(m.ty==='req'){mini(`👥 <b>${esc(m.n)}</b>님이 친구 요청을 보냈어요`,2400);refresh();return;}
 if(m.ty==='acc'){mini(`🎉 <b>${esc(m.n)}</b>님과 친구가 됐어요`,2400);refresh();return;}
 if(m.ty==='del'){refresh();return;}});

// ── 👤 프로필 한 줄 (P1) ──
const REL={};
function profRow(){const m=$('profDlg');if(!m||!m.classList.contains('show'))return;const acts=m.querySelector('.acts');if(!acts||acts.classList.contains('me'))return;const nb=m.querySelector('.nm b');const nick=nb?nb.textContent.trim():'';if(!nick)return;
 let fa=m.querySelector('.facts');if(fa&&fa.dataset.nick===nick)return;if(!fa){fa=document.createElement('div');fa.className='facts';acts.parentNode.insertBefore(fa,acts);}fa.dataset.nick=nick;
 const draw=st=>{if(fa.dataset.nick!==nick)return;const wh='<button type="button" class="wh" data-fa="wsp">💬 귓속말</button>';fa.classList.toggle('n3',st==='recv');
  fa.innerHTML=st==='load'?'<button type="button" disabled>…</button>'+wh:st==='friend'?'<button type="button" class="ok" data-fa="friend">친구 ✓</button>'+wh:st==='sent'?'<button type="button" class="sent" data-fa="cancel">요청 보냄</button>'+wh:st==='recv'?'<button type="button" class="recv" data-fa="acc">수락</button><button type="button" class="deny" data-fa="dec">거절</button>'+wh:st==='blocked'?'<button type="button" class="blk" data-fa="unblock">차단 풀기</button><button type="button" class="wh" disabled>💬 귓속말</button>':'<button type="button" class="add" data-fa="req">친구 추가</button>'+wh;
  fa.querySelectorAll('[data-fa]').forEach(b=>b.onclick=async e=>{e.stopPropagation();const a=b.dataset.fa,r=REL[nick]||{};
   if(a==='wsp'){m.classList.remove('show');wspSet({nick,uid:r.uid||''});return;}
   if(!code()){tst(ERR.nocode,2400);return;}
   if(a==='friend'){tst(`<b>${esc(nick)}</b>님과 친구예요 · 친구 창에서 관리해요`,1800);return;}
   const go=async(path,okMsg)=>{b.disabled=true;try{const j=await call(path,r.uid?{uid:r.uid}:{nick});if(j.px)push(j.px);REL[nick]={st:j.st||'none',uid:j.uid||r.uid};if(okMsg)mini(okMsg,1800);}catch(er){tst(errText(er),2200);}draw((REL[nick]||{}).st||'none');};
   if(a==='req')return go('req',`👥 <b>${esc(nick)}</b>님에게 친구 요청을 보냈어요`);
   if(a==='acc')return go('acc',`🎉 <b>${esc(nick)}</b>님과 친구가 됐어요`);
   if(a==='dec')return go('dec','요청을 거절했어요');
   if(a==='unblock')return go('unblock','차단을 풀었어요');
   if(a==='cancel')return ask(`<h3>친구 요청</h3><p><b>${esc(nick)}</b>님에게 보낸 요청을 취소할까요?</p>`,()=>go('cancel','요청을 취소했어요'));});};
 const known=F.friends.find(p=>p.nick===nick)?'friend':F.outq.find(p=>p.nick===nick)?'sent':F.inq.find(p=>p.nick===nick)?'recv':F.blocks.find(p=>p.nick===nick)?'blocked':'';
 draw(known||'load');if(!code()){draw('none');return;}
 call('rel',{nick}).then(j=>{REL[nick]={st:j.st,uid:j.uid};draw(j.st==='self'?'none':j.st||'none');}).catch(()=>draw(known||'none'));}

// ── 시작 ──
let lastPoll=0;
function tick(){try{place();}catch(e){}try{chatUi();}catch(e){}try{key(false);}catch(e){}
 if(isOn()&&code()&&!F.busy&&(Date.now()-lastPoll>(F.at?300000:15000))){lastPoll=Date.now();refresh();}}
setInterval(tick,500);addEventListener('resize',()=>{try{place();}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&isOn()&&Date.now()-F.at>60000){lastPoll=Date.now();refresh();}});
addEventListener('nk-rt-welcome',()=>{F.keyFor='';setTimeout(()=>key(true),300);});
new MutationObserver(()=>{try{profRow();}catch(e){}}).observe(document.body,{childList:true,subtree:false});
const hookProf=()=>{const m=$('profDlg');if(!m||m.__frObs)return;m.__frObs=1;new MutationObserver(()=>{try{profRow();}catch(e){}}).observe(m,{childList:true,subtree:false,attributes:true,attributeFilter:['class']});profRow();};
setInterval(hookProf,800);
})();
