// characters/henren.js  狠人大帝《遮天》吞天魔功：场上敌人掉的每一滴血，都有一份进了她的罐子
registerSkill('devourHeaven', {
  ai:'chase', beamColor:'200,140,255', init:(s)=>s.cd*0.5, state:()=>({seen:new Map(), eaten:0}),
  rewind:['eaten'],            // 被春秋蝉回溯时，这些状态一起倒流
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('吞噬本源','Devours essence'), L('敌人掉血她变强','Grows as enemies bleed')],
  tick(f, dt, s){
    const k=f.sk; let lost=0;
    for(const e of f.enemies()){ if(e.isSummon) continue; const p=k.seen.get(e); if(p!==undefined && e.hp<p) lost+=(p-e.hp)/e.maxHp; k.seen.set(e, e.hp); }
    if(lost>0){ const add=Math.min(lost*s.gain, s.cap-k.eaten);                 // 不管是谁打掉的，都算
      if(add>0) k.eaten+=add; f.hp=Math.min(f.maxHp, f.hp+f.maxHp*lost*s.heal); }
    f.dmgMult=(1+k.eaten)*(f.giftDmg||1); f.contact=f.baseContact*f.dmgMult;
    basicAttack(f, dt, s);
  },
  draw(f, ctx, s){ const k=f.sk; if(k.eaten<=0) return; ctx.beginPath(); ctx.arc(f.x,f.y,f.r+4,-1.571,-1.571+6.283*k.eaten/s.cap); ctx.strokeStyle='rgba(200,140,255,.9)'; ctx.lineWidth=3; ctx.stroke(); }
});
registerHero({ id:'henren', pack:3, color:'#c79bf2', emblem:'jar', name:'狠人大帝', short:'狠人', src:'遮天',
  size:'中', hp:'中', speed:'中', contact:'中',
  skill:{type:'devourHeaven', dmg:'中', range:'中', cd:1.15, gain:0.7, cap:1.0, heal:0.08},
  desc:'吞天魔功：场上的敌人每掉一成血，不管是谁打掉的，她的伤害永久涨7%，自己还回一口血，最多翻倍。身边一圈紫色是已经吞了多少。队友越能打她长得越快，一个人单挑也在涨，只是慢。',
  i18n:{name:'The Ruthless Empress', short:'Ruthless', src:'Shrouding the Heavens',
    desc:'Heaven-Devouring Art: for every 10% of HP any enemy loses, no matter who dealt it, her damage rises 7% for good and she heals a little, up to double. The purple arc shows how much she has taken. Strong allies feed her fastest; alone she still grows, only slower.'} });
