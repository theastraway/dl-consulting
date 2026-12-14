/* Danielle & Co. "Aura" layer: a breathing WebGL aurora in the hero, drifting light motes, prism light, soft
   gradient meshes, pointer-aware cards, and two calm easter eggs. Vanilla JS, no libraries.
   Progressive: if WebGL is missing the hero falls back to a CSS aurora; with prefers-reduced-motion everything is still. */
(function(){
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  var small = function(){ return window.innerWidth < 760; };
  var hero = document.querySelector('.hero');

  /* ---------- 1. Hero: breathing aurora (WebGL) ---------- */
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH','precision highp float;','#else','precision mediump float;','#endif',
    'uniform vec2 u_res,u_orb;uniform float u_t,u_breath,u_music,u_scroll;uniform vec4 u_rip[6];',
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}',
    'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return s;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/u_res;float asp=u_res.x/u_res.y;vec2 p=(uv-.5)*vec2(asp,1.);vec2 o=(u_orb-.5)*vec2(asp,1.);',
    ' float t=u_t*.045;',
    ' vec2 q=vec2(fbm(p*1.6+t),fbm(p*1.6+vec2(5.2,1.3)-t));',
    ' vec2 r=vec2(fbm(p*1.8+q*2.+vec2(1.7,9.2)+t*1.5),fbm(p*1.8+q*2.+vec2(8.3,2.8)-t*1.2));',
    ' float f=fbm(p*1.4+r*1.6);',
    ' vec3 gold=vec3(.86,.68,.36),blush=vec3(.95,.66,.62),sage=vec3(.50,.72,.60),cream=vec3(1.,.94,.82),lilac=vec3(.66,.60,.86),aqua=vec3(.45,.78,.82);',
    ' vec3 col=mix(sage,blush,smoothstep(.2,.8,f));col=mix(col,gold,smoothstep(.45,.95,r.x)*.75);',
    ' col=mix(col,lilac,smoothstep(.5,.9,q.y)*.45);col=mix(col,aqua,smoothstep(.55,.95,r.y)*.35);',
    ' vec2 od=p-o;float d=length(od);float R=.15+.05*u_breath;',
    ' float core=exp(-pow(d/R,2.)*1.5);float halo=exp(-d*3.0)*(.45+.55*u_breath);',
    ' float a=atan(od.y,od.x);float facet=.5+.5*abs(sin(a*3.+u_t*.15));',
    ' float rr=R*1.75;',
    ' vec3 prism=vec3(exp(-pow((d-rr*.95)*34.,2.)),exp(-pow((d-rr)*34.,2.)),exp(-pow((d-rr*1.05)*34.,2.)))*(.5+.5*u_breath);',
    ' prism+=vec3(exp(-pow((d-rr*1.75*(.96+.06*u_breath))*26.,2.)))*.35*vec3(1.,.9,.8);',
    ' float rip=0.;',
    ' for(int i=0;i<6;i++){vec4 w=u_rip[i];if(w.w>0.){float age=u_t-w.z;vec2 c=(w.xy-.5)*vec2(asp,1.);float dd=length(p-c);float rad=age*.30;rip+=exp(-pow((dd-rad)*13.,2.))*exp(-age*.75)*w.w;rip+=exp(-pow((dd-rad*.62)*18.,2.))*exp(-age*1.1)*w.w*.5;}}',
    ' float m=asp>1.25?(.28+.72*smoothstep(.08,.62,uv.x)):1.;',
    ' vec3 c=col*pow(f,1.4)*1.5*m*(asp<1.?1.25:1.);',
    ' c+=cream*core*.55+gold*halo*.4;c+=prism*(.3+.55*facet);',
    ' c+=mix(cream,aqua,.35)*rip*.55;',
    ' c*=(1.-u_scroll*.9);c*=1.+u_music*.22;',
    ' c+=(h(gl_FragCoord.xy+u_t)-.5)/255.;',
    ' gl_FragColor=vec4(clamp(c,0.,1.),1.);',
    '}'
  ].join('\n');

  function initAurora(){
    if(!hero) return;
    var media = hero.querySelector('.hero-media'); if(!media) return;
    var cv = document.createElement('canvas'); cv.className = 'aurora'; cv.setAttribute('aria-hidden','true');
    media.insertAdjacentElement('afterend', cv);
    var gl = null;
    try{ gl = cv.getContext('webgl', { alpha:false, antialias:false, powerPreference:'low-power', preserveDrawingBuffer:false }); }catch(e){}
    if(!gl){ cv.remove(); hero.classList.add('aurora-css'); return; }
    function sh(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)){ throw new Error(gl.getShaderInfoLog(s)); } return s; }
    var prog;
    try{
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog); if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    }catch(e){ cv.remove(); hero.classList.add('aurora-css'); return; }
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['u_res','u_orb','u_t','u_breath','u_music','u_scroll','u_rip'].forEach(function(k){ U[k] = gl.getUniformLocation(prog, k); });

    var scale = small() ? 0.42 : 0.55, w = 0, h = 0;
    function resize(){
      var r = hero.getBoundingClientRect(); var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.max(2, Math.round(r.width * scale * dpr * (small() ? 1 : 1))); h = Math.max(2, Math.round(r.height * scale * dpr));
      if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    }
    resize();
    if('ResizeObserver' in window){ new ResizeObserver(resize).observe(hero); } else { window.addEventListener('resize', resize); }

    var rips = new Float32Array(24), ripI = 0;
    function addRipple(x, y, s){ rips[ripI*4] = x; rips[ripI*4+1] = y; rips[ripI*4+2] = now(); rips[ripI*4+3] = s; ripI = (ripI + 1) % 6; }
    var t0 = performance.now();
    function now(){ return (performance.now() - t0) / 1000; }
    function def(){ return small() ? [0.62, 0.70] : [0.72, 0.52]; }
    var orb = def().slice(), target = def().slice(), lastPtr = -99;
    var music = 0, musicT = 0, lastEmit = 0, breathVal = 0, lastPhase = '';
    var cue = document.createElement('div'); cue.className = 'breath-cue'; cue.setAttribute('aria-hidden','true'); cue.textContent = 'Breathe in';
    hero.appendChild(cue);

    function uvOf(e){ var r = hero.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; }
    var CYCLE = 9.5, INH = 0.44;
    function ease(x){ x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    var soundBtn = null;
    function findBtn(){ soundBtn = document.querySelector('.sound-toggle'); }
    var tries = 0, iv = setInterval(function(){ findBtn(); if(soundBtn || ++tries > 40) clearInterval(iv); }, 500);

    function frame(){
      var t = now();
      var ph = (t % CYCLE) / CYCLE;
      var b = ph < INH ? ease(ph / INH) : 1 - ease((ph - INH) / (1 - INH));
      breathVal += (b - breathVal) * 0.25;
      var phase = ph < INH ? 'Breathe in' : 'Breathe out';
      if(phase !== lastPhase){ lastPhase = phase; cue.textContent = phase; cue.classList.toggle('is-in', ph < INH); }
      if(soundBtn){ musicT = soundBtn.classList.contains('is-on') ? 1 : 0; }
      music += (musicT - music) * 0.03;
      var idle = t - lastPtr > 5;
      var d = def();
      if(idle){ target[0] = d[0] + Math.sin(t * 0.21) * 0.05; target[1] = d[1] + Math.cos(t * 0.17) * 0.04; }
      orb[0] += (target[0] - orb[0]) * 0.055; orb[1] += (target[1] - orb[1]) * 0.055;
      if(music > 0.6 && t - lastEmit > 3.4){ lastEmit = t; addRipple(orb[0], orb[1], 0.75); }
      var hr = hero.getBoundingClientRect(); var sc = Math.max(0, Math.min(1, -hr.top / Math.max(1, hr.height * 0.9)));
      draw(t, sc);
    }
    function draw(t, sc){
      gl.uniform2f(U.u_res, w, h); gl.uniform2f(U.u_orb, orb[0], orb[1]); gl.uniform1f(U.u_t, t);
      gl.uniform1f(U.u_breath, breathVal); gl.uniform1f(U.u_music, music); gl.uniform1f(U.u_scroll, sc || 0);
      gl.uniform4fv(U.u_rip, rips);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    window.__auroraRipple = function(x, y, s){ addRipple(x, y, s || 1); };
    window.__auroraOrb = function(){ return orb.slice(); };

    if(reduce){
      // one calm still frame, no loop, no pointer response
      orb = def().slice(); breathVal = 0.5; draw(14, 0); cue.remove();
      return;
    }

    var visible = true, running = false, slow = 0, frames = 0, last = performance.now();
    function loop(){
      if(!running) return;
      var tn = performance.now(), dt = tn - last; last = tn;
      frames++; if(frames > 20 && frames < 140){ slow += dt > 26 ? 1 : 0; }
      if(frames === 140 && slow > 55 && scale > 0.34){ scale = Math.max(0.34, scale * 0.72); resize(); }
      frame(); requestAnimationFrame(loop);
    }
    function start(){ if(running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
    function stop(){ running = false; }
    if('IntersectionObserver' in window){ new IntersectionObserver(function(es){ visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(hero); }
    document.addEventListener('visibilitychange', function(){ document.hidden ? stop() : start(); });
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); stop(); hero.classList.add('aurora-css'); });
    start();

    function onMove(e){
      if(e.pointerType === 'mouse' && !fine) return;
      var u = uvOf(e); if(u[0] < -0.05 || u[0] > 1.05 || u[1] < -0.05 || u[1] > 1.05) return;
      target[0] = u[0]; target[1] = u[1]; lastPtr = now();
    }
    hero.addEventListener('pointermove', onMove, { passive: true });
    hero.addEventListener('pointerdown', function(e){
      if(e.target.closest('a,button,input,select,textarea,.sound-toggle')) return;
      var u = uvOf(e); target[0] = u[0]; target[1] = u[1]; lastPtr = now(); addRipple(u[0], u[1], 1);
    }, { passive: true });
  }

  /* ---------- 2. Drifting light motes (2D canvas, lazy, pauses off screen) ---------- */
  function sprite(rgb){
    var s = 64, c = document.createElement('canvas'); c.width = c.height = s; var x = c.getContext('2d');
    var g = x.createRadialGradient(s/2, s/2, 0, s/2, s/2, s/2);
    g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.25, 'rgba(' + rgb + ',.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s); return c;
  }
  function motes(sec, cfg){
    if(!sec || reduce) return;
    var cv = document.createElement('canvas'); cv.className = 'motes'; cv.setAttribute('aria-hidden','true');
    cv.style.zIndex = String(cfg.z); sec.appendChild(cv);
    var ctx = cv.getContext('2d'), sprites = cfg.colors.map(sprite), P = [], W = 0, H = 0, mx = -999, my = -999, run = false, vis = false;
    var count = small() ? cfg.n[0] : cfg.n[1];
    function size(){ var r = sec.getBoundingClientRect(); var dpr = Math.min(window.devicePixelRatio || 1, 1.5); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size();
    if('ResizeObserver' in window){ new ResizeObserver(function(){ size(); }).observe(sec); }
    for(var i = 0; i < count; i++){ P.push({ x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 9, vx: (Math.random() - 0.5) * 0.12, vy: -0.05 - Math.random() * 0.22, ph: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.9, c: (Math.random() * sprites.length) | 0 }); }
    function step(ts){
      if(!run) return; var t = ts / 1000;
      ctx.clearRect(0, 0, W, H);
      for(var i = 0; i < P.length; i++){
        var p = P[i];
        p.x += p.vx + Math.sin(t * p.sp + p.ph) * 0.12; p.y += p.vy;
        var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if(d2 < 16000){ var f = (1 - d2 / 16000) * 1.2, dd = Math.sqrt(d2) + 0.01; p.x += dx / dd * f; p.y += dy / dd * f; }
        if(p.y < -20){ p.y = H + 20; p.x = Math.random() * W; } if(p.x < -20) p.x = W + 20; if(p.x > W + 20) p.x = -20;
        var a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * p.sp * 1.6 + p.ph))) * cfg.alpha;
        ctx.globalAlpha = a; var s = p.r * 2.4; ctx.drawImage(sprites[p.c], p.x - s / 2, p.y - s / 2, s, s);
      }
      requestAnimationFrame(step);
    }
    function go(){ if(run || !vis || document.hidden) return; run = true; requestAnimationFrame(step); }
    if('IntersectionObserver' in window){ new IntersectionObserver(function(es){ vis = es[0].isIntersecting; if(vis) go(); else run = false; }, { rootMargin: '80px' }).observe(sec); }
    document.addEventListener('visibilitychange', function(){ if(document.hidden) run = false; else go(); });
    if(fine){ sec.addEventListener('pointermove', function(e){ var r = sec.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }, { passive: true }); sec.addEventListener('pointerleave', function(){ mx = my = -999; }); }
  }

  /* ---------- 3. Soft gradient meshes (CSS blobs, transform-only) ---------- */
  function mesh(sec, z, tone, append){
    if(!sec) return;
    var m = document.createElement('div'); m.className = 'mesh mesh-' + tone; m.setAttribute('aria-hidden','true'); m.style.zIndex = z;
    m.innerHTML = '<i></i><i></i><i></i>'; if(append) sec.appendChild(m); else sec.insertBefore(m, sec.firstChild);
  }

  /* ---------- 4. Prism light over the statement band ---------- */
  function prism(sec){
    if(!sec) return;
    var p = document.createElement('div'); p.className = 'prism'; p.setAttribute('aria-hidden','true');
    p.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
    var bg = sec.querySelector('.statement-bg'); if(bg) bg.insertAdjacentElement('afterend', p); else sec.insertBefore(p, sec.firstChild);
    if(reduce) return;
    var px = 0, py = 0, tx = 0, ty = 0, vis = false, run = false;
    function tick(){
      if(!run) return;
      var r = sec.getBoundingClientRect(), prog = (window.innerHeight / 2 - (r.top + r.height / 2)) / window.innerHeight; // -1..1 across the viewport
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      p.style.setProperty('--px', px.toFixed(3)); p.style.setProperty('--py', py.toFixed(3)); p.style.setProperty('--sy', prog.toFixed(3));
      requestAnimationFrame(tick);
    }
    if('IntersectionObserver' in window){ new IntersectionObserver(function(es){ vis = es[0].isIntersecting; if(vis && !run){ run = true; requestAnimationFrame(tick); } else if(!vis){ run = false; } }).observe(sec); }
    sec.addEventListener('pointermove', function(e){ var r = sec.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; }, { passive: true });
  }

  /* ---------- 5. Pointer-aware glow on cards, gentle tilt on photo frames ---------- */
  function glow(){
    if(!fine || reduce) return;
    document.addEventListener('pointermove', function(e){
      var el = e.target.closest && e.target.closest('.card,.start-item,.who-item,.walkaway');
      if(!el) return; var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    [].forEach.call(document.querySelectorAll('.problems-media,.who-media,.well-media'), function(el){
      var raf = 0;
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf); raf = requestAnimationFrame(function(){ el.style.transform = 'perspective(1000px) rotateY(' + (x * 5).toFixed(2) + 'deg) rotateX(' + (-y * 4).toFixed(2) + 'deg)'; });
      }, { passive: true });
      el.addEventListener('pointerleave', function(){ cancelAnimationFrame(raf); el.style.transform = ''; });
    });
  }

  /* ---------- 6. Easter eggs: a singing bowl, and a minute to breathe ---------- */
  var actx = null;
  function soundOk(){ try{ return localStorage.getItem('dlco-sound') !== 'off'; }catch(e){ return true; } }
  function bowl(f){
    if(!soundOk()) return;
    var AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
    try{
      if(!actx) actx = new AC(); if(actx.state === 'suspended') actx.resume();
      var t = actx.currentTime, out = actx.createGain(); out.gain.value = 0.16; out.connect(actx.destination);
      [[1, 1], [2.76, 0.42], [5.4, 0.2], [8.9, 0.08]].forEach(function(pr, i){
        var o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f * pr[0] * (1 + (i ? 0.002 * i : 0));
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pr[1], t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 5.5 - i * 0.7);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 6);
      });
    }catch(e){}
  }
  var ov = null, timers = [], lastFocus = null;
  function buildOverlay(){
    ov = document.createElement('div'); ov.className = 'breathe'; ov.hidden = true; ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); ov.setAttribute('aria-label','A moment to breathe');
    ov.innerHTML = '<div class="b-orb" aria-hidden="true"><i></i><i></i><i></i></div><p class="b-msg" aria-live="polite">Take a breath</p><p class="b-sub"></p><button type="button" class="btn btn-outline-light b-close">Back to the page</button>';
    document.body.appendChild(ov);
    ov.querySelector('.b-close').addEventListener('click', closeBreathe);
    ov.addEventListener('keydown', function(e){ if(e.key === 'Escape'){ closeBreathe(); } else if(e.key === 'Tab'){ e.preventDefault(); ov.querySelector('.b-close').focus(); } });
  }
  function clearT(){ timers.forEach(clearTimeout); timers = []; }
  function openBreathe(){
    if(!ov) buildOverlay();
    if(!ov.hidden) return;
    lastFocus = document.activeElement; ov.hidden = false; requestAnimationFrame(function(){ ov.classList.add('on'); });
    root.classList.add('breathing'); if(window.__lenis && window.__lenis.stop) window.__lenis.stop();
    var msg = ov.querySelector('.b-msg'), sub = ov.querySelector('.b-sub'), orb = ov.querySelector('.b-orb');
    ov.querySelector('.b-close').focus({ preventScroll: true });
    var seq = [], k;
    for(k = 1; k <= 3; k++){ seq.push(['in', 'Breathe in', 4000, k], ['hold', 'Hold gently', 2000, k], ['out', 'Breathe out', 6000, k]); }
    var i = 0;
    function next(){
      if(i >= seq.length){
        orb.className = 'b-orb done'; msg.textContent = 'There. Calm is a practice, and so is a well-run business.'; sub.textContent = 'Run well. Grow well. Be well.'; bowl(196); return;
      }
      var s = seq[i++]; orb.className = 'b-orb ' + s[0]; msg.textContent = s[1]; sub.textContent = 'Breath ' + s[3] + ' of 3';
      if(s[0] === 'in') bowl(i === 1 ? 174.6 : 261.6);
      timers.push(setTimeout(next, s[2]));
    }
    msg.textContent = 'Take a breath'; sub.textContent = 'A little pause, just for you'; orb.className = 'b-orb';
    timers.push(setTimeout(next, 1600));
  }
  function closeBreathe(){
    if(!ov || ov.hidden) return; clearT(); ov.classList.remove('on'); root.classList.remove('breathing');
    setTimeout(function(){ ov.hidden = true; }, 500);
    if(window.__lenis && window.__lenis.start) window.__lenis.start();
    if(lastFocus && lastFocus.focus) try{ lastFocus.focus({ preventScroll: true }); }catch(e){}
  }
  function eggs(){
    // Type "breathe" anywhere (not in a form field)
    var buf = '';
    document.addEventListener('keydown', function(e){
      var t = e.target; if(t && /^(input|textarea|select)$/i.test(t.tagName)) return;
      if(e.key.length !== 1) return; buf = (buf + e.key.toLowerCase()).slice(-7);
      if(buf === 'breathe'){ buf = ''; openBreathe(); }
    });
    // Triple-tap "Be well." in the hero
    var bw = document.querySelector('.hero-title .soft'), taps = 0, tt = 0;
    if(bw){ bw.style.cursor = 'default'; bw.addEventListener('click', function(){ var n = Date.now(); taps = n - tt < 900 ? taps + 1 : 1; tt = n; if(taps >= 3){ taps = 0; openBreathe(); } }); }
    // Tap the gold star in the hero: a singing bowl and a ripple from the orb
    var star = document.querySelector('.hero-creds i');
    if(star){ star.style.cursor = 'pointer'; star.addEventListener('click', function(){ bowl(220); if(window.__auroraRipple){ var o = window.__auroraOrb(); window.__auroraRipple(o[0], o[1], 1.2); } }); }
    try{ console.log('%c✦ Hello, curious one. Type "breathe" anywhere on this page.', 'color:#B89B5E;font:italic 15px Georgia,serif'); }catch(e){}
  }

  /* ---------- init ---------- */
  function init(){
    var q = function(s){ return document.querySelector(s); };
    motes(q('.difference'), { z: 1, n: [14, 30], alpha: 0.9, colors: ['217,199,160', '255,236,200', '240,190,176'] });
    motes(q('.assess'), { z: -1, n: [12, 26], alpha: 0.7, colors: ['217,199,160', '170,200,184'] });
    motes(q('.final'), { z: 1, n: [16, 34], alpha: 0.9, colors: ['217,199,160', '255,236,200', '240,190,176', '190,180,230'] });
    glow(); eggs();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
