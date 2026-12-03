/* v290 🌐 언어 (한국어 · English)
   ─ 정하는 순서: ① 설정에서 직접 고른 언어 → ② 한국에서 접속한 기록(이 기기 · 계정 저장)이 있으면 한국어 → ③ 지금 접속한 나라가 한국이면 한국어, 아니면 영어
   ─ 나라는 사이트 앞단(Cloudflare)의 /cdn-cgi/trace 의 loc 로 알아요. 못 알아내면 기기 시간대(Asia/Seoul)로 짐작해요
   ─ 이 업데이트 전에 이미 이 기기에서 게임을 하던 사람(저장 데이터 있음)은 한국에서 하던 사람으로 봐요
   ─ 영어일 때: 화면의 글자(문서 글자 · placeholder/title · 캔버스 글자)를 사전(i18n-en)으로 바꿔요. 유저가 쓴 채팅·닉네임은 바꾸지 않아요 */
(function(){
  var LS=window.localStorage,W=window;
  function g(k){try{return LS.getItem(k);}catch(e){return null;}}
  function s(k,v){try{LS.setItem(k,v);}catch(e){}}
  var pick=g('nk_lang');                       // 'ko' | 'en' | null(자동)
  var kr=g('nk_wasKR')==='1';
  // 이 업데이트 전부터 하던 유저 → 한국 기록으로 봐요
  if(!kr&&!pick&&g('nk_langInit')!=='1'){if(g('nakmeong_solo')||g('nakmeong_v2')){kr=true;s('nk_wasKR','1');}}
  s('nk_langInit','1');
  var loc=g('nk_loc')||'';
  // v293 영문 검색: fishcozy.com/en/ 은 영어 페이지 (설정에서 직접 고른 언어가 있으면 그걸 따라요)
  var ENP=/^\/en(\/|$)/.test(location.pathname);
  // 검색엔진 로봇은 나라 짐작 없이 주소대로: / → 한국어 · /en/ → 영어
  var BOT=/bot|crawl|spider|slurp|bingpreview|yeti|daum|lighthouse|facebookexternalhit|embedly|preview/i.test(navigator.userAgent||'');
  function tzKR(){try{return /Seoul/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'');}catch(e){return false;}}
  if(!pick&&!kr&&!loc&&!BOT&&!ENP&&/^(https?:)$/.test(location.protocol)&&!/^(localhost|127\.|\[::1\])/.test(location.hostname)){
    // 처음 한 번만: 나라 알아내기 (같은 사이트 주소라 빠르고, 실패하면 시간대로 짐작)
    try{var x=new XMLHttpRequest();x.open('GET','/cdn-cgi/trace',false);x.send();var m=/\bloc=([A-Z]{2})/.exec(x.responseText||'');if(m){loc=m[1];s('nk_loc',loc);}}catch(e){}
  }
  if(!loc&&tzKR())loc='KR';
  if(loc==='KR'&&!kr){kr=true;s('nk_wasKR','1');}
  var auto=kr?'ko':'en';
  var LANG=pick==='ko'||pick==='en'?pick:auto;
  if(ENP&&!pick)LANG='en';
  if(BOT)LANG=ENP?'en':'ko';
  if(/[?&]lang=(ko|en)\b/.test(location.search))LANG=RegExp.$1;   // 테스트용 주소 (?lang=en)
  W.NK_LANG=LANG;W.NK_I18N={lang:LANG,pick:pick||'auto',auto:auto,kr:kr,loc:loc,
    set:function(v){if(v==='auto'){try{LS.removeItem('nk_lang');}catch(e){}}else s('nk_lang',v);},
    markKR:function(){if(!kr){kr=true;s('nk_wasKR','1');}}};
  document.documentElement.lang=LANG;
  if(LANG!=='en'){W.T=function(t){return t;};return;}
  document.documentElement.classList.add('lang-en');
  // 영어는 글자가 길어서 줄바꿈되지 않게 조금 맞춰요
  try{document.write('<style>.lang-en .sxrg b,.lang-en .sxseg button,.lang-en .sxsw b{white-space:nowrap}.lang-en .sxrg b{min-width:max-content;margin-right:10px}</style>');}catch(e){}
  try{document.write('<script src="i18n-en-v292.js?v293"><\/script>');}catch(e){}
  // ── 영어 사전은 따로 받아요 (i18n-en-*.js 가 NK_EN={…}, NK_EN_T=[[정규식,함수]…] 를 채워요)
  var HANGUL=/[ㄱ-ㆎ가-힣]/;
  var cache=new Map(),miss=new Map();W.__nkMiss=miss;
  var TPL=null;
  function dict(){return W.NK_EN||{};}
  // 사전 키에 {0}·{1}… 이 있으면 '틀'로 써요: '{0}마리 잡았어요' ← '붕어 3마리 잡았어요'처럼 아무 말이나 들어가요
  function tpls(){if(TPL)return TPL;TPL=[];var D=dict();for(var k in D){if(!/\{\d+\}/.test(k))continue;var lits=k.split(/\{\d+\}/),ids=[];k.replace(/\{(\d+)\}/g,function(_,i){ids.push(+i);});
      var anc=lits.slice().sort(function(a,b){return b.length-a.length;})[0]||'';if(!HANGUL.test(anc)&&!lits.some(function(x){return HANGUL.test(x);}))continue;
      var re=new RegExp('^'+lits.map(function(x){return x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}).join('([\\s\\S]+?)')+'$');TPL.push({re:re,anc:anc,ids:ids,en:D[k],n:lits.join('').length});}
    TPL.sort(function(a,b){return b.n-a.n;});return TPL;}
  function tplTr(t){var L=tpls();for(var i=0;i<L.length;i++){var P=L[i];if(P.anc&&t.indexOf(P.anc)<0)continue;var m=P.re.exec(t);if(!m)continue;var v={};for(var j=0;j<P.ids.length;j++){var x=m[j+1];var y=HANGUL.test(x)?tr(x):x;if(HANGUL.test(y)&&/\s/.test(x.trim())){v=null;break;}v[P.ids[j]]=y;}if(!v)continue;
      return P.en.replace(/\{(\d+)\}/g,function(_,q){return v[q]!=null?v[q]:'';});}return null;}
  var NUM=/[+\-−]?\d[\d,]*(?:\.\d+)?/g;
  function core(t){
    var D=dict();if(D[t]!=null)return D[t];
    // 숫자 틀: '3마리' → '{0}마리'
    var nums=[];var k=t.replace(NUM,function(m){nums.push(m);return '{'+(nums.length-1)+'}';});
    if(nums.length&&D[k]!=null)return D[k].replace(/\{(\d+)\}/g,function(_,i){return nums[+i]!=null?nums[+i]:'';});
    var R=W.NK_EN_T||[];for(var i=0;i<R.length;i++){var m=R[i][0].exec(t);if(m){var rr=R[i][1].apply(null,m);if(rr!=null)return rr;}}
    return tplTr(t);
  }
  var SEP=/(\s*(?: · |·| \/ |\n| — | - |: |, |→|←|\|)\s*)/;
  function tr(t){
    if(!t||!HANGUL.test(t))return t;
    if(cache.has(t))return cache.get(t);
    var lead=/^\s*/.exec(t)[0],tail=/\s*$/.exec(t)[0],c=t.slice(lead.length,t.length-tail.length);
    var r=core(c);
    if(r==null){// 앞뒤 그림문자·기호 떼고
      var m=/^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(c);
      if(m&&(m[1]||m[3])){var r2=core(m[2]);if(r2!=null)r=m[1]+r2+m[3];}
    }
    if(r==null&&SEP.test(c)){// 나눠서
      var parts=c.split(SEP),ok=0,bad=0;
      for(var i=0;i<parts.length;i++){if(i%2)continue;var p=parts[i];if(!HANGUL.test(p))continue;var q=tr(p);if(q!==p&&!HANGUL.test(q)){parts[i]=q;ok++;}else bad++;}
      if(ok)r=parts.join('');
    }
    if(r==null&&/ /.test(c)){// 낱말마다 (모든 한글 낱말을 알 때만)
      var ws=c.split(/( +)/),all=true;for(var w2=0;w2<ws.length;w2+=2){if(!HANGUL.test(ws[w2]))continue;var q2=core(ws[w2]);if(q2==null){var mm=/^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(ws[w2]);q2=mm&&core(mm[2]);if(q2!=null)q2=mm[1]+q2+mm[3];}if(q2==null){all=false;break;}ws[w2]=q2;}
      if(all)r=ws.join('');
    }
    if(r==null){r=c;if(miss.size<5000)miss.set(c,(miss.get(c)||0)+1);}
    r=lead+r+tail;if(cache.size>20000)cache.clear();cache.set(t,r);return r;
  }
  W.T=tr;
  // ── 화면 글자 바꾸기
  function skip(el){
    for(var e=el;e&&e!==document.body;e=e.parentElement){
      if(e.nodeType!==1)continue;
      if(e.hasAttribute('data-noi18n'))return true;
      var tg=e.tagName;if(tg==='SCRIPT'||tg==='STYLE'||tg==='TEXTAREA'||tg==='NOSCRIPT')return true;
      if(e.id==='log'){return true;}
      if(e.parentElement&&e.parentElement.id==='log'){return !(e.classList&&(e.classList.contains('sys')||e.classList.contains('lg-sys')));}
      if(e.isContentEditable)return true;
    }
    return false;
  }
  var ATTR=['placeholder','title','aria-label','alt','data-tip'];
  function doText(n){var v=n.nodeValue;if(!v||!HANGUL.test(v))return;var p=n.parentElement;if(!p||skip(p))return;var r=tr(v);if(r!==v)n.nodeValue=r;}
  function doEl(el){if(el.nodeType!==1)return;if(skip(el))return;
    for(var i=0;i<ATTR.length;i++){var a=el.getAttribute(ATTR[i]);if(a&&HANGUL.test(a)){var r=tr(a);if(r!==a)el.setAttribute(ATTR[i],r);}}
    if((el.tagName==='INPUT')&&(el.type==='button'||el.type==='submit')&&HANGUL.test(el.value))el.value=tr(el.value);
    var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,null),n;
    while((n=w.nextNode())){if(n.nodeType===3)doText(n);else{for(var j=0;j<ATTR.length;j++){var b=n.getAttribute(ATTR[j]);if(b&&HANGUL.test(b)&&!skip(n)){var q=tr(b);if(q!==b)n.setAttribute(ATTR[j],q);}}}}
  }
  var busy=false;
  function onMut(ms){if(busy)return;busy=true;try{for(var i=0;i<ms.length;i++){var m=ms[i];
    if(m.type==='characterData')doText(m.target);
    else if(m.type==='attributes'){var el=m.target,a=el.getAttribute(m.attributeName);if(a&&HANGUL.test(a)&&!skip(el)){var r=tr(a);if(r!==a)el.setAttribute(m.attributeName,r);}}
    else for(var j=0;j<m.addedNodes.length;j++){var n=m.addedNodes[j];if(n.nodeType===3)doText(n);else doEl(n);}
  }}finally{busy=false;}}
  var mo=new MutationObserver(onMut);
  function start(){doEl(document.body);mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});
    var t0=document.title;if(HANGUL.test(t0)){var r0=tr(t0);if(r0!==t0)document.title=r0;}}
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
  // 제목
  try{new MutationObserver(function(){var t=document.title;if(HANGUL.test(t)){var r=tr(t);if(r!==t)document.title=r;}}).observe(document.querySelector('title')||document.head,{childList:true,subtree:true,characterData:true});}catch(e){}
  // ── 캔버스 글자 (말풍선·이름표·3D 글씨 그림): 사전에 있는 말만 바꿔요 (닉네임은 그대로)
  try{var C=CanvasRenderingContext2D.prototype;['fillText','strokeText','measureText'].forEach(function(fn){var o=C[fn];C[fn]=function(t){if(typeof t==='string'&&HANGUL.test(t)){var r=tr(t);if(r!==t){var a=Array.prototype.slice.call(arguments);a[0]=r;return o.apply(this,a);}}return o.apply(this,arguments);};});}catch(e){}
  // ── alert/confirm/prompt 글자
  ['alert','confirm','prompt'].forEach(function(fn){var o=W[fn];if(!o)return;W[fn]=function(t){var a=Array.prototype.slice.call(arguments);if(typeof t==='string')a[0]=tr(t);return o.apply(W,a);};});
})();
