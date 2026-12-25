// characters/lusheng.js  路胜《极道天魔》深蓝加点：开局属性很低，每 0.1 秒随机给一项属性加一点，没有上限
registerSkill('deepBlue', {
  ai:'chase', beamColor:'90,150,255',
  init:(s)=>0.6,
  state:()=>({acc:0, pts:0, dmg:0, range:0, atkCD:0, n:{hp:0,aspd:0,move:0,dmg:0,crit:0,range:0}}),
  cd:(f,s)=>({t:f.sk.t, total:f.sk.atkCD||s.atkCD}),
  badges:(s,L,T)=>[L('每0.1秒加点','+1 point / 0.1s'), L('无上限','No cap')],
  tick(f, dt, s){
    const k=f.sk;
    if(!k.atkCD){ k.atkCD=s.atkCD; k.dmg=s.dmg0; k.range=s.range0; f.critChance=s.crit0; }
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    k.acc+=dt;
    while(k.acc>=s.every){ k.acc-=s.every; k.pts++;
      const r=Math.floor(Math.random()*6);
      if(r===0){ k.n.hp++; f.maxHp+=s.hpUp; f.hp+=s.hpUp; }
      else if(r===1){ k.n.aspd++; k.atkCD=s.atkCD/(1+k.n.aspd*s.aspdUp); }
      else if(r===2){ k.n.move++; f.speed+=s.moveUp; }
      else if(r===3){ k.n.dmg++; k.dmg+=s.dmgUp; }
      else if(r===4){ k.n.crit++; f.critChance+=s.critUp; }
      else { k.n.range++; k.range+=s.rangeUp; }
    }
    k.t-=dt;
    if(k.t<=0){
      const tg=f.nearestEnemy();
      if(tg && Math.hypot(tg.x-f.x,tg.y-f.y) < k.range+tg.r && okCast(f)){
        if(f.player) f.castQueued=false;
        hitSingle(tg, k.dmg*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.16}; k.t=k.atkCD;
      } else if(!f.player){ k.t=0.1; }
    }
  },
  draw(f, ctx, s){
    const k=f.sk; if(!k.pts) return;
    ctx.font='bold 11px sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(120,175,255,.95)';
    ctx.fillText(L('深蓝 +','Deep Blue +')+k.pts, f.x, f.y-f.r-18);
    ctx.beginPath(); ctx.arc(f.x,f.y,k.range,0,6.283); ctx.strokeStyle='rgba(90,150,255,.16)'; ctx.lineWidth=1; ctx.stroke();
  }
});
registerHero({ id:'lusheng', pack:2, color:'#5b8def', emblem:'plus', name:'路胜', src:'极道天魔',
  size:'中', hpRaw:150, speed:'慢', contact:'低',
  skill:{type:'deepBlue', every:0.1, atkCD:1.4, dmg0:9, range0:55, crit0:0.05, hpUp:7, aspdUp:0.04, moveUp:3, dmgUp:1.1, critUp:0.03, rangeUp:2.6},
  desc:'深蓝加点：开局血少、手短、打得慢。但每0.1秒随机给一项属性加一点（血量、攻速、移速、伤害、暴击、攻击范围），没有上限。暴击率过了100%，多出来的部分可以再暴击一次。前十秒是全场最弱的人，拖得越久越没人打得过。',
  i18n:{name:'Lu Sheng', src:'Way of the Devil',
    desc:'Deep Blue points: he starts with low HP, short reach and slow attacks. Every 0.1s one random stat gains a point (HP, attack speed, move speed, damage, crit, reach), with no cap. Crit chance above 100% lets the excess crit a second time. Weakest on the field for the first ten seconds; the longer it drags on, the less anyone can handle him.'} });
