// characters/renxiaosu.js  任小粟《第一序列》精神宫殿：脑子里的宫殿不停发任务，做完一个就永久加一项属性
registerSkill('palace', {
  ai:'chase', beamColor:'230,200,140',
  init:(s)=>s.cd*0.5,
  state:()=>({task:null, prog:0, done:0, last:0, labelT:0, label:null}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('宫殿任务','Palace tasks'), L('完成加属性','Rewards stats')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(k.labelT>0) k.labelT-=dt;
    if(!k.task){ k.task = (k.done%2===0) ? 'hit' : 'safe'; k.prog=0; k.last=f.hp+(f.shield||0); }
    if(k.task==='safe'){                                        // 任务：连续一段时间不掉血
      const now=f.hp+(f.shield||0); if(now<k.last-0.01) k.prog=0; else k.prog+=dt; k.last=now;
      if(k.prog>=s.safeT) this.reward(f,s);
    }
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        const ok=hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.18}; k.t=s.cd;
        if(k.task==='hit'){ if(ok){ k.prog++; if(k.prog>=s.hits) this.reward(f,s); } else k.prog=0; }   // 任务：连续命中，打空就重数
      } else if(!f.player){ k.t=0.12; }
    }
  },
  reward(f, s){
    const k=f.sk, r=k.done%3; k.done++; k.task=null;
    if(r===0){ f.dmgMult*=1+s.dmgUp; k.label=['感谢币：力量','Thanks token: power']; }
    else if(r===1){ const add=f.maxHp*s.hpUp; f.maxHp+=add; f.hp+=add; k.label=['感谢币：体质','Thanks token: vitality']; }
    else { f.speed*=1+s.spdUp; k.label=['感谢币：敏捷','Thanks token: agility']; }
    k.labelT=1.3;
  },
  draw(f, ctx, s){
    const k=f.sk; ctx.font='bold 11px sans-serif'; ctx.textAlign='center';
    if(k.labelT>0){ ctx.fillStyle=`rgba(255,225,150,${Math.min(1,k.labelT/0.4)})`; ctx.fillText(L(k.label[0],k.label[1]), f.x, f.y-f.r-18); }
    else if(k.task){ ctx.fillStyle='rgba(230,200,140,.9)';
      ctx.fillText(k.task==='hit' ? L('任务：连中 ','Task: hits ')+k.prog+'/'+s.hits : L('任务：不掉血 ','Task: unhurt ')+k.prog.toFixed(1)+'/'+s.safeT+'s', f.x, f.y-f.r-18); }
  }
});
registerHero({ id:'renxiaosu', pack:2, color:'#d9b36c', emblem:'palace', name:'任小粟', src:'第一序列',
  size:'中', hpRaw:185, speed:'中', contact:'中',
  skill:{type:'palace', dmg:'中', range:'中', cd:1.0, hits:3, safeT:2.5, dmgUp:0.18, hpUp:0.14, spdUp:0.07},
  desc:'精神宫殿：脑子里的宫殿轮流发两种任务，连续命中3次，或者连续2.5秒不掉血。每完成一个，永久加一项属性（力量、体质、敏捷轮着来）。头顶写着当前任务和进度。任务做得顺就越打越强，被压着打就一个也完不成。',
  i18n:{name:'Ren Xiaosu', src:'The First Order',
    desc:'Mind palace: the palace in his head alternates two tasks, land 3 hits in a row, or go 2.5s without losing HP. Each one completed permanently raises a stat (power, vitality, agility in turn). The current task and progress show over his head. When tasks flow he snowballs; kept under pressure he completes none.'} });
