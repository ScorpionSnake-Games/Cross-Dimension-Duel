// characters/michaelmyers.js  真正的 Michael Myers：直线追印记最多的猎物；超过 x 就瞬移到 x；复活蓄力期间不无敌；每次复活后第一次命中叠 1 层印记，每层 +100% 伤害。
function myersClearStatus(f){
  f.slowT=0; f.slowMul=1; f.dotT=0; f.dot=0; f.stunT=0; f.entTag=false; f.dodgeT=0;
  f.markT=0; f.markMul=1; f.counterT=0; f.erode=0; f.silT=0; f.weak=0; f.sap=0; f.takeMul=1; f.blocks=0;
  f.cdSlowT=0; f.cdSlowMul=1; f.confT=0; f.xqPoison=0; f.antiHeal=0; f.antiHealT=0; f.flipT=0; f.flipFlash=0;
  f.kb=null; f.shield=0; f.auraBuff=0; f.luckFlash=0; f.blockFlash=0;
}
registerSkill('trueMichael', {
  ai:'chase', beamColor:'235,235,245',
  init:(s)=>s.cd,
  state:()=>({prey:null, marks:new Map(), reviveN:0, reviveT:0, markCredit:1, tpFx:0}),
  cd:(f,s)=>({t:f.sk.t,total:s.cd}),
  badges:(s,L,T)=>[L('2层起每层+100%伤害','+100% per Mark from the 2nd'), L('每条命首次命中+1印记','First hit each life: +1 Mark'), L('追印记最多的','Hunts the most-marked')],
  tick(f,dt,s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    // 索敌：印记最多优先；一样多就选最近的
    let e=null, bestM=-1, bestD=Infinity;
    for(const u of f.enemies()){
      const m=k.marks.get(u)||0, dd=(u.x-f.x)**2+(u.y-f.y)**2;
      if(m>bestM || (m===bestM && dd<bestD)){ bestM=m; bestD=dd; e=u; }
    }
    k.prey=e; if(!e) return;
    const d=Math.hypot(e.x-f.x,e.y-f.y);
    if(d>s.tpDist) this.blink(f,e,s);                  // 距离超过 x，就瞬移到距离 x
    k.t-=dt;
    if(k.t<=0 && okCast(f) && Math.hypot(e.x-f.x,e.y-f.y)<tier('range',s.range)+e.r){
      if(f.player) f.castQueued=false;
      const stacks=k.marks.get(e)||0;
      const base=tier('dmg',s.dmg)*f.dmgMult*(1+(stacks>0?stacks-1:0)*s.markDmg);   // 1层不增伤，2层起每层+100%
      const hit=hitSingle(e, base, f);
      if(hit && k.markCredit>0){ k.marks.set(e, stacks+k.markCredit); k.markCredit=0; }   // 每条命的第一次命中，印记 +1 层
      f.sk.beam={x:e.x,y:e.y,t:0.22};
      k.t=s.cd;
    } else if(k.t<=0 && !f.player){ k.t=0.12; }
  },
  tickAlways(f,dt,s){
    const k=f.sk; if(k.tpFx>0) k.tpFx-=dt;
    if(k.reviveT>0){
      k.reviveT-=dt;                                      // 蓄力期间照常被打、可被击杀
      if(k.reviveT<=0){
        k.reviveT=0;
        if(f.hp>0){ f.hp=f.maxHp; k.reviveN++; k.markCredit=1; myersClearStatus(f); }   // 活着蓄满才满血复活并清空状态；每条命都有一次叠印
      }
    }
  },
  afterHurt(f,s){                                         // 任何来源的伤害把血打到<=100，开始这次蓄力
    const k=f.sk;
    if(f.hp>0 && f.hp<=s.reviveAt && k.reviveT<=0) k.reviveT=s.wait0+s.waitStep*k.reviveN;
  },
  blink(f,e,s){
    const base=Math.atan2(f.y-e.y,f.x-e.x);
    for(let i=0;i<16;i++){
      const a=base+(i%2?1:-1)*Math.ceil(i/2)*0.4;
      const x=e.x+Math.cos(a)*s.tpDist, y=e.y+Math.sin(a)*s.tpDist;
      if(outOfArena(x,y) || obstacleAt(x,y,f.r)) continue;
      const t={x,y,r:f.r,vx:0,vy:0, speed:1, curSpeed:()=>1}; if(confine(t)) continue;
      f.x=x; f.y=y; f.vx=Math.cos(a+Math.PI)*f.curSpeed(); f.vy=Math.sin(a+Math.PI)*f.curSpeed();
      f.sk.tpFx=0.25; return true;
    }
    return false;
  },
  drawOver(f,ctx,s){
    const e=f.sk.prey;
    if(e && e.alive()){
      ctx.save(); ctx.strokeStyle='rgba(255,85,75,.95)'; ctx.lineWidth=2.5; ctx.setLineDash([5,3]);
      ctx.beginPath(); ctx.arc(e.x,e.y,e.r+7,0,6.283); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(e.x-7,e.y-e.r-22); ctx.lineTo(e.x+7,e.y-e.r-12); ctx.moveTo(e.x+7,e.y-e.r-22); ctx.lineTo(e.x-7,e.y-e.r-12); ctx.stroke();
      ctx.restore();
    }
    if(f.sk.tpFx>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+5+(0.25-f.sk.tpFx)*30,0,6.283); ctx.strokeStyle='rgba(230,230,255,'+(f.sk.tpFx/0.25)+')'; ctx.lineWidth=2.5; ctx.stroke(); }
    if(f.sk.reviveT>0){
      const total=s.wait0+s.waitStep*f.sk.reviveN, prog=1-f.sk.reviveT/total;
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6,-1.571,-1.571+6.283*Math.max(0,Math.min(1,prog))); ctx.strokeStyle='rgba(255,100,85,.95)'; ctx.lineWidth=3; ctx.stroke();
    }
  }
});
function michaelMarkLabels(ctx){
  for(const f of fighters){
    if(!f.alive() || f.c.skill.type!=='trueMichael' || !f.sk.marks) continue;
    const q=f.sk.prey; const qn=q && q.alive() ? (f.sk.marks.get(q)||0) : 0;
    if(q && q.alive()){
      const txt=L('猎物 '+(cShort(q.c))+' · 印记 '+qn+' 层','Prey '+(cShort(q.c))+' · Marks '+qn);
      ctx.save(); ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.font='bold 11px sans-serif';
      const w=ctx.measureText(txt).width+10, x=Math.max(4,Math.min(W-w-4,f.x-w/2)), y=Math.max(4,Math.min(H-17,f.y-f.r-57));
      ctx.fillStyle='rgba(31,12,17,.86)'; ctx.fillRect(x,y,w,17); ctx.fillStyle='#ffc3b8'; ctx.fillText(txt,x+5,y+9); ctx.restore();
    }
    for(const u of f.enemies()){                           // 所有带印记的敌人（不只当前锁定目标）都显示层数
      const m=f.sk.marks.get(u)||0; if(m<=0) continue;
      const label=L('印记 '+m+' 层','Marks: '+m);
      ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold 13px sans-serif';
      const bw=ctx.measureText(label).width+12, bx=Math.max(2,Math.min(W-bw-2,u.x-bw/2)), by=Math.max(2,Math.min(H-21,u.y-u.r-45));
      ctx.fillStyle='rgba(46,14,20,.9)'; ctx.fillRect(bx,by,bw,19);
      ctx.strokeStyle='rgba(255,125,112,.95)'; ctx.lineWidth=1.2; ctx.strokeRect(bx,by,bw,19);
      ctx.fillStyle='#ffd6cc'; ctx.fillText(label,u.x,by+10);
      ctx.restore();
    }
  }
}
registerHero({ id:'michaelmyers', pack:3, color:'#d9e2ec', emblem:'mask', name:'迈克尔·迈尔斯', short:'迈克尔', src:'月光光心慌慌',
  size:'中', hp:'中', speed:'中', contact:'低', straightSeek:true,
  skill:{type:'trueMichael', dmg:'高', range:'小', cd:10, markDmg:1, tpDist:85, reviveAt:100, wait0:0.1, waitStep:0.2},
  desc:'真正的 Michael Myers：普通血量，近战。开局追最近的敌人并一直直线移动（不绕圈）。每条命第一次命中都会给那个人叠 1 层印记：开局第一击也算，每次成功复活后第一击也算（没打中或被闪避就留到下一次）。1层印记不加伤害，2层2倍、3层3倍……从第2层起每多一层 +100%。索敌优先印记最多的目标，一样多就选最近的（红圈是当前锁定目标，其他有印记的人头顶会一直显示「印记 N 层」）。与目标的距离超过 85 就瞬移到距离 85（85 大于近战范围）。血量降到100及以下会开始蓄力（蓄力期间不无敌、照常受伤，可以被击杀），蓄满后满血复活并清空状态：蓄力依次为0.1、0.3、0.5、0.7…秒，每次更久。一刀很重，但攻击间隔10秒。',
  i18n:{name:'Michael Myers', short:'Michael', src:'Halloween',
    desc:'The real Michael Myers: normal HP, melee. Starts on the nearest enemy and always moves straight at the target (no circling). The first successful hit in each life adds 1 Mark to that enemy: the opening hit and the first hit after every revive (a miss or dodge does not consume it). 1 Mark gives no bonus; 2 Marks = 2x, 3 Marks = 3x, and from the 2nd Mark onward each Mark adds +100%. He hunts the enemy with the most Marks, breaking ties by nearest (the red dashed ring marks his current target; every marked enemy keeps a “Marks: N” label above their head). Whenever the distance to his target exceeds 85, he teleports to exactly 85 away (85 is beyond his melee reach). At 100 HP or less he starts charging: not invulnerable, still takes damage and can be killed; if he survives, he revives at full HP with all statuses cleared. Charge times are 0.1s, 0.3s, 0.5s, 0.7s... longer each time. His knife hit is heavy, with a 10s attack cooldown.'} });
