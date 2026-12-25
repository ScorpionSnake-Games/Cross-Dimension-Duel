// characters/yichen.js  易辰《终末的绅士》癫痫症候群·痛苦之链：挨的打攒成"痛苦"，痛苦让他下手更重；针状铁链拴人，攒满就是一次大放血
registerSkill('painChain', {
  ai:'chase', beamColor:'200,205,215', init:(s)=>s.cd*0.5, state:()=>({pain:0, last:0, quiet:0, ct:0, chain:null, whip:0, bleed:0}),
  cd:(f,s)=>({t:f.sk.ct, total:s.chainCD}),
  badges:(s,L,T)=>[L('挨打攒痛苦','Pain from hits'), L('铁链拴人','Chains'), L('满痛苦大放血','Bloodletting at full')],
  tick(f, dt, s){
    const k=f.sk; if(!k.last) k.last=f.hp;
    if(f.hp<k.last){ k.pain=Math.min(100, k.pain+(k.last-f.hp)/f.maxHp*100*s.gain); k.quiet=0; } else k.quiet+=dt;     // 掉的血变成痛苦
    k.last=f.hp;
    if(k.quiet>s.whipAfter && k.pain<100 && f.hp>f.maxHp*0.25){                  // 一阵子没挨打：用铁链抽自己一下，拿血换痛苦
      f.hp-=f.maxHp*s.whipCost; k.last=f.hp; k.pain=Math.min(100,k.pain+s.whipGain); k.quiet=0; k.whip=0.3; }
    if(k.whip>0) k.whip-=dt; if(k.bleed>0) k.bleed-=dt;
    const mul=1+s.power*k.pain/100;
    basicAttack(f, dt, s, {dmg:tier('dmg',s.dmg)*mul});                           // 手斧：痛苦越多砍得越重
    if(k.chain){ k.chain.t-=dt; if(k.chain.t<=0 || !k.chain.who.alive()) k.chain=null; }
    k.ct-=dt;
    if(k.ct<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < s.len+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        k.ct=s.chainCD;
        if(hitSingle(tg, tier('dmg',s.chainDmg)*mul*f.dmgMult, f)){
          tg.stunT=Math.max(tg.stunT, s.hold); k.chain={who:tg, t:s.hold};
          if(k.pain>=100){ hurt(tg, tg.maxHp*s.bleed); k.pain=0; k.bleed=0.6; k.bleedAt={x:tg.x,y:tg.y}; }    // 痛苦攒满：这一链大放血
        }
      } else if(!f.player) k.ct=0.15;
    }
  },
  draw(f, ctx, s){
    const k=f.sk, a=k.pain/100;
    ctx.beginPath(); ctx.arc(f.x,f.y,f.r+5,-1.571,-1.571+6.283*a); ctx.strokeStyle=a>=1?'rgba(255,70,70,.95)':'rgba(200,205,215,.8)'; ctx.lineWidth=3; ctx.stroke();   // 痛苦条：绕身一圈
    if(k.whip>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+9,0,6.283); ctx.strokeStyle='rgba(200,205,215,'+(k.whip/0.3*0.8)+')'; ctx.lineWidth=2; ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]); }
  },
  drawOver(f, ctx, s){
    const k=f.sk;
    if(k.chain && k.chain.who.alive()){ const e=k.chain.who; FX.chain(ctx, f.x, f.y, e.x, e.y, '215,220,230', 1, 5*Math.sin(battleT*30)); }
    if(k.bleed>0 && k.bleedAt){ const t=1-k.bleed/0.6; ctx.beginPath(); ctx.arc(k.bleedAt.x,k.bleedAt.y,14+46*t,0,6.283); ctx.strokeStyle='rgba(235,50,60,'+(1-t)+')'; ctx.lineWidth=5; ctx.stroke(); }
  }
});
registerHero({ id:'yichen', pack:3, color:'#c9d98a', emblem:'tophat', name:'易辰', src:'终末的绅士',
  size:'中', hp:'中', speed:'中', contact:'中',
  skill:{type:'painChain', dmg:'中', range:'小', cd:1.05, gain:1.5, power:0.7, whipAfter:2.5, whipCost:0.04, whipGain:16, chainCD:4.2, chainDmg:'中', len:210, hold:0.9, bleed:0.2},
  desc:'痛苦之链：他掉的血会攒成“痛苦”（身上那一圈），痛苦越多，手斧和铁链越重，最多重七成。每4.2秒甩出针状铁链抽中最近的敌人，把对方拴在原地0.9秒。痛苦攒满时这一链变成大放血：额外打掉对方两成最大血量，痛苦清零。一阵子没挨打，他会抽自己一鞭，拿血换痛苦。',
  i18n:{name:'Yi Chen', src:'The Gentleman of the End',
    desc:'Chains of pain: the HP he loses builds up Pain (the ring around him), and Pain makes his axe and chain hit harder, up to 70%. Every 4.2s a needle chain lashes the nearest enemy and pins it in place for 0.9s. At full Pain that lash becomes a bloodletting: 20% of the target\'s max HP on top, and Pain resets. If nobody hits him for a while, he whips himself, trading HP for Pain.'} });
