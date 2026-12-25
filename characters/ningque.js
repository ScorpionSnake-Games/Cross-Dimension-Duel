// characters/ningque.js —— 宁缺《将夜》元十三箭：全场只有13支箭，飞得越远伤害越高
registerSkill('thirteenArrows', {
  ai:'kite',
  init:(s)=>s.cd,
  state:(s)=>({arrows:[], left:s.count}),
  cd:(f,s)=> f.sk.left>0 ? {t:f.sk.t, total:s.cd} : null,
  badges:(s,L,T)=>[L('只有'+s.count+'支箭','Only '+s.count+' arrows'), L('越远越痛','Farther = harder')],
  tick(f, dt, s){
    // 飞行中的箭：直线、不追踪、被障碍挡住；伤害随已飞行距离增加
    for(const a of f.sk.arrows){
      const step=s.speed*dt; a.x+=a.vx*dt; a.y+=a.vy*dt; a.d+=step;
      if(outOfArena(a.x,a.y) || obstacleAt(a.x,a.y,3)){ a.dead=true; continue; }
      for(const e of f.enemies()){
        if(Math.hypot(e.x-a.x,e.y-a.y) < e.r+5){
          const mul=Math.min(s.maxMul, s.minMul + a.d/s.ramp);
          hitSingle(e, tier('dmg',s.dmg)*mul*f.dmgMult, f);
          a.dead=true; break;
        }
      }
    }
    f.sk.arrows=f.sk.arrows.filter(a=>!a.dead);
    if(f.sk.left<=0) return;
    f.sk.t-=dt;
    if(f.sk.t<=0){
      const tg=f.nearestEnemy();
      if(tg && okCast(f)){
        if(f.player) f.castQueued=false;
        // 提前量：按目标当前速度估算箭到达时它的位置
        const tt=Math.hypot(tg.x-f.x,tg.y-f.y)/s.speed;
        const ang=Math.atan2(tg.y+tg.vy*tt-f.y, tg.x+tg.vx*tt-f.x);
        f.sk.arrows.push({x:f.x,y:f.y,vx:Math.cos(ang)*s.speed,vy:Math.sin(ang)*s.speed,d:0});
        f.sk.left--; f.sk.t=s.cd;
        if(f.sk.left<=0) f.aiOverride='chase';      // 箭射完：只能贴上去撞
      } else if(!f.player){ f.sk.t=0.15; }
    }
  },
  draw(f, ctx, s){
    for(const a of f.sk.arrows){
      const m=Math.hypot(a.vx,a.vy)||1, ux=a.vx/m, uy=a.vy/m, far=Math.min(1,a.d/300);
      FX.beam(ctx, a.x-ux*(26+40*far), a.y-uy*(26+40*far), a.x, a.y, '255,225,140', 0.25+0.6*far, 3+4*far);      // 飞得越远光越亮（伤害也越高）
      ctx.strokeStyle='rgba(150,110,65,1)'; ctx.lineWidth=2.6; ctx.beginPath(); ctx.moveTo(a.x-ux*22,a.y-uy*22); ctx.lineTo(a.x,a.y); ctx.stroke();
      ctx.fillStyle='rgba(245,248,255,1)'; ctx.beginPath(); ctx.moveTo(a.x+ux*8,a.y+uy*8); ctx.lineTo(a.x-uy*4,a.y+ux*4); ctx.lineTo(a.x+uy*4,a.y-ux*4); ctx.closePath(); ctx.fill();
    }
    // 剩余箭数
    ctx.font='bold 11px sans-serif'; ctx.textAlign='left';
    ctx.lineWidth=3; ctx.strokeStyle=pal().textOut; ctx.strokeText('×'+f.sk.left, f.x+f.r+4, f.y+4);
    ctx.fillStyle = f.sk.left>0 ? pal().text : 'rgba(255,90,106,.95)';
    ctx.fillText('×'+f.sk.left, f.x+f.r+4, f.y+4);
  }
});
registerHero({ id:'ningque', color:'#e9e4d0', emblem:'bow', name:'宁缺', src:'将夜',
  size:'中', hp:'中', speed:'中', contact:'低', kiteDist:240,
  skill:{type:'thirteenArrows', count:13, dmg:'高', cd:1.1, speed:760, minMul:0.6, ramp:220, maxMul:2.0},
  desc:'元十三箭：整场只有13支箭，直线飞行、不追踪、会被障碍挡住；箭飞得越远伤害越高（贴脸只有六成，远距离翻倍）。箭射完就只剩一身弱撞击。',
  i18n:{name:'Ning Que', src:'Nightfall (Jiang Ye)',
    desc:'Thirteen Primordial Arrows: only 13 arrows for the whole match. They fly straight, do not home and are blocked by obstacles; the farther an arrow flies the harder it hits (60% damage point-blank, double at long range). Once they are gone he has only a weak ram.'} });
