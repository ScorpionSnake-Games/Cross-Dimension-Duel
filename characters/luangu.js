// characters/luangu.js  乱古大帝《遮天》屡败屡战：开局全场最弱，但每隔几秒攒一次复活，倒下、爬起来、变强，没有上限
registerSkill('defiant', {
  ai:'chase', beamColor:'255,180,90', init:(s)=>s.cd*0.5, state:()=>({lives:1, acc:0, rises:0, flash:0}),
  cd:(f,s)=>({t:Math.max(0,s.every-f.sk.acc), total:s.every}),
  badges:(s,L,T)=>[L('每'+s.every+'秒攒一次复活','+1 revive / '+s.every+'s'), L('越败越强','Stronger each fall')],
  canRevive(f, s){ return f.sk.lives>0; },
  // 倒下：先在地上躺一会儿（越往后躺得越短，有下限），这段时间谁也打不着他
  onRevive(f, s){ const k=f.sk; k.lives--; f.downT=Math.max(s.minDown, s.down*Math.pow(s.quick, k.rises)); k.downMax=f.downT; },
  // 站起来：满血，而且比上一条命更强。增强没有上限
  onRise(f, s){ const k=f.sk; k.rises++; f.maxHp*=1+s.hpRise; f.hp=f.maxHp; f.dmgMult*=1+s.rise; f.contact*=1+s.rise; f.dodgeT=Math.max(f.dodgeT,0.5); k.flash=0.6; },
  // 攒复活次数放在 tickAlways：躺在地上、被封印的时候也照样在攒
  tickAlways(f, dt, s){ const k=f.sk; if(!f.alive()) return; k.acc+=dt; if(k.acc>=s.every){ k.acc-=s.every; if(!f.player || k.lives<s.playerCap) k.lives++; } },    // 由人操控时最多存 playerCap 次：不然靠跑就能攒出用不完的命
  tick(f, dt, s){ if(f.sk.flash>0) f.sk.flash-=dt; basicAttack(f, dt, s); },
  draw(f, ctx, s){
    const k=f.sk, n=Math.min(k.lives, 8);
    for(let i=0;i<n;i++){ ctx.beginPath(); ctx.arc(f.x-(n-1)*4+i*8, f.y-f.r-19, 2.6, 0, 6.283); ctx.fillStyle='rgba(255,180,90,.98)'; ctx.fill(); }
    if(k.rises>0){ ctx.font='bold 10px sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(255,200,120,.95)'; ctx.fillText(L('第'+(k.rises+1)+'世','Life '+(k.rises+1)), f.x, f.y-f.r-26); }
    if(f.downT>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6,-1.571,-1.571+6.283*(1-f.downT/(k.downMax||1))); ctx.strokeStyle='rgba(255,190,100,.9)'; ctx.lineWidth=4; ctx.stroke();
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r,0,6.283); ctx.fillStyle='rgba(8,10,14,.6)'; ctx.fill(); }
    if(k.flash>0){ ctx.beginPath(); ctx.arc(f.x,f.y,f.r+6+(0.6-k.flash)*45,0,6.283); ctx.strokeStyle=`rgba(255,190,100,${k.flash/0.6})`; ctx.lineWidth=3; ctx.stroke(); }
  }
});
registerHero({ id:'luangu', pack:3, color:'#f0a35a', emblem:'phoenix', name:'乱古大帝', short:'乱古', src:'遮天',
  size:'中', hpRaw:60, speed:'快', contact:'低', revive:{hpFrac:0.01, times:9999},
  skill:{type:'defiant', dmg:'低', range:'小', cd:1.0, every:5, down:2.4, quick:0.75, minDown:0.6, rise:0.3, hpRise:0.25, playerCap:2},
  desc:'屡败屡战：开局是全场最弱的，血少、打人不疼，只是跑得快。但他每5秒攒一次复活（头顶的圆点），倒下后在地上躺一会儿就满血爬起来，伤害涨三成、血量涨两成半，没有上限。躺的时间一次比一次短，最短0.6秒，躺着的时候谁也打不着他。想赢他只能在他攒出下一次复活之前连着杀两回。由人操控时最多存两次复活。',
  i18n:{name:'Emperor Luangu', short:'Luangu', src:'Shrouding the Heavens',
    desc:'Beaten but unbowed: he starts as the weakest on the field, fragile and soft-hitting, only fast. But he banks one revive every 5s (the dots over his head); when he falls he lies down briefly, then rises at full HP with 30% more damage and 25% more HP, with no cap. Each time he is down for less, down to 0.6s, and nothing can hit him while he is down. The only way to beat him is to kill him twice before the next revive is banked. Under player control he can bank at most two revives.'} });
