// js/custom.js  自制角色：选一个现有角色的机制当模板，改名字、外观、数值，存在本机；可以下载成文件，也可以从文件导入。
// 另一种是代码角色：机制自己写（或者让 AI 写），由 js/script.js 的解释器跑，不交给浏览器执行。下面说的是模板角色：
// 模板角色只有数据，没有代码：文件里写的是"用哪个模板 + 各项数值"，导入时逐项核对，
// 模板里没有的字段一律不认，每个数值只能在模板原值的 0.5 到 2 倍之间。所以别人发来的角色文件不会在你这里执行任何东西。
// 联机时把队伍里用到的自制角色定义一起发给对方，对方只在那一局里用，不会存进对方的名单。
const CUSTOM=(function(){
  const KEY='ctdz_custom', TKEY='ctdz_tour_custom';
  const TIER={ size:['小','中','大'], speed:['慢','中','快'], contact:['低','中','高'] };
  const HP=[40,500], BAL=[0.4,2.5], DODGE=0.25;
  // 通用属性：全是引擎里统一入口上的一个数，和模板的机制互不相干。[字段, 最小, 最大, 不加时的值]
  const TRAITS={ resist:[0,0.4,0], regen:[0,0.02,0], reflect:[0,0.3,0], capHit:[0.3,1,1], crit:[0.15,0.5,0.15] };
  const NOCRIT=['chronoCicada','deepBlue'];        // 这两个机制自己管暴击率，加了也会被盖掉
  // 模板自己已经有的属性不能再加（加了就是改模板的机制了）
  const traitOff=(b,k)=> k==='reflect' ? !!(b.reflect||b.counterRatio) : k==='capHit' ? !!b.capHit : k==='crit' ? (b.critChance!==undefined || NOCRIT.includes(b.skill.type)) : false;
  const ATK=[0.5,1];                             // 强制平衡能把伤害压到几成
  let defs=[];                                   // 本机保存的自制角色（定义，不是 ROSTER 里的角色对象）
  const builtin=()=>ROSTER.filter(c=>!c.custom);
  const txt=(v,n,d)=>{ const s=String(v===undefined||v===null ? '' : v).replace(/[<>&"'`\\\u0000-\u001f]/g,'').trim().slice(0,n); return s || d || ''; };
  const num=(v,lo,hi,d)=>{ v=Number(v); if(!isFinite(v)) v=d; return Math.round(Math.min(hi,Math.max(lo,v))*1000)/1000; };
  const baseHp=b=>Math.round((b.hpRaw!==undefined ? b.hpRaw : M.hp[b.hp])*(b.hpMul||1));
  const bounds=b=>{ const lo=Math.min(b*0.5,b*2), hi=Math.max(b*0.5,b*2); return [lo,hi]; };
  // 某个文字型参数（比如 dmg:'高'）可以取哪些值：只认现有角色用过的
  let _opts=null;
  function strOpts(key){ if(!_opts){ _opts={}; for(const c of builtin()) for(const k in c.skill){ const v=c.skill[k]; if(k!=='type' && typeof v==='string') (_opts[k]=_opts[k]||new Set()).add(v); }
      for(const k in _opts){ const s=_opts[k]; for(const fam of [['低','中','高'],['小','中','大'],['慢','中','快']]) if([...s].every(v=>fam.includes(v)) && [...s].some(v=>v!=='中')){ fam.forEach(v=>s.add(v)); break; } } }
    const ORD='低小慢中高大快'; return _opts[key] ? [..._opts[key]].sort((x,y)=>ORD.indexOf(x)-ORD.indexOf(y)) : []; }      // 从小到大排
  function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(36); }

  /* 把任何来路的数据（表单、文件、联机对方发来的）整理成一份干净的定义；不合格返回 null */
  function clean(raw){
    if(!raw || typeof raw!=='object') return null;
    if(typeof raw.code==='string') return cleanCode(raw);
    const b=builtin().find(c=>c.id===raw.base); if(!b) return null;
    const name=txt(raw.name,14); if(!name) return null;
    const d={ v:1, base:b.id, name, src:txt(raw.src,18,L('自制','Custom')), desc:txt(raw.desc,260,b.desc),
      color:/^#[0-9a-fA-F]{6}$/.test(raw.color) ? String(raw.color).toLowerCase() : (b.color||'#8d99ae'),
      emblem:(typeof raw.emblem==='string' && Object.prototype.hasOwnProperty.call(EMBLEMS,raw.emblem) && typeof EMBLEMS[raw.emblem]==='function') ? raw.emblem : b.emblem,
      size:TIER.size.includes(raw.size) ? raw.size : b.size, speed:TIER.speed.includes(raw.speed) ? raw.speed : b.speed,
      contact:TIER.contact.includes(raw.contact) ? raw.contact : (b.contact||'中'),
      hp:num(raw.hp,HP[0],HP[1],baseHp(b)), params:{},
      revive:!b.revive && raw.revive===true, unstoppable:!b.unstoppable && raw.unstoppable===true,
      dodge:b.luckDodge ? 0 : num(raw.dodge,0,DODGE,0), balance:num(raw.balance,BAL[0],BAL[1],1) };
    const rp=(raw.params && typeof raw.params==='object') ? raw.params : {};
    for(const k in b.skill){ if(k==='type') continue; const v=b.skill[k];
      if(typeof v==='number'){ const [lo,hi]=bounds(v); d.params[k]=num(rp[k],lo,hi,v); }
      else if(typeof v==='string') d.params[k]=strOpts(k).includes(rp[k]) ? rp[k] : v; }
    for(const k in TRAITS){ const [lo,hi,off]=TRAITS[k]; if(traitOff(b,k)) continue; const v=num(raw[k],lo,hi,off); if(v!==off) d[k]=v; }      // 只在真的加了的时候才写进定义（旧角色的编号不变）
    { const a=num(raw.atk,ATK[0],ATK[1],1); if(a!==1) d.atk=a; }                         // 伤害倍率：只有强制平衡会写
    if(typeof raw.ai==='string' && raw.ai && AIS.some(o=>o[0]===raw.ai)) d.ai=raw.ai;      // 打法：不填就跟模板一样（不写这个字段，旧角色的编号不变）
    d.id='u_'+hash(JSON.stringify(d));           // 编号由内容算出来：内容一样编号就一样，联机两边才对得上
    return d;
  }
  /* 代码角色：名字、血量这些全写在代码开头的 hero({...}) 里，以代码为准；定义里只另外存平衡结果 */
  const CODE_ON=typeof SCRIPT!=='undefined';                    // 小游戏版没有解释器，代码角色一律不认
  const ALIAS={small:'小',medium:'中',large:'大',big:'大',slow:'慢',normal:'中',mid:'中',fast:'快',low:'低',high:'高'};
  const fixCode=s=>{ s=String(s).replace(/\r\n?/g,'\n'); const m=/```[a-zA-Z]*\n([\s\S]*?)```/.exec(s); return (m?m[1]:s).replace(/^[ \t]*```.*$/gm,'').trim(); };      // 从 AI 那边整段复制来的，去掉代码块的壳
  function headOf(h){
    const pick=(k,d)=>{ const v=ALIAS[h[k]]||h[k]; return TIER[k].includes(v)?v:d; }, own=k=>typeof h[k]==='string' && Object.prototype.hasOwnProperty.call(EMBLEMS,h[k]) && typeof EMBLEMS[h[k]]==='function';
    return { name:txt(h.name,14,'未命名'), src:txt(h.src,18,L('自制','Custom')), desc:txt(h.desc,260), color:/^#[0-9a-fA-F]{6}$/.test(h.color)?String(h.color).toLowerCase():'#8d99ae', emblem:own('emblem')?h.emblem:'dot',
      size:pick('size','中'), speed:pick('speed','中'), contact:pick('contact','中'), hp:num(h.hp,HP[0],HP[1],150), ai:AIS.some(o=>o[0] && o[0]===h.ai)?h.ai:'chase', range:num(h.range,60,300,150),
      tags:(Array.isArray(h.tags)?h.tags:[]).slice(0,3).map(t=>txt(t,14)).filter(Boolean), revive:h.revive===true, unstoppable:h.unstoppable===true, dodge:num(h.dodge,0,DODGE,0),
      resist:num(h.resist,0,0.4,0), regen:num(h.regen,0,0.02,0), crit:num(h.crit,0,0.5,0.15) }; }
  function cleanCode(raw){
    if(!CODE_ON) return null; const code=fixCode(raw.code); let h; try{ h=headOf(SCRIPT.compile(code).head); }catch(e){ return null; }
    const d={ v:2, code, name:h.name, hp:h.hp, balance:num(raw.balance,BAL[0],BAL[1],1) }; const a=num(raw.atk,ATK[0],ATK[1],1); if(a!==1) d.atk=a;
    d.id='u_'+hash(JSON.stringify(d)); return d; }
  function buildCode(d){
    const p=headOf(SCRIPT.compile(d.code).head), h={ id:d.id, custom:true, script:true, name:p.name, src:p.src, desc:p.desc||p.name, color:p.color, emblem:p.emblem, size:p.size, speed:p.speed, contact:p.contact, hpRaw:p.hp, kiteDist:p.range, ai:p.ai,
      skill:{type:'script', code:d.code, tags:p.tags}, critChance:p.crit, baseHas:{critChance:p.crit===0.15}, i18n:{name:p.name, src:p.src, desc:p.desc||p.name} };
    if(p.revive) h.revive={hpFrac:0.4,times:1}; if(p.unstoppable) h.unstoppable=true; if(p.dodge) h.luckDodge=p.dodge; if(p.resist) h.resist=p.resist; if(p.regen) h.regen=p.regen; if(d.atk) h.atkMul=d.atk;
    return h; }
  /* 定义 → 真正上场的角色对象：整份照抄模板，再把允许改的那几样换掉 */
  function build(d){
    if(d.code) return buildCode(d);
    const b=builtin().find(c=>c.id===d.base), h=JSON.parse(JSON.stringify(b));
    h.id=d.id; h.custom=true; h.base=d.base; delete h.pack; delete h.short; delete h.hp; delete h.hpMul;
    h.name=d.name; h.src=d.src; h.desc=d.desc; h.color=d.color; h.emblem=d.emblem; h.size=d.size; h.speed=d.speed; h.hpRaw=d.hp;
    if(h.contactRaw===undefined) h.contact=d.contact;
    for(const k in d.params) h.skill[k]=d.params[k];
    if(d.revive) h.revive={hpFrac:0.4, times:1}; if(d.unstoppable) h.unstoppable=true; if(d.dodge>0) h.luckDodge=d.dodge;
    h.baseHas={unstoppable:!!b.unstoppable, luckDodge:!!b.luckDodge, reflect:!!(b.reflect||b.counterRatio), capHit:!!b.capHit, critChance:b.critChance!==undefined};
    if(d.resist) h.resist=d.resist; if(d.regen) h.regen=d.regen; if(d.reflect) h.reflect=d.reflect; if(d.capHit) h.capHit=d.capHit; if(d.crit) h.critChance=d.crit;
    if(d.atk){ h.atkMul=d.atk; if(h.windRam) h.windRam*=d.atk;       // 按档位取的伤害在 engine.js 的 tier 里乘；直接写成数字的伤害在这里乘
      const ty=h.skill.type; for(const k in h.skill) if(typeof h.skill[k]==='number' && (['dps','burn','bite','poison','dot','bulletDmg','dmg0'].includes(k) || (ty==='deepBlue' && k==='dmgUp') || (['abyssSun','thirdEye'].includes(ty) && ['base','ramp','maxDps'].includes(k)))) h.skill[k]*=d.atk; }
    h.i18n={name:d.name, src:d.src, desc:d.desc};
    return h;
  }
  function register(d, remote){
    const old=ROSTER.find(c=>c.id===d.id); if(old){ if(!remote) old.remote=false; return; }
    const h=build(d); h.remote=!!remote; ROSTER.push(h);
    BALANCE_HP[d.id]=d.balance; if(d.ai) AI_PICK[d.id]=d.ai; else if(AI_PICK[d.base]) AI_PICK[d.id]=AI_PICK[d.base];
    for(const k in HERO_TAGS) if(HERO_TAGS[k].includes(d.base) && !HERO_TAGS[k].includes(d.id)) HERO_TAGS[k].push(d.id);
  }
  function unregister(id){
    const i=ROSTER.findIndex(c=>c.id===id && c.custom); if(i>=0) ROSTER.splice(i,1);
    delete BALANCE_HP[id]; delete AI_PICK[id]; for(const k in HERO_TAGS){ const j=HERO_TAGS[k].indexOf(id); if(j>=0) HERO_TAGS[k].splice(j,1); }
    for(const s of ['L','R']) teams[s]=teams[s].filter(x=>x!==id);
  }
  const save=()=>{ try{ localStorage.setItem(KEY, JSON.stringify(defs)); }catch(e){} };
  /* mod 包：一个文件夹导进来就是一包，记着每个角色属于哪一包、哪几包关掉了。包名不写进角色定义（角色编号由内容算，不能因为放在哪一包就变） */
  const MKEY='ctdz_mods'; let mods={of:{}, off:[]}, bulk=false;
  const saveMods=()=>{ const has=new Set(defs.map(d=>d.id)); for(const id in mods.of) if(!has.has(id)) delete mods.of[id]; const names=new Set(Object.values(mods.of)); mods.off=mods.off.filter(x=>names.has(x)); try{ localStorage.setItem(MKEY, JSON.stringify(mods)); }catch(e){} };
  const loadMods=()=>{ mods={of:Object.create(null), off:[]}; try{ const o=JSON.parse(localStorage.getItem(MKEY))||{}; for(const id in (o.of||{})) if(typeof o.of[id]==='string') mods.of[id]=txt(o.of[id],24); if(Array.isArray(o.off)) mods.off=o.off.filter(x=>typeof x==='string'); }catch(e){} };
  const modOff=id=>{ const m=mods.of[id]; return !!m && mods.off.includes(m); };
  function setMod(name, on){ mods.off=mods.off.filter(x=>x!==name); if(!on) mods.off.push(name); for(const d of defs) if(mods.of[d.id]===name){ if(on) register(d,false); else unregister(d.id); } saveMods(); refresh(); }
  function removeMod(name){ for(const d of defs.filter(d=>mods.of[d.id]===name)){ defs=defs.filter(x=>x.id!==d.id); unregister(d.id); } saveMods(); save(); refresh(); }
  // 导入一包。texts：[[文件名, 内容]…]。同名的包整个换成新的（文件夹里改了、删了的都跟着变），自己调过的平衡在角色没变时留着
  const whyBad=(file,s)=>{ if(CODE_ON && /hero\s*\(/.test(s)) try{ SCRIPT.compile(fixCode(s)); }catch(e){ return file+L('（','(')+SCRIPT.say(e)+L('）',')'); } return file; };      // 代码写错的，说清楚第几行
  function importMod(name, texts){
    name=txt(name,24)||L('未命名包','Unnamed pack'); const old=defs.filter(d=>mods.of[d.id]===name), keep=new Set(), was=new Set(defs.map(d=>d.id)); let ok=0; const bad=[]; bulk=true;
    try{ for(const [file,text] of texts){ const got=[]; let r=importText(text, got); ok+=r[0]; if(r[1]) bad.push(whyBad(file,text)); for(const id of got){ keep.add(id); if(!was.has(id) || mods.of[id]===name || old.some(d=>d.id===id)) mods.of[id]=name; } }
      if(ok) for(const d of old) if(!keep.has(d.id)){ defs=defs.filter(x=>x.id!==d.id); unregister(d.id); }
    } finally { bulk=false; } if(ok) mods.off=mods.off.filter(x=>x!==name); for(const id of keep){ const d=defs.find(x=>x.id===id); if(d) register(d,false); } saveMods(); save(); refresh(); return [ok,bad]; }
  function refresh(){ if(bulk) return; matchupWR=null; strengthRank=null; renderFilters(); renderTeam('L'); renderTeam('R'); renderList('L'); renderList('R'); refreshStart();
    const row=document.getElementById('tourcustomrow'); if(row) row.style.display=defs.length ? '' : 'none'; }
  function load(){
    let arr=[]; try{ arr=JSON.parse(localStorage.getItem(KEY))||[]; }catch(e){}
    loadMods(); defs=[]; for(const r of (Array.isArray(arr)?arr:[])){ const d=clean(r); if(d && !defs.some(x=>x.id===d.id)){ defs.push(d); if(!modOff(d.id)) register(d,false); } }
    const cb=document.getElementById('tourcustom'); if(cb){ try{ cb.checked=localStorage.getItem(TKEY)==='1'; }catch(e){} cb.onchange=()=>{ try{ localStorage.setItem(TKEY, cb.checked?'1':'0'); }catch(e){} }; }
    refresh();
  }
  // 保存一份（新建或修改）。oldId：被它替换掉的那一份
  function upsert(raw, oldId){
    const d=clean(raw); if(!d) return null;
    if(oldId && oldId!==d.id){ const i=defs.findIndex(x=>x.id===oldId); if(i>=0) defs.splice(i,1); if(mods.of[oldId]) mods.of[d.id]=mods.of[oldId]; const inL=teams.L.map(x=>x===oldId?d.id:x), inR=teams.R.map(x=>x===oldId?d.id:x); unregister(oldId); register(d,false); teams.L=inL; teams.R=inR; }
    else register(d,false);
    if(!defs.some(x=>x.id===d.id)) defs.push(d);
    if(!bulk){ save(); saveMods(); refresh(); if(modOff(d.id)) unregister(d.id); } return d;
  }
  function remove(id){ defs=defs.filter(x=>x.id!==id); unregister(id); save(); saveMods(); refresh(); }
  const download=d=>saveFile(d.name, '.hero.json', {game:'cross-dimension-duel', kind:'hero', v:1, hero:d});
  const downloadMod=name=>saveFile(name, '.mod.json', {game:'cross-dimension-duel', kind:'mod', v:1, name, heroes:defs.filter(d=>mods.of[d.id]===name)});
  function saveFile(name, ext, o){
    const body=JSON.stringify(o, null, 2);
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([body],{type:'application/json'}));
    a.download=name.replace(/[\\/:*?"<>|\s]+/g,'_')+ext; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  // 从文件内容导入：一个文件里可以是一个角色，也可以是一组。返回 [成功几个, 失败几个]
  function importText(text, got){
    const add=r=>{ const d=upsert(r); if(d && got) got.push(d.id); return d; };
    let o=null; try{ o=JSON.parse(text); }catch(e){ if(!/hero\s*\(/.test(text)) return [0,1]; const c=fixCode(text), old=got && defs.find(d=>d.code===c); return add(old || {code:text}) ? [1,0] : [0,1]; }      // 不是 JSON：可能直接就是一份代码
    const list=Array.isArray(o) ? o : Array.isArray(o && o.heroes) ? o.heroes : [o && o.hero ? o.hero : o];
    let ok=0, bad=0; if(!got && o && o.kind==='mod' && Array.isArray(o.heroes)){ const [a,b]=importMod(o.name, [[String(o.name||''),JSON.stringify(o.heroes)]]); return [a,b.length]; }      // 打包好的一包：导进来还是一包
    for(const r of list.slice(0,50)){ if(add(r)) ok++; else bad++; } return [ok,bad];
  }
  // 联机：这几个编号里属于自制角色的定义
  const defsFor=ids=>{ const out=[]; for(const id of new Set(ids||[])){ const c=ROSTER.find(x=>x.id===id && x.custom); if(c){ const d=defs.find(x=>x.id===id) || c._def; if(d) out.push(d); } } return out; };
  // 联机：收下对方发来的定义（重新核对一遍），只在对局里用
  function adopt(list){ if(!Array.isArray(list)) return; for(const r of list.slice(0,20)){ const d=clean(r); if(!d) continue; register(d,true); const c=ROSTER.find(x=>x.id===d.id); if(c) c._def=d; } }
  const tourOn=()=>{ const cb=document.getElementById('tourcustom'); return !!(cb && cb.checked && defs.length); };

  /* 自动平衡：让它和每个内置角色各打几局，把血量倍率调到整体胜率 50% 左右。回调 prog(文字) */
  async function autoBalance(raw, prog){
    let d=clean(raw); if(!d) return null;
    const m0=curMap, sT={L:teams.L.slice(), R:teams.R.slice()}, opp=builtin().map(c=>c.id), REP=4;
    applyMap(MAPS[0]); register(d,true);
    let bal=d.balance, wr=0.5;
    try{
      for(let it=0; it<6; it++){
        BALANCE_HP[d.id]=bal; let w=0, n=0;
        for(let i=0;i<opp.length;i++){ for(let r=0;r<REP;r++){ const x=(r%2) ? runHeadlessMatch(opp[i],d.id,1) : runHeadlessMatch(d.id,opp[i],1); if(x===d.id) w++; n++; }
          if(i%6===5){ prog(L('第 '+(it+1)+' 轮：'+Math.round((i+1)/opp.length*100)+'%','Round '+(it+1)+': '+Math.round((i+1)/opp.length*100)+'%')); await new Promise(r=>setTimeout(r,0)); } }
        wr=w/n; if(Math.abs(wr-0.5)<=0.04) break;
        bal=num(bal*(1+0.9*(0.5-wr)), BAL[0], BAL[1], 1);
      }
    } finally {
      const c=ROSTER.find(x=>x.id===d.id); if(c && c.remote && !defs.some(x=>x.id===d.id)) unregister(d.id); else BALANCE_HP[d.id]=d.balance;
      fighters=[]; teams.L=sT.L; teams.R=sT.R; if(m0) applyMap(m0); renderMaps();
    }
    return {balance:bal, wr};
  }

  /* 强制平衡（联机大乱斗用）：不管作者存的倍率是多少，都调到和全体内置角色对打总胜率 50% 左右。
     先调血量；血量压到 0.7 倍还太强，就改压伤害（最低 0.5 倍）；还不够再接着压血量（最低 0.4 倍）。
     返回 {def, wr, hp, atk}；压到底还超过 FAIR_MAX 的 def 是 null（太强了，不让上场）；中途被叫停返回 null。
     stop()：返回 true 就马上停手，别再碰场上的东西（可能已经开打了）。结果按角色存在本机，同一个角色只算一次。 */
  const FKEY='ctdz_fair', FAIR_MAX=0.55, HP_SOFT=0.7;
  async function fair(raw, prog, stop){
    const d=clean(raw); if(!d) return null; const key=d.id+'.'+statKey(); let memo={}; try{ memo=JSON.parse(localStorage.getItem(FKEY))||{}; }catch(e){}
    const pack=r=>{ const x=Object.assign({}, d, {balance:r.hp}); delete x.atk; if(r.atk<1) x.atk=r.atk; return { def:r.wr>FAIR_MAX ? null : clean(x), wr:r.wr, hp:r.hp, atk:r.atk }; };
    if(memo[key]) return pack(memo[key]);
    const m0=curMap, opp=builtin().map(c=>c.id), REP=4, was=new Set(ROSTER.map(c=>c.id)); let halted=false, step=0;
    const rate=async(hp,atk)=>{ const x=Object.assign({}, d, {balance:hp}); delete x.atk; if(atk<1) x.atk=atk; const q=clean(x); let w=0; step++;
      const mine=!was.has(q.id); if(mine) register(q,true); applyMap(MAPS[0]);
      try{ for(let i=0;i<opp.length;i++){ for(let r=0;r<REP;r++){ const o=(r%2) ? runHeadlessMatch(opp[i],q.id,1) : runHeadlessMatch(q.id,opp[i],1); if(o===q.id) w++; }
        if(i%6===5){ prog(step, Math.round((i+1)/opp.length*100)); await new Promise(r=>setTimeout(r,0)); if(stop()){ halted=true; return 0; } applyMap(MAPS[0]); } } }
      finally { if(mine && !halted) unregister(q.id); }
      return w/(opp.length*REP); };
    let hp=Math.max(HP_SOFT,Math.min(BAL[1],d.balance)), atk=1, wr=0, best=null;
    try{
      for(let it=0; it<14; it++){
        wr=await rate(hp,atk); if(halted) return null;
        { const miss=w=>Math.abs(w-0.5)+(w>FAIR_MAX?1:0); if(!best || miss(wr)<=miss(best.wr)) best={hp,atk,wr}; }
        if(Math.abs(wr-0.5)<=0.03) break;
        const k=1+0.9*(0.5-wr);
        if(wr>0.5){                                          // 太强：血量 → 伤害 → 血量
          if(hp>HP_SOFT) hp=num(hp*k,HP_SOFT,BAL[1],1); else if(atk>ATK[0]) atk=num(atk*k,ATK[0],1,1); else if(hp>BAL[0]) hp=num(hp*k,BAL[0],BAL[1],1); else break;
        } else {                                             // 太弱：先把压掉的伤害还回去，再加血量
          if(hp<HP_SOFT) hp=num(hp*k,BAL[0],HP_SOFT,1); else if(atk<1) atk=num(atk*k,ATK[0],1,1); else if(hp<BAL[1]) hp=num(hp*k,BAL[0],BAL[1],1); else break;
        }
      }
    } finally { if(!halted){ fighters=[]; if(m0) applyMap(m0); renderMaps(); } }
    const ks=Object.keys(memo); if(ks.length>60) delete memo[ks[0]]; memo[key]=best; try{ localStorage.setItem(FKEY, JSON.stringify(memo)); }catch(e){}
    return pack(best);
  }

  /* 找打法：每种打法都和全体内置角色打一遍，前三名再加赛，取胜率最高的。和模板自带的打法差不到两个点就留用模板的。回调 prog(文字) */
  async function findAI(raw, prog){
    const d=clean(raw); if(!d) return null;
    const m0=curMap, sT={L:teams.L.slice(), R:teams.R.slice()}, opp=builtin().map(c=>c.id), had=AI_PICK[d.id];
    applyMap(MAPS[0]); register(d,true); BALANCE_HP[d.id]=d.balance;
    const tally=AIS.map(o=>({ai:o[0], w:0, n:0}));
    const run=async (list, rep, tag)=>{ let done=0;
      for(const t of list){ if(t.ai) AI_PICK[d.id]=t.ai; else if(AI_PICK[d.base]) AI_PICK[d.id]=AI_PICK[d.base]; else delete AI_PICK[d.id];
        for(let i=0;i<opp.length;i++){ for(let r=0;r<rep;r++){ const x=(r%2) ? runHeadlessMatch(opp[i],d.id,1) : runHeadlessMatch(d.id,opp[i],1); if(x===d.id) t.w++; t.n++; }
          if(i%8===7){ prog(tag+Math.round((done+(i+1)/opp.length)/list.length*100)+'%'); await new Promise(r=>setTimeout(r,0)); } }
        done++; } };
    let best=null;
    try{
      await run(tally, 2, L('初筛：','First pass: '));
      const top=tally.slice().sort((a,b)=>b.w/b.n-a.w/a.n).slice(0,3); if(!top.some(t=>!t.ai)) top.push(tally[0]);
      await run(top, 4, L('加赛：','Second pass: '));
      top.sort((a,b)=>b.w/b.n-a.w/a.n); best=top[0];
      const own=tally[0]; if(best.ai && best.w/best.n - own.w/own.n < 0.02) best=own;
    } finally {
      if(had) AI_PICK[d.id]=had; else delete AI_PICK[d.id];
      const c=ROSTER.find(x=>x.id===d.id); if(c && c.remote && !defs.some(x=>x.id===d.id)) unregister(d.id); else BALANCE_HP[d.id]=d.balance;
      fighters=[]; teams.L=sT.L; teams.R=sT.R; if(m0) applyMap(m0); renderMaps();
    }
    return {ai:best.ai, wr:best.w/best.n, own:tally[0].w/tally[0].n};
  }

  /* ---------------- 界面 ---------------- */
  // 机制数值的名字。LABEL：按参数名；LABEL_T：同一个参数名在某个机制里意思不一样时，按「机制.参数」单独写
  const LABEL={
    cd:['冷却（秒）','Cooldown (s)'], dmg:['伤害','Damage'], range:['范围','Range'], dur:['持续（秒）','Duration (s)'], count:['数量','Count'], reach:['攻击距离','Reach'], life:['存在时间（秒）','Lifetime (s)'],
    gain:['每层伤害增加（比例）','Damage per stack (ratio)'], max:['上限','Max'], mul:['伤害倍率','Damage multiplier'], radius:['半径','Radius'], atkCD:['出手间隔（秒）','Attack interval (s)'], castRange:['施放距离','Cast range'],
    heal:['回血','Heal'], share:['化身血量（占自己上限）','Other self HP (share of max)'], back:['合一时还回的血（比例）','Health returned on merging (share)'], stun:['眩晕（秒）','Stun (s)'], burn:['灼烧每秒伤害','Burn damage per second'], len:['长度','Length'], length:['长度','Length'], width:['宽度','Width'], knock:['击退距离','Knockback distance'],
    speed:['飞行速度','Projectile speed'], dmgUp:['每次伤害增加（比例）','Damage per step (ratio)'], spdUp:['每次速度增加（比例）','Speed per step (ratio)'], hpUp:['每次血量上限增加（比例）','Max HP per step (ratio)'],
    armor:['护盾值','Shield amount'], fireCD:['射击间隔（秒）','Fire interval (s)'], bulletSpeed:['子弹速度','Bullet speed'], bulletDmg:['子弹伤害','Bullet damage'], dps:['每秒伤害','Damage per second'],
    rage:['残血增伤（倍率）','Low-HP damage bonus (multiplier)'], pHeal:['回春丹几率','Heal pill chance'], pHaste:['疾风丹几率','Haste pill chance'], pPower:['暴血丹几率','Power pill chance'],
    buffDur:['丹药持续（秒）','Pill duration (s)'], backfire:['炸炉自损（血量比例）','Backfire self-damage (share of max HP)'], windup:['蓄势（秒）','Wind-up (s)'], lock:['出手前锁定方向（秒）','Aim locks before release (s)'],
    stages:['枷锁数','Shackles'], charge:['攒一发的时间（秒）','Time per charge (s)'], growRate:['每秒成长（比例）','Growth per second (ratio)'], growMax:['成长上限（比例）','Growth cap (ratio)'],
    threshold:['斩杀线（血量比例）','Execute line (share of HP)'], hpRate:['每秒血量上限增长（比例）','Max HP growth per second (ratio)'], dmgRate:['每秒伤害增长（比例）','Damage growth per second (ratio)'],
    jitter:['首次冷却随机浮动（秒）','First cooldown random spread (s)'], growBase:['开局强度（倍率）','Starting strength (multiplier)'], growPerSec:['每秒成长（比例）','Growth per second (ratio)'],
    critLoss:['每次回溯扣暴击率','Crit chance lost per rewind'], aim:['瞄准（秒）','Aim time (s)'], arc:['挥砍扇形宽度（弧度）','Swing arc (radians)'], swingCD:['挥砍间隔（秒）','Swing interval (s)'],
    rebuild:['机甲重建（秒）','Mech rebuild (s)'], blast:['自爆范围','Self-destruct range'], blastDmg:['自爆伤害','Self-destruct damage'], eject:['弹出后速度倍率','Speed multiplier after ejecting'],
    foot:['没有机甲时伤害倍率','Damage multiplier without the mech'], cap:['增伤上限（比例）','Damage bonus cap (ratio)'], maxDps:['每秒伤害上限','Damage per second cap'], shockCD:['灵魂冲击间隔（秒）','Soul shock interval (s)'],
    shockMul:['灵魂冲击伤害倍率','Soul shock damage multiplier'], conf:['混乱（秒）','Confusion (s)'], buff:['光环增伤（比例）','Aura damage bonus (ratio)'], orbitR:['飞剑环绕半径','Sword orbit radius'],
    orbitTime:['环绕多久后齐射（秒）','Orbit time before the volley (s)'], regenTime:['飞剑再生（秒）','Sword regrow time (s)'], divineCD:['占卜间隔（秒）','Divination interval (s)'],
    divineChance:['占卜成功率','Divination success chance'], dodgeDur:['成功后闪避（秒）','Dodge after success (s)'], scanT:['扫描（秒）','Scan time (s)'], sap:['看穿后敌人伤害降低（比例）','Enemy damage cut once analysed (ratio)'],
    cloudR:['毒云半径','Poison cloud radius'], cloudT:['毒云持续（秒）','Poison cloud duration (s)'], poison:['毒云每秒伤害','Poison cloud damage per second'],
    cost:['出手自损（当前血量比例）','Self-damage per attack (share of current HP)'], pull:['吸扯速度','Pull speed'], bite:['每条龙伤害','Damage per dragon'], devour:['每口吞掉的血量上限（比例）','Max HP devoured per bite (ratio)'],
    jumps:['弹跳次数','Jumps'], jumpRange:['弹跳距离','Jump range'], decay:['每跳伤害保留（比例）','Damage kept per jump (ratio)'], slamDmg:['撞墙伤害','Wall slam damage'],
    reforge:['脱战多久重铸（秒）','Out-of-combat time to reforge (s)'], down:['倒地时间（秒）','Time down (s)'], quick:['每次倒地缩短（倍率）','Down time multiplier per fall'], minDown:['最短倒地（秒）','Shortest time down (s)'],
    hpRise:['每次爬起血量上限增加（比例）','Max HP gained per rise (ratio)'], playerCap:['玩家操控时最多攒几次复活','Revives banked under player control'], chargeTime:['蓄力（秒）','Charge time (s)'],
    perEnemy:['每多一个敌人蓄力加快（比例）','Charge speed-up per extra enemy (ratio)'], minCharge:['最快蓄力（秒）','Fastest charge (s)'], dmg0:['初始伤害','Starting damage'], range0:['初始攻击距离','Starting reach'],
    crit0:['初始暴击率','Starting crit chance'], aspdUp:['每点攻速（比例）','Attack speed per point (ratio)'], moveUp:['每点移速','Move speed per point'], critUp:['每点暴击率','Crit chance per point'],
    rangeUp:['每点攻击距离','Reach per point'], perHit:['打人攒怨气（倍率）','Grudge gained by hitting (multiplier)'], perHurt:['挨打攒怨气（倍率）','Grudge gained when hit (multiplier)'],
    price:['一颗果实要多少怨气','Grudge per fruit'], past:['落点越过敌人的距离','Landing distance behind the target'], blur:['闪现后闪避（秒）','Dodge after the dash (s)'],
    turn:['魔佛分界线（血量比例）','Demon/Buddha line (share of HP)'], demonDmg:['魔：伤害倍率','Demon: damage multiplier'], demonTake:['魔：受伤倍率','Demon: damage taken multiplier'],
    buddhaDmg:['佛：伤害倍率','Buddha: damage multiplier'], buddhaTake:['佛：受伤倍率','Buddha: damage taken multiplier'], regen:['佛：每秒回血（血量比例）','Buddha: heal per second (share of max HP)'],
    burnT:['灼烧持续（秒）','Burn duration (s)'], shadow:['遁影闪避（秒）','Shadow dodge (s)'], accel:['每秒加速','Acceleration per second'],
    idleStop:['玩家操控：多久没碰到敌人就停止加速（秒）','Player control: stops accelerating after this long without contact (s)'], formCD:['金身间隔（秒）','Golden body interval (s)'],
    formT:['金身持续（秒）','Golden body duration (s)'], grow:['金身体型增加（比例）','Golden body size gain (ratio)'], formDmg:['金身伤害倍率','Golden body damage multiplier'],
    take:['金身受伤倍率','Golden body damage taken multiplier'], hunt:['被盯上的猎物多受伤害（比例）','Extra damage taken by the prey (ratio)'], minMul:['最近处伤害倍率','Damage multiplier at point-blank'],
    maxMul:['最远处伤害倍率','Damage multiplier at long range'], shieldAmt:['护盾值','Shield amount'], shieldCD:['护盾重生（秒）','Shield refresh (s)'], meteorCD:['陨石间隔（秒）','Meteor interval (s)'],
    meteorR:['陨石范围','Meteor radius'], meteorDmg:['陨石伤害','Meteor damage'], petrify:['石化（秒）','Petrify (s)'], recharge:['每攒一层格挡（秒）','Time per block charge (s)'], over:['分几秒回完','Heals back over (s)'],
    minRate:['最低每秒回血','Minimum heal per second'], hits:['任务：连续命中次数','Task: hits in a row'], safeT:['任务：不掉血（秒）','Task: time unhurt (s)'], respawnCD:['宠物复活（秒）','Pet respawn (s)'],
    evoRate:['宠物每秒进化（比例）','Pet evolution per second (ratio)'], evoMax:['进化上限（比例）','Evolution cap (ratio)'], cmdCD:['指令间隔（秒）','Command interval (s)'], cmdDur:['指令持续（秒）','Command duration (s)'],
    cmdMul:['指令期间宠物伤害倍率','Pet damage multiplier during a command'], callCD:['喊人间隔（秒）','Call interval (s)'], slash:['飞剑伤害','Sword slash damage'], slashMul:['飞剑伤害倍率','Sword slash damage multiplier'],
    dogLife:['豆豆存在（秒）','Doudou lifetime (s)'], castCD:['施放间隔（秒）','Cast interval (s)'], slowMul:['被缠住时的速度倍率','Speed multiplier while bound'], dot:['持续伤害','Damage over time'],
    delay:['延迟爆发（秒）','Burst delay (s)'], readCD:['推演间隔（秒）','Deduction interval (s)'], regrow:['掉血转成新细胞的比例','Share of lost HP regrown as cells'], maxGrow:['增殖上限（血量倍率）','Growth cap (multiple of HP)'],
    bulk:['长满时增伤（比例）','Damage bonus at full growth (ratio)'], flipCD:['翻面间隔（秒）','Flip interval (s)'], flipDur:['翻面持续（秒）','Flip duration (s)'], bellCD:['钟鸣间隔（秒）','Bell interval (s)'],
    bellRange:['钟鸣范围','Bell range'], bellDmg:['钟鸣伤害','Bell damage'], safe:['钟内免伤（秒）','Protected inside the bell (s)'], throwCD:['投掷间隔（秒）','Throw interval (s)'], homing:['追踪强度','Homing strength'],
    proj:['火球速度','Fireball speed'], aoeRange:['爆炸范围','Blast range'], aoeDmg:['爆炸伤害','Blast damage'], domain:['领域范围','Domain range'], weak:['领域内敌人伤害降低（比例）','Enemy damage cut inside the domain (ratio)'],
    bigDmg:['大招伤害','Big hit damage'], bigMul:['大招倍率','Big hit multiplier'], bigCD:['大招间隔（秒）','Big hit interval (s)'], exhaust:['放完大招自己僵直（秒）','Self-stun after the big hit (s)'],
    maxStack:['毒层数上限','Poison stack cap'], antiHeal:['中毒时治疗降低（比例）','Healing cut while poisoned (ratio)'], whipAfter:['多久没挨打就抽自己（秒）','Whips himself after this long unhurt (s)'],
    whipCost:['自抽扣血（血量比例）','Self-whip cost (share of max HP)'], whipGain:['自抽得到的痛苦','Pain gained per self-whip'], chainCD:['锁链间隔（秒）','Chain interval (s)'], chainDmg:['锁链伤害','Chain damage'],
    hold:['锁住（秒）','Pin time (s)'], bleed:['痛苦满时放血（敌人血量比例）','Bloodletting at full Pain (share of enemy max HP)'], foresee:['预知间隔（秒）','Foresight interval (s)'],
    counter:['反击伤害倍率','Counter damage multiplier'], each:['每列伤害倍率','Damage multiplier per row'], field:['斥力场半径','Repulsion field radius'], push:['推开速度','Push speed'],
    band:['发烫边界宽度','Hot border width'], steal:['每次命中偷取（比例）','Stolen per hit (ratio)'], capSap:['敌人最多被削弱（比例）','Enemy weakening cap (ratio)'], capGain:['自己最多增强（比例）','Own bonus cap (ratio)'],
    healRatio:['吸血比例','Lifesteal ratio'], step:['每掉多少血解一阶（血量比例）','HP lost per stage (share of max HP)'], pow:['每阶伤害增加（比例）','Damage per stage (ratio)'], spd:['每阶速度增加（比例）','Speed per stage (ratio)'],
    surge:['每阶回血（血量比例）','Heal per stage (share of max HP)'], arm:['地雷成形（秒）','Mine arming time (s)'], trigger:['触发距离','Trigger distance'], ahead:['埋在敌人前方多远','Distance placed ahead of the enemy'],
    haste:['攻速增加（比例）','Attack speed bonus (ratio)'], power:['增伤（比例）','Damage bonus (ratio)'], bonus:['伤害倍率','Damage multiplier'], back:['恢复比例','Restore ratio'], every:['间隔（秒）','Interval (s)'],
    rise:['每次增强（比例）','Bonus per rise (ratio)'], ramp:['成长速度','Ramp'], fill:['充能时间（秒）','Charge time (s)'], gap:['连发间隔（秒）','Gap between shots (s)'], dodge:['闪避几率','Dodge chance'],
    slow:['速度倍率','Speed multiplier'], base:['起始每秒伤害','Starting damage per second'], lead:['提前量','Lead'], maxHeat:['升温上限（秒）','Heat-up cap (s)'] };
  const LABEL_T={
    'alchemy.heal':['回春丹回血（血量比例）','Heal pill (share of max HP)'], 'alchemy.haste':['疾风丹速度倍率','Haste pill speed multiplier'], 'alchemy.power':['暴血丹伤害倍率','Power pill damage multiplier'],
    'swordArray.lead':['剑阵离自己多近（0 在敌人脚下，1 在自己脚下）','How close to himself the array lands (0 = on the enemy, 1 = on himself)'], 'swordArray.max':['剑阵上限','Max arrays'],
    'swordArray.dps':['剑阵每秒伤害','Array damage per second'], 'swordArray.radius':['剑阵半径','Array radius'], 'deduce.lead':['敌人技能还剩多久时闪（秒）','Dodges when the enemy skill is this close (s)'],
    'deduce.dodge':['推演后闪避（秒）','Dodge after a read (s)'], 'rapidCast.max':['最多攒几发','Max charges'], 'rapidCast.mul':['每发伤害倍率','Damage multiplier per shot'], 'rapidCast.speed':['弹速','Projectile speed'],
    'homestead.max':['炮台上限','Max turrets'], 'homestead.life':['炮台存在（秒）','Turret lifetime (s)'], 'paperman.max':['纸人上限','Max paper men'], 'paperman.life':['纸人存在（秒）','Paper man lifetime (s)'],
    'summon.count':['召唤数量','Summons per cast'], 'summon.life':['召唤物存在（秒）','Summon lifetime (s)'], 'breakBead.max':['破境次数','Breakthroughs'], 'breakBead.fill':['每次破境（秒）','Time per breakthrough (s)'],
    'lieyuan.max':['最多几列','Max rows'], 'lieyuan.every':['每多一列（秒）','Time per extra row (s)'], 'runeMines.max':['地雷上限','Max mines'], 'runeMines.mul':['爆炸伤害倍率','Blast damage multiplier'],
    'runeMines.life':['地雷存在（秒）','Mine lifetime (s)'], 'astralGuard.max':['格挡层数上限','Max block charges'], 'skyChain.len':['锁链长度','Chain length'],
    'skyChain.bonus':['被锁住的敌人受伤倍率','Damage multiplier against the chained enemy'], 'chipScan.bonus':['扫描完成后伤害倍率','Damage multiplier once analysed'],
    'ghostRealm.bonus':['鬼域内伤害倍率','Damage multiplier inside the realm'], 'ghostRealm.radius':['鬼域半径','Realm radius'], 'prison.radius':['牢笼半径','Cage radius'], 'aura.radius':['光环半径','Aura radius'],
    'snipe.mul':['狙击伤害倍率','Snipe damage multiplier'], 'mark.mul':['魔印增伤倍率','Curse damage multiplier'], 'hiddenForce.mul':['暗劲伤害倍率','Hidden force damage multiplier'],
    'shackles.gain':['每断一道伤害增加（比例）','Damage per broken shackle (ratio)'], 'shackles.haste':['每断一道速度增加（比例）','Speed per broken shackle (ratio)'],
    'enshrine.gain':['每次封神伤害增加（比例）','Damage per stack (ratio)'], 'devourHeaven.gain':['敌人掉血转成增伤的倍率','Enemy HP loss turned into damage bonus (multiplier)'],
    'devourHeaven.heal':['敌人掉血时自己回血（倍率）','Self-heal from enemy HP loss (multiplier)'], 'painChain.power':['痛苦满时增伤（比例）','Damage bonus at full Pain (ratio)'],
    'painChain.gain':['掉血转成痛苦的倍率','HP loss turned into Pain (multiplier)'], 'painChain.len':['锁链长度','Chain length'], 'groupChat.heal':['吃药回血（血量比例）','Medicine heal (share of max HP)'],
    'groupChat.len':['飞剑长度','Sword slash length'], 'regen.heal':['回血强度','Heal strength'], 'nineDragons.gap':['放龙间隔（秒）','Gap between dragons (s)'], 'nineDragons.speed':['龙的速度','Dragon speed'],
    'thirteenArrows.speed':['箭速','Arrow speed'], 'thirteenArrows.count':['箭数','Arrows'], 'thirteenArrows.ramp':['每飞这么远伤害倍率加 1','Distance flown per +1 damage multiplier'],
    'orbitSwords.count':['飞剑数量','Swords'], 'crystalArmor.back':['重铸恢复比例','Share restored on reforge'], 'rewind.back':['回溯多少秒','Seconds rewound'],
    'meteorTear.back':['掉的血有多少会回来（比例）','Share of lost HP healed back'], 'defiant.rise':['每次爬起伤害增加（比例）','Damage gained per rise (ratio)'], 'defiant.every':['每攒一次复活（秒）','Time per banked revive (s)'],
    'slasher.rise':['每次复活伤害增加（比例）','Damage gained per revive (ratio)'], 'abyssSun.rise':['日出前等待（秒）','Time before sunrise (s)'], 'abyssSun.base':['日出时每秒伤害','Damage per second at sunrise'],
    'abyssSun.ramp':['每秒伤害每秒增加','Damage per second gained each second'], 'thirdEye.ramp':['每盯一秒多加的每秒伤害','Extra damage per second for each second locked on'],
    'deepBlue.every':['每得一点（秒）','Time per point (s)'], 'deepBlue.hpUp':['每点血量','HP per point'], 'deepBlue.dmgUp':['每点伤害','Damage per point'],
    'geneLock.haste':['每阶攻速增加（比例）','Attack speed per stage (ratio)'], 'geneLock.dodge':['每阶闪避几率','Dodge chance per stage'], 'heartDomain.slow':['领域内敌人速度倍率','Enemy speed multiplier inside the domain'],
    'spacetime.slow':['敌人冷却速度倍率','Enemy cooldown speed multiplier'], 'williamCells.fill':['新细胞自带血量（比例）','HP that new cells come with (ratio)'], 'originWill.burn':['边界每秒伤害','Border damage per second'],
    'lingeringPoison.dot':['每层毒每秒伤害','Damage per second per poison stack'], 'entangle.dot':['缠绕持续伤害','Bind damage over time'], 'goldenBody.grow':['金身体型增加（比例）','Golden body size gain (ratio)'] };
  const lab=(k,type)=>{ const x=LABEL_T[type+'.'+k] || LABEL[k]; return x ? L(x[0],x[1]) : k; };
  // 打法：AI 怎么走位。'' = 跟模板一样
  const AIS=[['',['跟模板一样','Same as template']],['chase',['贴身猛攻','Rush in']],['kite',['拉开消耗','Kite']],['hitrun',['打了就跑','Hit and run']],['stall',['开局避战','Avoid the opening']],
    ['cautious',['残血保命','Back off when low']],['flank',['绕侧切入','Flank']],['dive',['先消耗后收割','Poke, then finish']],['bait',['骗技能','Bait the skill']],['center',['占中拉扯','Hold the centre']],
    ['guard',['贴着队友打','Stay with allies']],['orbit',['绕圈','Circle']],['screen',['躲友军身后','Hide behind allies']]];
  const TRAIT_L={ resist:['受伤减免（比例）','Damage reduction (ratio)'], regen:['每秒回血（血量比例）','Heal per second (share of max HP)'], reflect:['反伤：单体攻击打中他时弹回的比例','Reflect: share of single-target hits sent back'],
    capHit:['单次伤害最多打掉多少血（血量比例，1 = 不封顶）','Most HP one hit can remove (share of max HP, 1 = no cap)'], crit:['暴击率','Crit chance'] };
  const traitName=k=>L(TRAIT_L[k][0],TRAIT_L[k][1]);
  const aiName=v=>{ const x=(AIS.find(o=>o[0]===(v||''))||AIS[0])[1]; return L(x[0],x[1]); };
  const el=(tag,props,kids)=>{ const e=document.createElement(tag); if(props) for(const k in props){ if(k==='style') e.style.cssText=props[k]; else if(k==='text') e.textContent=props[k]; else e[k]=props[k]; }
    for(const c of (kids||[])) if(c) e.appendChild(typeof c==='string' ? document.createTextNode(c) : c); return e; };
  const row=(label,...kids)=>el('div',{className:'mrow'},[el('span',{className:'mlab',text:label}),...kids]);
  const box=()=>document.getElementById('makerbox');
  let msg='';
  function open(){ document.getElementById('makerpanel').style.display='flex'; dropZone(); msg=''; list(); }
  function close(){ document.getElementById('makerpanel').style.display='none'; }

  function list(){
    const b=box(); b.innerHTML='';
    b.appendChild(el('h2',{text:L('自制角色','Custom heroes')}));
    b.appendChild(el('div',{className:'note',text:L('选一个现有角色的机制当模板，改名字、外观和数值。做好的角色存在这台设备上，可以下载成文件发给别人，也可以导入别人的文件。',
      'Pick an existing hero\'s mechanic as a template, then change the name, look and numbers. Heroes are saved on this device; download one as a file to share it, or import someone else\'s file.')}));
    if(CODE_ON) b.appendChild(el('div',{className:'note',style:'margin-top:4px',text:L('想要全新的机制：点「写代码做新机制」，可以自己写，也可以复制提示词让 AI 写，粘贴回来就能用。','For a brand new mechanic, use "Code a new mechanic": write it yourself, or copy the prompt, let an AI write it and paste the answer back.')}));
    const file=el('input',{type:'file',accept:'.json,.js,.txt,application/json,text/plain',multiple:true,style:'display:none'}); file.onchange=()=>take([...file.files].map(f=>[f.name,f]));
    const dir=el('input',{type:'file',multiple:true,style:'display:none'}); dir.webkitdirectory=true; dir.onchange=()=>take([...dir.files].map(f=>[f.webkitRelativePath||f.name,f]));
    const canDir='webkitdirectory' in dir && !matchMedia('(pointer:coarse)').matches;      // 手机上选不了文件夹
    b.appendChild(el('div',{className:'mrow'},[ el('button',{className:'primary',text:L('新建角色','New hero'),onclick:()=>edit(null)}), CODE_ON ? el('button',{className:'primary',text:L('写代码做新机制','Code a new mechanic'),onclick:()=>editCode(null)}) : null,
      el('button',{text:L('从文件导入','Import file'),onclick:()=>file.click()}), file, canDir ? el('button',{text:L('导入文件夹','Import folder'),onclick:()=>dir.click()}) : null, dir, el('button',{text:L('关闭','Close'),onclick:close}) ]));
    if(canDir) b.appendChild(el('div',{className:'note',style:'margin-top:4px',text:L('文件夹也可以直接拖进来：每个文件一个角色（.js 代码或 .json），整个文件夹算一包，能一起开关。改了文件再导入一次就会更新。','You can also drop a folder here: one hero per file (.js code or .json). The folder becomes a pack you can switch on or off; import it again after editing to update it.')}));
    b.appendChild(el('div',{className:'note',id:'mkmsg',style:'margin-top:4px',text:msg}));
    if(!defs.length) b.appendChild(el('div',{className:'note',style:'margin-top:10px',text:L('还没有自制角色。','No custom heroes yet.')}));
    const item=d=>{ const c=ROSTER.find(x=>x.id===d.id), t=builtin().find(x=>x.id===d.base), h=c||build(d);
      return el('div',{className:'item',style:c?'':'opacity:.5'},[ heroAvatar(h,34),
        el('div',{style:'flex:1;min-width:0'},[ el('div',{className:'nm',text:d.name}), el('div',{className:'sub',text:(d.code ? L('代码角色','Coded hero') : L('模板：','Template: ')+(t?cName(t):d.base))+' · '+L('血量 ','HP ')+Math.round(d.hp*d.balance)}) ]),
        el('button',{text:L('编辑','Edit'),onclick:()=>d.code?editCode(d):edit(d)}), el('button',{text:L('下载','Download'),onclick:()=>download(d)}),
        el('button',{text:L('删除','Delete'),onclick:()=>{ if(confirm(L('删除「'+d.name+'」？','Delete "'+d.name+'"?'))){ remove(d.id); msg=''; list(); } }}) ]); };
    for(const d of defs) if(!mods.of[d.id]) b.appendChild(item(d));
    for(const m of [...new Set(defs.map(d=>mods.of[d.id]).filter(Boolean))]){ const mine=defs.filter(d=>mods.of[d.id]===m), on=!mods.off.includes(m), sw=el('input',{type:'checkbox',checked:on,onchange:()=>{ setMod(m,sw.checked); msg=''; list(); }});
      b.appendChild(el('div',{className:'mrow modhead',style:'margin-top:14px'},[ el('label',{className:'toggle',style:'flex:1;min-width:0;font-weight:700'},[sw,' '+m+L('（'+mine.length+' 个）',' ('+mine.length+')')]),
        el('button',{text:L('整包下载','Download pack'),onclick:()=>downloadMod(m)}), el('button',{text:L('整包删除','Delete pack'),onclick:()=>{ if(confirm(L('删除「'+m+'」整包 '+mine.length+' 个角色？','Delete the pack "'+m+'" and its '+mine.length+' heroes?'))){ removeMod(m); msg=''; list(); } }}) ]));
      for(const d of mine) b.appendChild(item(d)); }
  }
  // 收下选中的或者拖进来的文件：[[路径, File]…]。在文件夹里的按最外层文件夹分包，单独的文件照旧一个个导入
  async function take(files){
    files=files.filter(([p,f])=>/\.(json|js|txt)$/i.test(p) && !/(^|\/)(\.|__MACOSX|node_modules\/)/.test(p) && !/(^|\/)(package(-lock)?|tsconfig)\.json$/i.test(p) && f.size<=400000).slice(0,200).sort((a,b)=>a[0]<b[0]?-1:1);
    if(!files.length){ msg=L('没找到角色文件（.js 或 .json）','No hero files found (.js or .json)'); list(); return; }
    const packs=new Map(), bad=[]; let ok=0;
    for(const [p,f] of files){ let s=''; try{ s=await f.text(); }catch(e){ bad.push(f.name); continue; } const k=p.split('/').filter(Boolean), m=k.length>1?k[0]:'';
      if(m && /\.(js|txt)$/i.test(p) && !/hero\s*\(/.test(s)) continue;                                  // 文件夹里的说明、工具脚本：不是角色，不算出错
      if(!packs.has(m)) packs.set(m,[]); packs.get(m).push([k[k.length-1],s]); }
    for(const [m,l] of packs){ if(m){ const r=importMod(m,l); ok+=r[0]; bad.push(...r[1]); } else for(const [name,s] of l){ const r=importText(s); ok+=r[0]; if(r[1]) bad.push(whyBad(name,s)); } }
    msg=ok ? L('导入 '+ok+' 个','Imported '+ok) : L('没有导入到角色','No heroes imported'); if(bad.length) msg+=L('，这些没导进来：','; skipped: ')+bad.slice(0,5).join(L('；','; '))+(bad.length>5?'…':''); list(); }
  // 把拖进来的文件夹整个翻一遍
  async function dropped(dt){
    const out=[], walk=async(e,p)=>{ if(out.length>=400) return; if(e.isFile) out.push([p+e.name, await new Promise((a,b)=>e.file(a,b))]); else if(e.isDirectory && !/^(\.|node_modules$|__MACOSX$)/.test(e.name)){ const r=e.createReader(); for(;;){ const l=await new Promise((a,b)=>r.readEntries(a,b)); if(!l.length) break; for(const x of l) await walk(x,p+e.name+'/'); } } };
    const es=[...(dt.items||[])].map(i=>i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), fs=[...dt.files]; try{ if(es.length) for(const e of es) await walk(e,''); else for(const f of fs) out.push([f.name,f]); }catch(e){} await take(out); }
  function dropZone(){ const p=document.getElementById('makerpanel'); if(!p || p._drop) return; p._drop=true; p.addEventListener('dragover',e=>{ e.preventDefault(); }); p.addEventListener('drop',e=>{ e.preventDefault(); dropped(e.dataTransfer); }); }

  /* 代码角色的编辑页：说想法 → 复制提示词给 AI → 粘贴代码 → 检查并试跑 → 平衡 → 保存 */
  const DKEY='ctdz_code_draft';
  function copyText(s, done){ const old=()=>{ const t=el('textarea',{value:s,style:'position:fixed;opacity:0'}); document.body.appendChild(t); t.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(e){} t.remove(); done(ok); };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(()=>done(true),old); else old(); }
  // 试跑：和十个不同的内置角色各打两局，看会不会报错、赢多少
  async function tryCode(d, prog){
    const m0=curMap, had=ROSTER.some(c=>c.id===d.id), all=builtin(), opp=all.filter((c,i)=>i%Math.max(1,Math.floor(all.length/10))===0).slice(0,10); let w=0,n=0,t=0,cast=0; SCRIPT.clearErr();
    applyMap(MAPS[0]); if(!had) register(d,true); else BALANCE_HP[d.id]=d.balance;
    try{ for(const o of opp){ for(let r=0;r<2 && !SCRIPT.err();r++){ if((r%2?runHeadlessMatch(o.id,d.id,1):runHeadlessMatch(d.id,o.id,1))===d.id) w++; n++; t+=battleT; const f=fighters.find(u=>u.id===d.id); if(f) SCRIPT.probe(f); }
        prog(Math.round(n/(opp.length*2)*100)+'%'); await new Promise(r=>setTimeout(r,0)); if(SCRIPT.err()) break; } }
    finally { if(!had) unregister(d.id); fighters=[]; if(m0) applyMap(m0); renderMaps(); }
    return { err:SCRIPT.err(), w, n, t:t/Math.max(1,n) }; }
  function editCode(orig){
    let saved={}; try{ saved=JSON.parse(localStorage.getItem(DKEY))||{}; }catch(e){}
    let code=orig?orig.code:(saved.code||''), idea=saved.idea||'', bal=orig?orig.balance:1, note='', bad='', busy=false;
    const keep=()=>{ if(!orig) try{ localStorage.setItem(DKEY, JSON.stringify({code,idea})); }catch(e){} };
    // 检查语法；不对就把原因写在 bad 里
    const check=()=>{ bad=''; code=fixCode(code); if(!code){ bad=L('还没有代码','There is no code yet'); return null; } try{ SCRIPT.compile(code); }catch(e){ bad=SCRIPT.say(e); return null; } const d=clean({code,balance:bal}); if(!d) bad=L('这份代码用不了','This code cannot be used'); return d; };
    const draw=()=>{ const b=box(), top=b.scrollTop; b.innerHTML='';
      b.appendChild(el('h2',{text:orig?L('编辑代码角色','Edit coded hero'):L('写代码做新机制','Code a new mechanic')}));
      b.appendChild(el('div',{className:'note',text:L('不会写代码也行：先写下想要什么角色，复制提示词发给任意一个 AI，再把它回复的代码粘贴到下面。代码只能用游戏给的功能，碰不到你的电脑和网页，所以别人发来的也可以放心导入。',
        'No coding needed: describe the hero, copy the prompt into any AI, then paste its code below. The code can only use what the game offers and cannot touch your computer or this page, so files from other people are safe to import.')}));
      b.appendChild(el('div',{className:'sec',text:L('1. 想要什么角色','1. What hero do you want?')}));
      const ide=el('textarea',{value:idea,maxLength:1500,placeholder:L('例如：一个会放影分身的忍者。血少跑得快，分身死掉的时候会爆炸。每躲开三次攻击就隐身一下，下一刀双倍伤害。','For example: a ninja who makes shadow clones. Fragile but fast; clones explode when they die. After three dodges he vanishes and the next strike deals double damage.'),oninput:()=>{ idea=ide.value; keep(); }}); b.appendChild(ide);
      const said=el('span',{className:'note'}), told=(ok,s)=>{ said.textContent=ok?s:L('复制不了，请手动选中代码复制','Could not copy; select the text by hand'); };
      b.appendChild(el('div',{className:'mrow'},[ el('button',{className:'primary',text:L('复制给 AI 的提示词','Copy the AI prompt'),onclick:()=>{ const p=SCRIPT.prompt(AIS.filter(o=>o[0]).map(o=>"'"+o[0]+"' "+L(o[1][0],o[1][1])).join(L('、',', '))); const q=idea.trim()?p.replace(/（在这里描述）$|\(describe it here\)$/,()=>idea.trim()):p;
          copyText(q, ok=>told(ok,L('复制好了，去粘贴给 AI','Copied. Paste it into an AI'))); }}), el('button',{text:L('看一个例子','Load an example'),disabled:busy,onclick:()=>{ if(code.trim() && !confirm(L('会盖掉现在的代码，继续？','This replaces the current code. Continue?'))) return; code=SCRIPT.example(); bad=note=''; keep(); draw(); }}), said ]));
      b.appendChild(el('div',{className:'sec',text:L('2. 代码','2. Code')}));
      const ta=el('textarea',{value:code,spellcheck:false,placeholder:'hero({ name: ... });\nfunction tick(dt) { ... }',style:'height:260px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;white-space:pre;overflow:auto',oninput:()=>{ code=ta.value; keep(); }}); b.appendChild(ta);
      const out=el('div',{className:'note',id:'mkprog',text:bad||note||L('粘贴之后点「检查并试跑」。','Paste the code, then press "Check and test".')}); if(bad) out.style.color='var(--red,#ff6b7a)';
      const run=async(fn)=>{ const d=check(); note=''; if(!d){ draw(); return; } busy=true; note=L('正在对打…','Running matches…'); draw(); await new Promise(r=>setTimeout(r,20)); try{ await fn(d, s=>{ const e=document.getElementById('mkprog'); if(e) e.textContent=L('正在对打… ','Running matches… ')+s; }); }catch(e){ bad=L('没跑成：','Could not run: ')+e.message; } busy=false; draw(); };
      b.appendChild(el('div',{className:'mrow'},[ el('button',{className:'primary',text:L('检查并试跑','Check and test'),disabled:busy,onclick:()=>run(async(d,p)=>{ const r=await tryCode(d,p); if(r.err) bad=r.err; else note=L('没有问题。试打 '+r.n+' 局赢了 '+r.w+' 局，平均 '+r.t.toFixed(0)+' 秒一局。','No errors. Won '+r.w+' of '+r.n+' test matches, '+r.t.toFixed(0)+'s each on average.'); })}),
        el('button',{text:L('自动平衡','Auto-balance'),disabled:busy,onclick:()=>run(async(d,p)=>{ SCRIPT.clearErr(); const r=await autoBalance({code,balance:bal},p); if(SCRIPT.err()){ bad=SCRIPT.err(); return; } bal=r.balance; note=L('调好了：血量 ×'+r.balance+'（上场 '+Math.round(d.hp*r.balance)+'），对全体内置角色的胜率约 '+Math.round(r.wr*100)+'%。','Done: HP ×'+r.balance+' ('+Math.round(d.hp*r.balance)+' in play), about '+Math.round(r.wr*100)+'% against all built-in heroes.')
            +(Math.abs(r.wr-0.5)>0.1?L('只调血量拉不平，建议让 AI 改一下伤害或冷却。','HP alone cannot even it out; ask the AI to change the damage or cooldowns.'):''); })}),
        bad && code ? el('button',{text:L('复制错误给 AI','Copy the error for the AI'),onclick:()=>copyText(L('你写的代码在游戏里报错了：','The code you wrote fails in the game: ')+bad+L('\n请改好，只回复完整的一个代码块。现在的代码：\n','\nFix it and answer with the full code in one block. Current code:\n')+'```js\n'+code+'\n```', ok=>told(ok,L('复制好了','Copied')))}) : null ]));
      b.appendChild(out); b.appendChild(el('div',{className:'note',text:L('血量倍率 ×','HP multiplier ×')+bal}));
      const store=()=>{ if(busy) return null; const d=check(); if(!d){ draw(); return null; } const s=upsert({code,balance:bal}, orig?orig.id:null); if(s && !orig) try{ localStorage.removeItem(DKEY); }catch(e){} return s; };
      b.appendChild(el('div',{className:'mrow',style:'margin-top:12px'},[ el('button',{className:'primary',text:L('保存','Save'),disabled:busy,onclick:()=>{ const s=store(); if(s){ msg=L('已保存「'+s.name+'」','Saved "'+s.name+'"'); list(); } }}),
        el('button',{text:L('保存并下载','Save and download'),disabled:busy,onclick:()=>{ const s=store(); if(s){ download(s); msg=L('已保存「'+s.name+'」','Saved "'+s.name+'"'); list(); } }}),
        el('button',{text:L('保存并打一场看看','Save and watch a match'),disabled:busy,onclick:()=>{ const s=store(); if(!s) return; close(); const o=builtin(); teams.L=[s.id]; teams.R=[o[Math.floor(Math.random()*o.length)].id]; refresh(); startBattle(); }}),
        el('button',{text:L('取消','Cancel'),disabled:busy,onclick:()=>{ msg=''; list(); }}) ]));
      b.scrollTop=top; };
    draw();
  }

  // 以某个内置角色为模板起一份草稿（名字和出处沿用正在编辑的那份）
  function draft(id, prev){ const t=builtin().find(c=>c.id===id); const p={}; for(const k in t.skill){ const v=t.skill[k]; if(k!=='type' && (typeof v==='number'||typeof v==='string')) p[k]=v; }
    return { base:t.id, name:prev?prev.name:'', src:prev?prev.src:'', desc:t.desc, color:t.color||'#8d99ae', emblem:t.emblem, size:t.size, speed:t.speed, contact:t.contact||'中', hp:baseHp(t), params:p, revive:false, unstoppable:false, dodge:0, balance:1, ai:(prev&&prev.ai)||'' }; }
  const firstBase=()=>builtin().slice().sort((a,b)=>heroSortKey(a).localeCompare(heroSortKey(b)))[0].id;
  const toText=d=>JSON.stringify({game:'cross-dimension-duel', kind:'hero', v:1, hero:d});      // 一行文字版：没法传文件的地方（小游戏）用它复制粘贴
  function edit(orig){
    let w = orig ? JSON.parse(JSON.stringify(orig)) : null;      // 正在编辑的草稿
    const fromBase=id=>draft(id, w);
    if(!w) w=fromBase(firstBase());
    let busy=false, note='', aiNote='';
    const named=()=>{ if(!txt(w.name,14)) w.name=L('未命名','Unnamed'); };       // 还没起名就想先平衡、先找打法：先叫「未命名」
    const draw=()=>{
      const b=box(), t=builtin().find(c=>c.id===w.base); b.innerHTML='';
      b.appendChild(el('h2',{text:orig ? L('编辑角色','Edit hero') : L('新建角色','New hero')}));
      const sel=el('select',{onchange:()=>{ w=fromBase(sel.value); draw(); }});
      for(const c of builtin().slice().sort((a,b)=>heroSortKey(a).localeCompare(heroSortKey(b)))) sel.appendChild(el('option',{value:c.id,text:cName(c)+'（'+cSrc(c)+'）',selected:c.id===w.base}));
      b.appendChild(row(L('模板机制','Template'), sel));
      b.appendChild(el('div',{className:'note',text:L('模板的说明：','Template: ')+cDesc(t)}));
      const name=el('input',{type:'text',value:w.name,maxLength:14,placeholder:L('角色名字','Hero name'),oninput:()=>{ w.name=name.value; }});
      const src=el('input',{type:'text',value:w.src,maxLength:18,placeholder:L('出处（可不填）','Source (optional)'),oninput:()=>{ w.src=src.value; }});
      b.appendChild(row(L('名字 / 出处','Name / source'), name, src));
      const prev=el('span',{}), paint=()=>{ prev.innerHTML=''; prev.appendChild(heroAvatar({color:w.color, emblem:w.emblem}, 40)); };
      const col=el('input',{type:'color',value:w.color,oninput:()=>{ w.color=col.value; paint(); }});
      const embs=el('div',{className:'embs'});
      for(const k of Object.keys(EMBLEMS)){ if(typeof EMBLEMS[k]!=='function' || k==='dot') continue; const cv=heroAvatar({color:'#2a3242', emblem:k}, 30); const g=cv.getContext('2d');
        g.clearRect(0,0,30,30); g.beginPath(); g.arc(15,15,14,0,6.283); g.fillStyle='#cfd6e4'; g.fill(); drawEmblem(g,k,15,15,9.5,'rgba(15,18,26,.85)');
        if(k===w.emblem) cv.className='on'; cv.title=k; cv.onclick=()=>{ w.emblem=k; for(const o of embs.children) o.className=''; cv.className='on'; paint(); }; embs.appendChild(cv); }
      paint(); b.appendChild(row(L('颜色 / 图腾','Colour / emblem'), col, prev)); b.appendChild(embs);
      const pick=(key,opts)=>{ const s=el('select',{onchange:()=>{ w[key]=s.value; }}); for(const o of opts) s.appendChild(el('option',{value:o,text:tierL(o),selected:w[key]===o})); return s; };
      b.appendChild(row(L('体型 / 速度 / 撞击','Size / speed / ram'), pick('size',TIER.size), pick('speed',TIER.speed), t.contactRaw===undefined ? pick('contact',TIER.contact) : null));
      const ais=el('select',{onchange:()=>{ w.ai=ais.value; }}); for(const o of AIS) ais.appendChild(el('option',{value:o[0],text:aiName(o[0]),selected:(w.ai||'')===o[0]}));
      const find=el('button',{text:L('找最合适的打法','Find the best playstyle'),disabled:busy,onclick:async()=>{ named(); busy=true; aiNote=L('正在对打…','Running matches…'); draw();
        const r=await findAI(w, s=>{ const e=document.getElementById('mkai'); if(e) e.textContent=s; }); busy=false;
        if(r){ const same=(w.ai||'')===r.ai; w.ai=r.ai;
          aiNote = same ? L('现在的「'+aiName(r.ai)+'」已经是最合适的，胜率约 '+Math.round(r.wr*100)+'%。','"'+aiName(r.ai)+'" is already the best fit, about '+Math.round(r.wr*100)+'%.')
            : L('换成了「'+aiName(r.ai)+'」，胜率约 '+Math.round(r.wr*100)+'%（模板自带的打法约 '+Math.round(r.own*100)+'%）。打法变了，记得再跑一次自动平衡。','Switched to "'+aiName(r.ai)+'", about '+Math.round(r.wr*100)+'% (the template\'s own: about '+Math.round(r.own*100)+'%). Run auto-balance again after this.'); } else aiNote=L('没跑成','Could not run'); draw(); }});
      b.appendChild(row(L('打法','Playstyle'), ais, find));
      b.appendChild(el('div',{className:'note',id:'mkai',text:aiNote || L('打法是 AI 操控时的走位方式。配得不合适，AI 用它会很弱，人操控却很强。','Playstyle is how the AI moves. A poor fit makes the hero weak under AI yet strong in a player\'s hands.')}));
      const slider=(label,get,set,lo,hi,step)=>{ const v=el('span',{className:'val',text:String(get())}), r=el('input',{type:'range',min:lo,max:hi,step:step,value:get(),oninput:()=>{ set(Number(r.value)); v.textContent=String(get()); }}); return row(label,r,v); };
      b.appendChild(slider(L('血量','HP'),()=>w.hp,v=>{ w.hp=v; },HP[0],HP[1],5));
      b.appendChild(el('div',{className:'sec',text:L('机制数值（每项只能在模板原值的一半到两倍之间）','Mechanic numbers (each between half and double the template\'s value)')}));
      for(const k in t.skill){ if(k==='type') continue; const v=t.skill[k];
        if(typeof v==='number' && v!==0){ const [lo,hi]=bounds(v), step=Math.abs(hi-lo)/60; b.appendChild(slider(lab(k,t.skill.type),()=>w.params[k],x=>{ w.params[k]=Math.round(x*1000)/1000; },lo,hi,step)); }
        else if(typeof v==='string'){ const s=el('select',{onchange:()=>{ w.params[k]=s.value; }}); for(const o of strOpts(k)) s.appendChild(el('option',{value:o,text:tierL(o),selected:w.params[k]===o})); b.appendChild(row(lab(k,t.skill.type),s)); } }
      b.appendChild(el('div',{className:'sec',text:L('通用属性（任何模板都能加，不是第二个机制）','General traits (work on any template; not a second mechanic)')}));
      const chk=(label,key,off)=>{ const c=el('input',{type:'checkbox',checked:!!w[key],disabled:off,onchange:()=>{ w[key]=c.checked; }}); return el('label',{className:'toggle'},[c,' '+label]); };
      b.appendChild(el('div',{className:'mrow'},[ chk(L('倒下后复活一次（四成血）','Revives once (40% HP)'),'revive',!!t.revive), chk(L('不吃控制','Immune to control'),'unstoppable',!!t.unstoppable) ]));
      if(!t.luckDodge) b.appendChild(slider(L('闪避几率','Dodge chance'),()=>w.dodge,v=>{ w.dodge=v; },0,DODGE,0.01));
      for(const k in TRAITS){ if(traitOff(t,k)) continue; const [lo,hi,off]=TRAITS[k]; b.appendChild(slider(traitName(k),()=>w[k]===undefined?off:w[k],v=>{ w[k]=v; },lo,hi,k==='regen'?0.001:0.01)); }
      b.appendChild(el('div',{className:'sec',text:L('说明（显示在角色卡和开场卡上）','Description (shown on the card and the intro)')}));
      const desc=el('textarea',{value:w.desc,maxLength:260,oninput:()=>{ w.desc=desc.value; }}); b.appendChild(desc);
      const balTxt=el('span',{className:'note',text:note || L('平衡倍率 ×','Balance ×')+w.balance+L('（上场血量 ','(HP in play ')+Math.round(w.hp*w.balance)+L('）',')')});
      const need=()=>{ if(!txt(w.name,14)){ note=L('先给角色起个名字','Give the hero a name first'); draw(); return false; } return true; };
      const auto=el('button',{text:L('自动平衡','Auto-balance'),disabled:busy,onclick:async()=>{ named(); busy=true; note=L('正在对打…','Running matches…'); draw();
        const r=await autoBalance(w, s=>{ const e=document.getElementById('mkprog'); if(e) e.textContent=s; }); busy=false;
        if(r){ w.balance=r.balance; note=L('调好了：倍率 ×'+r.balance+'，对全体内置角色的胜率约 '+Math.round(r.wr*100)+'%','Done: ×'+r.balance+', about '+Math.round(r.wr*100)+'% against all built-in heroes'); } else note=L('没跑成','Could not run'); draw(); }});
      b.appendChild(el('div',{className:'sec'},[ el('div',{className:'mrow'},[auto, balTxt, el('span',{className:'note',id:'mkprog'})]),
        el('div',{className:'note',text:L('自动平衡会让它和每个内置角色各打 4 局，调血量倍率直到整体胜率接近 50%。改了数值之后最好重新跑一次。','Auto-balance plays 4 matches against every built-in hero and adjusts the HP multiplier until the overall win rate is near 50%. Run it again after changing numbers.')}) ]));
      const saveIt=dl=>{ if(busy || !need()) return; const d=upsert(w, orig?orig.id:null); if(!d){ note=L('保存不了：检查名字和模板','Could not save: check the name and template'); draw(); return; } if(dl) download(d); msg=L('已保存「'+d.name+'」','Saved "'+d.name+'"'); list(); };
      b.appendChild(el('div',{className:'mrow',style:'margin-top:12px'},[ el('button',{className:'primary',text:L('保存','Save'),disabled:busy,onclick:()=>saveIt(false)}),
        el('button',{text:L('保存并下载','Save and download'),disabled:busy,onclick:()=>saveIt(true)}), el('button',{text:L('取消','Cancel'),disabled:busy,onclick:()=>{ msg=''; list(); }}) ]));
    };
    draw();
  }

  // 接到页面上：按钮、开局时加载存档
  const btn=document.getElementById('maker'); if(btn) btn.onclick=open;
  { const _boot=boot; boot=function(){ _boot(); load(); }; }
  return { load, clean, upsert, remove, download, importText, defsFor, adopt, fair, tourOn, autoBalance, open, close, list:()=>defs.slice(),
           draft, firstBase, toText, bounds, strOpts, label:lab, AIS, aiName, findAI, TRAITS, traitOff, traitName, TIER, HP, DODGE, builtin };
})();
