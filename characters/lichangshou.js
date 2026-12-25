// characters/lichangshou.js —— 李长寿《我师兄实在太稳健了》纸道人：放替身吸引火力，本体躲远处
const PAPERMAN={id:'paperman', name:'纸道人', src:'', size:'小', hpRaw:45, speed:'快', contact:'低',
  color:'#f1ece0', emblem:'paperman', skill:{type:'none'}, desc:'', i18n:{name:'Paper Daoist', src:'', desc:''}};
registerSkill('paperman', {
  ai:'kite', beamColor:'150,220,140',
  init:(s)=>s.cd*0.2,
  state:()=>({mine:[], clouds:[], atk:0}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('纸人替身','Paper decoys'), L('被打掉散毒','Poison on death')],
  // 纸人碎掉放毒雾、毒雾伤人放在 tickAlways：他被封印或石化时已经放出去的东西照常生效。他一倒下毒雾就散
  tickAlways(f, dt, s){
    const k=f.sk;
    if(!f.alive()){ k.clouds=[]; return; }
    // 纸人被打掉（或到时间）就地散一团毒雾
    for(const u of k.mine){ if(!u.alive() && !u.burst){ u.burst=true; k.clouds.push({x:u.x,y:u.y,t:s.cloudT}); } }
    k.mine=k.mine.filter(u=>!u.burst);
    for(const c of k.clouds){ c.t-=dt;
      for(const e of f.enemies()) if(Math.hypot(e.x-c.x,e.y-c.y) < s.cloudR+e.r) hurt(e, s.poison*f.dmgMult*dt); }
    k.clouds=k.clouds.filter(c=>c.t>0);
  },
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    k.atk-=dt;
    if(k.atk<=0){                                               // 本体的普攻：远远丢一发，伤害很低
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < s.reach){ hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.2}; }
      k.atk=s.atkCD;
    }
    k.t-=dt;
    if(k.t<=0 && f.enemies().length>0 && okCast(f)){
      if(k.mine.length<s.max){
        if(f.player) f.castQueued=false;
        const tg=f.nearestEnemy(), a=Math.atan2(tg.y-f.y,tg.x-f.x);
        const u=new Fighter(PAPERMAN, f.team, Math.max(20,Math.min(W-20,f.x+Math.cos(a)*45)), Math.max(20,Math.min(H-20,f.y+Math.sin(a)*45)));
        u.isSummon=true; u.summonLife=s.life; u.owner=f; fighters.push(u); k.mine.push(u);
        k.t=s.cd;
      } else if(!f.player){ k.t=0.3; }
    }
  },
  // 全场回溯之后重新清点自己的纸人
  draw(f, ctx, s){
    for(const c of f.sk.clouds){ const a=Math.min(1,c.t/0.5);
      ctx.beginPath(); ctx.arc(c.x,c.y,s.cloudR,0,6.283);
      ctx.fillStyle=`rgba(120,200,110,${0.16*a})`; ctx.fill();
      ctx.setLineDash([4,6]); ctx.strokeStyle=`rgba(150,220,140,${0.6*a})`; ctx.lineWidth=2; ctx.stroke(); ctx.setLineDash([]); }
  }
});
registerHero({ id:'lichangshou', pack:2, color:'#b5e48c', emblem:'paperman', name:'李长寿', src:'我师兄实在太稳健了',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:230,
  skill:{type:'paperman', dmg:'低', reach:300, atkCD:1.5, cd:3.6, max:2, life:7, cloudR:62, cloudT:3.0, poison:12},
  desc:'纸道人：不断放出纸人替身冲上去吸引火力，自己躲在最远的地方丢暗器。纸人很脆，但被打掉时会就地散开一团毒雾，站在里面持续掉血。最多同时2个纸人。稳健。',
  i18n:{name:'Li Changshou', src:'My Senior Brother Is Too Steady',
    desc:'Paper Daoists: he keeps sending paper decoys forward to soak up attacks while he hangs back at maximum range throwing darts. Decoys are flimsy, but each one bursts into a poison cloud where it falls, hurting anyone who stands in it. Up to 2 decoys at once. Steady.'} });
