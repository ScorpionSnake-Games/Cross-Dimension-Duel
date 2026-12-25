// characters/verity.js  Verity：低血，每5秒给最近的敌人送永久礼物，自己攒一次复活；3份礼物后不再送，变成恐怖形态。
function verityGrin(ctx, cx, cy, r, horror){
  const w=r*(horror?0.84:0.70), y=cy+r*0.06, h=r*(horror?0.52:0.39);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx-w, y);
  ctx.quadraticCurveTo(cx, y-h*0.35, cx+w, y);
  ctx.quadraticCurveTo(cx, y+h*1.75, cx-w, y);
  ctx.closePath();
  ctx.fillStyle='#0d0c09'; ctx.fill();
  ctx.strokeStyle='#0d0c09'; ctx.lineWidth=Math.max(1.5,r*.09); ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.fillStyle='#f5f1df';
  const n=horror?11:9;
  for(let i=0;i<n;i++){
    const x=cx-w+(i+0.5)*(2*w/n), hw=(w/n)*0.42;
    ctx.fillRect(x-hw, y-h*.3, hw*2, h*1.75);
  }
  ctx.fillStyle='#18160e'; ctx.fillRect(cx-w, y+h*.10, 2*w, Math.max(1.4,r*(horror?0.08:0.06)));
  ctx.restore();
  ctx.restore();
}
function verityFace(f, ctx, stage){
  const r=f.r, cx=f.x, cy=f.y;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx,cy,r-1,0,6.283); ctx.fillStyle=f.c.color; ctx.fill();
  ctx.fillStyle='#17140d'; ctx.strokeStyle='#17140d'; ctx.lineCap='round';
  if(stage<=1){
    for(const s of [-1,1]){ ctx.beginPath(); ctx.ellipse(cx+s*r*.27, cy-r*.12, r*.11, r*.17, 0, 0, 6.283); ctx.fill(); }
    if(stage===0){
      ctx.lineWidth=r*.14; ctx.beginPath(); ctx.moveTo(cx-r*.47,cy+r*.16); ctx.quadraticCurveTo(cx,cy+r*.62,cx+r*.47,cy+r*.16); ctx.stroke();
    } else {
      ctx.lineWidth=r*.12; ctx.beginPath(); ctx.moveTo(cx-r*.38,cy+r*.31); ctx.lineTo(cx+r*.38,cy+r*.31); ctx.stroke();
    }
  } else {
    if(stage===2){
      for(const s of [-1,1]){ ctx.beginPath(); ctx.ellipse(cx+s*r*.29, cy-r*.10, r*.12, r*.19, s*.16, 0, 6.283); ctx.fill(); }
    } else {
      for(const s of [-1,1]){ ctx.beginPath(); ctx.ellipse(cx+s*r*.27, cy-r*.12, r*.19, r*.25, s*.12, 0, 6.283); ctx.fill();
        ctx.beginPath(); ctx.arc(cx+s*r*.27, cy-r*.10, r*.045, 0, 6.283); ctx.fillStyle='#e8473f'; ctx.fill(); ctx.fillStyle='#17140d'; }
    }
    verityGrin(ctx, cx, cy, r, stage===3);
  }
  ctx.restore();
}
registerSkill('verityGift', {
  ai:'chase', beamColor:'245,210,70',
  init:(s)=>s.cd,
  state:(s)=>({gifts:0, ct:0, lives:0, horror:false, giftFx:0, giftTextT:0, lastGift:null, lastGiftType:null}),
  rewind:['gifts','ct','lives','horror'],          // 被春秋蝉回溯时，礼物进度和复活次数一起倒流
  badges:(s,L,T)=>[L('每5秒送礼','Gift every 5s'), L('每礼随机三选一：+20%伤害 / +25%生命 / +20%速度','Each gift: random +20% dmg / +25% HP / +20% speed'), L('3礼后变成恐怖形态','Horror form after 3 gifts')],
  canRevive(f,s){ return (f.sk.lives||0)>0; },
  onRevive(f,s){ if(f.sk.lives>0) f.sk.lives--; },
  gift(f,s){
    const e=f.nearestEnemy(); if(!e) return null;
    const type=Math.floor(Math.random()*3);          // 三选一：0=伤害，1=生命，2=速度
    f.sk.lastGiftType=type;
    if(type===0){                                    // 永久伤害 +20%
      e.giftDmg=(e.giftDmg||1)*(1+s.dmgGain);       // 成长型技能会再乘它
      e.dmgMult*=1+s.dmgGain; e.contact*=1+s.dmgGain;
    } else if(type===1){                             // 永久生命上限 +25%
      const add=e.maxHp*s.hpGain;
      e.maxHp += add; e.hp += add;
      e.giftHp=(e.giftHp||1)*(1+s.hpGain);          // 保护方寒/方源的“按基础血上限成长”
    } else {                                         // 永久速度 +20%（curSpeed 读它）
      e.giftSpeed=(e.giftSpeed||1)*(1+s.spdGain);
    }
    return e;
  },
  becomeHorror(f,s){
    const k=f.sk; k.horror=true;
    f.maxHp*=2; f.hp=f.maxHp;                      // 立刻变成双倍正常形态的血量，并回满
    f.speed*=3;                                     // +200%
    f.contact*=3; f.baseContact*=3;                 // 近战撞击也变得特别高
  },
  tickAlways(f, dt, s){
    if(!f.alive()) return;
    const k=f.sk;
    if(k.giftFx>0) k.giftFx-=dt;
    if(k.giftTextT>0) k.giftTextT-=dt;
    if(k.horror) return;
    k.ct-=dt;
    while(k.ct<=0){
      k.ct+=s.every;
      if(k.gifts<s.giftCount){
        const tg=this.gift(f,s);
        if(!tg){ k.ct=0.2; break; }                // 没有目标，下帧再试
        k.gifts++; k.lives++; k.lastGift=tg; k.giftFx=0.45; k.giftTextT=2.4;
      } else { this.becomeHorror(f,s); break; }   // 第4次不再送，变恐怖形态
    }
  },
  tick(f, dt, s){
    basicAttack(f, dt, s, {dmg: f.sk.horror ? s.horrorDmg : tier('dmg',s.dmg)});   // 近战
  },
  draw(f, ctx, s){
    const k=f.sk;
    if(!k.horror){
      const p=Math.max(0,Math.min(1,1-k.ct/s.every));
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r+5,-1.571,-1.571+6.283*p); ctx.strokeStyle='rgba(248,215,95,.75)'; ctx.lineWidth=2.5; ctx.stroke();
    }
    if(k.giftFx>0){
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r+8+(0.45-k.giftFx)*40,0,6.283); ctx.strokeStyle='rgba(255,236,160,'+(k.giftFx/0.45)+')'; ctx.lineWidth=2.5; ctx.stroke();
    }
  },
  drawOver(f, ctx, s){
    const k=f.sk, stage=k.horror?3:Math.max(0,Math.min(2,k.gifts-1));
    verityFace(f, ctx, stage);
    if(k.giftTextT>0 && k.lastGift && k.lastGift.alive()){
      const e=k.lastGift, a=Math.min(1,k.giftTextT/0.35);
      ctx.save(); ctx.globalAlpha=.55+a*.45; ctx.strokeStyle='rgba(255,225,130,.9)'; ctx.lineWidth=2; ctx.setLineDash([4,4]);
      ctx.beginPath(); ctx.moveTo(f.x,f.y); ctx.lineTo(e.x,e.y); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      // 把这份礼物具体加成了什么，直接写在收礼者头上
      const gt = k.lastGiftType===1 ? 1 : (k.lastGiftType===2 ? 2 : 0);
      const label = gt===0 ? L('礼物：伤害 +'+Math.round(s.dmgGain*100)+'%', 'Gift: +'+Math.round(s.dmgGain*100)+'% damage')
        : gt===1 ? L('礼物：生命上限 +'+Math.round(s.hpGain*100)+'%', 'Gift: +'+Math.round(s.hpGain*100)+'% max HP')
        : L('礼物：速度 +'+Math.round(s.spdGain*100)+'%', 'Gift: +'+Math.round(s.spdGain*100)+'% speed');
      ctx.save(); ctx.globalAlpha=a; ctx.font='bold 12px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      const maxW=Math.min(250,W-20), lines=wrapLines(ctx,label,maxW,2);
      let tw=0; for(const l of lines) tw=Math.max(tw,ctx.measureText(l).width);
      const w=Math.ceil(Math.min(maxW,tw+12)), lh=15, h=lines.length*lh+8;
      const bx=Math.max(4,Math.min(W-w-4,e.x-w/2)); let by=e.y-e.r-32-h;
      if(by<4) by=e.y+e.r+32;
      ctx.fillStyle='rgba(45,32,8,.92)'; ctx.fillRect(bx,by,w,h);
      ctx.strokeStyle='rgba(255,225,130,.95)'; ctx.lineWidth=1.3; ctx.strokeRect(bx,by,w,h);
      ctx.fillStyle='#fff0b3'; lines.forEach((l,i)=>ctx.fillText(l,bx+w/2,by+17+i*lh));
      ctx.restore();
    }
    ctx.save(); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='bold 11px sans-serif';
    const txt=k.horror ? L('恐怖形态','HORROR') : L('礼 '+k.gifts+'/3 · 命 '+k.lives,'Gift '+k.gifts+'/3 · Lives '+k.lives);
    ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.72)'; ctx.strokeText(txt, f.x, f.y-f.r-24); ctx.fillStyle=k.horror?'#ff7168':'rgba(255,238,170,.98)'; ctx.fillText(txt, f.x, f.y-f.r-24);
    ctx.restore();
  }
});
registerHero({ id:'verity', pack:3, color:'#f2cc05', emblem:'verity', name:'Verity', src:'Something系列',
  size:'中', hpRaw:60, speed:'中', contact:'低', revive:{hpFrac:1, times:3},
  skill:{type:'verityGift', dmg:'低', range:'小', cd:1.3, every:5, giftCount:3, dmgGain:0.20, hpGain:0.25, spdGain:0.20, horrorDmg:100},
  desc:'Verity：低血量。开局立刻给最近的敌人送第1份礼物，之后每5秒再送1份。每份礼物三选一随机给收礼者一种永久加成：+20%伤害、或+25%最大血量、或+20%速度（可重复）。每送出一份礼物，Verity自己获得1次满血复活。3份礼物之后，第4份不再送，而是转成恐怖形态：最大血量/当前血量翻倍、速度+200%、近战伤害暴涨。脸会随着礼物从微笑变成平淡，再变成白牙咧嘴笑，最后彻底恐怖。',
  i18n:{name:'Verity', src:'Something系列',
    desc:'Verity: low HP. Immediately gifts the nearest enemy at the start, then one gift every 5s. Each gift randomly grants its recipient one of three permanent buffs: +20% damage, +25% max HP, or +20% speed (duplicates possible). For every gift sent, Verity gains one full-HP revive. After 3 gifts the 4th is not sent: Verity turns into the horror form, doubling max and current HP, gaining +200% speed and brutally high melee damage. The face shifts from a smile to blank to a toothy grin, then fully horrifying.'} });
