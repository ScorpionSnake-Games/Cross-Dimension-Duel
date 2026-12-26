// js/online.js  联机：两个人各在自己的设备上选一边的队伍，然后两边看到完全相同的一场对战
// 做法：不传画面。只把房间、队伍、地图和一个随机种子同步过去，
// 两边用同一个种子、同样的队伍、固定的步长各算各的，算出来就是同一场。
// 服务器只当信箱用（创建房间 / 加入 / 留言 / 取信），自动对战打起来之后不再联网。
// 联机操控：房主操控左方首位，加入的人操控右方首位。两台设备之间另外拉一条直连（WebRTC），
// 每一步（1/60 秒）把自己的操作发给对方；两边都拿到这一步双方的操作之后才往前算一步，所以算出来还是同一场。
// 操作晚 4 步（约 0.07 秒）生效，用来等网络；对方的操作没到就原地等。直连建不起来就不能用联机操控。
// 两边要用同一种浏览器内核、同一个版本的游戏，否则可能算出不同的结果（打完会互相核对，不一样会提示）。
const ONLINE={
  url:'https://skybreak-lb.larryzhong.workers.dev',      // 信箱服务（Cloudflare Worker）
  me:null, peers:[], sim:false, acc:0, remote:{L:[],R:[]}, timer:null, busy:false, last:null, theirs:null,
  native:Math.random, seeded:null,
  // 联机操控用的状态
  ice:null, pc:null, ch:null, linkOpen:false, linkWhy:'', ctrl:false, lock:false, DELAY:4,
  tick:0, sent:0, inp:{1:{},2:{}}, in:{1:{x:0,y:0},2:{x:0,y:0}}, castLocal:false, stall:0, hs:{}, badHash:false, rec0:false,
  myNum(){ return this.drv ? this.drv.num : this.role()==='host' ? 1 : 2; },
  role(){ return !this.me ? '' : this.me.peer==='h' ? 'host' : this.me.peer==='g1' ? 'guest' : 'watch'; },
  mySide(){ const r=this.role(); return r==='host' ? 'L' : r==='guest' ? 'R' : ''; },
  rng(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15), t|1); t^=t+Math.imul(t^(t>>>7), t|61); return ((t^(t>>>14))>>>0)/4294967296; }; },
  drv:null,                                              // 大乱斗房间（js/rooms.js）正在打的时候挂在这里，下面几个函数就转给它
  useSeeded(){ if(this.seeded){ Math.random=this.seeded; DMATH.on(); } }, useNative(){ Math.random=this.native; DMATH.off(); },      // 随机数和三角函数一起换（js/dmath.js）
  // 正版互通：房间服务器按版本指纹分房。这里报正版最新 main 的指纹，让本分支能和正版进同一间房。
  // 正版没有我们的新增角色（含单独的新·易辰）；跨版本时只用正版也一致的角色（秦牧的AI我们改过，别选）。
  // 正版下一次更新后，这两个值要跟着更新。
  officialCompat:true, officialVer:'82.h8klm7.79.33.s3.b1', officialStatKey:'33e5s9',
  // 自己一个人看的自动对战：也走固定步长 + 种子，这样能分享出去重放
  solo(seed){ this.drv=null; this.lock=false; this.acc=0; this.lastHash=null; this.seed=(seed===undefined ? this.native()*4294967296 : seed)>>>0; this.sim='solo'; },
  ver(){ if(this.officialCompat) return this.officialVer; const own=k=>!k.startsWith('u_'); return ROSTER.filter(c=>!c.custom).length+'.'+MATCHUP.ver+'.'+Object.keys(BALANCE_HP).filter(own).length+'.'+Object.keys(AI_PICK).filter(own).length+(typeof SCRIPT!=='undefined' ? '.s'+SCRIPT.VER : '')+'.b1'; },   // 自制角色不算版本
  defs(ids){ return typeof CUSTOM!=='undefined' ? CUSTOM.defsFor(ids) : []; },          // 队伍里用到的自制角色定义，跟着队伍一起发给对方
  async call(path, body){
    const r=await fetch(this.url+path, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body||{})});
    const j=await r.json().catch(()=>({})); if(!r.ok) throw new Error(j.error||('HTTP '+r.status)); return j;
  },
  auth(){ return {code:this.me.code, peer:this.me.peer, key:this.me.key}; },
  send(to, msg){ return this.call('/room/send', {...this.auth(), to, data:JSON.stringify(msg)}).catch(()=>{}); },
  cast(msg){ if(this.role()==='host') for(const p of this.peers) this.send(p, msg); else this.send('h', msg); },
  say(zh, en){ const el=document.getElementById('onstat'); if(el) el.textContent=L(zh,en); this.last=[zh,en]; this.show(); },
  // 入口在右上角「联机」（js/rooms.js）；这一行只在组队房间里、或者有话要说（比如房主离开了）的时候出现
  show(){ const r=document.getElementById('onlinerow'); if(r) r.style.display = this.me || (this.last && this.last[0]) ? '' : 'none'; },
  async host(){
    try{ this.me=await this.call('/room/create'); this.peers=[]; this.remote={L:teams.L.slice(), R:[]}; teams.R=[]; this.begin();
      this.say('房间码 '+this.me.code+'，把它发给对方。你选左边的队伍', 'Room '+this.me.code+': send it to the other player. You pick the left team'); }
    catch(e){ this.say('创建失败：'+e.message, 'Could not create: '+e.message); }
  },
  async join(code){
    try{ this.me=await this.call('/room/join', {code:String(code||'').trim().toUpperCase()}); this.remote={L:[], R:[]}; teams.L=[]; teams.R=[]; this.begin();
      await this.send('h', {t:'hello', ver:this.ver()});
      this.say(this.role()==='guest' ? '已加入 '+this.me.code+'。你选右边的队伍，等房主开始' : '已加入 '+this.me.code+'（观战）', this.role()==='guest' ? 'Joined '+this.me.code+'. You pick the right team; the host starts' : 'Joined '+this.me.code+' (watching)'); }
    catch(e){ this.say('加入失败：'+e.message, 'Could not join: '+e.message); }
  },
  begin(){ clearInterval(this.timer); this.timer=setInterval(()=>this.poll(), 1000); controlMode=false; pvpMode=false; this.ctrl=false; this.unlink(); this.link();
    ffaOn=false; for(const id of ['ctrlmode','pvpmode','ffamode']){ const b=document.getElementById(id); if(b){ b.checked=false; b.disabled=true; } }
    this.render(); },
  leave(){ clearInterval(this.timer); this.timer=null; if(this.me) this.cast({t:'bye'}); this.unlink(); this.ctrl=false; this.lock=false; this.me=null; this.peers=[]; this.sim=false; this.useNative();
    for(const id of ['ctrlmode','pvpmode','ffamode']){ const b=document.getElementById(id); if(b) b.disabled=false; }
    this.say('', ''); this.render(); },
  async poll(){
    if(!this.me || this.busy || running) return;                 // 打起来之后不取信：两边各算各的，省流量
    this.busy=true;
    try{ const r=await this.call('/room/recv', this.auth()); for(const m of r.messages||[]){ let d=null; try{ d=JSON.parse(m.data); }catch(e){} if(d) this.got(m.from, d); } }
    catch(e){} this.busy=false;
  },
  got(from, d){
    if(d.type==='offer' || d.type==='answer'){ this.signal(from, d); return; }       // 建直连用的握手信息
    if(d.t==='opt' && from==='h'){ this.ctrl=!!d.ctrl; this.render(); return; }
    if(d.t==='hello' && this.role()==='host'){ if(!this.peers.includes(from)) this.peers.push(from);
      if(d.ver!==this.ver()) this.say('对方的游戏版本和你不一样，结果可能对不上', 'The other player runs a different game version; results may not match');
      else this.say('对方已加入（'+this.me.code+'）。两边选好后点开始', 'Player joined ('+this.me.code+'). Press Start when both teams are picked');
      this.send(from, {t:'team', side:'L', ids:teams.L, defs:this.defs(teams.L), map:curMap? curMap.id : null}); if(teams.R.length) this.send(from, {t:'team', side:'R', ids:teams.R, defs:this.defs(teams.R)});
      this.send(from, {t:'opt', ctrl:this.ctrl}); }
    else if(d.t==='team' && (d.side==='L'||d.side==='R') && Array.isArray(d.ids) && d.side!==this.mySide()){
      if(d.defs && typeof CUSTOM!=='undefined') CUSTOM.adopt(d.defs);
      const ids=d.ids.filter(id=>ROSTER.some(c=>c.id===id)).slice(0, MAX_TEAM); this.remote[d.side]=ids; teams[d.side]=ids.slice();
      if(d.map){ const m=MAPS.find(m=>m.id===d.map); if(m && (!curMap || curMap.id!==m.id)){ applyMap(m); renderMaps(); } }
      if(this.role()==='host') for(const p of this.peers) if(p!==from) this.send(p, d);          // 房主转给观战的人
      renderTeam(d.side); renderList(d.side); refreshStart(); }
    else if(d.t==='start' && from==='h') this.run(d);
    else if(d.t==='result'){ this.theirs=d; this.compare(); }
    else if(d.t==='bye'){ this.peers=this.peers.filter(p=>p!==from); if(from==='h'){ this.leave(); this.say('房主离开了，房间已关闭', 'The host left; the room is closed'); } }
  },
  // 本地队伍有变化时调用（refreshStart 里）：自己这边的改动发出去，不归自己管的那边改不了
  sync(){
    if(!this.me || this._in) return; this._in=true;
    const mine=this.mySide();
    for(const s of ['L','R']){
      if(s===mine){ if(JSON.stringify(teams[s])!==JSON.stringify(this.remote[s])){ this.remote[s]=teams[s].slice(); this.cast({t:'team', side:s, ids:teams[s], defs:this.defs(teams[s]), map:this.role()==='host' && curMap ? curMap.id : null}); } }
      else if(JSON.stringify(teams[s])!==JSON.stringify(this.remote[s])){ teams[s]=this.remote[s].slice(); renderTeam(s); renderList(s); }
    }
    const b=document.getElementById('start');
    if(b){ if(this.role()!=='host'){ b.disabled=true; } else b.disabled=!(teams.L.length && teams.R.length && this.peers.length); }
    this._in=false;
  },
  hostStart(){
    if(this.role()!=='host') return;
    if(running || !(teams.L.length && teams.R.length && this.peers.length)) return;
    const d={t:'start', seed:(this.native()*4294967296)>>>0, L:teams.L.slice(), R:teams.R.slice(), defs:this.defs(teams.L.concat(teams.R)), map:curMap? curMap.id : null, ver:this.ver(),
             ctrl:this.ctrl && this.linkOpen, rec:!!recMode};
    for(const p of this.peers){ if(p==='g1' && this.linkOpen) this.p2p(d); else this.send(p, d); }      // 直连通着就走直连，对方马上收到
    this.run(d);
  },
  run(d){
    const m=MAPS.find(m=>m.id===d.map); if(m) applyMap(m);
    if(d.defs && typeof CUSTOM!=='undefined') CUSTOM.adopt(d.defs);
    if(!d.L.concat(d.R).every(id=>ROSTER.some(c=>c.id===id))){ this.say('对方队伍里有这边没有的角色，开不了', 'The other team has a hero this side does not have'); return; }
    teams.L=d.L.slice(); teams.R=d.R.slice(); this.remote={L:d.L.slice(), R:d.R.slice()}; this.theirs=null; this.mine=null;
    if(d.ctrl && this.role()==='watch'){ this.say('这一局是联机操控，不能观战', 'This match is player-controlled and cannot be watched'); return; }
    this.sim=true; this.acc=0; this.seed=d.seed;
    this.lock=!!d.ctrl; this.rec0=recMode;
    if(d.rec!==undefined) recMode=!!d.rec;                       // 开场卡两边要一样长，不然两边的步数对不上
    if(this.lock){ this.tick=0; this.sent=this.DELAY; this.inp={1:{},2:{}}; this.in={1:{x:0,y:0},2:{x:0,y:0}}; this.castLocal=false; this.stall=0; this.hs={}; this.badHash=false;
      controlMode=false; pvpMode=true; setSpeed(1); }
    startMatch();
    if(this.lock){ const h=document.getElementById('speedhint'); if(h) h.textContent=L('WASD 或方向键移动 · J 放技能','WASD or arrows to move · J for skill'); }
  },
  // 一局打完：把结果和一个校验数发给对方，对得上才说明两边看的是同一场
  done(winner){
    if(!this.sim) return; if(this.drv){ this.drv.done(winner); return; } const solo=this.sim==='solo'; this.sim=false; this.useNative(); this.endLock();
    let h=Math.round(battleT*1000); for(const f of fighters) h=(h*31 + Math.round(f.hp*10) + Math.round(f.x) + Math.round(f.y))>>>0;
    this.lastHash=h; if(solo) return;
    this.mine={t:'result', winner:String(winner||''), hash:h}; this.cast(this.mine); this.compare();
  },
  compare(){ if(!this.mine || !this.theirs) return;
    if(this.mine.hash===this.theirs.hash) this.say('这一局两边的结果一致', 'Both sides saw the same match');
    else this.say('注意：两边算出来的结果不一样（浏览器或版本不同）', 'Warning: the two sides computed different results (different browser or version)'); },
  // ---------- 直连（WebRTC）：信箱只用来交换握手信息 ----------
  rtcOK(){ return typeof RTCPeerConnection!=='undefined'; },
  unlink(){ try{ if(this.ch) this.ch.close(); }catch(e){} try{ if(this.pc) this.pc.close(); }catch(e){} this.pc=null; this.ch=null; this.linkOpen=false; this.linkWhy=''; },
  gathered(pc){ if(pc.iceGatheringState==='complete') return Promise.resolve();           // 等浏览器把自己的网络地址找全，这样一条握手信息就够了
    return new Promise(res=>{ const t=setTimeout(res, 5000); pc.addEventListener('icegatheringstatechange', ()=>{ if(pc.iceGatheringState==='complete'){ clearTimeout(t); res(); } }); }); },
  async getIce(){ if(this.ice) return this.ice;
    try{ const r=await this.call('/room/ice', this.auth()); if(Array.isArray(r.iceServers) && r.iceServers.length) this.ice=r.iceServers; }catch(e){}
    if(!this.ice) this.ice=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
    return this.ice; },
  async mkpc(){ const pc=new RTCPeerConnection({iceServers:await this.getIce()}); this.pc=pc;
    pc.addEventListener('connectionstatechange', ()=>{ if(this.pc===pc && ['failed','closed','disconnected'].includes(pc.connectionState)) this.dropped(); });
    return pc; },
  wire(ch){ this.ch=ch;
    const open=()=>{ if(this.ch!==ch) return; this.linkOpen=true; this.linkWhy=''; this.render(); };
    ch.addEventListener('open', open); if(ch.readyState==='open') setTimeout(open, 0);
    ch.addEventListener('message', e=>{ let d=null; try{ d=JSON.parse(e.data); }catch(_){} if(d) this.gotP2P(d); });
    ch.addEventListener('close', ()=>{ if(this.ch===ch) this.dropped(); }); },
  // 加入的人（g1）发起，房主应答
  async link(){ if(!this.me || !this.rtcOK() || this.me.peer!=='g1') return;
    try{ const pc=await this.mkpc(); this.wire(pc.createDataChannel('in', {ordered:true}));
      await pc.setLocalDescription(await pc.createOffer()); await this.gathered(pc);
      await this.send('h', pc.localDescription);
      setTimeout(()=>{ if(this.pc===pc && !this.linkOpen){ this.linkWhy='timeout'; this.render(); } }, 20000);
    }catch(e){ this.linkWhy='error'; this.render(); } },
  async signal(from, d){
    try{
      if(d.type==='offer' && this.role()==='host' && from==='g1' && this.rtcOK()){ this.unlink(); const pc=await this.mkpc();
        pc.addEventListener('datachannel', e=>this.wire(e.channel));
        await pc.setRemoteDescription(d); await pc.setLocalDescription(await pc.createAnswer()); await this.gathered(pc);
        await this.send(from, pc.localDescription); }
      else if(d.type==='answer' && this.pc && !this.pc.remoteDescription) await this.pc.setRemoteDescription(d);
    }catch(e){ this.linkWhy='error'; this.render(); } },
  dropped(){ const was=this.lock; this.unlink(); this.ctrl=false;
    if(was){ this.quit(true); backToSelect(); this.say('和对方的直连断了，这一局中止', 'The direct link dropped; the match was stopped'); }
    this.render(); },
  p2p(msg){ try{ if(this.ch && this.ch.readyState==='open'){ this.ch.send(JSON.stringify(msg)); return true; } }catch(e){} return false; },
  gotP2P(d){
    if(d.i){ const n=this.myNum()===1 ? 2 : 1; this.inp[n][d.i[0]]=[d.i[1],d.i[2],d.i[3]]; }
    else if(d.h){ const mine=this.hs[d.h[0]]; if(mine!==undefined && mine!==d.h[1] && !this.badHash){ this.badHash=true; this.say('注意：两边算出来的局面不一样了（浏览器或版本不同）', 'Warning: the two sides have drifted apart (different browser or version)'); } else if(mine===undefined) this.hs['r'+d.h[0]]=d.h[1]; }
    else if(d.t==='start' && this.role()==='guest') this.run(d);
    else if(d.t==='quit'){ if(this.sim){ this.quit(true); backToSelect(); this.say('对方退出了这一局', 'The other player left the match'); } }
  },
  // ---------- 联机操控：一步一步对表 ----------
  sample(){                                              // 本机这一步的操作：键盘（WASD 或方向键）或屏幕摇杆，方向量化成整数，两边算出来才一模一样
    let x=0, y=0;
    if(keyState.w||keyState.arrowup) y-=1; if(keyState.s||keyState.arrowdown) y+=1; if(keyState.a||keyState.arrowleft) x-=1; if(keyState.d||keyState.arrowright) x+=1;
    const tv=touchVec[1]; if(tv && (tv.x||tv.y)){ x=tv.x; y=tv.y; }
    const m=Math.hypot(x,y); if(m>0){ x=Math.round(x/m*100); y=Math.round(y/m*100); }
    const c=this.castLocal?1:0; this.castLocal=false; return [x,y,c]; },
  state(){ let h=this.tick; for(const f of fighters) h=(h*31 + Math.round(f.hp*10) + Math.round(f.x*4) + Math.round(f.y*4))>>>0; return h; },
  // 每算一步之前调用：把自己的操作发出去；这一步双方的操作都齐了就装上并返回 true，没齐返回 false（原地等）
  ready(){
    if(this.drv) return this.drv.ready();
    const me=this.myNum();
    while(this.sent < this.tick+this.DELAY+1){ const v=this.sample(); this.inp[me][this.sent]=v; this.p2p({i:[this.sent, v[0], v[1], v[2]]}); this.sent++; }
    const T=this.tick, Z=[0,0,0], a=T<this.DELAY ? Z : this.inp[1][T], b=T<this.DELAY ? Z : this.inp[2][T];
    if(!a || !b){ this.stall++; if(this.stall===90) this.say('等对方的操作…', 'Waiting for the other player…'); return false; }
    if(this.stall>=90) this.say('', ''); this.stall=0;
    this.in[1].x=a[0]/100; this.in[1].y=a[1]/100; this.in[2].x=b[0]/100; this.in[2].y=b[1]/100;
    if(a[2] && players[1]) players[1].castQueued=true; if(b[2] && players[2]) players[2].castQueued=true;
    delete this.inp[1][T]; delete this.inp[2][T];
    if(T%120===0){ const h=this.state(); this.hs[T]=h; this.p2p({h:[T,h]});                // 每 2 秒互相核对一次局面
      const r=this.hs['r'+T]; if(r!==undefined && r!==h && !this.badHash){ this.badHash=true; this.say('注意：两边算出来的局面不一样了（浏览器或版本不同）', 'Warning: the two sides have drifted apart (different browser or version)'); } }
    this.tick++; return true; },
  endLock(){ if(!this.lock) return; this.lock=false; pvpMode=false; recMode=this.rec0; this.in={1:{x:0,y:0},2:{x:0,y:0}}; },
  // 对局中途退出（返回选人）时调用。silent：是对方先退或断线，不用再通知
  quit(silent){ if(this.drv){ this.drv.quit(); return; } if(!this.sim) return; const was=this.lock; this.sim=false; this.useNative(); this.endLock(); if(was && !silent) this.p2p({t:'quit'}); },
  setCtrl(v){ if(this.role()!=='host') return; this.ctrl=!!v && this.linkOpen; this.cast({t:'opt', ctrl:this.ctrl}); this.render(); },
  render(){
    const box=document.getElementById('online'); if(!box) return; box.innerHTML='';
    const btn=(zh,en,fn)=>{ const b=document.createElement('button'); b.textContent=L(zh,en); b.onclick=fn; box.appendChild(b); return b; };
    if(this.me){ const t=document.createElement('b'); t.textContent=this.me.code; t.style.cssText='letter-spacing:2px;margin-right:4px'; box.appendChild(t); btn('离开','Leave',()=>this.leave());
      if(this.role()!=='watch'){                                   // 联机操控：房主勾，加入的人只能看到勾没勾
        const host=this.role()==='host', touch=('ontouchstart' in window) || navigator.maxTouchPoints>0;
        const lab=document.createElement('label'); lab.className='opt'; lab.style.flexBasis='100%';
        const cb=document.createElement('input'); cb.type='checkbox'; cb.id='onctrl'; cb.checked=this.ctrl; cb.disabled=!host || !this.linkOpen; cb.onchange=()=>this.setCtrl(cb.checked);
        const sp=document.createElement('span'), t1=document.createElement('span'), t2=document.createElement('span'); t1.className='t'; t2.className='s';
        t1.textContent = host ? L('联机操控：你操控左方首位，对方操控右方首位','Play it: you control Left\'s first, they control Right\'s first')
                              : L('联机操控：你操控右方首位，房主操控左方首位','Play it: you control Right\'s first, the host controls Left\'s first');
        t2.textContent = !this.rtcOK() ? L('这个浏览器不支持直连，用不了','This browser has no direct connections, so this is unavailable')
          : this.linkOpen ? (touch ? L('摇杆移动 · 按钮放技能','Stick to move · button for skill') : L('WASD 或方向键移动 · J 放技能','WASD or arrows to move · J for skill')) + (host ? '' : L('（由房主决定开不开）',' (the host decides)'))
          : this.linkWhy ? L('两台设备没连上，暂时只能看自动对战。可以离开房间重进再试','The two devices could not connect; only auto-battles for now. Leave and rejoin to retry')
          : host && !this.peers.length ? L('等对方加入','Waiting for the other player')
          : L('正在和对方建立直连…','Connecting to the other player…');
        sp.appendChild(t1); sp.appendChild(t2); lab.appendChild(cb); lab.appendChild(sp); box.appendChild(lab); } }
    const st=document.createElement('span'); st.id='onstat'; st.style.cssText='color:var(--dim);font-size:12px;margin-left:6px'; box.appendChild(st);
    if(this.last) st.textContent=L(this.last[0], this.last[1]);
    this.show(); if(typeof refreshStart==='function') refreshStart();
  }
};
