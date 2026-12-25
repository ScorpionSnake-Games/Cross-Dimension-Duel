// characters/lindong.js —— 林动《武动乾坤》吞噬：放一个黑洞，把敌人往里拉并持续掉血
registerSkill('devour', {
  ai:'kite',
  init:(s)=>s.cd*0.4,
  state:()=>({hole:null}),
  cd:(f,s)=>({t:f.sk.t, total:s.cd}),
  badges:(s,L,T)=>[L('黑洞牵引','Black-hole pull'), `${L('范围','Range')} ${T(s.range)}`],
  tick(f, dt, s){
    const R=tier('range',s.range);
    const h=f.sk.hole;
    if(h){
      h.t-=dt;
      for(const e of f.enemies()){
        const dx=h.x-e.x, dy=h.y-e.y, d=Math.hypot(dx,dy);
        if(d < R+e.r){
          const mv=Math.min(d, s.pull*dt);                    // 往中心拽（范围伤害，不可闪避）
          if(d>0.01){ e.x+=dx/d*mv; e.y+=dy/d*mv; }
          hurt(e, s.dps*f.dmgMult*dt);
        }
      }
      if(h.t<=0) f.sk.hole=null;
    }
    f.sk.t-=dt;
    if(f.sk.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < s.castRange && okCast(f)){
        if(f.player) f.castQueued=false;
        f.sk.hole={x:tg.x, y:tg.y, t:s.dur, max:s.dur};
        f.sk.t=s.cd;
      } else if(!f.player){ f.sk.t=0.15; }
    }
  },
  draw(f, ctx, s){
    const h=f.sk.hole; if(!h) return;
    const R=tier('range',s.range), p=h.t/h.max, spin=(h.max-h.t)*5;
    ctx.beginPath(); ctx.arc(h.x,h.y,R,0,6.283);
    ctx.fillStyle=`rgba(70,40,130,${0.16+0.1*p})`; ctx.fill();
    ctx.setLineDash([10,8]); ctx.lineDashOffset=-spin*12;
    ctx.strokeStyle='rgba(150,120,255,.75)'; ctx.lineWidth=2; ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset=0;
    for(let k=0;k<4;k++){ ctx.strokeStyle='rgba(165,140,255,.6)'; ctx.lineWidth=2.5; ctx.beginPath(); for(let i=0;i<=14;i++){ const g=spin+k*1.571+i*0.22, q=R*(0.95-i*0.05); ctx[i?'lineTo':'moveTo'](h.x+Math.cos(g)*q,h.y+Math.sin(g)*q); } ctx.stroke(); }     // 往里卷的旋臂
    ctx.beginPath(); ctx.arc(h.x,h.y,R*0.22,0,6.283);
    ctx.fillStyle='rgba(10,6,24,.9)'; ctx.fill();
    ctx.strokeStyle='rgba(190,160,255,.9)'; ctx.lineWidth=2; ctx.stroke();
  }
});
registerHero({ id:'lindong', color:'#7d8cff', emblem:'vortex', name:'林动', src:'武动乾坤',
  size:'中', hp:'中', speed:'中', contact:'中', kiteDist:150,
  skill:{type:'devour', range:'大', castRange:260, cd:3.8, dur:2.4, pull:170, dps:42},
  desc:'吞噬祖符：在最近敌人脚下开一个黑洞，持续2.4秒，范围内的敌人被往中心拽，并持续掉血。跑得慢的会被拖住，跑得快的能挣出去。',
  i18n:{name:'Lin Dong', src:'Wu Dong Qian Kun',
    desc:'Devouring Symbol: opens a black hole under the nearest enemy for 2.4s: enemies inside are dragged toward its centre and take damage over time. Slow heroes get held; fast ones can break out.'} });
