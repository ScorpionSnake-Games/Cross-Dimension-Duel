// js/touch.js  手机 / 触屏：选人界面的折叠、操控模式的摇杆和技能键。
// 不改对局逻辑：摇杆只往 touchVec 里写方向，技能键只置 castQueued，和键盘走的是同一条路。
(function(){
  const TOUCH = ('ontouchstart' in window) || (navigator.maxTouchPoints>0);
  const $q = s=>document.querySelector(s);

  /* 选人：窄屏时一次只展开一队的角色列表，点队伍标题切换 */
  const picker=$q('.picker');
  const fold=()=>{ document.querySelectorAll('.side h2').forEach(h=>{ const open=picker.dataset.show===h.dataset.side;
    const el=h.querySelector('.fold'); if(el) el.textContent = open ? '' : L('（点这里选人）','(tap to pick)'); }); };
  document.querySelectorAll('.side h2').forEach(h=>{ h.addEventListener('click',()=>{ picker.dataset.show=h.dataset.side; fold(); }); });
  // 队伍那一栏（已选的角色）也能点开对应的列表
  document.querySelectorAll('.side .team').forEach(t=>{ t.addEventListener('click',e=>{ if(e.target===t){ picker.dataset.show=t.id==='lteam'?'L':'R'; fold(); } }); });
  window.touchFold=fold; fold();

  /* 触屏上把按键说明换成摇杆说明 */
  if(TOUCH){
    const set=(id,zh,en)=>{ const el=$q(id); if(el){ el.setAttribute('data-zh',zh); el.setAttribute('data-en',en); el.innerHTML=L(zh,en); } };
    set('#ctrlhint','左下摇杆移动 · 右下按钮放技能','Stick to move · button for skill');
    set('#pvphint','一人一头：下方是左队，上方是右队','One player at each end: bottom is Left, top is Right');
  }

  /* 摇杆 + 技能键 */
  const pads=$q('#pads'); if(!pads) return;
  const R=62, DEAD=10;                     // 摇杆半径、死区（px）
  pads.querySelectorAll('.pad').forEach(pad=>{
    const n=+pad.dataset.p, stick=pad.querySelector('.stick'), knob=pad.querySelector('.knob'), cast=pad.querySelector('.cast');
    let pid=null;
    const move=e=>{ const b=stick.getBoundingClientRect(); let x=e.clientX-(b.left+b.width/2), y=e.clientY-(b.top+b.height/2);
      const d=Math.hypot(x,y); if(d>R){ x=x/d*R; y=y/d*R; }
      knob.style.transform='translate('+x+'px,'+y+'px)';
      if(d<DEAD){ touchVec[n].x=0; touchVec[n].y=0; } else { touchVec[n].x=x/d; touchVec[n].y=y/d; } };   // 按屏幕方向走，所以对面那位不用反着想
    const end=e=>{ if(e.pointerId!==pid) return; pid=null; knob.style.transform=''; touchVec[n].x=0; touchVec[n].y=0; };
    stick.addEventListener('pointerdown',e=>{ e.preventDefault(); pid=e.pointerId; try{ stick.setPointerCapture(pid); }catch(_){} move(e); });
    stick.addEventListener('pointermove',e=>{ if(e.pointerId===pid){ e.preventDefault(); move(e); } });
    stick.addEventListener('pointerup',end); stick.addEventListener('pointercancel',end);
    cast.addEventListener('pointerdown',e=>{ e.preventDefault(); cast.classList.add('down'); if(ONLINE.lock) ONLINE.castLocal=true; else if(players[n]) players[n].castQueued=true; });
    const up=()=>cast.classList.remove('down'); cast.addEventListener('pointerup',up); cast.addEventListener('pointercancel',up); cast.addEventListener('pointerleave',up);
    pad.addEventListener('contextmenu',e=>e.preventDefault());
  });
  // 只在触屏设备、对局进行中、而且这一位确实由人操控时才显示
  const sync=()=>{ const on = TOUCH && $q('#battle').style.display==='flex' && (players[1]||players[2]);
    pads.style.display = on ? 'block' : 'none';
    pads.querySelectorAll('.pad').forEach(pad=>{ const n=+pad.dataset.p, show = ONLINE.lock ? n===1 && ONLINE.myNum()>0 : !!players[n];     // 联机操控：每人只用自己屏幕下面那一套
      pad.style.display = show ? 'flex' : 'none';
      if(!show){ touchVec[n].x=0; touchVec[n].y=0; } }); };
  setInterval(sync, 250);
})();
