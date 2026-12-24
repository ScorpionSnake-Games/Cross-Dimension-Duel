// characters/michaelmyers.js  真正的 Michael Myers：直线追着标记猎物，远距离瞬移到中距离；一刀很重，血量<=100后开始可被击杀的蓄力，蓄满才满血复活，越复活等得越久。
function myersClearStatus(f){
  f.slowT=0; f.slowMul=1; f.dotT=0; f.dot=0; f.stunT=0; f.entTag=false; f.dodgeT=0;
  f.markT=0; f.markMul=1; f.counterT=0; f.erode=0; f.silT=0; f.weak=0; f.sap=0; f.takeMul=1; f.blocks=0;
  f.cdSlowT=0; f.cdSlowMul=1; f.confT=0; f.xqPoison=0; f.antiHeal=0; f.antiHealT=0; f.flipT=0; f.flipFlash=0;
  f.kb=null; f.shield=0; f.auraBuff=0; f.luckFlash=0; f.blockFlash=0;
}
registerSkill('trueMichael', {
  ai:'chase', beamColor:'235,235,245',
  init:(s)=>s.cd,
  state:()=>({prey:null, reviveN:0, reviveT:0, tpFx:0}),
  cd:(f,s)=>({t:f.sk.t,total:s.cd}),
  badges:(s,L,T)=>[L('锁定猎物','Marks a prey'), L('对标记伤害×3','x3 damage to marked'), L('越复活越久','Resurrects slower each time')],
  tick(f,dt,s){
    const k=f.sk;
    if(!k.prey || !k.prey.alive() || (k.prey.realm||0)!==(f.realm||0)) k.prey=f.nearestEnemy();
    const e=k.prey; if(!e) return;
    const d=Math.hypot(e.x-f.x,e.y-f.y);
    if(d>s.tpWhen) this.blink(f,e,s);                  // 太远才瞬移到中距离
    k.t-=dt;
    if(k.t<=0 && okCast(f) && Math.hypot(e.x-f.x,e.y-f.y)<tier('range',s.range)+e.r){
      if(f.player) f.castQueued=false;
      const base=tier('dmg',s.dmg)*f.dmgMult*(1+s.markBonus);   // 标记目标：额外 +200%（共 3 倍）
      hitSingle(e, base, f);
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
        if(f.hp>0){ f.hp=f.maxHp; k.reviveN++; myersClearStatus(f); }   // 活着蓄满才满血复活并清空状态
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
      const x=e.x+Math.cos(a)*s.tpRange, y=e.y+Math.sin(a)*s.tpRange;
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
registerHero({ id:'michaelmyers', pack:3, color:'#d9e2ec', emblem:'mask', name:'迈克尔·迈尔斯', short:'迈克尔', src:'月光光心慌慌',
  size:'中', hp:'中', speed:'中', contact:'低', straightSeek:true,
  skill:{type:'trueMichael', dmg:'高', range:'小', cd:3.6, markBonus:2, tpWhen:260, tpRange:85, reviveAt:100, wait0:0.1, waitStep:0.2},
  desc:'真正的 Michael Myers：普通血量，近战。开局标记最近的敌人并一直直线追它（不绕圈）；离标记目标太远（超过260）就瞬移到离它85的位置，85比近战范围大、只用于拉近。对标记目标额外造成200%伤害（共3倍）。一刀很重，但攻击间隔3.6秒。血量降到100及以下会开始蓄力（蓄力期间不无敌、照常受伤，可以被击杀），蓄满后满血复活并清空状态：蓄力依次为0.1、0.3、0.5、0.7…秒，每次更久。',
  i18n:{name:'Michael Myers', short:'Michael', src:'Halloween',
    desc:'The real Michael Myers: normal HP, melee. Marks the nearest enemy at the start and chases it in a straight line (no circling); when the marked prey is far away (over 260) he teleports to 85 away — farther than his melee reach, only to close the gap. He deals an extra 200% damage to the marked prey (x3 total). His knife hit is very heavy but has a 3.6s cooldown. At 100 HP or less he starts channeling: he is not invulnerable, still takes damage and can be killed during it. If he survives the charge he returns at full HP with all statuses cleared; the charge is 0.1s, then 0.3s, 0.5s, 0.7s... longer each time.'} });
