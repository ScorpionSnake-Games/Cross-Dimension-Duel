// js/script.js  代码角色：玩家（或者 AI）写的机制代码，由这里自己的解释器来跑。
// 语法是 JavaScript 的一部分，但不交给浏览器执行（不用 eval / new Function）：先拆词、再搭语法树、再变成一串函数。
// 代码里只叫得出下面 API 里列的功能，碰不到网页、网络、存档，也拿不到引擎里真正的角色对象（只拿得到包了一层的 Unit）。
// 所以联机时收到别人的角色代码，在自己这里跑是安全的；最坏也就是它自己出错，停掉它的技能。
// 每一步能做的事有上限（OPS），写了死循环也不会卡住游戏。没有时间和系统随机数，联机时每台设备算出来的是同一场。
// 微信不允许小程序带 JavaScript 解释器，所以小游戏版不带这个文件，代码角色只能在网页版用。
const SCRIPT=(function(){
  const VER=3;                   // 接口版本：能用的功能变了就加一，联机时两边要一样
  const MAXCODE=8000, OPS=20000, MAXARR=600, MAXSTR=200, DEPTH=40;
  class Err extends Error{ constructor(line,zh,en){ super(L(zh,en)); this.line=line; } }
  const say=e=>(e.line?L('第 '+e.line+' 行：','Line '+e.line+': '):'')+e.message;

  /* ---------------- 拆词 ---------------- */
  const PUNC=['===','!==','**=','...','=>','==','!=','<=','>=','&&','||','??','?.','+=','-=','*=','/=','%=','++','--','**','{','}','(',')','[',']',';',',','<','>','+','-','*','/','%','!','=','?',':','.'];
  const KEY=new Set(['let','const','var','function','if','else','for','while','of','return','break','continue','true','false','null','undefined']);
  const NOPE={ class:1,new:1,this:1,import:1,export:1,async:1,await:1,try:1,catch:1,throw:1,switch:1,case:1,do:1,typeof:1,delete:1,in:1,instanceof:1,yield:1,void:1,with:1,super:1,debugger:1 };
  function lex(src){
    const out=[]; let i=0, line=1; const n=src.length;
    while(i<n){ const c=src[i];
      if(c==='\n'){ line++; i++; continue; } if(/\s/.test(c)){ i++; continue; }
      if(c==='/' && src[i+1]==='/'){ while(i<n && src[i]!=='\n') i++; continue; }
      if(c==='/' && src[i+1]==='*'){ const e=src.indexOf('*/',i+2); if(e<0) throw new Err(line,'注释没有结束','Unclosed comment'); for(let k=i;k<e;k++) if(src[k]==='\n') line++; i=e+2; continue; }
      if(/[0-9]/.test(c) || (c==='.' && /[0-9]/.test(src[i+1]||''))){ const m=/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i,i+40))[0]; i+=m.length; out.push({t:'num',v:Number(m),line}); continue; }
      if(/[A-Za-z_$\u4e00-\u9fff]/.test(c)){ let k=i+1; while(k<n && /[\w$\u4e00-\u9fff]/.test(src[k])) k++; const w=src.slice(i,k); i=k;
        if(Object.prototype.hasOwnProperty.call(NOPE,w)) throw new Err(line,'这里不支持 '+w,w+' is not supported here'); out.push({t:KEY.has(w)?w:'id',v:w,line}); continue; }
      if(c==="'" || c==='"' || c==='`'){ let s='', k=i+1; for(;;){ if(k>=n || (src[k]==='\n' && c!=='`')) throw new Err(line,'引号没有配对','Unclosed quote'); if(src[k]===c) break;
          if(src[k]==='\\'){ const x=src[k+1]; s+= x==='n' ? '\n' : (x||''); k+=2; continue; } if(c==='`' && src[k]==='$' && src[k+1]==='{') throw new Err(line,'不支持 `${}`，用 + 拼接','`${}` is not supported; use +'); s+=src[k++]; }
        i=k+1; out.push({t:'str',v:s,line}); for(const ch of s) if(ch==='\n') line++; continue; }
      const p=PUNC.find(x=>src.startsWith(x,i)); if(!p) throw new Err(line,'看不懂的符号 '+c,'Unexpected character '+c);
      out.push({t:p,v:p,line}); i+=p.length; }
    out.push({t:'end',v:'',line}); return out;
  }

  /* ---------------- 语法树 + 变成函数 ----------------
     每个函数调用有一个 frame：{v:[变量…], up:外层 frame, ret}。变量在编译时就定好是第几层、第几格。
     表达式变成 r=>值；语句变成 r=>信号（0 正常，1 break，2 continue，3 return）。 */
  let VM=null, MODE=0;           // 正在跑的那个角色；MODE 1 = 在 draw 里（只能画，不能改东西）
  function step(k){ if((VM.ops-=k)<0) throw new Err(VM.line,'一步里做的事太多了（是不是死循环？）','Too much work in one step (an endless loop?)'); }
  class Fn{ constructor(n,size,body,up,name){ this.n=n; this.size=size; this.body=body; this.up=up; this.name=name; } }
  function call(fn,args){ if(!(fn instanceof Fn)) throw new Err(VM.line,'这不是一个函数','That is not a function'); step(2); if(++VM.deep>DEPTH){ VM.deep=0; throw new Err(VM.line,'函数套得太深了','Too many nested calls'); }
    const r={v:new Array(fn.size), up:fn.up, ret:undefined}; for(let i=0;i<fn.n;i++) r.v[i]=args[i]; fn.body(r); VM.deep--; return r.ret; }
  const mk=o=>{ if(MODE===1) VM.fresh.add(o); return o; };                // draw 里现造的数组和对象可以随便改，外面带进来的不行
  const isObj=o=>o!==null && typeof o==='object' && !Array.isArray(o) && !(o instanceof Unit) && !(o instanceof Fn);
  const truthy=v=>!!v;
  const noDraw=o=>{ if(MODE===1 && !(o && VM.fresh.has(o))) throw new Err(VM.line,'draw 里只能画，不能改数值（放到 tick 里改）','draw() may only draw; change values in tick()'); };
  // 数组能用的方法
  const ARR={
    push:(a,x)=>{ noDraw(a); for(const v of x){ if(a.length>=MAXARR) throw new Err(VM.line,'数组太长了（最多 '+MAXARR+'）','Array too long (max '+MAXARR+')'); a.push(v); } return a.length; },
    pop:a=>{ noDraw(a); return a.pop(); }, shift:a=>{ noDraw(a); return a.shift(); },
    includes:(a,x)=>a.includes(x[0]), indexOf:(a,x)=>a.indexOf(x[0]), slice:(a,x)=>mk(a.slice(x[0],x[1])),
    filter:(a,x)=>mk(a.filter((v,i)=>truthy(call(x[0],[v,i])))), map:(a,x)=>mk(a.map((v,i)=>call(x[0],[v,i]))), forEach:(a,x)=>{ a.slice().forEach((v,i)=>call(x[0],[v,i])); },
    some:(a,x)=>a.some((v,i)=>truthy(call(x[0],[v,i]))), every:(a,x)=>a.every((v,i)=>truthy(call(x[0],[v,i]))), find:(a,x)=>a.find((v,i)=>truthy(call(x[0],[v,i]))),
    reduce:(a,x)=>{ let s=x[1]; a.forEach((v,i)=>{ s=call(x[0],[s,v,i]); }); return s; },
    sort:(a,x)=>{ noDraw(a); return a.sort((p,q)=>{ const d=x[0]?Number(call(x[0],[p,q])):p-q; return d>0?1:d<0?-1:0; }); }, concat:(a,x)=>{ const o=a.concat(Array.isArray(x[0])?x[0]:[x[0]]); if(o.length>MAXARR) throw new Err(VM.line,'数组太长了','Array too long'); return mk(o); } };
  const MATH={}; for(const k of ['sin','cos','tan','atan','atan2','abs','floor','ceil','round','min','max','sqrt','pow','hypot','sign','trunc']) MATH[k]=(...a)=>Math[k](...a);      // 调用时才去取 Math，联机换成自带的那套三角函数也跟着换
  MATH.random=()=>{ noDraw(); return Math.random(); };
  const MCONST={PI:Math.PI, E:Math.E, SQRT2:Math.SQRT2};
  function get(o,k){
    if(o instanceof Unit) return unitGet(o,k);
    if(Array.isArray(o)){ if(typeof k==='number') return o[k]; if(k==='length') return o.length; throw new Err(VM.line,'数组没有 '+k,'Arrays have no '+k); }
    if(typeof o==='string'){ if(k==='length') return o.length; if(typeof k==='number') return o[k]; throw new Err(VM.line,'文字没有 '+k,'Strings have no '+k); }
    if(isObj(o)) return o[k];
    throw new Err(VM.line,(o===null||o===undefined?'这里是空的（没有目标？），':'这个值')+'取不了 .'+k+'，先用 if 判断一下','Cannot read .'+k+' of '+(o===null||o===undefined?'nothing (no target?); check with if first':'this value')); }
  function set(o,k,v){ noDraw(o);
    if(o instanceof Unit) return unitSet(o,k,v);
    if(Array.isArray(o)){ if(typeof k!=='number' || k<0 || k>=MAXARR || k!==Math.floor(k)) throw new Err(VM.line,'数组下标不对','Bad array index'); if(k>o.length) step(k-o.length); while(o.length<k) o.push(undefined); o[k]=v; return; }
    if(isObj(o)){ if(!(k in o) && Object.keys(o).length>=60) throw new Err(VM.line,'对象里的东西太多了','Object has too many keys'); o[k]=v; return; }
    throw new Err(VM.line,'这里没有可以赋值的东西','Nothing to assign to here'); }

  function parse(src){
    const T=lex(src); let p=0; const used=new Set();
    // 后来才加的名字：以前写的角色可能拿它们当变量名，那就以角色自己写的为准，老角色照样能用
    const taken=new Set(); T.forEach((t,i)=>{ if(['let','const','var','function'].includes(t.t) && T[i+1] && LATER.has(T[i+1].v)) taken.add(T[i+1].v); });
    const at=t=>T[p].t===t, line=()=>T[p].line;
    const eat=t=>{ if(!at(t)) throw new Err(line(),'这里应该是 '+t+'，但写的是 '+(T[p].v===''?'代码结尾':T[p].v),'Expected '+t+' but found '+(T[p].v===''?'the end':T[p].v)); return T[p++]; };
    const opt=t=>at(t) && (p++,true);
    // 作用域：块里的变量放在所在函数的 frame 里，各占一格
    const root={vars:new Map(), fn:null, up:null}; root.fn={size:0, up:null, root:true}; let sc=root;
    const declare=(name,ln,konst)=>{ if(sc.vars.has(name)) throw new Err(ln,name+' 重复定义了',name+' is declared twice'); if(!LATER.has(name) && (API[name] || name==='Math' || name==='hero' || VARS[name])) throw new Err(ln,name+' 是游戏自带的名字，换一个',name+' is a built-in name; pick another'); const s={i:sc.fn.size++, fn:sc.fn, konst}; sc.vars.set(name,s); return s; };
    const lookup=name=>{ for(let s=sc;s;s=s.up){ const v=s.vars.get(name); if(v){ let h=0; for(let f=sc.fn;f!==v.fn;f=f.up) h++; return {h,i:v.i,v}; } } return null; };
    const inBlock=f=>{ sc={vars:new Map(), fn:sc.fn, up:sc}; const o=f(); sc=sc.up; return o; };
    const readVar=(h,i)=> h===0 ? r=>r.v[i] : h===1 ? r=>r.up.v[i] : r=>{ let f=r; for(let k=0;k<h;k++) f=f.up; return f.v[i]; };
    const writeVar=(q,ln)=>{ const {h,i,v}=q, top=v.fn.root; if(v.konst) throw new Err(ln,'const 定义的不能再改，用 let','A const cannot be changed; use let'); return (r,x)=>{ if(top) noDraw(); let f=r; for(let k=0;k<h;k++) f=f.up; f.v[i]=x; }; };

    function func(name){ const ln=line(); const fn={size:0, up:sc.fn}; sc={vars:new Map(), fn, up:sc}; const old=sc; let n=0;
      eat('('); while(!at(')')){ const id=eat('id'); if(at('=')) throw new Err(id.line,'参数不支持默认值','Default parameters are not supported'); declare(id.v,id.line); n++; if(!opt(',')) break; } eat(')');
      const body=block(); sc=old.up; return r=>new Fn(n,fn.size,body,r,name); }
    function arrow(){ const fn={size:0, up:sc.fn}; sc={vars:new Map(), fn, up:sc}; const old=sc; let n=0;
      if(at('id')){ const id=eat('id'); declare(id.v,id.line); n=1; } else { eat('('); while(!at(')')){ const id=eat('id'); declare(id.v,id.line); n++; if(!opt(',')) break; } eat(')'); }
      eat('=>'); let body; if(at('{')) body=block(); else { const e=expr(); body=r=>{ r.ret=e(r); return 3; }; } sc=old.up; return r=>new Fn(n,fn.size,body,r,'=>'); }
    const isArrow=()=>{ if(at('id')) return T[p+1].t==='=>'; if(!at('(')) return false; let d=0; for(let k=p;k<T.length;k++){ if(T[k].t==='(') d++; else if(T[k].t===')'){ if(--d===0) return T[k+1].t==='=>'; } } return false; };

    /* 表达式 */
    const expr=()=>assign();
    function assign(){
      if(isArrow()) return arrow();
      const s=p, l=ternary(); const op=T[p].t;
      if(!['=','+=','-=','*=','/=','%=','**='].includes(op)) return l;
      if(!l.lv) throw new Err(line(),'等号左边不能赋值','Cannot assign to the left side'); const ln=line(); p++; const v=assign(), w=l.lv(ln);
      if(op==='=') return r=>{ const x=v(r); w(r,x); return x; }; const f=BIN[op.slice(0,-1)]; return r=>{ const x=f(l(r),v(r)); w(r,x); return x; }; }
    function ternary(){ const c=binary(0); if(!opt('?')) return c; const a=assign(); eat(':'); const b=assign(); return r=>truthy(c(r))?a(r):b(r); }
    const add=(a,b)=>{ if(typeof a==='string' || typeof b==='string'){ if(a instanceof Object || b instanceof Object) return ''; const s=String(a)+String(b); return s.length>MAXSTR ? s.slice(0,MAXSTR) : s; } return num0(a)+num0(b); };
    const num0=v=> typeof v==='number' ? v : v===true ? 1 : v===false||v===null ? 0 : NaN;
    const BIN={ '+':add, '-':(a,b)=>num0(a)-num0(b), '*':(a,b)=>num0(a)*num0(b), '/':(a,b)=>num0(a)/num0(b), '%':(a,b)=>num0(a)%num0(b), '**':(a,b)=>Math.pow(num0(a),num0(b)),
      '<':(a,b)=>num0(a)<num0(b), '>':(a,b)=>num0(a)>num0(b), '<=':(a,b)=>num0(a)<=num0(b), '>=':(a,b)=>num0(a)>=num0(b), '===':(a,b)=>a===b, '!==':(a,b)=>a!==b,
      '==':(a,b)=>a===b || (a===null||a===undefined)&&(b===null||b===undefined), '!=':(a,b)=>!(a===b || (a===null||a===undefined)&&(b===null||b===undefined)) };
    const LV=[['??'],['||'],['&&'],['===','!==','==','!='],['<','>','<=','>='],['+','-'],['*','/','%'],['**']];
    function binary(k){ if(k===LV.length) return unary(); let l=binary(k+1);
      while(LV[k].includes(T[p].t)){ const op=T[p++].t, a=l, b=binary(op==='**'?k:k+1);
        if(op==='&&') l=r=>{ const x=a(r); return truthy(x)?b(r):x; }; else if(op==='||') l=r=>{ const x=a(r); return truthy(x)?x:b(r); }; else if(op==='??') l=r=>{ const x=a(r); return x===null||x===undefined?b(r):x; };
        else { const f=BIN[op]; l=r=>f(a(r),b(r)); } } return l; }
    function unary(){
      if(opt('!')){ const e=unary(); return r=>!truthy(e(r)); } if(opt('-')){ const e=unary(); return r=>-num0(e(r)); } if(opt('+')){ const e=unary(); return r=>num0(e(r)); }
      if(at('++')||at('--')){ const d=T[p++].t==='++'?1:-1, ln=line(), e=unary(); if(!e.lv) throw new Err(ln,'++ 用错地方了','Bad ++'); const w=e.lv(ln); return r=>{ const x=num0(e(r))+d; w(r,x); return x; }; }
      const e=postfix(); if(at('++')||at('--')){ const ln=line(), d=T[p++].t==='++'?1:-1; if(!e.lv) throw new Err(ln,'++ 用错地方了','Bad ++'); const w=e.lv(ln); return r=>{ const x=num0(e(r)); w(r,x+d); return x; }; } return e; }
    const args=()=>{ const a=[]; eat('('); while(!at(')')){ a.push(expr()); if(!opt(',')) break; } eat(')'); return a; };
    function postfix(){
      let e=primary();
      for(;;){ const ln=line();
        if(at('.')||at('?.')){ const q=T[p].t==='?.'; p++; if(T[p].t!=='id' && !KEY.has(T[p].t)) throw new Err(ln,'点后面应该是名字','Expected a name after the dot'); const k=T[p++].v, o=e;
          if(at('(')){ const as=args(); const m=Object.prototype.hasOwnProperty.call(ARR,k)?ARR[k]:null;
            e=r=>{ const x=o(r); if(q && (x===null||x===undefined)) return undefined; VM.line=ln; if(Array.isArray(x)){ if(!m) throw new Err(ln,'数组没有 '+k+' 这个功能','Arrays have no '+k+'()'); step(2+x.length); return m(x,as.map(f=>f(r))); }
              if(isObj(x)) return call(x[k],as.map(f=>f(r))); throw new Err(ln,(x===null||x===undefined?'这里是空的，':'')+'没有 .'+k+'() 这个功能','There is no .'+k+'() here'); }; }
          else { e=r=>{ const x=o(r); if(q && (x===null||x===undefined)) return undefined; VM.line=ln; return get(x,k); }; e.lv=()=>(r,v)=>{ VM.line=ln; set(o(r),k,v); }; } }
        else if(at('[')){ p++; const i=expr(), o=e; eat(']'); const key=v=>typeof v==='number'?v:typeof v==='string'?v.slice(0,40):String(v); e=r=>{ VM.line=ln; return get(o(r),key(i(r))); }; e.lv=()=>(r,v)=>{ VM.line=ln; set(o(r),key(i(r)),v); }; }
        else if(at('(')){ const as=args(), f=e; e=r=>{ const fn=f(r); VM.line=ln; return call(fn,as.map(a=>a(r))); }; }
        else return e; } }
    function primary(){ const t=T[p], ln=t.line;
      if(t.t==='num'||t.t==='str'){ p++; const v=t.t==='str'?t.v.slice(0,MAXSTR):t.v; return r=>v; }
      if(t.t==='true'||t.t==='false'){ p++; const v=t.t==='true'; return r=>v; } if(t.t==='null'){ p++; return r=>null; } if(t.t==='undefined'){ p++; return r=>undefined; }
      if(t.t==='('){ p++; const e=expr(); eat(')'); const o=r=>e(r); return o; }
      if(t.t==='['){ p++; const a=[]; while(!at(']')){ if(at('...')) throw new Err(ln,'不支持 ...','... is not supported'); a.push(expr()); if(!opt(',')) break; } eat(']'); return r=>{ step(1+a.length); return mk(a.map(f=>f(r))); }; }
      if(t.t==='{'){ p++; const ks=[]; while(!at('}')){ const k=T[p]; if(!['id','str','num'].includes(k.t) && !KEY.has(k.t)) throw new Err(k.line,'对象写法不对','Bad object literal'); p++; if(at('(')) throw new Err(k.line,'对象里不能写函数简写','Method shorthand is not supported'); if(opt(':')) ks.push([String(k.v).slice(0,40),expr()]); else { const q=lookup(k.v); if(!q) throw new Err(k.line,'没有 '+k.v+' 这个变量','Unknown name '+k.v); ks.push([k.v,readVar(q.h,q.i)]); } if(!opt(',')) break; } eat('}');
        return r=>{ step(1+ks.length); const o=Object.create(null); for(const [k,f] of ks) o[k]=f(r); return mk(o); }; }
      if(t.t==='function'){ p++; if(at('id')) p++; return func('fn'); }
      if(t.t==='id'){ p++;
        if(t.v==='Math'){ eat('.'); const k=T[p++].v; if(Object.prototype.hasOwnProperty.call(MCONST,k)){ const v=MCONST[k]; return r=>v; } if(!Object.prototype.hasOwnProperty.call(MATH,k)) throw new Err(ln,'没有 Math.'+k,'There is no Math.'+k); const as=args(), f=MATH[k]; return r=>{ VM.line=ln; return f(...as.map(a=>num0(a(r)))); }; }
        const q=lookup(t.v); if(q){ const e=readVar(q.h,q.i); e.lv=l=>writeVar(q,l); return e; }
        if(!taken.has(t.v) && Object.prototype.hasOwnProperty.call(VARS,t.v)){ const f=VARS[t.v]; return r=>f(); }
        if(!taken.has(t.v) && Object.prototype.hasOwnProperty.call(API,t.v)){ used.add(t.v); if(!at('(')) throw new Err(ln,t.v+' 是功能，后面要加括号',t.v+' is a function; call it with ()'); const a=API[t.v], as=args(); const f=a.f, c=a.c||3, d=!!a.draw, both=!!a.both, name=t.v;
          return r=>{ const x=as.map(e=>e(r)); VM.line=ln; step(c); if(!both){ if(d && MODE!==1) throw new Err(ln,name+' 是画图用的，只能写在 draw 里',name+' draws; use it inside draw()'); if(!d && MODE===1) throw new Err(ln,name+' 不能写在 draw 里',name+' cannot be used inside draw()'); } return f(...x); }; }
        const later=t.v, fr=sc; pending.push(()=>{ const s0=sc; sc=fr; const z=lookup(later); sc=s0; if(!z) throw new Err(ln,'没有 '+later+' 这个东西（写错名字了，或者游戏没有这个功能）','Unknown name '+later+' (a typo, or the game has no such feature)'); q2=readVar(z.h,z.i); lv2=l=>writeVar(z,l); });
        let q2=null, lv2=null; const e=r=>q2(r); e.lv=l=>{ let w=null; pending.push(()=>{ w=lv2(l); }); return (r,x)=>w(r,x); }; return e; }
      throw new Err(ln,'看不懂这里的 '+(t.v||'代码结尾'),'Unexpected '+(t.v||'end of code')); }
    const pending=[];                                    // 先用后定义的名字（函数写在后面），等全部读完再接上

    /* 语句 */
    const seq=list=>{ const n=list.length; return n===1 ? list[0] : r=>{ for(let i=0;i<n;i++){ const s=list[i](r); if(s) return s; } return 0; }; };
    function block(){ eat('{'); const o=inBlock(()=>{ const l=[]; while(!at('}')){ if(at('end')) throw new Err(line(),'少了一个 }','Missing }'); const s=stmt(); if(s) l.push(s); } return l; }); eat('}'); return o.length?seq(o):r=>0; }
    const body=()=> at('{') ? block() : inBlock(()=>stmt()||(r=>0));
    function decl(){ const konst=T[p++].t==='const', out=[]; do{ const id=T[p]; if(id.t==='['||id.t==='{') throw new Err(id.line,'不支持解构写法，一个一个取','Destructuring is not supported'); eat('id'); let e=null; if(opt('=')) e=assign(); else if(konst) throw new Err(id.line,'const 要给初始值','const needs a value'); const s=declare(id.v,id.line,konst), i=s.i; out.push(e?r=>{ r.v[i]=e(r); return 0; }:r=>{ r.v[i]=undefined; return 0; }); } while(opt(',')); return seq(out); }
    function stmt(){ const t=T[p], ln=t.line;
      if(opt(';')) return null;
      if(t.t==='{') return block();
      if(t.t==='let'||t.t==='const'||t.t==='var'){ const d=decl(); opt(';'); return r=>{ VM.line=ln; step(1); return d(r); }; }
      if(t.t==='function'){ p++; const id=eat('id'), s=declare(id.v,id.line), f=func(id.v), i=s.i; const o=r=>{ r.v[i]=f(r); return 0; }; o.hoist=true; return o; }
      if(t.t==='if'){ p++; eat('('); const c=expr(); eat(')'); const a=body(); let b=null; if(opt('else')) b=body(); return r=>{ VM.line=ln; step(1); return truthy(c(r)) ? a(r) : b ? b(r) : 0; }; }
      if(t.t==='while'){ p++; eat('('); const c=expr(); eat(')'); const b=body(); return r=>{ while((VM.line=ln,step(1),truthy(c(r)))){ const s=b(r); if(s===1) break; if(s===3) return 3; } return 0; }; }
      if(t.t==='for'){ p++; eat('('); return inBlock(()=>{
          if((at('let')||at('const')||at('var')) && T[p+1].t==='id' && T[p+2].t==='of'){ p++; const id=eat('id'), i=declare(id.v,id.line).i; eat('of'); const l=expr(); eat(')'); const b=body();
            return r=>{ const a=l(r); VM.line=ln; if(!Array.isArray(a)) throw new Err(ln,'for…of 后面要是一个列表','for…of needs a list'); for(const x of a.slice()){ step(1); r.v[i]=x; const s=b(r); if(s===1) break; if(s===3) return 3; } return 0; }; }
          let a=null,c=null,u=null; if(!at(';')) a=(at('let')||at('const')||at('var'))?decl():(e=>r=>{ e(r); return 0; })(expr()); eat(';'); if(!at(';')) c=expr(); eat(';'); if(!at(')')) u=expr(); eat(')'); const b=body();
          return r=>{ if(a) a(r); for(;;){ VM.line=ln; step(1); if(c && !truthy(c(r))) break; const s=b(r); if(s===1) break; if(s===3) return 3; if(u) u(r); } return 0; }; }); }
      if(t.t==='return'){ p++; if(!sc.fn.up) throw new Err(ln,'return 只能写在函数里','return belongs inside a function'); const e=(at(';')||at('}')||T[p].line!==ln)?null:expr(); opt(';'); return r=>{ r.ret=e?e(r):undefined; return 3; }; }
      if(t.t==='break'){ p++; opt(';'); return r=>1; } if(t.t==='continue'){ p++; opt(';'); return r=>2; }
      const e=expr(); if(!at(';') && !at('}') && !at('end') && T[p].line===T[p-1].line) throw new Err(line(),'看不懂这里的 '+T[p].v,'Unexpected '+T[p].v); opt(';'); return r=>{ VM.line=ln; step(1); e(r); return 0; }; }

    /* 最外层：hero({...})、变量、函数 */
    let head=null; const top=[], fns=[];
    while(!at('end')){ const t=T[p];
      if(t.t==='id' && t.v==='hero' && T[p+1].t==='('){ if(head) throw new Err(t.line,'hero({...}) 只能写一次','Write hero({...}) only once'); p+=2; head=literal(); eat(')'); opt(';'); if(!head || typeof head!=='object' || Array.isArray(head)) throw new Err(t.line,'hero 里要写 {...}','hero needs {...}'); continue; }
      if(!['let','const','var','function',';'].includes(t.t)) throw new Err(t.line,'最外层只能写 hero({...})、变量和函数。要做的事放进 tick 里','Only hero({...}), variables and functions are allowed at the top level; put actions inside tick()');
      const s=stmt(); if(s) (s.hoist?fns:top).push(s); }
    for(const f of pending) f();
    if(!head) throw new Err(1,'缺少 hero({ name:..., hp:... })','Missing hero({ name:..., hp:... })');
    const hooks={}; for(const h of HOOKS){ const v=root.vars.get(h); if(v && (!LATER.has(h) || T.some((q,i)=>q.t==='function' && T[i+1].v===h))) hooks[h]=v.i; }
    if(hooks.tick===undefined) throw new Err(1,'缺少 function tick(dt){...}，机制要写在里面','Missing function tick(dt){...}; the mechanic goes in it');
    return { head, used, size:root.fn.size, init:r=>{ for(const f of fns) f(r); for(const f of top) f(r); }, hooks };
    // hero({...}) 里只认常数：文字、数字、true/false、数组
    function literal(){ const t=T[p]; if(t.t==='str'||t.t==='num'){ p++; return t.v; } if(t.t==='-'){ p++; return -eat('num').v; } if(t.t==='true'||t.t==='false'){ p++; return t.t==='true'; }
      if(t.t==='['){ p++; const a=[]; while(!at(']')){ a.push(literal()); if(!opt(',')) break; } eat(']'); return a; }
      if(t.t==='{'){ p++; const o=Object.create(null); while(!at('}')){ const k=T[p++]; if(!['id','str'].includes(k.t)) throw new Err(k.line,'hero 里的写法不对','Bad entry in hero'); eat(':'); o[k.v]=literal(); if(!opt(',')) break; } eat('}'); return o; }
      throw new Err(t.line,'hero 里只能写文字、数字、true/false','hero may only hold text, numbers and true/false'); }
  }

  /* ---------------- 角色的外壳：代码里拿到的 me、敌人都是它 ---------------- */
  class Unit{ constructor(f){ this.f=f; } }
  const wrap=f=> f ? (f._u || (f._u=new Unit(f))) : null;
  const n=(v,lo,hi,d)=>{ v=Number(v); if(!isFinite(v)) v=d; return v<lo?lo:v>hi?hi:v; };
  const UG={ x:f=>f.x, y:f=>f.y, vx:f=>f.vx, vy:f=>f.vy, r:f=>f.r, hp:f=>Math.max(0,f.hp), maxHp:f=>f.maxHp, shield:f=>f.shield, speed:f=>f.curSpeed(), facing:f=>Math.atan2(f.vy,f.vx), alive:f=>f.hp>0,
    summon:f=>!!f.isSummon, mine:f=>f.owner===VM.f, clone:f=>f!==VM.f && !!f.sk.vm && f.sk.vm.fam===VM.fam, name:f=>f.c.name, enemy:f=>f.team!==VM.f.team, stunned:f=>f.stunT>0, slowed:f=>f.slowT>0, silenced:f=>f.silT>0, burning:f=>f.dotT>0, dodging:f=>f.dodgeT>0, boosted:f=>f.boT>0,
    data:f=>{ let o=VM.data.get(f); if(!o){ o=Object.create(null); VM.data.set(f,o); } return o; } };       // 记在某个角色身上的小本子（叠了几层之类），每份代码各记各的
  const MG={ power:v=>v.power, haste:v=>v.haste, ram:v=>v.ram, taken:v=>v.f.takeMul, crit:v=>v.f.critChance, player:v=>!!v.f.player, size:v=>v.f.r/v.r0, gen:v=>v.gen };
  const MS={ power:(v,x)=>{ v.power=n(x,0,8,1); v.f.dmgMult=v.power; }, haste:(v,x)=>{ v.haste=n(x,0,3,1); v.f.speed=v.speed0*v.haste; }, ram:(v,x)=>{ v.ram=n(x,0,6,1); v.f.contact=v.f.baseContact*v.ram; },
    taken:(v,x)=>{ v.f.takeMul=n(x,0.2,3,1); }, crit:(v,x)=>{ v.f.critChance=n(x,0,1.5,0.15); }, size:(v,x)=>{ v.f.r=v.r0*n(x,0.6,1.8,1); confine(v.f); } };
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  function unitGet(u,k){ if(own(UG,k)) return UG[k](u.f); if(own(MG,k)){ if(u.f!==VM.f) throw new Err(VM.line,'.'+k+' 只有自己（me）有','.'+k+' only exists on me'); return MG[k](VM); } throw new Err(VM.line,'角色没有 .'+k,'Units have no .'+k); }
  function unitSet(u,k,v){ if(u.f===VM.f && own(MS,k)){ MS[k](VM,v); return; }
    throw new Err(VM.line, own(UG,k) ? '.'+k+' 不能直接改，用 hit / heal / boost / grow / moveTo 这些功能' : '角色没有 .'+k+' 可以改', own(UG,k) ? '.'+k+' cannot be set directly; use hit / heal / boost / grow / moveTo and so on' : 'There is no settable .'+k); }
  const U=(u,must)=>{ if(u instanceof Unit) return u.f; if(must===0) return null; throw new Err(VM.line,'这里要给一个角色（比如 me 或 nearest() 的结果），先判断有没有目标','A unit is needed here (me, or what nearest() returned); check that there is a target first'); };
  const COL=(c,d)=> typeof c==='string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c : d;
  const rgb=h=>parseInt(h.slice(1,3),16)+','+parseInt(h.slice(3,5),16)+','+parseInt(h.slice(5,7),16);

  /* ---------------- 代码里能用的功能 ---------------- */
  const VARS={ me:()=>wrap(VM.f), shared:()=>VM.fam.data, time:()=>VM.time, W:()=>W, H:()=>H };
  const DMG=v=>n(v,0,300,0)*VM.power*(VM.f.c.atkMul||1);
  const foes=()=>VM.f.enemies();
  const afterHit=(e)=>{ if(e.hp<=0 && !e._scd){ e._scd=true; VM.ev.push(['kill',wrap(e)]); } };
  const single=(e,v)=>{ if(!e.alive() || e.team===VM.f.team) return false; const ok=hitSingle(e,v,VM.f); if(ok) afterHit(e); return ok; };
  const splash=(e,v)=>{ hurt(e, rollDmg(v,VM.f)); afterHit(e); };
  const addFx=o=>{ if(headless) return; o.born=battleT; FXS.push(o); if(FXS.length>80) FXS.shift(); };
  const best=(list,key)=>{ let b=null,v=1e18; for(const e of list){ const k=key(e); if(k<v){ v=k; b=e; } } return wrap(b); };
  const d2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  // 血量上限的边界：不管怎么涨怎么削，都离开局时不太远，不会出现 1 滴血或者几万血
  const cap0=f=> f.mh0===undefined ? (f.mh0=f.maxHp) : f.mh0;
  const addMax=(f,x,own)=>{ const b=cap0(f), me=own===undefined ? f===VM.f : own, lo=Math.min(f.maxHp, Math.max(Math.min(20,b), b*(me?0.3:0.4))), hi=Math.max(f.maxHp, Math.min(1500, b*(me?4:2)));
    const m=Math.max(lo,Math.min(hi,f.maxHp+x)), d=m-f.maxHp; f.maxHp=m; f.hp=Math.min(m, d>0 && f.hp>0 ? f.hp+d : f.hp); };
  const kin=()=>fighters.concat(pendingSpawns).filter(u=>u.sk.vm && u.sk.vm.fam===VM.fam && u.alive());
  const mineOnly=(u,what)=>{ if(u===VM.f || u.owner===VM.f) return u; throw new Err(VM.line,what+' 只能指挥自己和自己召唤的','You can only '+what+' yourself and your own summons'); };
  const API={
    // 找人
    nearest:{c:6,both:1,f:(p)=>{ const o=p===undefined||p===null?VM.f:P(p); return best(foes(),e=>d2(e,o)); }}, weakest:{c:6,both:1,f:()=>best(foes(),e=>e.hp)}, farthest:{c:6,both:1,f:()=>best(foes(),e=>-d2(e,VM.f))},
    enemies:{c:8,both:1,f:(r,p)=>{ const o=p===undefined||p===null?VM.f:P(p); return foes().filter(e=>r===undefined || d2(e,o)<n(r,0,2000,0)+e.r).map(wrap); }}, allies:{c:8,both:1,f:()=>fighters.filter(e=>e.alive() && e.team===VM.f.team && e!==VM.f).map(wrap)}, clones:{c:8,both:1,f:()=>kin().filter(u=>u!==VM.f).map(wrap)}, summons:{c:8,both:1,f:()=>fighters.concat(pendingSpawns).filter(u=>u.owner===VM.f && u.alive()).map(wrap)},
    dist:{both:1,f:(a,b)=>d2(P(a),P(b))}, angle:{both:1,f:(a,b)=>{ const p=P(a),q=P(b); return Math.atan2(q.y-p.y,q.x-p.x); }},
    // 出手时机
    cast:{f:s=>{ VM.castMax=n(s,0.1,60,1); if(VM.castT>0 || !okCast(VM.f)) return false; if(VM.f.player) VM.f.castQueued=false; VM.castT=VM.castMax; return true; }},
    cd:{f:(name,s)=>{ const k=String(name).slice(0,20); if((VM.cds[k]||0)>0) return false; if(!(k in VM.cds) && Object.keys(VM.cds).length>=20) return false; VM.cds[k]=n(s,0.02,120,1); return true; }},
    rand:{f:(a,b)=>{ a=a===undefined?0:n(a,-1e6,1e6,0); b=b===undefined?1:n(b,-1e6,1e6,1); return a+Math.random()*(b-a); }}, chance:{f:p=>Math.random()<n(p,0,1,0)},
    // 伤害
    hit:{c:8,f:(u,v)=>single(U(u),DMG(v))},
    area:{c:14,f:(x,y,r,v)=>{ x=n(x,-999,9999,0); y=n(y,-999,9999,0); r=n(r,0,400,0); const o=[], q=DMG(v); for(const e of foes()) if(Math.hypot(e.x-x,e.y-y)<r+e.r){ if(q>0) splash(e,q); o.push(wrap(e)); } return o; }},
    line:{c:14,f:(x1,y1,x2,y2,w,v)=>{ x1=n(x1,-999,9999,0); y1=n(y1,-999,9999,0); x2=n(x2,-999,9999,0); y2=n(y2,-999,9999,0); w=n(w,0,200,10); const o=[], q=DMG(v), dx=x2-x1, dy=y2-y1, l=dx*dx+dy*dy||1;
      for(const e of foes()){ const t=Math.max(0,Math.min(1,((e.x-x1)*dx+(e.y-y1)*dy)/l)); if(Math.hypot(e.x-x1-dx*t,e.y-y1-dy*t)<w/2+e.r){ if(q>0) splash(e,q); o.push(wrap(e)); } } return o; }},
    burn:{f:(u,v,s)=>{ const e=U(u); e.dot=DMG(v); e.dotT=n(s,0,10,0); }},
    // 控制
    slow:{f:(u,m,s)=>{ const e=U(u); if(e.c.unstoppable) return; e.slowMul=n(m,0.1,1,0.6); e.slowT=n(s,0,6,0); }}, stun:{f:(u,s)=>{ const e=U(u); if(!e.c.unstoppable) e.stunT=Math.max(e.stunT,n(s,0,2.5,0)); }},
    silence:{f:(u,s)=>{ const e=U(u); if(!e.c.unstoppable) e.silT=Math.max(e.silT,n(s,0,3,0)); }}, confuse:{f:(u,s)=>{ const e=U(u); if(!e.c.unstoppable) e.confT=Math.max(e.confT||0,n(s,0,3,0)); }},
    push:{f:(u,a,d,s)=>{ const e=U(u); if(!e.c.unstoppable || e===VM.f) knockback(e,n(a,-1e4,1e4,0),n(d,-400,400,0),n(s,0.05,1.5,0.2)); }},
    pull:{f:(u,x,y,sp,dt)=>{ const e=U(u); if(e.c.unstoppable) return; x=n(x,0,W,e.x); y=n(y,0,H,e.y); const d=Math.hypot(x-e.x,y-e.y), m=Math.min(d,n(sp,0,600,0)*n(dt,0,0.1,0)); if(d>0.01){ e.x+=(x-e.x)/d*m; e.y+=(y-e.y)/d*m; confine(e); } }},
    // 临时增减益：谁都能给，敌人自己队友都行。同一个人身上只留最新的一份
    boost:{c:5,f:(u,o,s)=>{ const e=U(u); o=isObj(o)?o:{}; let v=n(o.speed,0.3,2,1); if(e.c.unstoppable && e.team!==VM.f.team) v=Math.max(1,v); e.boS=v; e.boP=n(o.power,0.4,2,1); e.boK=n(o.taken,0.5,2,1); e.boT=n(s,0,10,3); }},
    // 自己和队友
    heal:{f:(u,v)=>{ const e=U(u); if(e.team!==VM.f.team || (e.hp<=0 && e!==VM.f)) return; if(e.hp<=0){ if(!VM.dying || VM.fam.lives>=3) return; VM.fam.lives++; e.hp=0; } e.hp=Math.min(e.maxHp,e.hp+n(v,0,400,0)); }},
    shield:{f:(u,v)=>{ const e=U(u); if(e.team!==VM.f.team) return; const x=n(v,0,300,0); e.maxShield=Math.max(e.maxShield,x); e.shield=Math.max(e.shield,x); }},
    grow:{f:(v,u)=>{ const f=u===undefined||u===null?VM.f:U(u); if(f.hp<=0) return; const x=n(v,-200,200,0); addMax(f,x); }},
    pay:{f:v=>{ const f=VM.f; f.hp=Math.max(1,f.hp-n(v,0,400,0)); }}, dodge:{f:s=>{ VM.f.dodgeT=Math.max(VM.f.dodgeT,n(s,0,2,0)); }}, cleanse:{f:()=>{ const f=VM.f; f.slowT=f.dotT=f.silT=f.confT=0; f.dot=0; }},
    // 移动
    moveTo:{f:(x,y,u)=>{ const f=u===undefined||u===null?VM.f:U(u); if(f!==VM.f && f.c.unstoppable) return; f.x=n(x,f.r,W-f.r,f.x); f.y=n(y,f.r,H-f.r,f.y); confine(f); resolveObstacles(f); }}, dash:{f:(a,d,s)=>{ knockback(VM.f,n(a,-1e4,1e4,0),n(d,0,900,0),n(s,0.05,1.5,0.2)); }},
    walk:{f:(a,u)=>{ const f=u===undefined||u===null?VM.f:mineOnly(U(u),L('walk','move')), v=a===null||a===undefined?null:n(a,-1e4,1e4,0); if(f===VM.f) VM.go=v; else f.go=v===null?undefined:v; }},
    // 召唤和飞行物
    shoot:{c:10,f:(to,o)=>{ const f=VM.f; if(VM.shots.length>=60) return; o=isObj(o)?o:{}; let a; if(to instanceof Unit) a=Math.atan2(to.f.y-n(o.y,0,H,f.y),to.f.x-n(o.x,0,W,f.x)); else a=n(to,-1e4,1e4,0); const sp=n(o.speed,40,1200,380);
      VM.shots.push({x:n(o.x,0,W,f.x),y:n(o.y,0,H,f.y),a,sp,v:DMG(o.dmg===undefined?10:o.dmg),r:n(o.size,2,40,5),t:n(o.life,0.05,8,2.5),h:n(o.homing,0,12,0),pierce:o.pierce===true,wall:o.ghost===true,col:COL(o.color,f.c.color||'#ffffff'),tag:typeof o.tag==='string'?o.tag:'',seen:[]}); }},
    summon:{c:20,f:o=>{ const f=VM.f; o=isObj(o)?o:{}; if(fighters.concat(pendingSpawns).filter(u=>u.owner===f && u.alive()).length>=n(o.max,1,8,3)) return false; const T=(v,list,d)=>list.includes(v)?v:d, nmS=(typeof o.name==='string' && o.name.replace(/[<>&"'`\\\u0000-\u001f]/g,'').slice(0,10)) || L('召唤物','Summon');
      const c={id:'sc_unit', name:nmS, src:'', size:T(o.size,['小','中','大'],'小'), hpRaw:n(o.hp,1,300,50), speed:T(o.speed,['慢','中','快'],'中'), contactRaw:n(o.dmg,0,60,6)*(f.c.atkMul||1), color:COL(o.color,f.c.color), emblem:EMBLEMS[o.emblem]&&own(EMBLEMS,o.emblem)?o.emblem:'dot', skill:{type:'none'}, desc:'', i18n:{name:nmS,src:'',desc:''}};
      if(o.still===true) c.speedMul=0.0001; const m=new Fighter(c,f.team,n(o.x,20,W-20,f.x+Math.random()*50-25),n(o.y,20,H-20,f.y+Math.random()*50-25)); m.isSummon=true; m.summonLife=n(o.life,0.5,30,8); m.owner=f; spawnUnit(m); if(o.think instanceof Fn) VM.think.set(m,o.think); return wrap(m); }},
    // 借技能：把某个角色的技能挂在自己（或者自己的召唤物）身上，按强度打折。见下面的「分灵」
    copySkill:{c:150,f:(who,o)=>{ o=isObj(o)?o:{}; const c=whose(who); if(!c || VM.f.hp<=0) return false; const on=o.on===undefined||o.on===null?VM.f:U(o.on); if(on!==VM.f && (on.owner!==VM.f || !on.alive())) return false;
      const T=o.time===undefined?1e9:n(o.time,0.5,600,10), old=VM.ghosts.find(q=>q.id===c.id && q.on===on); if(old){ old.t=T; return true; }
      const used=VM.ghosts.reduce((s,q)=>s+q.k,0), k=Math.min(n(o.power,0.05,1,1),1.5-used); if(VM.ghosts.length>=8 || k<0.049) return false;
      const q=conjure(c,k,on,VM.f); q.t=T; q.move=o.move===undefined ? k>=0.5 : o.move===true; VM.ghosts.push(q); return true; }},
    dropSkill:{f:(who)=>{ const c=who===undefined||who===null?null:whose(who); for(const q of VM.ghosts) if(!c || q.id===c.id) q.t=0; }},
    heroes:{c:90,both:1,f:()=>mk(ROSTER.filter(c=>!c.custom && canCopy(c)).map(c=>c.name))},
    // 换个样子：只换颜色和图腾
    look:{f:(who)=>{ const c=who===undefined||who===null?null:who instanceof Unit?who.f.c:whose(who); VM.f.skin=c?{color:c.color,emblem:c.emblem}:undefined; }},
    // 分身：分走自己一部分血，跑同一份代码。血量守恒（两边的血和上限加起来等于原来的），全部倒下才算输
    split:{c:120,f:o=>{ const f=VM.f; o=isObj(o)?o:{}; const all=kin(), k=n(o.hp,0.1,0.9,0.5); if(f.hp<=0 || all.length>=n(o.max,2,8,4) || VM.fam.n>=40 || fighters.length+pendingSpawns.length>=90 || Math.min(f.hp*k,f.hp*(1-k))<4) return null;
      const g=o.angle===undefined ? Math.random()*6.2832 : n(o.angle,-1e4,1e4,0), d=n(o.dist,0,200,f.r*2), u=new Fighter(f.c,f.team,Math.max(f.r,Math.min(W-f.r,f.x+Math.cos(g)*d)),Math.max(f.r,Math.min(H-f.r,f.y+Math.sin(g)*d))), b=cap0(f);
      u.maxHp=f.maxHp*k; u.hp=f.hp*k; u.mh0=b*k; f.maxHp*=1-k; f.hp*=1-k; f.mh0=b*(1-k); u.shield=u.maxShield=0; u.revives=99;            // 整个人复活过的次数不能靠分身刷
      for(const q of ['speed','dmgMult','contact','baseContact','critChance','critMult','takeMul','r','ud','tb','sap','realm','boT','boS','boP','boK']) u[q]=f[q];
      u.vx=Math.cos(g)*f.speed; u.vy=Math.sin(g)*f.speed; VM.fam.n++; confine(u); resolveObstacles(u); u.sk.vm=twin(VM,u); spawnUnit(u); return wrap(u); }},
    // 时光倒流：整个战场（或指定的一个）回到 s 秒前。自己代码里的变量和成长不倒流，不然会一直倒下去
    rewind:{c:200,f:(s,u)=>{ const o=u===undefined||u===null?null:U(u), h=worldAt(n(s,0.2,5,2),VM.from); if(!h) return false; worldRestore(h,VM.f,o); if(!o) VM.shots=[]; VM.from=battleT; return true; }},
    // 特效：出手那一下的画面，自己会消失
    fx:{f:(k,x,y,a,b,c)=>{ if(!own(FXD,k)) throw new Err(VM.line,'没有 '+k+' 这种特效，可以用 '+Object.keys(FXD).join('、'),'No effect called '+k+'; use '+Object.keys(FXD).join(', ')); addFx({k,x:n(x,-999,9999,0),y:n(y,-999,9999,0),a:n(a,-9999,9999,0),b:n(b,-9999,9999,0),col:COL(typeof a==='string'?a:typeof b==='string'?b:c,VM.f.c.color||'#ffffff'),sd:battleT*7}); }},
    // 画图：只能在 draw 里用
    circle:{draw:1,f:(x,y,r,col,al)=>{ const c=CT; c.globalAlpha=n(al,0,1,1); c.fillStyle=COL(col,'#ffffff'); c.beginPath(); c.arc(n(x,-999,9999,0),n(y,-999,9999,0),n(r,0,600,5),0,6.2832); c.fill(); }},
    ring:{draw:1,f:(x,y,r,col,w,al)=>{ const c=CT; c.globalAlpha=n(al,0,1,1); c.strokeStyle=COL(col,'#ffffff'); c.lineWidth=n(w,0.5,40,2); c.beginPath(); c.arc(n(x,-999,9999,0),n(y,-999,9999,0),n(r,0,600,5),0,6.2832); c.stroke(); }},
    arc:{draw:1,f:(x,y,r,a0,a1,col,w,al)=>{ const c=CT; c.globalAlpha=n(al,0,1,1); c.strokeStyle=COL(col,'#ffffff'); c.lineWidth=n(w,0.5,40,2); c.beginPath(); c.arc(n(x,-999,9999,0),n(y,-999,9999,0),n(r,0,600,5),n(a0,-1e4,1e4,0),n(a1,-1e4,1e4,0)); c.stroke(); }},
    stroke:{draw:1,f:(x1,y1,x2,y2,col,w,al)=>{ const c=CT; c.globalAlpha=n(al,0,1,1); c.strokeStyle=COL(col,'#ffffff'); c.lineWidth=n(w,0.5,40,2); c.lineCap='round'; c.beginPath(); c.moveTo(n(x1,-999,9999,0),n(y1,-999,9999,0)); c.lineTo(n(x2,-999,9999,0),n(y2,-999,9999,0)); c.stroke(); }},
    poly:{draw:1,c:12,f:(pts,col,al)=>{ if(!Array.isArray(pts)||pts.length<3) return; const c=CT; c.globalAlpha=n(al,0,1,1); c.fillStyle=COL(col,'#ffffff'); c.beginPath(); pts.slice(0,60).forEach((p,i)=>{ if(Array.isArray(p)) c[i?'lineTo':'moveTo'](n(p[0],-999,9999,0),n(p[1],-999,9999,0)); }); c.closePath(); c.fill(); }},
    bolt:{draw:1,c:12,f:(x1,y1,x2,y2,col,al)=>{ FX.bolt(CT,n(x1,-999,9999,0),n(y1,-999,9999,0),n(x2,-999,9999,0),n(y2,-999,9999,0),rgb(COL(col,'#aaddff')),n(al,0,1,1),1,2.4); }},
    sword:{draw:1,c:8,f:(x,y,a,len,col,al)=>{ FX.sword(CT,n(x,-999,9999,0),n(y,-999,9999,0),n(a,-1e4,1e4,0),n(len,4,300,40),rgb(COL(col,'#ddeeff')),n(al,0,1,1)); }},
    text:{draw:1,c:8,f:(x,y,s,col,size,al)=>{ const c=CT; c.globalAlpha=n(al,0,1,1); c.fillStyle=COL(col,'#ffffff'); c.font='bold '+n(size,8,40,13)+'px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(typeof s==='number'?String(Math.round(s*100)/100):String(typeof s==='string'?s:'').slice(0,16),n(x,-999,9999,0),n(y,-999,9999,0)); }},
    star:{draw:1,c:8,f:(x,y,r,col,rot,al)=>{ FX.star(CT,n(x,-999,9999,0),n(y,-999,9999,0),n(r,1,200,10),rgb(COL(col,'#ffffff')),n(al,0,1,1),n(rot,-1e4,1e4,0),5); }}
  };
  /* ---------------- 分灵：借别人的技能 ----------------
     借来的技能由一个看不见的 Fighter（分灵）来跑，它不在 fighters 里：谁也打不到它、选不中它，也不算人头。
     每一步先把它摆到宿主身上，跑完技能再把结果按强度 k 搬回来：它回的血、加的盾、变快变硬算宿主的；它给敌人上的控制、削的上限打折。
     伤害用强制平衡那套整体乘 k（scaleSkill）。靠倒流时间、改写生死、拉进另一个空间的技能借不了。 */
  const NOCOPY=new Set(['none','chronoCicada','rewind','ghostRealm','defiant','otherSelf']);
  const canCopy=c=>{ if(!c || !c.skill || !SKILLS[c.skill.type] || NOCOPY.has(c.skill.type)) return false; if(c.skill.type!=='script') return true; try{ const u=compile(c.skill.code).used; return !u.has('split') && !u.has('rewind') && !u.has('copySkill'); }catch(e){ return false; } };
  const whose=w=>{ let c=null; if(w instanceof Unit) c=ROSTER.find(x=>x.id===w.f.c.id)||null; else if(typeof w==='string' && w){ const B=ROSTER.filter(x=>!x.custom); c=B.find(x=>x.id===w||x.name===w)||B.find(x=>x.name.startsWith(w))||null; if(!c) throw new Err(VM.line,'没有叫 '+w+' 的内置角色','No built-in hero called '+w); } else throw new Err(VM.line,'这里要给一个角色或者内置角色的名字','Give a unit or the name of a built-in hero'); return canCopy(c)?c:null; };
  const lent=new Map();
  function conjure(c,k,on,owner){ const key=c.id+'|'+k.toFixed(3); let h=lent.get(key); if(!h){ h=JSON.parse(JSON.stringify(c)); for(const q of ['revive','unstoppable','mechanic','mechParams','regen','resist','capHit','luckDodge']) delete h[q]; scaleSkill(h,k*(c.atkMul||1)); if(lent.size>200) lent.clear(); lent.set(key,h); }
    const g=new Fighter(h,owner.team,on.x,on.y); g.ghost=true; g.isSummon=true; g.owner=owner; g.maxHp=on.maxHp; g.hp=on.hp; g.r=on.r; return { g, id:c.id, c, k, on, t:0, move:false, c0:g.contact, v0:g.speed, born:battleT }; }
  const PEN=['stunT','silT','confT','slowT','cdSlowT'];
  function haunt(vm,q,dt){ const f=vm.f, on=q.on, g=q.g, k=q.k; q.t-=dt; const live=f.alive() && on.alive() && q.t>0;
    if(!live){ g.hp=0; try{ const d=g.c.def; if(d.tickAlways) d.tickAlways(g,dt,g.c.skill); }catch(e){} for(const u of fighters) if(u.owner===g && u.isSummon) u.hp=0; return false; }
    g.x=on.x; g.y=on.y; g.vx=on.vx; g.vy=on.vy; if(q.mh!==undefined){ g.maxHp=Math.max(10,g.maxHp+on.maxHp-q.mh); g.hp=Math.max(1,Math.min(g.maxHp,g.hp+on.hp-q.hp)); }      // 只传变化量：直接抄宿主的血，攒怨气、挨打触发的技能会以为自己一直在掉血
    g.realm=on.realm; g.ud=on.ud; g.tb=on.tb; g.weak=on.weak; g.sap=on.sap; g.auraBuff=on.auraBuff; g.erode=on.erode; g.boT=on.boT; g.boP=on.boP; g.critMult=on.critMult; g.kb=null; g.team=on.team; if(g.shield>0 && q.sh) g.shield=Math.min(g.shield,on.shield/k);
    if(g.c.growth){ g.dmgMult=1+Math.min(g.c.growth.max,(battleT-q.born)*g.c.growth.rate); }
    for(const z in g.cd) if(g.cd[z]>0) g.cd[z]=Math.max(0,g.cd[z]-dt); for(const z in g.sk.swordCd) if(g.sk.swordCd[z]>0) g.sk.swordCd[z]=Math.max(0,g.sk.swordCd[z]-dt); if(g.dodgeT>0) g.dodgeT-=dt; if(g.counterT>0) g.counterT-=dt;
    const es=fighters.filter(e=>e.team!==on.team && e.hp>0), was=es.map(e=>[e.hp+e.shield,e.maxHp,e.sap,e.kb,PEN.map(z=>e[z]||0)]), cnt=new Set(fighters), hp=g.hp, mh=g.maxHp, sh=g.shield, dg=g.dodgeT, bl=g.blocks, x=g.x, y=g.y, vx=g.vx, vy=g.vy, d=g.c.def;
    try{ if(on.stunT<=0 && on.silT<=0) tickSkill(g,on.cdSlowT>0?dt*on.cdSlowMul:dt); if(d.tickAlways){ dmgK=g.c.atkMul||1; d.tickAlways(g,dt,g.c.skill); } }catch(e){ dmgK=1; if(!headless) console.warn(q.id,e); return false; } dmgK=1;
    es.forEach((e,i)=>{ const w=was[i], cap=e.maxHp*(k<1?0.5*k:1), lost=w[0]-(e.hp+e.shield); if(k<1 && lost>cap) e.hp+=lost-cap;                       // 秒杀、斩杀这种不按伤害算的：强度不满就一下最多打掉一截
      if(k<1){ PEN.forEach((z,j)=>{ if((e[z]||0)>w[4][j]) e[z]=w[4][j]+(e[z]-w[4][j])*k; }); if(e.maxHp<w[1]) e.maxHp=w[1]-(w[1]-e.maxHp)*k; if(e.sap>w[2]) e.sap=w[2]+(e.sap-w[2])*k; if(e.kb && e.kb!==w[3]){ e.kb.vx*=k; e.kb.vy*=k; } }
      if(e.hp<=0 && !e._scd){ e._scd=true; vm.ev.push(['kill',wrap(e)]); } });
    for(const u of fighters.concat(pendingSpawns)) if(!cnt.has(u) && u.team===on.team){ u.isSummon=true; if(!u.owner) u.owner=g; if(k<1){ u.maxHp*=k; u.hp*=k; u.contact*=k; u.baseContact*=k; } }
    if(g.maxHp>mh+0.01) addMax(on,(g.maxHp-mh)*k,on===f); const dh=g.hp-hp-(g.maxHp-mh>0?g.maxHp-mh:0); if(dh>0) on.hp=Math.min(on.maxHp,on.hp+dh*k); else if(dh<0) on.hp=Math.max(1,on.hp+dh*k);
    if(g.shield>sh){ q.sh=true; const c=Math.max(on.maxShield,g.maxShield*k); on.maxShield=c; on.shield=Math.min(c,on.shield+(g.shield-sh)*k); }
    q.hp=on.hp; q.mh=on.maxHp;
    if(g.dodgeT>dg) on.dodgeT=Math.max(on.dodgeT,g.dodgeT*k); if(g.blocks>bl && k>=0.5) on.blocks+=g.blocks-bl;
    if(q.move){ if(g.x!==x || g.y!==y){ on.x=g.x; on.y=g.y; confine(on); resolveObstacles(on); } if(g.kb) on.kb=g.kb; if(g.vx!==vx || g.vy!==vy){ on.vx=g.vx; on.vy=g.vy; } }
    return true; }
  // 借来的技能让宿主变快、变硬、撞得更疼、会反伤的部分：每一步重新汇总
  function blend(vm){ const by=new Map(); for(const q of vm.ghosts){ const g=q.g, m=by.get(q.on)||{s:1,c:1,t:1,r:0,d:0}, mix=v=>1+(Math.max(0.3,Math.min(3,v))-1)*q.k; by.set(q.on,m); m.s*=mix(g.speed/q.v0); m.c*=q.c0>0 ? mix(g.contact/q.c0) : 1; m.t*=mix(g.takeMul); m.r+=((g.c.reflect||0)+(g.counterT>0?(g.c.counterRatio||1):0))*q.k; m.d+=(q.c.luckDodge||0)*q.k; }
    for(const u of vm.host) if(!by.has(u)) u.gx=undefined; vm.host=[...by.keys()]; for(const [u,m] of by){ m.s=Math.min(2,m.s); m.c=Math.min(3,m.c); m.t=Math.max(0.4,m.t); m.d=Math.min(0.35,m.d); u.gx=m; } }
  function ghostArt(ctx,over){ for(const f of fighters){ const vm=f.sk.vm; if(!vm || !vm.ghosts.length || !f.alive()) continue; for(const q of vm.ghosts){ const g=q.g; if(!q.on.alive() || g.hp<=0) continue; g.x=q.on.x; g.y=q.on.y; ctx.save(); try{ if(!over) skillArt(g,g.c.skill,q.k>=0.5); else { if(q.k>=0.5) FX.front(ctx,g); if(g.c.def.drawOver) g.c.def.drawOver(g,ctx,g.c.skill); } }catch(e){} ctx.restore(); } } }
  const P=v=>{ if(v instanceof Unit) return v.f; if(isObj(v) || Array.isArray(v)) return {x:n(Array.isArray(v)?v[0]:v.x,-9999,9999,0), y:n(Array.isArray(v)?v[1]:v.y,-9999,9999,0)}; return U(v); };
  const LATER=new Set(['copySkill','dropSkill','heroes','look','shared','clones','summons','boost','split','text','born','lost']);
  const HOOKS=['start','tick','hurt','kill','ram','land','die','born','lost','draw'];

  /* ---------------- 特效（fx） ---------------- */
  let FXS=[], CT=null;
  const FXD={
    boom:(c,e,p)=>{ const r=(e.a||60)*(1-(1-p)*(1-p)); c.globalAlpha=(1-p)*0.35; c.fillStyle=e.col; c.beginPath(); c.arc(e.x,e.y,r,0,6.2832); c.fill(); c.globalAlpha=1-p; c.strokeStyle=e.col; c.lineWidth=5*(1-p)+1; c.stroke(); c.globalAlpha=1; for(let i=0;i<7;i++){ const g=e.sd+i*0.8976; FX.star(c,e.x+Math.cos(g)*r*0.8,e.y+Math.sin(g)*r*0.8,9*(1-p)+2,rgb(e.col),1-p,g,4); } },
    ring:(c,e,p)=>{ c.globalAlpha=1-p; c.strokeStyle=e.col; c.lineWidth=6*(1-p)+1; c.beginPath(); c.arc(e.x,e.y,(e.a||60)*p,0,6.2832); c.stroke(); },
    bolt:(c,e,p)=>{ FX.bolt(c,e.x,e.y,e.a,e.b,rgb(e.col),1-p,e.sd,3.4); FX.star(c,e.a,e.b,20*(1-p*0.5),rgb(e.col),(1-p)*0.8,e.sd,5); },
    beam:(c,e,p)=>{ FX.beam(c,e.x,e.y,e.a,e.b,rgb(e.col),1-p,9*(1-p)+1); },
    slash:(c,e,p)=>{ const len=e.b||70, a=e.a-1.1+2.2*Math.min(1,p*1.8); c.globalAlpha=1-p; c.strokeStyle=e.col; c.lineWidth=9*(1-p)+2; c.lineCap='round'; c.beginPath(); c.arc(e.x,e.y,len,e.a-1.1,a); c.stroke(); c.globalAlpha=1; FX.sword(c,e.x+Math.cos(a)*len*0.62,e.y+Math.sin(a)*len*0.62,a,len*0.8,rgb(e.col),1-p); },
    spark:(c,e,p)=>{ for(let i=0;i<6;i++){ const g=e.sd+i*1.047; FX.star(c,e.x+Math.cos(g)*34*p,e.y+Math.sin(g)*34*p,7*(1-p)+1,rgb(e.col),1-p,g,4); } } };
  function paint(c){ const t=battleT+tailT; FXS=FXS.filter(e=>t-e.born>=0 && t-e.born<0.4); for(const e of FXS){ c.save(); try{ FXD[e.k](c,e,(t-e.born)/0.4); }catch(x){} c.restore(); } }

  /* ---------------- 编译（有缓存）和运行 ---------------- */
  const cache=new Map();
  class VMbox{}                                         // 有自己的类：引擎拍快照时不拆开它，用下面的 snapRew / restRew
  function compile(code){ let p=cache.get(code); if(!p){ if(code.length>MAXCODE) throw new Err(0,'代码太长了，最多 '+MAXCODE+' 个字','The code is too long (max '+MAXCODE+' characters)'); p=parse(code); if(cache.size>60) cache.clear(); cache.set(code,p); } return p; }
  let lastErr=null;
  function enter(vm,mode,fn){ const v0=VM, m0=MODE; VM=vm; MODE=mode; if(mode===1 || vm.at!==battleT){ vm.ops=OPS; vm.at=mode===1?-1:battleT; }      // 一步之内所有函数共用这么多，不是每个函数各有一份
    vm.deep=0; if(mode===1) vm.fresh=new Set(); try{ return fn(); } catch(e){ if(!(e instanceof Err)){ const x=new Err(vm.line,'出错了：'+e.message,'Failed: '+e.message); e=x; } lastErr=say(e); if(mode===1) vm.derr=lastErr; else vm.err=lastErr; } finally { VM=v0; MODE=m0; } }
  function hook(vm,name,args,mode){ const i=vm.prog.hooks[name]; if(i===undefined || vm.err || (mode===1 && vm.derr)) return; enter(vm,mode||0,()=>call(vm.r.v[i],args||[])); }
  function boot0(f,s){
    const prog=compile(s.code), vm=f.sk.vm={ f, prog, r:{v:new Array(prog.size),up:null}, ops:0, at:-1, derr:null, deep:0, line:1, err:null, time:0, castT:0, castMax:0, cds:{}, shots:[], ev:[], go:null, power:1, haste:1, ram:1, speed0:f.speed, r0:f.r, gen:0, fam:{n:1, lives:0, data:Object.create(null)}, data:new Map(), think:new Map(), gone:new Set(), ghosts:[], host:[], dying:false, dead:false, from:0 };
    Object.setPrototypeOf(vm,VMbox.prototype); if(prog.used.has('split') && prog.used.has('rewind')) vm.err=L('split 和 rewind 不能放在同一个角色里','split and rewind cannot be used by the same hero'); if(vm.err){ lastErr=vm.err; return vm; }
    enter(vm,0,()=>prog.init(vm.r)); hook(vm,'start'); return vm; }
  const clone=(v,seen)=>{ if(Array.isArray(v)){ if(seen.has(v)) return seen.get(v); const o=[]; seen.set(v,o); for(const x of v) o.push(clone(x,seen)); return o; } if(isObj(v)){ if(seen.has(v)) return seen.get(v); const o=Object.create(null); seen.set(v,o); for(const k in v) o[k]=clone(v[k],seen); return o; } return v; };
  // 分身的那份代码：变量照抄一份（各改各的），函数换成分身自己的，不然分身会改到本体的变量
  function twin(a,u){ const vm=Object.assign(Object.create(VMbox.prototype), a, { f:u, r:{v:new Array(a.prog.size),up:null}, ops:0, at:-1, derr:null, deep:0, cds:Object.assign({},a.cds), shots:[], ev:[], go:null, gen:a.gen+1, think:new Map(), gone:new Set(a.gone), ghosts:[], host:[], dying:false, dead:false });
    enter(vm,0,()=>a.prog.init(vm.r)); const seen=new Map([[a.r,vm.r]]), me=wrap(a.f), it=wrap(u);
    const frame=r=>{ if(!r) return r; if(seen.has(r)) return seen.get(r); const o={v:[],up:null,ret:undefined}; seen.set(r,o); o.up=frame(r.up); o.v=r.v.map(copy); return o; };
    const copy=v=>{ if(v===me) return it; if(v===null || typeof v!=='object' || v instanceof Unit) return v; if(seen.has(v)) return seen.get(v);
      if(v===a.fam.data) return v; if(v instanceof Fn){ const o=new Fn(v.n,v.size,v.body,null,v.name); seen.set(v,o); o.up=frame(v.up); return o; }
      if(Array.isArray(v)){ const o=[]; seen.set(v,o); for(const x of v) o.push(copy(x)); return o; } const o=Object.create(null); seen.set(v,o); for(const k in v) o[k]=copy(v[k]); return o; };
    for(let i=0;i<a.r.v.length;i++) vm.r.v[i]=copy(a.r.v[i]); vm.data=new Map([...a.data].map(([f,o])=>[f===a.f?u:f,copy(o)])); vm.ev.push(['born',me]); return vm; }
  const events=vm=>{ const q=vm.ev; if(!q.length) return; vm.ev=[]; for(const e of q.slice(0,20)) hook(vm,e[0],e.slice(1)); };
  registerSkill('script',{
    ai:'chase',
    state:()=>({vm:null}),
    rewinds:f=>!!(f.sk.vm && f.sk.vm.prog.used.has('rewind')),
    cd:(f)=>{ const v=f.sk.vm; return v && v.castMax ? {t:Math.max(0,v.castT), total:v.castMax} : null; },
    badges:(s)=>[L('新机制','New mechanic')].concat(s.tags||[]),
    tick(f,dt,s){ const vm=f.sk.vm||boot0(f,s); if(vm.err) return; vm.castT-=dt; for(const k in vm.cds) vm.cds[k]-=dt; vm.go=null; events(vm); hook(vm,'tick',[dt]); },
    tickAlways(f,dt,s){ const vm=f.sk.vm; if(!vm) return; if(vm.ghosts.length || vm.host.length){ vm.ghosts=vm.ghosts.filter(q=>haunt(vm,q,dt)); blend(vm); } if(!f.alive()){ vm.shots=[]; return; } vm.time+=dt; vm.dead=false;
      for(const b of vm.shots){ if(b.h>0){ const tg=f.nearestEnemy(); if(tg){ let d=Math.atan2(tg.y-b.y,tg.x-b.x)-b.a; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI; b.a+=Math.max(-b.h*dt,Math.min(b.h*dt,d)); } }
        b.x+=Math.cos(b.a)*b.sp*dt; b.y+=Math.sin(b.a)*b.sp*dt; b.t-=dt; if(b.t<=0 || outOfArena(b.x,b.y) || (!b.wall && obstacleAt(b.x,b.y,Math.min(b.r,6)))){ b.dead=true; hook(vm,'land',[null,b.x,b.y,b.tag]); continue; }
        for(const e of f.enemies()){ if(b.seen.includes(e) || Math.hypot(e.x-b.x,e.y-b.y)>=e.r+b.r) continue; b.seen.push(e); enter(vm,0,()=>single(e,b.v)); hook(vm,'land',[wrap(e),b.x,b.y,b.tag]); if(!b.pierce){ b.dead=true; break; } } }
      if(vm.shots.length) vm.shots=vm.shots.filter(b=>!b.dead);
      for(const [u,fn] of vm.think){ if(!u.alive()){ u.go=undefined; continue; } if(u.team!==f.team || u.stunT>0 || vm.err || !fighters.includes(u)) continue; u.go=undefined; enter(vm,0,()=>call(fn,[wrap(u),dt])); }
      if(vm.prog.hooks.lost!==undefined) for(const u of fighters){ if(u.owner!==f && !(u!==f && u.sk.vm && u.sk.vm.fam===vm.fam)) continue; if(u.alive()) vm.gone.delete(u); else if(!vm.gone.has(u)){ vm.gone.add(u); if(vm.ev.length<20) vm.ev.push(['lost',wrap(u)]); } } },
    draw(f,ctx){ const vm=f.sk.vm; if(!vm || vm.err || vm.prog.hooks.draw===undefined) return; CT=ctx; ctx.save(); hook(vm,'draw',[],1); ctx.restore(); },
    drawOver(f,ctx){ const vm=f.sk.vm; if(!vm) return; if(vm.err||vm.derr){ ctx.save(); ctx.font='bold 11px sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#ff6b7a'; ctx.fillText(L('代码出错 · ','Code error · ')+(vm.err||vm.derr).slice(0,40), Math.max(130,Math.min(W-130,f.x)), f.y+f.r+16); ctx.restore(); if(vm.err) return; } ctx.save(); for(const b of vm.shots){ const c=Math.cos(b.a), q=Math.sin(b.a), l=Math.min(26,b.sp*0.05)+b.r; ctx.globalAlpha=0.4; ctx.strokeStyle=b.col; ctx.lineWidth=b.r*1.3; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(b.x-c*l,b.y-q*l); ctx.lineTo(b.x,b.y); ctx.stroke(); ctx.globalAlpha=1; ctx.fillStyle=b.col; ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,6.2832); ctx.fill(); ctx.globalAlpha=0.8; ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(b.x,b.y,b.r*0.45,0,6.2832); ctx.fill(); }
      ctx.restore(); },
    // 方源的春秋蝉：代码里的变量也跟着倒流
    snapRew(u){ const v=u.sk.vm; return v ? { r:clone(v.r.v,new Map()), c:Object.assign({},v.cds), t:v.castT, p:v.power, h:v.haste, m:v.ram, time:v.time, d:new Map([...v.data].map(([f,o])=>[f,clone(o,new Map())])), sh:clone(v.fam.data,new Map()), s:v.shots.map(b=>Object.assign({},b,{seen:b.seen.slice()})) } : null; },
    restRew(u,k){ const v=u.sk.vm; if(!v||!k) return; v.r.v=clone(k.r,new Map()); v.cds=Object.assign({},k.c); v.castT=k.t; v.power=k.p; v.haste=k.h; v.ram=k.m; v.time=k.time; v.data=new Map([...k.d].map(([f,o])=>[f,clone(o,new Map())])); { const o=v.fam.data, q=clone(k.sh,new Map()); for(const x in o) delete o[x]; for(const x in q) o[x]=q[x]; } v.shots=k.s.map(b=>Object.assign({},b,{seen:b.seen.slice()})); v.ev=[]; } });

  /* 引擎里的几个接口（js/engine.js 调） */
  const onHurt=(f,amt,by)=>{ const v=f.sk.vm; if(v && v.prog.hooks.hurt!==undefined && v.ev.length<20) v.ev.push(['hurt',amt,by?wrap(by):null]); };
  const onRam=(atk,f)=>{ const v=atk.sk.vm; if(!v) return; if(v.prog.hooks.ram!==undefined && v.ev.length<20) v.ev.push(['ram',wrap(f)]); if(f.hp<=0 && !f._scd){ f._scd=true; v.ev.push(['kill',wrap(f)]); } };
  // 倒下的那一刻（在判胜负之前）：可以炸一下，也可以 heal(me) 把自己救回来（最多 3 次）
  const onDie=f=>{ const v=f.sk.vm; if(!v || v.dead) return; v.dead=true; v.dying=true; hook(v,'die'); v.dying=false; };
  const heading=f=>{ const v=f.sk.vm; return v && !v.err && v.go!==null ? [Math.cos(v.go),Math.sin(v.go)] : null; };

  /* ---------------- 给 AI 的提示词 ----------------
     数字都从引擎里现取，不会和游戏对不上。 */
  const EX=()=>`hero({
  name: '${L('雷引','Stormcaller')}', src: '${L('原创','Original')}', color: '#ffd84a', emblem: '${EMBLEMS.bolt?'bolt':Object.keys(EMBLEMS)[0]}',
  size: '中', speed: '中', hp: 195, contact: '低', ai: 'kite', tags: ['${L('挨打攒雷','Charges when hit')}'],
  desc: '${L('引雷：普通攻击是一道闪电。每挨打 4 次，就把周围的敌人拉到身边再放一圈雷，并给自己一层护盾。','Storm pull: his basic attack is a lightning bolt. After taking 4 hits he drags nearby enemies in, blasts them and gains a shield.')}'
});
let charge = 0;                 // ${L('变量写在外面，会一直记住','declared outside, so it is remembered')}
let pulling = 0;

function tick(dt) {
  const e = nearest();
  if (!e) return;
  if (pulling > 0) {            // ${L('正在拉人','dragging enemies in')}
    pulling -= dt;
    for (const t of enemies(170)) pull(t, me.x, me.y, 260, dt);
    if (pulling <= 0) {
      for (const t of area(me.x, me.y, 95, 26)) stun(t, 0.4);
      shield(me, 30);
      fx('boom', me.x, me.y, 95, '#ffd84a');
    }
    return;
  }
  if (charge >= 4) { charge = 0; pulling = 0.5; return; }
  if (dist(me, e) < 190 && cast(1.0)) {
    hit(e, 15);
    fx('bolt', me.x, me.y, e.x, e.y, '#ffd84a');
  }
}
function hurt(amount) {
  if (amount > 3) charge = Math.min(4, charge + 1);
}
function draw() {
  for (let i = 0; i < charge; i++) {
    const a = time * 2 + i * Math.PI / 2;
    star(me.x + Math.cos(a) * (me.r + 12), me.y + Math.sin(a) * (me.r + 12), 7, '#ffd84a', a);
  }
  if (pulling > 0) ring(me.x, me.y, 170 * pulling * 2, '#ffd84a', 3, 0.7);
}`;
  function prompt(ais){
    const t=k=>Object.keys(M[k]).map(v=>v+'='+M[k][v]).join(' '), em=Object.keys(EMBLEMS).filter(k=>typeof EMBLEMS[k]==='function' && k!=='dot').join(' ');
    return L(`你要给一个网页小游戏「超时空对战」写一个新角色。两边的角色是会自己移动、撞击、放技能的圆球，在 ${W}×${H} 像素的场地里打到一方血量归零。角色的机制用代码写，语法是 JavaScript 的一小部分。按最后面我描述的角色来写，只回复一个代码块，不要解释。

【写法】
- 最外层只能有：一个 hero({...})、let/const 变量、function 函数。机制写在 function tick(dt) 里，每秒跑大约 60 次，dt 是这一步的秒数。
- 支持：if else for while for…of return break continue、三元 ?:、&& || ! ??、数组和对象、箭头函数、数组的 push pop shift filter map forEach some every find reduce sort slice includes concat、Math.xxx。
- 不支持：class new this switch try typeof 解构 展开(...) 模板字符串\${} setTimeout 任何网页功能。计时用 cast / cd / 自己减 dt。
- 每次先判断有没有目标：const e = nearest(); if (!e) return;
- 距离是两个圆心之间的距离，角度是弧度，颜色一律写 '#rrggbb'。代码最多 ${MAXCODE} 个字。

【hero 里写什么】（只能写常数）
name 名字（14 字内）、src 出处（18 字内）、desc 说明（260 字内，先写核心机制，数字要和代码一致，不用破折号）、tags 最多 3 个短标签
color '#rrggbb'、emblem 图腾，选一个：${em}
size 半径（${t('size')}）、speed 移动速度（${t('speed')}）、contact 撞击伤害（${t('dmg')}）：都填中文档位
hp 血量 40 到 500（一般 120 到 260）
ai 走位方式，选一个：${ais}
range 用 ai:'kite' 时想保持的距离（80 到 260）
可选：revive:true 倒下后复活一次；unstoppable:true 不吃控制；dodge 0 到 0.25；resist 减伤 0 到 0.4；regen 每秒回血比例 0 到 0.02；crit 暴击率 0.15 到 0.5

【游戏会自动调用的函数】（只写需要的）
start() 开场　tick(dt) 每一步　hurt(amount, who) 自己挨打后，who 是谁打的（范围伤害是 null）　kill(who) 打死人后　ram(who) 撞到敌人后　land(who, x, y, tag) 自己的飞行物打中人（who）或者消失（who 是 null）　born(parent) 自己是刚分出来的分身　lost(who) 自己的分身或召唤物没了　die() 自己倒下的瞬间（在里面 heal(me, 数值) 可以救回来，最多 3 次）　draw() 画自己的装饰，每一帧都调用

【能读的】
me 自己、time 开场到现在的秒数、W H 场地宽高
角色（me 和别人）都有：x y vx vy r hp maxHp shield speed facing alive name summon mine(是不是我召唤的) clone(是不是我的分身) stunned slowed silenced burning dodging boosted
谁身上都能记东西：e.data.层数 = (e.data.层数 || 0) + 1，只有自己的代码看得到
shared 是一个对象，本体和所有分身共用，比如 shared.total = (shared.total || 0) + amount
别人的速度、伤害、血量上限不能直接赋值，用下面的 boost 和 grow
只有 me 能改：me.power 伤害倍率、me.haste 速度倍率、me.ram 撞击倍率、me.taken 受伤倍率、me.crit 暴击率、me.size 体型倍率 0.6 到 1.8（都是 1 为原样，crit 除外）；me.gen 是第几代分身（本体 0，只读）

【功能】
找人：nearest() weakest() farthest() 返回一个敌人或 null；nearest(谁或[x, y]) 离那里最近的敌人；enemies(半径, 以谁为中心) 列表，不写半径就是全部，不写中心就是自己；allies() 队友；clones() 自己其它的分身；summons() 自己的召唤物；dist(a, b)；angle(a, b)
时机：cast(秒) 主动技能，冷却好了返回 true 并重新计时（玩家操控时要按技能键才会 true，所以主要技能用它，并且把距离判断写在它前面）；cd('名字', 秒) 其它独立的计时，好了返回 true 并重新计时；rand(a, b)；chance(概率)
伤害：hit(谁, 伤害) 单体，可能被闪避，打中返回 true；area(x, y, 半径, 伤害) 范围，返回被波及的人；line(x1, y1, x2, y2, 宽, 伤害) 直线，返回被波及的人；burn(谁, 每秒伤害, 秒)。伤害参考：每秒一次的普攻大约 ${M.dmg['中']}，几秒一次的大招 30 到 60。每一步都打的持续伤害要乘 dt
控制：slow(谁, 速度倍率, 秒) stun(谁, 秒) silence(谁, 秒) confuse(谁, 秒) push(谁, 角度, 距离, 用时) pull(谁, x, y, 速度, dt)
临时增减益（敌人、队友、自己都能给）：boost(谁, {speed: 0.3 到 2, power: 伤害 0.4 到 2, taken: 受伤 0.5 到 2}, 秒数最多 10)，不写的就是不变，同一个人身上只留最新的一份。填的是倍率：想减就填小于 1 的（0.6 是减四成），不要填负数
自己和队友：heal(谁, 数值) shield(谁, 数值) grow(数值) 加自己的血量上限，grow(数值, 谁) 改别人的，正数加、负数减，敌人队友都行（按比例就写 grow(e.maxHp * 0.25, e)）。上限有边界：自己是开局的 0.3 到 4 倍，别人 0.4 到 2 倍  pay(数值) 扣自己的血（不会扣死） dodge(秒) 躲单体攻击  cleanse() 清掉负面状态
移动：moveTo(x, y) 瞬移，moveTo(x, y, 谁) 把别人挪过去  dash(角度, 距离, 用时) 冲刺  walk(角度) 这一步往哪走（每一步都要写，不写就按 ai 走）
飞行物：shoot(谁或角度, {dmg, speed, size, life, homing 追踪强度 0 到 12, pierce:true 穿透, ghost:true 穿墙, color, tag, x, y})
召唤：summon({name, hp, speed:'中', size:'小', dmg 撞击伤害, life 秒, max 同时最多几个, still:true 不动, color, emblem, x, y, think:(u, dt) => {...}})，返回召唤物或 false。think 是召唤物自己的脑子，每一步都跑，u 是它自己：里面用 walk(角度, u) 指挥它走，nearest(u) 找离它最近的敌人，shoot(谁, {x: u.x, y: u.y}) 从它那里开火
分身：split({hp: 分走多少血 0.1 到 0.9, max: 本体加分身最多几个 2 到 8, angle, dist}) 分出一个真正的自己：跑同一份代码，也能继续分，变量各记各的，全部倒下才算输。血量守恒，不会凭空变多；但每个分身都会出手，分得多就把 me.power 调低。返回分身，分不了返回 null。不能和 rewind 一起用
借技能：copySkill(谁, {power: 强度 0.05 到 1, time: 秒, on: 召唤物}) 把这个角色的技能挂到自己身上，自动放，和自己的代码同时生效。谁可以是场上的角色，也可以是内置角色的名字，比如 copySkill('纪宁', {power: 0.3})。伤害、控制、回血都按 power 打折；time 不写就是一直有；写 on 就挂到自己的召唤物身上，召唤物也能放技能。同时最多 8 个，power 加起来最多 1.5。借到返回 true，借不了返回 false。只要借一次，不用每步都写。dropSkill(谁) 还回去，不写就是全还。heroes() 是所有能借的内置角色名字的列表，随机一个：const l = heroes(); copySkill(l[Math.floor(rand(0, l.length))])
换样子：look(谁) 颜色和图腾变成那个角色的，look() 变回来
时光倒流：rewind(秒) 整个战场回到几秒前（最多 5；自己的变量和成长不倒流，用过之后要重新等这么多秒），rewind(秒, 谁) 只倒一个人
特效（写在 tick 这些函数里，自己会消失）：fx('boom', x, y, 半径, 颜色) fx('ring', x, y, 半径, 颜色) fx('bolt', x1, y1, x2, y2, 颜色) fx('beam', x1, y1, x2, y2, 颜色) fx('slash', x, y, 角度, 长度, 颜色) fx('spark', x, y, 颜色)
画图（只能写在 draw 里；draw 里不能改变量、不能用上面的功能）：circle(x, y, 半径, 颜色, 透明度) ring(x, y, 半径, 颜色, 线宽, 透明度) arc(x, y, 半径, 起始角, 结束角, 颜色, 线宽, 透明度) stroke(x1, y1, x2, y2, 颜色, 线宽, 透明度) poly([[x, y], ...], 颜色, 透明度) bolt(x1, y1, x2, y2, 颜色, 透明度) sword(x, y, 角度, 长度, 颜色, 透明度) star(x, y, 半径, 颜色, 旋转, 透明度) text(x, y, '文字', 颜色, 字号, 透明度)

【做得好的标准】
- 机制要有自己的特点，看得懂、有画面：出手要有 fx，状态（攒了几层、快放大招了）要在 draw 里画出来。
- 有长处也要有短处，别什么都强。游戏里有自动平衡，会调血量让胜率接近一半。

【例子】
${EX()}

【我想要的角色】
（在这里描述）`,
`Write a new hero for a small browser game, "Cross-Dimension Duel". Heroes are balls that move, ram and use skills on their own in a ${W}×${H} pixel arena until one side runs out of HP. The hero's mechanic is code in a small subset of JavaScript. Build the hero described at the very end and answer with one code block only, no explanation.

RULES
- Top level may hold only: one hero({...}), let/const variables, and functions. The mechanic goes in function tick(dt), called about 60 times a second; dt is the step in seconds.
- Supported: if else for while for…of return break continue, ?:, && || ! ??, arrays and objects, arrow functions, array push pop shift filter map forEach some every find reduce sort slice includes concat, Math.xxx.
- Not supported: class new this switch try typeof destructuring spread(...) template \${} setTimeout, or anything from the web page. For timing use cast / cd, or subtract dt yourself.
- Always check for a target first: const e = nearest(); if (!e) return;
- Distances are between centres, angles are radians, colours are always '#rrggbb'. At most ${MAXCODE} characters.

hero({...}) (constants only)
name (14 characters), src where the hero is from (18), desc (260; lead with the core mechanic; numbers must match the code), tags up to 3 short labels
color '#rrggbb', emblem one of: ${em}
size radius (${t('size')}), speed (${t('speed')}), contact ram damage (${t('dmg')}): use the Chinese tier words exactly as written
hp 40 to 500 (usually 120 to 260)
ai movement style, one of: ${ais}
range preferred distance for ai:'kite' (80 to 260)
optional: revive:true revives once; unstoppable:true ignores control; dodge 0 to 0.25; resist 0 to 0.4; regen share of max HP per second 0 to 0.02; crit 0.15 to 0.5

FUNCTIONS THE GAME CALLS (write only the ones you need)
start() at the start; tick(dt) every step; hurt(amount, who) after taking damage (who is null for area damage); kill(who); ram(who) after ramming an enemy; land(who, x, y, tag) when your projectile hits (who) or vanishes (who is null); born(parent) when you are a freshly split clone; lost(who) when one of your clones or summons is gone; die() the moment you fall (heal(me, amount) inside it saves you, up to 3 times); draw() every frame, for your own decorations

READABLE
me, time (seconds since the start), W H (arena size)
every unit has: x y vx vy r hp maxHp shield speed facing alive name summon mine(my summon?) clone(my clone?) stunned slowed silenced burning dodging boosted
you can keep notes on any unit: e.data.stacks = (e.data.stacks || 0) + 1 (only your own code sees them)
shared is one object used by you and all your clones, e.g. shared.total = (shared.total || 0) + amount
other units' speed, damage and max HP cannot be assigned; use boost and grow below
only me can be changed: me.power damage multiplier, me.haste speed multiplier, me.ram ram multiplier, me.taken damage taken multiplier, me.crit crit chance, me.size body size 0.6 to 1.8 (1 = normal, except crit); me.gen clone generation (0 = the original, read only)

ACTIONS
targets: nearest() weakest() farthest() return an enemy or null; nearest(who or [x, y]) the enemy closest to that spot; enemies(radius, centre) a list, all of them without a radius, around you without a centre; allies(); clones() your other clones; summons() your summons; dist(a, b); angle(a, b)
timing: cast(seconds) the main skill: true when ready, then restarts (under player control it also needs the skill key, so use it for the main skill and test the distance before it); cd('name', seconds) any other timer; rand(a, b); chance(p)
damage: hit(who, dmg) single target, can be dodged, returns true on a hit; area(x, y, radius, dmg) returns everyone caught; line(x1, y1, x2, y2, width, dmg) returns everyone caught; burn(who, dps, seconds). A once-a-second attack does about ${M.dmg['中']}; a big move every few seconds 30 to 60. Damage dealt every step must be multiplied by dt
control: slow(who, speedMul, s) stun(who, s) silence(who, s) confuse(who, s) push(who, angle, distance, time) pull(who, x, y, speed, dt)
timed boosts (enemies, allies or yourself): boost(who, {speed: 0.3 to 2, power: damage 0.4 to 2, taken: damage taken 0.5 to 2}, seconds up to 10); anything left out stays normal, and only the newest boost on a unit counts. These are multipliers: to weaken, use a value below 1 (0.6 means 40% less), never a negative number
self and allies: heal(who, n) shield(who, n) grow(n) raises your max HP, grow(n, who) someone else's, positive adds and negative removes, enemies and allies alike (for a share write grow(e.maxHp * 0.25, e)). Limits: yours 0.3 to 4 times the starting value, others 0.4 to 2 times; pay(n) spends own HP (never fatal); dodge(s) avoids single-target attacks; cleanse()
movement: moveTo(x, y) blink, moveTo(x, y, who) relocates someone else; dash(angle, distance, time); walk(angle) heading for this step (call it every step; otherwise ai decides)
projectiles: shoot(who or angle, {dmg, speed, size, life, homing 0 to 12, pierce:true, ghost:true through walls, color, tag, x, y})
summons: summon({name, hp, speed:'中', size:'小', dmg ram damage, life seconds, max at once, still:true, color, emblem, x, y, think:(u, dt) => {...}}) returns the summon or false. think is the summon's own brain, run every step with u as the summon: walk(angle, u) steers it, nearest(u) finds its closest enemy, shoot(who, {x: u.x, y: u.y}) fires from it
clones: split({hp: share given away 0.1 to 0.9, max: you plus clones 2 to 8, angle, dist}) makes a real second you: same code, can split again, own variables, and you only lose when all are down. HP is conserved; every clone attacks though, so lower me.power when there are many. Returns the clone, or null when it cannot split. Cannot be combined with rewind
borrowed skills: copySkill(who, {power: 0.05 to 1, time: seconds, on: summon}) attaches that hero's skill to you; it fires by itself alongside your own code. who is a unit on the field or a built-in hero's Chinese name, e.g. copySkill('纪宁', {power: 0.3}). Damage, control and healing scale with power; without time it stays for good; with on it goes to one of your summons, so summons can have skills too. At most 8 at once, power adding up to 1.5 at most. Returns true, or false when that skill cannot be borrowed. Call it once, not every step. dropSkill(who) gives it back, all of them without an argument. heroes() lists every built-in hero that can be borrowed
appearance: look(who) takes that hero's colour and emblem, look() changes back
time: rewind(seconds) puts the whole battlefield back (max 5; your own variables and growth stay, and it needs that many seconds of history again after each use); rewind(seconds, who) only one unit
effects (inside tick and the like; they fade by themselves): fx('boom', x, y, radius, color) fx('ring', x, y, radius, color) fx('bolt', x1, y1, x2, y2, color) fx('beam', x1, y1, x2, y2, color) fx('slash', x, y, angle, length, color) fx('spark', x, y, color)
drawing (only inside draw, which may not change variables or use the actions above): circle(x, y, r, color, alpha) ring(x, y, r, color, width, alpha) arc(x, y, r, from, to, color, width, alpha) stroke(x1, y1, x2, y2, color, width, alpha) poly([[x, y], ...], color, alpha) bolt(x1, y1, x2, y2, color, alpha) sword(x, y, angle, length, color, alpha) star(x, y, r, color, rotation, alpha) text(x, y, 'words', color, size, alpha)

WHAT MAKES IT GOOD
- A mechanic of its own that reads at a glance: attacks get an fx, and states (stacks, a big move charging) are drawn in draw().
- Strengths and weaknesses. The game auto-balances HP toward a 50% win rate.

EXAMPLE
${EX()}

THE HERO I WANT
(describe it here)`); }

  HOOK.ghosts=ghostArt; HOOK.hurt=onHurt; HOOK.ram=onRam; HOOK.die=onDie; HOOK.heading=heading; HOOK.paint=paint; HOOK.reset=()=>{ FXS=[]; };
  // 试跑没有画面，另外拿一块看不见的画布把 draw 跑一遍，写错了也能查出来
  let PC=null;
  const probe=f=>{ const v=f.sk.vm; if(!v || v.err || v.prog.hooks.draw===undefined) return; if(!PC) PC=document.createElement('canvas').getContext('2d'); CT=PC; hook(v,'draw',[],1); };
  return { VER, MAXCODE, probe, compile, say, prompt, example:EX, err:()=>lastErr, clearErr:()=>{ lastErr=null; } };
})();
