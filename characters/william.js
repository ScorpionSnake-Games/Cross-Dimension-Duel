// characters/william.js  威廉·贝伦斯《终末的绅士》威廉细胞 + 翻面：挨打会增殖，越打他越大；隔一阵把自己翻个面，这段时间挨的打变成回血
// 翻面用机制钩子做（受伤那一刻就改掉），所以持续伤害、范围伤害、斩杀线都一样被翻过来
registerMechanic('flipSide', {
  onHurt(f, amt, p){ if(!(f.flipT>0)) return false; f.hp=Math.min(f.maxHp, f.hp+amt*p.heal); f.flipFlash=0.25; return true; }
});
registerSkill('williamCells', {
  ai:'chase', beamColor:'255,150,170', init:(s)=>s.cd*0.5, state:()=>({last:0, grown:0, r0:0, ft:0}),
  cd:(f,s)=>({t:f.sk.ft, total:s.flipCD}),
  badges:(s,L,T)=>[L('挨打增殖','Grows when hit'), L('翻面'+s.flipDur+'秒','Flip '+s.flipDur+'s'), L('翻面时挨打回血','Hits heal him')],
  tick(f, dt, s){
    const k=f.sk; if(!k.r0){ k.r0=f.r; k.last=f.hp; k.ft=s.flipCD*0.6; }
    if(f.flipT>0) f.flipT-=dt; if(f.flipFlash>0) f.flipFlash-=dt;
    k.ft-=dt;
    if(k.ft<=0 && !(f.flipT>0) && okCast(f) && (!f.player || f.castQueued)){ if(f.player) f.castQueued=false; f.flipT=s.flipDur; k.ft=s.flipCD; }   // 翻面
    if(f.hp<k.last){ const lost=k.last-f.hp, cap=f.c.hpRaw*s.maxGrow;        // 掉的血有一部分长成新的细胞：血量上限涨，体型也涨
      const add=Math.min(lost*s.regrow, cap-k.grown); if(add>0){ k.grown+=add; f.maxHp+=add; f.hp+=add*s.fill; } }
    k.last=f.hp; f.r=k.r0*(1+0.55*k.grown/(f.c.hpRaw*s.maxGrow));
    basicAttack(f, dt, s, {dmg:tier('dmg',s.dmg)*(1+s.bulk*k.grown/(f.c.hpRaw*s.maxGrow))});
  },
  draw(f, ctx, s){
    if(!(f.flipT>0)) return;                                                    // 翻面中：身上一圈反色的环，挨打时闪一下
    ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6,0,6.283); ctx.strokeStyle=f.flipFlash>0?'rgba(140,255,190,.95)':'rgba(30,30,40,.9)'; ctx.lineWidth=5; ctx.stroke();
    ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6,0,6.283); ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.lineWidth=1.5; ctx.setLineDash([6,5]); ctx.stroke(); ctx.setLineDash([]);
  }
});
registerHero({ id:'william', pack:3, color:'#f29aa8', emblem:'cells', name:'威廉·贝伦斯', short:'威廉', src:'终末的绅士',
  size:'中', hpRaw:200, speed:'中', contact:'中', mechanic:'flipSide', mechParams:{heal:0.35},
  skill:{type:'williamCells', dmg:'中', range:'小', cd:1.05, regrow:0.7, fill:0.6, maxGrow:1.6, bulk:1.2, flipCD:8, flipDur:1.6},
  desc:'威廉细胞：每次掉血，掉的量有七成会长成新的细胞，血量上限跟着涨，身体也跟着变大，出手也更重。上限最多涨到原来的2.6倍。小刀慢慢割只会把他越养越大。每8秒他把自己翻个面，持续1.6秒：这段时间他挨的打全部变成回血（回三成半）。要打他得看准翻面结束的那一下。',
  i18n:{name:'William Behrens', short:'William', src:'The Gentleman of the End',
    desc:'William Cells: whenever he loses HP, 70% of that amount grows back as new cells, raising his max HP, his size and the weight of his blows. Max HP can reach 2.6 times the original. Chipping away only feeds him. Every 8s he flips himself inside out for 1.6s: every hit he takes in that window heals him instead (for 35% of its value). Hit him right after the flip ends.'} });
