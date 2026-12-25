// js/rooms.js  联机大乱斗：2 到 10 个人各选一个角色，各打各的，站到最后的赢。
// 选了谁只有自己和服务器知道，开打那一刻才公开。房间可以公开（别人能搜到、能快速匹配进来）或只凭房间码进。
// 两种打法：自动对战（选完看结果）和自己操控（每个人操控自己的角色）。
// 服务器不算战斗：它发同一个随机种子，操控模式再按每秒 15 拍把所有人的操作发给每台设备，各算各的，算出来是同一场。
const ROOMS={
  url:'https://ctd-rooms.larryzhong.workers.dev',
  ws:null, n:0, room:null, pick:null, msg:'', list:null, timer:null, autoEnd:0, wantPub:true, wantMode:'auto', q:'', busy:false,
  cus:'bal', from:null, fairNo:0, fairPct:'', fairTxt:'',      // 房间里自制角色的规则：bal 强制平衡、off 不能用、free 不限制；from 是平衡前的原版编号
  // 正在打的这一局（挂在 ONLINE.drv 上，引擎按这几个名字来问）
  INTRO:5, num:0, live:null, turns:[], step:0, sender:null, lastIn:'', sent:false,
  ver(){ return '3.'+ONLINE.ver()+'.'+(ONLINE.officialCompat ? ONLINE.officialStatKey : statKey())+'.'+TEAMBAL.ver; },   // 正版互通时使用官方数值指纹
  $(id){ return document.getElementById(id); },
  say(zh,en){ this.msg=L(zh,en); this.draw(); },
  async api(path, body){ const r=await fetch(this.url+path, body ? {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)} : {}); const j=await r.json().catch(()=>({})); if(!r.ok) throw new Error(j.error||('HTTP '+r.status)); return j; },
  async open(){ this.$('roompanel').style.display='flex'; this.draw(); this.refresh(); },
  close(){ this.leave(); this.$('roompanel').style.display='none'; },
  async refresh(){ if(this.ws) return; try{ this.list=(await this.api('/rooms?ver='+encodeURIComponent(this.ver()))).rooms; }catch(e){ this.list=null; this.msg=L('连不上房间服务器，检查一下网络','Cannot reach the room server; check your connection'); } this.draw(); },
  async go(path){ if(this.busy) return; this.busy=true; this.say('正在连接…','Connecting…');
    try{ const r=await this.api(path, {ver:this.ver(), mode:this.wantMode, pub:this.wantPub}); this.join(r.code); }
    catch(e){ this.busy=false; if(e.message==='slow down') this.say('开得太频繁了，过几分钟再试','Too many rooms opened; try again in a few minutes'); else this.say('连不上房间服务器，检查一下网络','Cannot reach the room server; check your connection'); } },
  // 组队对战（js/online.js）：进了房间就回到选人界面，两个人各选一队
  async team(code){ if(this.busy) return; this.busy=true; this.say('正在连接…','Connecting…'); if(code) await ONLINE.join(code); else await ONLINE.host(); this.busy=false;
    if(ONLINE.me){ this.msg=''; this.$('roompanel').style.display='none'; const r=this.$('onlinerow'); if(r) r.scrollIntoView({block:'center',behavior:'smooth'}); }
    else { this.msg=L(ONLINE.last[0],ONLINE.last[1]); ONLINE.say('',''); this.draw(); } },
  byCode(v){ const c=String(v||'').trim().toUpperCase(); if(/^[A-Z0-9]{4}$/.test(c)) this.team(c); else this.join(c); },      // 组队房间的码是 4 位，大乱斗的是 5 位
  join(code){ code=String(code||'').trim().toUpperCase(); if(!/^[A-Z0-9]{5}$/.test(code)){ this.busy=false; this.say('房间码是 4 位或 5 位字母、数字','A room code is 4 or 5 letters or digits'); return; }
    this.drop(); this.busy=true; const ws=new WebSocket(this.url.replace(/^http/,'ws')+'/ws/'+code+'?ver='+encodeURIComponent(this.ver())); this.ws=ws; this.pick=null; this.room=null; this.msg='';
    ws.onmessage=e=>{ if(this.ws!==ws) return; let m=null; try{ m=JSON.parse(e.data); }catch(_){} if(m) this.got(m); };
    ws.onclose=()=>{ if(this.ws!==ws) return; const was=this.room; this.drop(); if(this.live) this.cut(); if(!this.msg) this.msg = was ? L('和房间断开了','Disconnected from the room') : L('没连上房间','Could not join the room'); this.draw(); this.refresh(); };
    this.draw(); },
  tx(m){ if(this.ws && this.ws.readyState===1) this.ws.send(JSON.stringify(m)); },
  drop(){ const w=this.ws; this.ws=null; this.busy=false; if(w){ w.onclose=null; try{ w.close(); }catch(e){} } this.room=null; this.unpick(); this.cus='bal'; this.autoEnd=0; clearInterval(this.timer); this.timer=null; },
  // 收回选的人；正在算的强制平衡也作废（fairNo 变了，它自己会停）
  unpick(){ this.pick=null; this.from=null; this.fairNo++; this.fairPct=''; this.fairTxt=''; },
  leave(){ this.drop(); this.msg=''; },
  got(m){
    if(m.k!==undefined){ if(this.live) this.turns.push(m); return; }
    if(m.t==='you'){ this.n=m.n; this.busy=false; }
    else if(m.t==='no'){ const T={ gone:['没有这个房间，可能已经关了','No such room; it may have closed'], ver:['对方的游戏版本或数值和你不一样，进不去。两边都刷新一下页面','That room runs a different game version. Refresh both pages'], playing:['这间房正在打，等这局结束再进','That room is mid-match; join when it ends'], full:['房间满了','The room is full'] }[m.why]||['进不去','Could not join']; this.drop(); this.say(T[0],T[1]); this.refresh(); }
    else if(m.t==='closed'){ this.drop(); this.say('房间太久没动静，已经关闭','The room closed after being idle'); }
    else if(m.t==='room'){ const old=this.cus; this.cus=['bal','off','free'].includes(m.cus)?m.cus:'bal'; this.room=m;
      if(old!==this.cus && this.isCus(this.from||this.pick)){ this.unpick(); this.tx({t:'unpick'}); this.msg=L('房主改了自制角色的规则，重新选一个','The host changed the custom hero rule; pick again'); }
      this.autoEnd=m.auto ? Date.now()+m.auto : 0;            // 我刚选的人可能还在路上，所以这里不能看到"没选好"就清掉；清空只在一局结束时做
      if(m.map && curMap && curMap.id!==m.map && !this.live){ const x=MAPS.find(a=>a.id===m.map); if(x){ applyMap(x); renderMaps(); } }
      if(!m.map && m.host===this.n && curMap) this.tx({t:'opt', map:curMap.id});
      clearInterval(this.timer); this.timer = this.autoEnd ? setInterval(()=>this.clock(), 500) : null; this.draw(); }
    else if(m.t==='start') this.run(m);
    else if(m.t==='end'){ this.unpick(); if(!m.same) this.msg=L('注意：有设备算出来的结果不一样','Warning: some devices computed a different result'); this.draw(); }
  },
  choose(id){ const c=ROSTER.find(x=>x.id===id); if(!c || !this.room || this.room.phase!=='wait') return; this.msg='';
    if(!c.custom){ this.unpick(); this.pick=id; this.tx({t:'pick', id, def:null}); this.draw(); return; }
    if(this.cus==='off') return; const def=CUSTOM.defsFor([id])[0]; if(!def) return;
    if(this.cus==='free'){ this.unpick(); this.pick=id; this.tx({t:'pick', id, def}); this.draw(); return; }
    this.balance(id, def); },
  isCus(id){ const c=id && ROSTER.find(x=>x.id===id); return !!(c && c.custom); },
  // 强制平衡：先算好平衡过的版本，再把那一版交上去；原版不动
  async balance(id, def){ if(this.fairPct && this.from===id) return; if(this.pick) this.tx({t:'unpick'}); this.unpick(); this.from=id; const no=this.fairNo; this.fairPct='0%'; this.draw();
    let r=null, err=false; try{ r=await CUSTOM.fair(def, (s,p)=>{ if(no!==this.fairNo) return; this.fairPct=L('第 '+s+' 轮 ','round '+s+' ')+p+'%'; const e=this.$('fairpct'); if(e) e.textContent=this.fairNote(); }, ()=>no!==this.fairNo || !!this.live); }catch(e){ err=true; }
    if(no!==this.fairNo) return; this.fairPct='';
    if(this.live || !this.room){ this.from=null; return; }
    { const x=MAPS.find(a=>a.id===this.room.map); if(x && curMap!==x){ applyMap(x); renderMaps(); } }          // 算的时候借用了竞技场
    if(!r || err){ this.from=null; this.say('这个角色没平衡成，再选一次试试','Balancing failed; pick it again'); return; }
    if(!r.def){ this.from=null; this.say('「'+def.name+'」太强了：血量和伤害压到底，胜率还有 '+Math.round(r.wr*100)+'%，上不了场。先去改低它的数值','"'+def.name+'" is too strong: even at the lowest HP and damage it wins '+Math.round(r.wr*100)+'%. Lower its numbers first'); return; }
    CUSTOM.adopt([r.def]); this.pick=r.def.id; this.fairTxt=L('已强制平衡：血量 ×'+r.hp+(r.atk<1?'，伤害 ×'+r.atk:''),'Balanced: HP ×'+r.hp+(r.atk<1?', damage ×'+r.atk:'')); this.tx({t:'pick', id:r.def.id, def:r.def, fair:true}); this.draw(); },
  fairNote(){ return L('正在强制平衡（和全部内置角色对打）：','Balancing against every built-in hero: ')+this.fairPct; },
  cusName(v){ return v==='off' ? L('自制角色：不能用','Custom heroes: not allowed') : v==='free' ? L('自制角色：不限制','Custom heroes: no limits') : L('自制角色：强制平衡','Custom heroes: auto-balanced'); },

  /* ---------- 开打 ---------- */
  ids(){ return this.live.ids; },
  run(m){
    if(typeof CUSTOM!=='undefined' && m.defs && m.defs.length) CUSTOM.adopt(m.defs);
    if(!Array.isArray(m.ids) || !m.ids.every(id=>ROSTER.some(c=>c.id===id))){ this.tx({t:'out'}); this.say('有人用了你这边没有的角色，这局看不了','Someone picked a hero this device does not have'); return; }
    const map=MAPS.find(x=>x.id===m.map); if(map) applyMap(map);
    this.live=m; this.num=m.num; this.turns=[]; this.step=0; this.lastIn='0,0'; this.sent=false; this.msg='';
    this.fairNo++; this.fairPct=''; if(!this.num){ this.pick=null; this.from=null; }          // 还在算平衡就开打了：停下，这局看着
    controlMode=false; pvpMode=false; ONLINE.drv=this; ONLINE.sim=true; ONLINE.acc=0; ONLINE.seed=m.seed; ONLINE.lock = m.mode==='ctrl'; ONLINE.castLocal=false; keyState={};
    ONLINE.in={}; for(let i=1;i<=10;i++) ONLINE.in[i]={x:0,y:0};
    this.$('roompanel').style.display='none';
    if(ONLINE.lock){ setSpeed(1); startBattle(); if(this.num) this.sender=setInterval(()=>this.push(), 66); this.$('speedhint').textContent = this.num ? L('你是 '+this.num+' 号 · WASD 或方向键移动 · J 放技能','You are player '+this.num+' · WASD or arrows · J for skill') : L('你没选人，这局观战','You did not pick, so you are watching'); }
    else startMatch();
    this.$('rechoose').textContent=L('回房间','Back to room');
  },
  // 操作有变化才发，不动就不发，省流量
  push(){ if(!running || introT>0) return; const v=ONLINE.sample(), k=v[0]+','+v[1]; if(k===this.lastIn && !v[2]) return; this.lastIn=k; this.tx({t:'i', x:v[0], y:v[1], c:v[2]}); },
  // 引擎每算一步前来问：这一步能不能算。每 4 步是一拍，一拍开头要等服务器把大家的操作发来
  ready(){
    if(this.step%4===0){ const t=this.turns.shift(); if(!t) return false;
      if(t.i) for(const [p,x,y,c] of t.i){ const o=ONLINE.in[p]; if(!o) continue; o.x=x/100; o.y=y/100; if(c && players[p]) players[p].castQueued=true; }
      if(t.g) for(const p of t.g) if(players[p]){ players[p].player=false; players[p].castQueued=false; } }           // 走了的人交给电脑
    this.step++; return true; },
  rate(){ const n=this.turns.length; return n>45 ? 12 : n>8 ? 3 : n>3 ? 1.35 : 1; },       // 落后了就快进追上
  done(){ if(!this.live || this.sent) return; this.sent=true; clearInterval(this.sender);
    let h=Math.round(battleT*1000); for(const f of fighters) h=(h*31+Math.round(f.hp*10)+Math.round(f.x)+Math.round(f.y))>>>0;
    ONLINE.sim=false; ONLINE.useNative(); ONLINE.lock=false; this.tx({t:'res', h}); },
  // 离开战斗画面（打完回房间，或中途退出）：引擎的 backToSelect 会走到这里
  quit(){ const mid=this.live && !this.sent; clearInterval(this.sender); ONLINE.sim=false; ONLINE.useNative(); ONLINE.lock=false; ONLINE.drv=null; this.live=null; if(mid) this.tx({t:'out'});
    this.$('rechoose').textContent=L('换人','Reselect'); this.$('rematch').style.display=''; this.$('roompanel').style.display='flex'; this.draw(); if(!this.ws) this.refresh(); },
  // 打到一半断线：自动对战不靠网络，接着看；操控模式没法继续
  cut(){ if(this.live && ONLINE.lock && !this.sent){ this.sent=true; backToSelect(); this.msg=L('和房间断开了，这局中止','Disconnected; the match was stopped'); } },

  /* ---------- 界面 ---------- */
  clock(){ const e=this.$('roomclock'); if(e) e.textContent=L('有 2 人以上选好了，','Enough players are ready: starting in ')+Math.max(0,Math.ceil((this.autoEnd-Date.now())/1000))+L(' 秒后自动开始','s'); },
  draw(){
    const b=this.$('roombox'); if(!b || this.$('roompanel').style.display==='none') return; const keep=b.querySelector('.heroes'), sc=keep?keep.scrollTop:0; b.innerHTML='';
    const el=(tag,o,...kids)=>{ const e=document.createElement(tag); for(const k in (o||{})){ if(k==='css') e.style.cssText=o[k]; else e[k]=o[k]; } for(const c of kids) if(c) e.append(c); return e; };
    const btn=(t,fn,o)=>el('button',Object.assign({textContent:t,onclick:fn},o||{})), row=(...k)=>el('div',{className:'rrow'},...k), note=t=>el('div',{className:'note',textContent:t});
    const modeName=m=>m==='ctrl' ? L('自己操控','Players control') : L('自动对战','Auto-battle');
    const modeSel=(v,fn,off)=>{ const s=el('select',{disabled:!!off,onchange:()=>fn(s.value)}); for(const m of ['auto','ctrl']) s.append(el('option',{value:m,textContent:modeName(m),selected:v===m})); return s; };
    const check=(t,v,fn,off)=>{ const c=el('input',{type:'checkbox',checked:v,disabled:!!off,onchange:()=>fn(c.checked)}); return el('label',{css:'display:flex;gap:6px;align-items:center;font-size:13px'},c,t); };
    b.append(el('div',{css:'display:flex;justify-content:space-between;align-items:center'}, el('h2',{textContent:this.room?L('大乱斗房间','Brawl room'):L('联机','Online')}), btn(this.room?L('离开房间','Leave room'):L('关闭','Close'),()=>{ if(this.ws){ this.leave(); this.draw(); this.refresh(); } else this.close(); })));
    if(this.msg) b.append(el('div',{className:'note',id:'roommsg',css:'color:var(--gold);margin:6px 0',textContent:this.msg}));
    if(ONLINE.me){                                       // 正在组队房间里：先回去或者离开
      b.append(row(el('span',{className:'code',textContent:ONLINE.me.code}), btn(L('回去选人','Back to team select'),()=>{ this.$('roompanel').style.display='none'; },{className:'primary'}), btn(L('离开这个房间','Leave this room'),()=>{ ONLINE.leave(); this.draw(); this.refresh(); })));
      b.append(note(L('你在一间组队对战的房间里。','You are in a team battle room.'))); return; }
    if(!this.room){
      const sec=t=>el('div',{css:'font-weight:700;margin-top:14px;padding-top:12px;border-top:1px solid var(--line)',textContent:t});
      b.append(sec(L('大乱斗','Brawl'))); b.append(note(L('2 到 10 个人，每人选一个角色，各打各的，站到最后的赢。别人看不到你选了谁，开打才公开。','2 to 10 players pick one hero each and fight alone; last one standing wins. Picks stay hidden until the match starts.')));
      b.append(row(el('span',{textContent:L('打法','Mode')}), modeSel(this.wantMode,v=>{ this.wantMode=v; }), btn(L('快速匹配','Quick match'),()=>this.go('/quick'),{className:'primary',disabled:this.busy})));
      b.append(row(btn(L('创建房间','Create room'),()=>this.go('/create'),{disabled:this.busy}), check(L('公开（别人能看到并加入）','Public (others can see and join it)'),this.wantPub,v=>{ this.wantPub=v; })));
      b.append(sec(L('组队对战','Team battle'))); b.append(note(L('两个人各选一队，每队最多 '+MAX_TEAM+' 个角色。可以自动对战，也可以各自操控队伍的第一个。自动对战时，后来的人可以观战。','Two players each pick a team of up to '+MAX_TEAM+' heroes. Watch an auto-battle, or each control the first hero of your team. Anyone else who joins can watch the auto-battles.')));
      b.append(row(btn(L('创建房间','Create room'),()=>this.team(),{disabled:this.busy,id:'teamroom'})));
      b.append(sec(L('加入别人的房间','Join a room')));
      const inp=el('input',{type:'text',maxLength:5,placeholder:L('房间码','Code'),css:'width:96px;text-transform:uppercase;letter-spacing:2px'}); inp.onkeydown=e=>{ e.stopPropagation(); if(e.key==='Enter') this.byCode(inp.value); };
      b.append(row(inp, btn(L('用房间码加入','Join by code'),()=>this.byCode(inp.value),{disabled:this.busy})));
      b.append(row(el('b',{textContent:L('公开房间','Public rooms')}), btn(L('刷新','Refresh'),()=>{ this.msg=''; this.refresh(); })));
      if(this.list && !this.list.length) b.append(note(L('现在没有公开房间在等人。点快速匹配会新开一间等人来。','No public room is waiting. Quick match opens one for you.')));
      for(const r of this.list||[]){ const m=MAPS.find(x=>x.id===r.map); b.append(el('div',{className:'open'}, el('span',{textContent:r.code+'　'+r.n+'/'+r.max+'　'+modeName(r.mode)+(m?'　'+mName(m):'')}), el('span',{className:'note',css:r.cus==='free'?'color:var(--gold);font-weight:700':'',textContent:this.cusName(r.cus)}), btn(L('加入','Join'),()=>this.join(r.code)))); }
      return; }
    const R=this.room, host=R.host===this.n, ok=R.seats.filter(s=>s.ok).length;
    b.append(row(el('span',{className:'code',textContent:R.code}), btn(L('复制房间码','Copy code'),e=>{ navigator.clipboard && navigator.clipboard.writeText(R.code).then(()=>{ e.target.textContent=L('已复制','Copied'); },()=>{}); }), el('span',{className:'note',textContent:R.pub?L('公开','Public'):L('不公开，凭房间码进','Private: code only')})));
    b.append(el('div',{className:'seats'}, ...R.seats.map(s=>el('span',{className:'seat',css:'border-left-color:'+TEAM_COL[s.n],textContent:L(s.n+' 号','Player '+s.n)+(s.n===this.n?L('（你）',' (you)'):'')+(s.n===R.host?L(' 房主',' host'):'')+'　'+(s.ok?L('已选好','ready'):L('选人中','picking'))}))));
    if(R.phase==='play') b.append(note(L('房间里还有人没打完，等一下就能选下一局','Someone is still in the last match; the next one opens in a moment')));
    else if(this.autoEnd){ b.append(el('div',{id:'roomclock',className:'note',css:'color:var(--accent);margin-top:8px'})); }
    const cusSel=el('select',{id:'roomcus',disabled:!host,onchange:()=>{ this.tx({t:'opt',cus:cusSel.value}); }}); for(const v of ['bal','off','free']) cusSel.append(el('option',{value:v,textContent:this.cusName(v),selected:v===this.cus}));
    const maps=el('select',{disabled:!host,onchange:()=>this.tx({t:'opt',map:maps.value})}); for(const m of MAPS) maps.append(el('option',{value:m.id,textContent:mName(m),selected:m.id===R.map}));
    b.append(row(maps, modeSel(R.mode,v=>this.tx({t:'opt',mode:v}),!host), check(L('公开','Public'),R.pub,v=>this.tx({t:'opt',pub:v}),!host), cusSel,
      host ? btn(L('开始（'+ok+' 人选好）','Start ('+ok+' ready)'),()=>this.tx({t:'start'}),{className:'primary',disabled:ok<2||R.phase!=='wait'}) : el('span',{className:'note',textContent:L('地图和打法由房主定','The host sets map and mode')})));
    const mine=ROSTER.find(c=>c.id===this.pick); b.append(row(el('b',{textContent:mine?L('你选了 '+cName(mine),'You picked '+cName(mine)):L('选一个角色','Pick a hero')}), el('span',{className:'note',id:'fairpct',textContent:this.fairPct?this.fairNote():mine?(this.fairTxt?this.fairTxt+L('。','. '):'')+L('别人看不到。开打前可以换','Hidden from others. You can change it until the start'):''}),
      btn(L('随机','Random'),()=>{ const p=activeRoster().filter(c=>!c.remote && (!c.custom || this.cus!=='off')); this.choose(p[Math.floor(Math.random()*p.length)].id); })));
    const grid=el('div',{className:'heroes'}), fill=()=>{ grid.innerHTML=''; const q=this.q.trim().toLowerCase(); for(const c of activeRoster().filter(c=>!c.remote && (!c.custom || this.cus!=='off') && heroMatch(c,q)).sort((x,y)=>heroSortKey(x).localeCompare(heroSortKey(y)))){ const d=el('div',{className:'hero'+(c.id===(this.from||this.pick)?' on':''),title:cDesc(c),onclick:()=>this.choose(c.id)}, heroAvatar(c,38), el('span',{textContent:cShort(c)})); d.dataset.id=c.id; grid.append(d); } };
    const s=el('input',{type:'text',value:this.q,placeholder:L('搜索名字或书名','Search name or source'),css:'width:100%;margin-bottom:8px',oninput:()=>{ this.q=s.value; fill(); }}); s.onkeydown=e=>e.stopPropagation();
    fill(); b.append(s,grid); grid.scrollTop=sc; if(this.autoEnd) this.clock();
  }
};
document.getElementById('rooms').onclick=()=>ROOMS.open();
