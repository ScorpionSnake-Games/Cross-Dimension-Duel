// characters/yichen.js  易辰《终末的绅士》不死杀人魔：普攻叠「死质」，满层斩首处决，倒下还能从死亡里回来
registerSkill('deathMark', {
  ai:'chase', beamColor:'210,220,230',
  init:(s)=>s.cd,
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  rewind:['marks'],                 // 春秋蝉回溯时，死质层数也一起倒流
  state:()=>({marks:new Map()}),
  badges:(s,L,T)=>[L('死质'+s.need+'层·斩首','Death Mark x'+s.need+' = behead')],
  tickAlways(f, dt, s){
    const marks=f.sk.marks; if(!marks) return;
    for(const [e,m] of marks){
      if(!e.alive()){ marks.delete(e); continue; }
      const t=m.t-dt;
      if(t<=0) marks.delete(e); else marks.set(e,{n:m.n,t});
    }
  },
  tick(f, dt, s){
    const tg=basicAttack(f, dt, s);
    if(!tg || !tg.alive()) return;
    const marks=f.sk.marks;
    const n=(marks.has(tg)? marks.get(tg).n : 0)+1;
    if(n < s.need){ marks.set(tg,{n,t:s.hold}); return; }
    marks.delete(tg);
    if(tg.hp <= tg.maxHp*s.threshold){        // 死质叠满且已残血：斩首，连护盾一起斩掉
      tg.shield=0; hurt(tg, 99999);
    } else {                                  // 还没到斩杀线，也要吃一记处决重击
      hurt(tg, tier('dmg',s.dmg)*f.dmgMult*s.bonus);
    }
  },
  drawOver(f, ctx, s){
    for(const [e,m] of f.sk.marks){
      if(!e.alive()) continue;
      for(let i=0;i<s.need;i++){
        ctx.beginPath(); ctx.arc(e.x+(i-(s.need-1)/2)*8, e.y-e.r-22, 2.6, 0, 6.283);
        ctx.fillStyle=i<m.n?'rgba(40,40,45,.95)':'rgba(40,40,45,.22)';
        ctx.fill();
      }
    }
  }
});
registerHero({ id:'yichen', pack:3, color:'#c9d98a', emblem:'tophat', name:'易辰（不死杀人魔）', short:'易辰', src:'终末的绅士',
  size:'中', hp:'中', speed:'中', contact:'中', revive:{hpFrac:0.4, times:1},
  skill:{type:'deathMark', dmg:'中', range:'中', cd:1.15, need:4, hold:5, threshold:0.3, bonus:1.5},
  desc:'不死杀人魔：每次命中往敌人身上叠一层死质，4层时斩首处决：目标残血（30%以下）直接抹掉（无视护盾）；没到斩杀线也吃一记重击，然后死质清零。5秒不续上就散。被击杀后还会从死亡里回来一次（40%血）。',
  i18n:{name:'Yi Chen (Undying Killer)', short:'Yi Chen', src:'The Gentleman of the End',
    desc:'The Undying Killer: each hit stacks Death Mark; at 4 stacks he beheads the target. Below 30% HP it is executed outright (shields ignored); otherwise it takes a heavy blow and the marks clear. Marks fade after 5s without another hit. He also comes back from death once at 40% HP.'} });
