// characters/songshuhang.js —— 宋书航《修真聊天群》群友助阵：随机喊一位群友出手
const DOUDOU={id:'doudou', name:'豆豆', src:'', size:'小', hpRaw:60, speed:'快', contact:'中',
  color:'#c9a27a', emblem:'paw', skill:{type:'none'}, desc:'', i18n:{name:'Doudou', src:'', desc:''}};
registerSkill('groupChat', {
  ai:'chase', beamColor:'255,160,90',
  init:(s)=>s.cd,
  state:(s)=>({call:s.callCD*0.5, ray:null, label:null, labelT:0}),
  cd:(f,s)=>({t:f.sk.call, total:s.callCD}),
  badges:(s,L,T)=>[L('群友助阵','Group assist'), L('随机一种','Random each time')],
  tick(f, dt, s){
    const k=f.sk;
    if(k.beam){ k.beam.t-=dt; if(k.beam.t<=0) k.beam=null; }
    if(k.ray){ k.ray.t-=dt; if(k.ray.t<=0) k.ray=null; }
    if(k.labelT>0) k.labelT-=dt;
    k.t-=dt; k.call-=dt;
    const tg=f.nearestEnemy(); if(!tg) return;
    if(k.call<=0 && okCast(f)){
      if(f.player) f.castQueued=false;
      const r=Math.random();
      if(r<0.4){                                                // 狂刀三浪：一刀直线，线上都吃
        const a=Math.atan2(tg.y-f.y,tg.x-f.x), ex=f.x+Math.cos(a)*s.len, ey=f.y+Math.sin(a)*s.len, dx=ex-f.x, dy=ey-f.y, L2=dx*dx+dy*dy;
        for(const e of f.enemies()){ let u=((e.x-f.x)*dx+(e.y-f.y)*dy)/L2; u=Math.max(0,Math.min(1,u));
          if(Math.hypot(e.x-(f.x+dx*u), e.y-(f.y+dy*u)) < e.r+16) hitSingle(e, tier('dmg',s.slash)*s.slashMul*f.dmgMult, f); }
        k.ray={x:ex,y:ey,t:0.25}; k.label=['狂刀三浪：看刀！','Mad Saber: take this!'];
      } else if(r<0.7){                                         // 药师：回血
        f.hp=Math.min(f.maxHp, f.hp+f.maxHp*s.heal); k.label=['药师：吃药','Medicine Master: take your pill'];
      } else {                                                  // 豆豆：召来咬人
        const u=new Fighter(DOUDOU, f.team, f.x+24, f.y+18); u.isSummon=true; u.summonLife=s.dogLife; u.owner=f; fighters.push(u);
        k.label=['豆豆：汪！','Doudou: woof!'];
      }
      k.labelT=1.2; k.call=s.callCD;
    }
    if(k.t<=0){
      if(Math.hypot(tg.x-f.x,tg.y-f.y) < tier('range',s.range)+tg.r){ hitSingle(tg, tier('dmg',s.dmg)*f.dmgMult, f); k.beam={x:tg.x,y:tg.y,t:0.2}; k.t=s.cd; }
      else k.t=0.15;
    }
  },
  draw(f, ctx, s){
    const k=f.sk;
    if(k.labelT>0 && k.label){ const a=Math.min(1,k.labelT/0.3), y=f.y-f.r-22, txt=L(k.label[0],k.label[1]);
      ctx.font='bold 12px sans-serif'; ctx.textAlign='center';
      const w=ctx.measureText(txt).width+12;                    // 一个聊天气泡
      ctx.fillStyle=`rgba(245,247,250,${a*.95})`; ctx.fillRect(f.x-w/2, y-13, w, 18);
      ctx.fillStyle=`rgba(20,25,34,${a})`; ctx.fillText(txt, f.x, y); }
  }
});
registerHero({ id:'songshuhang', pack:2, color:'#ffb07c', emblem:'chat', name:'宋书航', src:'修真聊天群',
  size:'中', hp:'中', speed:'中', contact:'中',
  skill:{type:'groupChat', dmg:'中', range:'中', cd:1.2, callCD:3.3, len:320, slash:'高', slashMul:1.5, heal:0.16, dogLife:5},
  desc:'群友助阵：自己用刀近战，每3.3秒在群里喊一声，随机来一位群友帮忙。狂刀三浪劈一刀直线，药师给他回血，或者豆豆冲出来咬人5秒。来的是谁全看运气。',
  i18n:{name:'Song Shuhang', src:'Cultivation Chat Group',
    desc:'Group assist: he fights with a saber up close, and every 3.3s he pings the chat group and a random member helps out. Mad Saber cuts a straight line, Medicine Master heals him, or Doudou runs out and bites for 5s. Who shows up is pure luck.'} });
