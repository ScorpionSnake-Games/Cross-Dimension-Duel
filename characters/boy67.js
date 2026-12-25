// characters/boy67.js  67男孩：469血（7个67），每次受伤固定67；计数器每1秒+1，6免伤，7闪单体并射出一道贯穿全场的光束。
registerSkill('sixtySeven', {
  ai:'chase', beamColor:'255,220,90',
  state:(s)=>({count:0, ct:s.every, ray:null}),
  badges:(s,L,T)=>[L('受伤固定67','Takes exactly 67/hit'), L('每1秒计数+1','Count +1 every 1s'), L('6免伤·7闪单体+光束','6: immune · 7: dodge + beam')],
  tickAlways(f, dt, s){
    if(!f.alive()) return;
    const k=f.sk;
    if(k.ray){ k.ray.t-=dt; if(k.ray.t<=0) k.ray=null; }
    k.ct -= dt;
    while(k.ct<=0){
      k.ct += s.every;
      k.count=(k.count+1)%(s.maxCount+1);        // 0→1→…→7→0，每1秒加一
      if(k.count===7) this.fire(f, s);           // 到7的瞬间射出一道无限长光束
    }
    if(k.count===7) f.dodgeT=Math.max(f.dodgeT, 0.05);   // 计数7：闪避单体（非持续、非AoE）伤害
  },
  fire(f, s){
    const tg=f.nearestEnemy(); if(!tg) return;
    const a=Math.atan2(tg.y-f.y,tg.x-f.x), dx=Math.cos(a), dy=Math.sin(a);
    const reach=Math.max(W,H)*4;
    f.sk.ray={a, t:0.35, len:reach};
    for(const e of f.enemies()){
      const px=e.x-f.x, py=e.y-f.y;
      if(px*dx+py*dy >= -e.r && Math.abs(px*dy-py*dx) <= e.r+s.beamW) hurt(e, s.nuke);   // 和罗峰一样：99999
    }
  },
  drawOver(f, ctx, s){
    const k=f.sk;
    if(k.ray){
      const a=Math.max(0, k.ray.t/0.35), a0=k.ray.a, nx=-Math.sin(a0), ny=Math.cos(a0), L=Math.min(k.ray.len, Math.hypot(W,H)*2), ex=f.x+Math.cos(a0)*L, ey=f.y+Math.sin(a0)*L;
      ctx.save(); ctx.globalAlpha=a;
      for(const sd of [-1,1]){                         // 两条分节金轨，不是普通直线光束
        ctx.beginPath();
        for(let d=0; d<L; d+=22){ const off=sd*6+Math.sin(d*0.11-battleT*18)*2.5, x=f.x+Math.cos(a0)*d+nx*off, y=f.y+Math.sin(a0)*d+ny*off; if(d) ctx.lineTo(x,y); else ctx.moveTo(x,y); }
        ctx.strokeStyle='rgba(255,205,60,.82)'; ctx.lineWidth=2; ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(f.x,f.y); ctx.lineTo(ex,ey); ctx.strokeStyle='rgba(255,248,210,.88)'; ctx.lineWidth=1.4; ctx.stroke();
      for(let i=0;i<7;i++){ const d=42+i*92; if(d>L) break; const x=f.x+Math.cos(a0)*d, y=f.y+Math.sin(a0)*d;
        ctx.save(); ctx.translate(x,y); ctx.rotate(a0); ctx.fillStyle='rgba(255,205,55,.95)'; ctx.strokeStyle='rgba(255,255,255,.95)'; ctx.lineWidth=1.1;
        ctx.beginPath(); ctx.moveTo(0,-6); ctx.lineTo(8,0); ctx.lineTo(0,6); ctx.lineTo(-8,0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      ctx.font='bold 13px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      for(let i=0;i<5;i++){ const d=118+i*165; if(d>L) break; ctx.fillStyle='rgba(255,235,160,.95)'; ctx.fillText('67',f.x+Math.cos(a0)*d,f.y+Math.sin(a0)*d); }
      ctx.restore();
    }
    if(f.c.dmgImmune && f.c.dmgImmune(f)){            // 计数6：完全免伤，画个护罩
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r+8,0,6.283); ctx.strokeStyle='rgba(170,225,255,.95)'; ctx.lineWidth=3; ctx.stroke();
    }
    ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold 12px sans-serif';
    const col=k.count===6?'#9fe8ff':(k.count===7?'#ffe066':'#fff');
    ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.72)';
    ctx.strokeText(k.count+'/7', f.x, f.y-f.r-23); ctx.fillStyle=col; ctx.fillText(k.count+'/7', f.x, f.y-f.r-23);
    ctx.restore();
  }
});
registerHero({ id:'boy67', pack:3, color:'#f4c430', emblem:'sixtyseven', name:'67男孩', src:'原创·哈利',
  size:'中', hpRaw:469, speed:'中', contact:'低', dmgFixed:67,
  dmgImmune:(f)=>f.sk.count===6,
  skill:{type:'sixtySeven', every:1, maxCount:7, beamW:9, nuke:99999},
  desc:'67男孩：469血（7个67）。每次受伤固定掉67血（不按原伤害大小结算）。计数器每1秒+1，0→1→…→7→0循环：计数6时完全免伤；计数7时闪避所有单体直接伤害（不闪持续伤害和范围伤害），并立刻朝最近的敌人射出一道贯穿全场的光束，造成和罗峰一样的99999伤害。',
  i18n:{name:'67 Boy', src:'Original by Harry',
    desc:'67 Boy: 469 HP (7x67); every hit deals exactly 67 to him. A counter ticks up every 1s and loops 0→1→…→7→0. At 6 he takes no damage at all. At 7 he dodges single-target direct hits (not damage over time or AoE) and fires an infinite-length beam at the nearest enemy for 99999 damage, the same as Luo Feng.'} });
