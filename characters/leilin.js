// characters/leilin.js  雷林·法雷尔《巫界术士》芯片分析：把对手扫描透了再打
registerSkill('chipScan', {
  rewind:['scan'],            // 被春秋蝉回溯时，这些状态一起倒流
  ai:'kite', beamColor:'120,255,190',
  init:(s)=>s.cd*0.4,
  state:()=>({scan:new Map()}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('扫描'+s.scanT+'秒','Scan '+s.scanT+'s'), L('分析后增伤','Bonus once analysed')],
  tick(f, dt, s){
    const k=f.sk, tg=f.nearestEnemy();
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(tg && !tg.isSummon){                                        // 芯片只分析当前盯着的这个人；召唤物不值得分析
      const p=(k.scan.get(tg)||0);
      if(p<s.scanT){ const np=p+dt; k.scan.set(tg,np);
        if(np>=s.scanT) tg.sap=Math.max(tg.sap||0, s.sap); }       // 分析完成：它的出手被看穿，输出打折
    }
    k.t-=dt;
    if(k.t<=0){
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        const done=(k.scan.get(tg)||0)>=s.scanT;
        hitSingle(tg, tier('dmg',s.dmg)*(done? s.bonus : 1)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.2}; k.t=s.cd;
      } else if(!f.player){ k.t=0.15; }
    }
  },
  drawOver(f, ctx, s){
    for(const [e,p] of f.sk.scan){ if(!e.alive()) continue;
      if(p<s.scanT){ ctx.beginPath(); ctx.arc(e.x,e.y,e.r+9,-1.571,-1.571+6.283*p/s.scanT); ctx.strokeStyle='rgba(120,255,190,.85)'; ctx.lineWidth=2; ctx.stroke(); }
      else { const q=e.r+9; ctx.strokeStyle='rgba(120,255,190,.9)'; ctx.lineWidth=2;                 // 分析完成：四角准星
        for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ ctx.beginPath(); ctx.moveTo(e.x+sx*q,e.y+sy*(q-7)); ctx.lineTo(e.x+sx*q,e.y+sy*q); ctx.lineTo(e.x+sx*(q-7),e.y+sy*q); ctx.stroke(); } }
    }
  }
});
registerHero({ id:'leilin', pack:2, color:'#6fe3b1', emblem:'chip', name:'雷林·法雷尔', short:'雷林', src:'巫界术士',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:155,
  skill:{type:'chipScan', dmg:'高', range:'大', cd:1.15, scanT:2.5, bonus:1.4, sap:0.15},
  desc:'芯片分析：芯片一直在扫描离他最近的敌人，绿色的圈转满2.5秒就分析完成。之后他打这个人伤害多四成，这个人的输出也被看穿，少15%。换一个对手要重新扫。单挑越打越占便宜，面对一群人或者召唤物就吃亏。',
  i18n:{name:'Leylin Farlier', short:'Leylin', src:'Warlock of the Magus World',
    desc:'Chip analysis: his chip keeps scanning the nearest enemy, and when the green ring fills after 2.5s the analysis is done. From then on he deals 40% more damage to that enemy, and its own output, now predictable, drops 15%. A new opponent has to be scanned again. Strong in a duel, at a disadvantage against a crowd or summons.'} });
