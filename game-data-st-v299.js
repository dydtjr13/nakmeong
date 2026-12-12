// v299 🎣 슈퍼 초월 낚싯대 3종 — 초월(천룡·화룡)보다 한 단계 위 · 상점·상자에 안 나오고 관리자 지급으로만 받아요 (모양은 힉스필드 3D 모델 · game-v2 v298 블록)
(function(D){
 const R=D.RODS,at=k=>R.findIndex(r=>r.k===k);
 const NEW=[
  // speed = 입질 대기 배수, size = 대어 배수, luck×10 = 희귀어종 +%
  {k:'stKoi',n:'천년 금빛잉어 낚싯대',speed:.42,size:1.9,luck:.15,ico:'🐟'},
  {k:'stLan',n:'등불 혹등고래 낚싯대',speed:.38,size:1.85,luck:.13,ico:'🏮'},
  {k:'stNeb',n:'성운 철갑상어 낚싯대',speed:.42,size:2.05,luck:.13,ico:'🌌'}];
 let after=at('master')>=0?at('master'):R.length-1;
 NEW.forEach(o=>{if(at(o.k)>=0)return;const r=Object.assign({price:0,coin:0,box:0,boxOnly:true,noShop:true,noSynth:1,tx:1,slotN:5,rg:'슈퍼 초월',rc:'#ff9a1f',reqLv:65,st:1},o);
  const L=[];L.push(`⚡빠른입질 ${Math.round((1-r.speed)*100)}%`);L.push(`📏대어 ${Math.round((r.size-1)*100)}%`);L.push(`🌟희귀어종 ${Math.round(r.luck*1000)}%`);L.push('🎲랜덤 옵션 2');L.push('✦초월 물고기 0.066%');r.desc=L.join(' · ')+` (옵션 ${r.slotN}슬롯) · 관리자 지급 전용`;
  R.splice(++after,0,r);});
 if(D.ROD_TIER)Object.assign(D.ROD_TIER,{stKoi:6,stLan:6,stNeb:6});
 Object.assign(D.GEAR.slots,{stKoi:2,stLan:2,stNeb:2});Object.assign(D.GEAR.mul,{stKoi:.39,stLan:.39,stNeb:.39});
})(window.NK_DATA);
