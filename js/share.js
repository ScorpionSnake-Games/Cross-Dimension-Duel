// js/share.js  分享链接，不经过服务器：
//   一局：   ?叶凡_石昊_v_萧炎&map=地图&s=种子        点开看到的是同一局（带种子的随机数 + 固定步长）
//   自制角色：整份定义压缩后放在 # 后面，对局里用 ~1 ~2 指代；单独分享角色就是 ?hero#h=...
(function(){
  const HOME='https://larryzpl123.github.io/Cross-Dimension-Duel/', LONG=2000, MAXOUT=400000;
  const g=id=>document.getElementById(id), el=(t,p,k)=>{ const e=document.createElement(t); Object.assign(e,p||{}); (k||[]).forEach(c=>c&&e.appendChild(c)); return e; };
  const base=()=>/^https?:$/.test(location.protocol) ? location.origin+location.pathname : HOME;
  const hash=s=>{ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(36); };
  let last=null, want=null;

  // ---------- 压缩：deflate + base64url。老浏览器没有 CompressionStream 就不压（开头用 0 / 1 区分） ----------
  const b64=u=>{ let s=''; for(let i=0;i<u.length;i+=8192) s+=String.fromCharCode.apply(null,u.subarray(i,i+8192)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
  const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
  async function pack(o){ const u=new TextEncoder().encode(JSON.stringify(o)); if(typeof CompressionStream==='undefined') return '0'+b64(u);
    return '1'+b64(new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); }
  async function unpack(s){ const u=un64(s.slice(1)); if(s[0]==='0') return JSON.parse(new TextDecoder().decode(u)); if(s[0]!=='1') throw 0;
    const r=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts=[]; let n=0;
    for(;;){ const {done,value}=await r.read(); if(done) break; n+=value.length; if(n>MAXOUT){ r.cancel(); throw 0; } parts.push(value); }
    return JSON.parse(await new Blob(parts).text()); }

  // 这一局用到的角色数值和打法的指纹：以后改了其中一个，旧链接打开时会提醒
  function ver(ids, n){ return hash(ONLINE.core()+[...new Set(ids)].sort().map(id=>{ const c=ROSTER.find(x=>x.id===id); if(!c) return id; const d=c.def||{}, f=Object.keys(d).filter(k=>typeof d[k]==='function' && !/^draw/.test(k)).map(k=>String(d[k])).join('');
    return c.custom ? id : JSON.stringify([c.hpRaw,c.size,c.speed,c.contact,c.skill,BALANCE_HP[id],AI_PICK[id],teamMult(id,n)])+f; }).join('|')); }

  // ---------- 生成 ----------
  function mark(){ last={ L:teams.L.slice(), R:teams.R.slice(), ffa:ffaOn, map:curMap?curMap.id:null, seed:ONLINE.sim==='solo'?ONLINE.seed:null };
    const all=last.L.concat(last.R); last.ver=ver(all, Math.round(all.length/2)); if(want && want.seed!==last.seed) want=null; }
  async function matchUrl(m){
    const defs=CUSTOM.defsFor(m.L.concat(m.R)), nameOf=id=>{ const i=defs.findIndex(d=>d.id===id); return i<0 ? id : '~'+(i+1); };
    let q='?'+m.L.map(nameOf).concat('v',m.R.map(nameOf)).join('_')+(m.ffa?'&ffa':'')+(m.map?'&map='+encodeURIComponent(m.map):'');
    if(m.seed!==null) q+='&s='+m.seed.toString(36)+'&k='+m.ver+(m.end!=null?'&e='+m.end.toString(36):'');
    return base()+q+(defs.length ? '#h='+await pack(defs) : ''); }
  const panel=()=>g('sharepanel'), box=()=>g('sharebox'), close=()=>{ panel().style.display='none'; };
  function show(kids){ const b=box(); b.innerHTML=''; kids.forEach(k=>k&&b.appendChild(k)); panel().style.display='flex'; }
  const P=t=>el('p',{textContent:t}), H=t=>el('h2',{textContent:t}), B=(t,fn,c)=>el('button',{textContent:t,onclick:fn,className:c||''});
  async function give(title, url, note){
    const ta=el('textarea',{readOnly:true,value:url,onclick:()=>ta.select()}), b=B(L('复制链接','Copy link'),()=>copy(),'primary');
    async function copy(){ let ok=false; try{ await navigator.clipboard.writeText(url); ok=true; }catch(e){ ta.focus(); ta.select(); try{ ok=document.execCommand('copy'); }catch(e2){} } b.textContent = ok ? L('已复制','Copied') : L('请手动复制上面的链接','Please copy the link above'); }
    show([H(title), note&&P(note), ta, url.length>LONG ? P(L('链接有 '+url.length+' 个字符，有的聊天软件会截断。发出去打不开的话，改用「下载」把文件发过去。','This link is '+url.length+' characters long and some chat apps may cut it off. If it does not open, use Download and send the file instead.')) : null,
      el('div',{className:'row'},[b, B(L('关闭','Close'),close)])]); }
  async function match(){ if(!last) return; const m=Object.assign({}, last, {end:last.seed!==null && ONLINE.lastHash!=null ? ONLINE.lastHash : null});
    give(L('分享这一局','Share this match'), await matchUrl(m), m.seed!==null ? L('点开看到的是同一局：阵容、地图、过程和结果都一样。','Opening it plays the same match: same teams, map, moves and result.')
      : L('这一局有人操控，没法重放。链接里只有双方阵容和地图。','This match was player-controlled and cannot be replayed. The link only has the teams and the map.')); }
  async function hero(d){ give(L('分享「'+d.name+'」','Share "'+d.name+'"'), base()+'?hero#h='+await pack([d]), L('对方点开就能把这个角色存到自己的自制角色里。','Opening it lets the other person save this hero to their custom heroes.')); }

  // ---------- 打开 ----------
  async function open(){
    const q=location.search.slice(1), h=/[#&]h=([\w-]+)/.exec(location.hash), parts=q.split('&'), isHero=parts[0]==='hero';
    if(!isHero && !/^[\w~]+$/.test(parts[0]) || !q) return;
    const t=parts[0].split('_'), v=t.indexOf('v'); if(!isHero && v<0) return;
    try{ history.replaceState(null,'',location.pathname); }catch(e){}
    const broken=()=>show([H(L('链接打不开','This link does not work')), P(L('内容不完整，可能在发送时被截断了。','It is incomplete; it may have been cut off when it was sent.')), el('div',{className:'row'},[B(L('关闭','Close'),close)])]);
    let defs=[]; if(h){ try{ const a=await unpack(h[1]); defs=(Array.isArray(a)?a:[]).slice(0,20).map(CUSTOM.clean).filter(Boolean); }catch(e){} }
    const names=defs.map(d=>d.name).join('、');
    if(isHero){ if(!defs.length) return broken();
      const d=defs[0]; return show([H(L('有人分享了自制角色「'+d.name+'」','Someone shared the custom hero "'+d.name+'"')), P((CUSTOM.info(d).desc||'')), el('div',{className:'row'},[
        B(L('存到我的自制角色','Save to my heroes'),()=>{ defs.forEach(x=>CUSTOM.upsert(x)); close(); CUSTOM.open(); },'primary'), B(L('不用','No thanks'),close)])]); }
    const o={}; parts.slice(1).forEach(p=>{ const i=p.indexOf('='); if(i<0) o[p]=true; else o[p.slice(0,i)]=decodeURIComponent(p.slice(i+1)); });
    const idOf=x=>{ const m=/^~(\d+)$/.exec(x); return m ? (defs[m[1]-1]||{}).id : x; };
    CUSTOM.adopt(defs);
    const A=t.slice(0,v).map(idOf), Z=t.slice(v+1).map(idOf), all=A.concat(Z);
    if(!all.length || A.length>MAX_TEAM || Z.length>MAX_TEAM || all.some(id=>!ROSTER.some(c=>c.id===id))) return broken();
    const m=MAPS.find(x=>x.id===o.map); if(m){ applyMap(m); renderMaps(); }
    teams.L=A; teams.R=Z; ffaOn=!!o.ffa; g('ffamode').checked=ffaOn; renderTeam('L'); renderTeam('R'); renderList('L'); renderList('R'); refreshStart();
    const seed=o.s ? parseInt(o.s,36)>>>0 : null, old=seed!==null && o.k && o.k!==ver(all, Math.round(all.length/2));
    if(!Z.length && !ffaOn) return broken();
    show([H(L('有人分享了一局','Someone shared a match')), P(ffaOn ? L('大乱斗：','Free for all: ')+all.map(nm).join('、') : teamLabel('L')+'  VS  '+teamLabel('R')), m&&P(L('地图：','Map: ')+mName(m)),
      old&&P(L('游戏在分享之后更新过这几个角色，过程和结果可能和当时不一样。','These heroes have changed since it was shared, so the match may play out differently.')), names&&P(L('里面有自制角色：','Includes custom heroes: ')+names),
      el('div',{className:'row'},[ B(seed!==null ? L('看这一局','Watch it') : L('开打','Fight'),()=>{ close(); if(controlMode||pvpMode){ controlMode=pvpMode=false; } if(seed!==null) want={seed, end:o.e && !old ? parseInt(o.e,36) : null}; startMatch(seed===null?undefined:seed); },'primary'),
        names&&B(L('存下自制角色','Save the custom heroes'),e=>{ defs.forEach(d=>CUSTOM.upsert(d)); e.target.textContent=L('已存','Saved'); e.target.disabled=true; }), B(L('只看阵容','Just the line-up'),close) ])]); }
  // 重放完核对：和分享的人那边算出来的是不是同一个结果
  function check(){ const r=want && want.end!=null && ONLINE.lastHash!=null ? want.end===ONLINE.lastHash : null; want=null; return r; }
  panel().addEventListener('pointerdown', e=>{ if(e.target===panel()) close(); });
  g('sharematch').onclick=match;
  window.SHARE={ mark, match, hero, open, check, url:()=>matchUrl(Object.assign({},last,{end:ONLINE.lastHash})) };
})();
