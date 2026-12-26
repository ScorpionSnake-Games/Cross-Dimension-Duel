// js/sfx.js  打击音效：全部用 Web Audio 现场合成，不带任何音频文件。
// 什么时候响由 js/fx.js 决定（它已经在找「刚发生了什么」）；这里只管怎么响。不用 Math.random（对局靠它的顺序重放）。
// 实时对局：直接播。极速录制：先记下每一声的时间，录完再离线合成、编成 AAC 放进视频。
(function(){
  const KEY='ctdz_sfx', RATE=48000;
  let on=(()=>{ try{ return localStorage.getItem(KEY)!=='0'; }catch(e){ return true; } })();
  let ac=null, out=null, noise=null, last={}, recent=[], turn=0;
  const noiseOf=c=>{ const b=c.createBuffer(1, c.sampleRate, c.sampleRate), d=b.getChannelData(0); let q=7; for(let i=0;i<d.length;i++){ q=(q*16807)%2147483647; d[i]=q/1073741823.5-1; } return b; };
  const master=c=>{ const g=c.createGain(), k=c.createDynamicsCompressor(); g.gain.value=0.55; k.threshold.value=-14; k.ratio.value=6; k.attack.value=0.002; k.release.value=0.12; g.connect(k); return [g,k]; };
  function ready(){
    try{ const s=BGM.shared(); if(!s) return false; if(!ac){ const [g,k]=master(s.ac); k.connect(s.bus); out=g; noise=noiseOf(s.ac); ac=s.ac; } return true; }catch(e){ return false; } }

  // 一声 = 几层：音（频率从 f0 滑到 f1）和噪声（滤波从 f0 滑到 f1）。[类型, f0, f1, 时长, 音量, 延迟]
  const S={
    thud: [['sine',170,55,0.11,0.55,0],['lowpass',900,200,0.07,0.35,0]],
    clang:[['triangle',1250,980,0.14,0.16,0],['bandpass',3800,2600,0.05,0.22,0]],
    slash:[['bandpass',5200,1300,0.13,0.42,0],['triangle',2100,900,0.06,0.07,0.02]],
    gun:  [['highpass',2600,700,0.09,0.5,0],['sine',210,48,0.12,0.6,0]],
    zap:  [['sawtooth',1500,190,0.13,0.14,0],['bandpass',4200,1800,0.11,0.28,0]],
    fire: [['lowpass',420,1700,0.28,0.45,0],['lowpass',1700,300,0.2,0.25,0.12]],
    beam: [['sawtooth',620,340,0.16,0.09,0],['sine',930,510,0.16,0.14,0]],
    boom: [['sine',125,32,0.45,0.9,0],['lowpass',1500,110,0.42,0.7,0]],
    down: [['sine',240,42,0.38,0.7,0],['lowpass',2200,160,0.26,0.4,0]],
    ko:   [['sine',98,27,1.35,1,0],['lowpass',3000,70,0.9,0.75,0],['triangle',330,110,0.7,0.16,0.02]] };
  const OF={ slash:'slash', bigslash:'slash', claw:'slash', knife:'slash', deathline:'slash', paper:'slash', dash:'slash', sky:'slash', muzzle:'gun', tracer:'gun', cannon:'gun', nuke:'boom', bolt:'zap', chain:'zap', flame:'fire', beam:'beam', drain:'beam', rune:'beam', rift:'zap' };
  const GAP={ thud:0.07, clang:0.09, slash:0.07, gun:0.06, zap:0.09, fire:0.14, beam:0.12, boom:0.12, down:0.1, ko:0.5 };
  function voice(c, dst, nb, kind, t, vol, pan, pitch){
    let d=dst; if(c.createStereoPanner){ d=c.createStereoPanner(); d.pan.value=pan; d.connect(dst); }
    for(const [ty,f0,f1,len,v,del] of S[kind]){ const a=t+del, g=c.createGain(); g.gain.setValueAtTime(0.0001,a); g.gain.exponentialRampToValueAtTime(Math.max(0.0002,v*vol),a+0.004); g.gain.exponentialRampToValueAtTime(0.0001,a+len); g.connect(d);
      if(ty.endsWith('pass')){ const s=c.createBufferSource(), f=c.createBiquadFilter(); s.buffer=nb; s.loop=true; f.type=ty; f.Q.value=ty==='bandpass'?1.4:0.6; f.frequency.setValueAtTime(f0*pitch,a); f.frequency.exponentialRampToValueAtTime(f1*pitch,a+len); s.connect(f); f.connect(g); s.start(a,(t*0.37)%0.5); s.stop(a+len+0.02); }
      else { const o=c.createOscillator(); o.type=ty; o.frequency.setValueAtTime(f0*pitch,a); o.frequency.exponentialRampToValueAtTime(f1*pitch,a+len); o.connect(g); o.start(a); o.stop(a+len+0.02); } } }

  // 人多的时候一帧几十下：同一种声音隔一小会儿才响一次，一秒最多 22 声，超过的只留重的
  function play(kind, vol, x){
    if(!on || headless || !S[kind]) return;
    const T=turbo, now=T ? T.frames/T.fps : performance.now()/1000;
    if(last[kind]>now || last._t!==T){ last={_t:T}; recent=[]; }
    if(now-(last[kind]===undefined?-9:last[kind])<GAP[kind]) return;
    while(recent.length && recent[0]<now-1) recent.shift();
    if(kind!=='ko' && kind!=='down' && recent.length>=(vol<0.5?12:22)) return;
    last[kind]=now; recent.push(now); turn=(turn+1)%7;
    const e=[kind, Math.max(0.05,Math.min(1,vol)), Math.max(-0.7,Math.min(0.7,((x===undefined?0.5:x)-0.5)*1.4)), 0.92+turn*0.027];
    if(T){ T.snd.push([now,...e]); return; }
    if(document.hidden || !ready()) return;
    try{ voice(ac, out, noise, e[0], ac.currentTime+0.005, e[1], e[2], e[3]); }catch(err){} }
  const hit=(frac, shield, x)=>play(shield?'clang':'thud', 0.22+Math.min(0.78,frac*5), x);
  const strike=(k, x)=>play(OF[k]||'beam', 0.45, x);

  // 实时录像要的那条音轨：音乐、音效哪个开着就有哪个，都关着就没有音轨
  function stream(){ if(!on && !BGM.isOn()) return null; try{ return BGM.track(); }catch(e){ return null; } }

  // 极速录制收尾：把记下来的声音合成并编成 AAC。分段合成，锦标赛那种很长的录像也不会占太多内存。编不了就返回 null（视频没有声音）
  async function encode(ev, secs){
    const music=BGM.isOn(); if(!on) ev=[];
    if(!music && !ev.length || !window.AudioEncoder || !window.AudioData || !window.OfflineAudioContext) return null;
    const cfg={ codec:'mp4a.40.2', sampleRate:RATE, numberOfChannels:2, bitrate:128000 };
    try{
      if(!(await AudioEncoder.isConfigSupported(cfg)).supported) return null;
      const R={ samples:[], desc:null, rate:RATE }; let bad=null;
      const enc=new AudioEncoder({ error:e=>{ bad=e; }, output:(c,m)=>{ const d=m && m.decoderConfig && m.decoderConfig.description; if(d) R.desc=new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength) : d.slice(0)); const b=new Uint8Array(c.byteLength); c.copyTo(b); R.samples.push(b); } });
      enc.configure(cfg);
      const song=music ? await BGM.render(RATE) : null, STEP=30, PRE=2, end=Math.round(secs*RATE);
      for(let s=0; s*RATE<end && !bad; s+=STEP){
        const from=Math.max(0,s-PRE), len=Math.min(end, (s+STEP)*RATE)-from*RATE, c=new OfflineAudioContext(2, len, RATE), [g,k]=master(c), nb=noiseOf(c), lim=c.createDynamicsCompressor(); lim.threshold.value=-3; lim.ratio.value=20; lim.attack.value=0.001; lim.release.value=0.08; const top=c.createGain(); top.gain.value=0.9; lim.connect(top); top.connect(c.destination); k.connect(lim); if(song){ const v=c.createGain(); v.gain.value=0.8; v.connect(lim); BGM.put(c, v, song, from); }
        for(const [t,kind,v,p,q] of ev) if(t>=from && t<s+STEP) voice(c, g, nb, kind, t-from, v, p, q);
        const buf=await c.startRendering(), skip=(s-from)*RATE, n=len-skip, L0=buf.getChannelData(0), R0=buf.getChannelData(1);
        for(let i=0;i<n;i+=RATE){ const m=Math.min(RATE,n-i), d=new Float32Array(m*2); d.set(L0.subarray(skip+i,skip+i+m),0); d.set(R0.subarray(skip+i,skip+i+m),m);
          const a=new AudioData({ format:'f32-planar', sampleRate:RATE, numberOfFrames:m, numberOfChannels:2, timestamp:Math.round((s*RATE+i)/RATE*1e6), data:d }); enc.encode(a); a.close(); } }
      await enc.flush(); enc.close(); return bad ? null : R;
    }catch(e){ console.warn('turbo-record audio skipped:', e); return null; } }
  window.SFX={ play, hit, strike, stream, encode, isOn:()=>on, set:v=>{ on=!!v; try{ localStorage.setItem(KEY, on?'1':'0'); }catch(e){} if(on){ last={}; play('thud',0.8,0.5); } } };
})();
