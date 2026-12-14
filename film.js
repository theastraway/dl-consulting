/* Danielle & Co. "Film": one fixed, full-viewport WebGL background that morphs scene to scene as you scroll.
   Scenes (all procedural or our own photos, nothing stock-video): 0 dawn mist over the intro sanctuary still, 1 stone-and-water still,
   2 water + crystal refraction, 3 infinity-pool still, 4 golden aurora + breath orb, 5 glass-pavilion still. Stops follow the sections.
   Scroll position drives the morph (eased, Lenis-synced). Falls back to the static photo layout without WebGL or with reduced motion. */
(function(){
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root = document.documentElement;
  var small = function(){ return window.innerWidth < 760 || !fine; };
  var hero = document.querySelector('.hero');
  if(reduce || !hero){ root.classList.add('film-off'); return; }

  var VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = "\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec2 u_res,u_orb;\nuniform float u_t,u_breath,u_music,u_a,u_b,u_m,u_orbw;\nuniform vec4 u_rip[6];\nuniform sampler2D u_p0,u_p1,u_p2,u_p3;\nuniform vec4 u_ia,u_ld;\nfloat h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}\nfloat fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return s;}\nfloat fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<2;i++){s+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return s;}\nvec3 tex(float k,vec2 q){\n  vec3 c=vec3(.2,.17,.13);\n  if(k<.5){ if(u_ld.x>.5) c=texture2D(u_p0,q).rgb; }\n  else if(k<1.5){ if(u_ld.y>.5) c=texture2D(u_p1,q).rgb; }\n  else if(k<2.5){ if(u_ld.z>.5) c=texture2D(u_p2,q).rgb; }\n  else { if(u_ld.w>.5) c=texture2D(u_p3,q).rgb; }\n  return c;\n}\nfloat iaOf(float k){ return k<.5?u_ia.x:(k<1.5?u_ia.y:(k<2.5?u_ia.z:u_ia.w)); }\nvec2 cover(vec2 uv,float ia,float zoom,vec2 dr){\n  float asp=u_res.x/u_res.y; vec2 s=asp>ia?vec2(1.,ia/asp):vec2(asp/ia,1.);\n  return (uv-.5)*s/zoom+.5+dr;\n}\nvec3 photoScene(float k,vec2 uv,float t){\n  vec2 w=vec2(fbm2(uv*3.+t*.05),fbm2(uv*3.+7.-t*.04))-.5;\n  vec2 dr=vec2(sin(t*.05),cos(t*.04))*.012;\n  vec2 q=cover(uv+w*.014,iaOf(k),1.1+.035*sin(t*.06),dr);\n  vec3 c=tex(k,q);\n  float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,.9); c*=vec3(1.04,1.0,.94);\n  c+=vec3(1.,.86,.62)*.14*exp(-length(uv-vec2(.16+.1*sin(t*.08),.92))*2.1);\n  return c;\n}\nvec3 mistScene(vec2 uv,float t){\n  float asp=u_res.x/u_res.y; vec2 p=(uv-.5)*vec2(asp,1.);\n  vec3 c=photoScene(0.,uv,t);\n  float m=fbm(p*1.4+vec2(t*.03,0.)+fbm2(p*2.+t*.04)*1.2);\n  vec3 mist=mix(vec3(1.,.92,.78),vec3(.96,.74,.70),fbm2(p*1.1-t*.02));\n  c+=mist*pow(m,2.2)*.55;\n  return c;\n}\nvec3 waterScene(vec2 uv,float t){\n  float asp=u_res.x/u_res.y; vec2 p=uv*vec2(asp,1.)*5.2-250.;\n  float tt=t*.32+23.; vec3 acc=vec3(0.);\n  for(int ch=0;ch<3;ch++){\n    float off=float(ch-1)*.07; vec2 pp=p+vec2(off,0.); vec2 i=pp; float c=1.;\n    for(int k=0;k<4;k++){ float t2=tt*(1.-3.5/float(k+1)); i=pp+vec2(cos(t2-i.x)+sin(t2+i.y),sin(t2-i.y)+cos(t2+i.x)); c+=1./length(vec2(pp.x/(sin(i.x+t2)/.005),pp.y/(cos(i.y+t2)/.005))); }\n    c/=4.; c=1.17-pow(c,1.4); acc[ch]=pow(abs(c),8.);\n  }\n  vec3 deep=mix(vec3(.05,.17,.18),vec3(.12,.27,.26),uv.y);\n  vec3 c=deep+acc*vec3(.95,.97,1.)*.85;\n  c+=vec3(1.,.9,.7)*pow(max(0.,sin(uv.x*3.+uv.y*1.5+t*.05)),10.)*.13;\n  c=mix(c,c*vec3(1.1,1.0,.86),.4);\n  return c;\n}\nvec3 auroraScene(vec2 uv,float t){\n  float asp=u_res.x/u_res.y; vec2 p=(uv-.5)*vec2(asp,1.); float tt=t*.045;\n  vec2 q=vec2(fbm(p*1.6+tt),fbm(p*1.6+vec2(5.2,1.3)-tt));\n  vec2 r=vec2(fbm(p*1.8+q*2.+vec2(1.7,9.2)+tt*1.5),fbm(p*1.8+q*2.+vec2(8.3,2.8)-tt*1.2));\n  float f=fbm(p*1.4+r*1.6);\n  vec3 gold=vec3(.90,.70,.34),blush=vec3(.95,.66,.60),sage=vec3(.50,.72,.60),lilac=vec3(.66,.60,.86);\n  vec3 col=mix(gold,blush,smoothstep(.2,.8,f));col=mix(col,sage,smoothstep(.55,.95,r.y)*.4);col=mix(col,lilac,smoothstep(.55,.9,q.y)*.3);\n  return vec3(.075,.058,.042)+col*pow(f,1.35)*1.35;\n}\nvec3 sceneCol(float id,vec2 uv,float t){\n  if(id<.5) return mistScene(uv,t);\n  if(id<2.5 && id>1.5) return waterScene(uv,t);\n  if(id>3.5 && id<4.5) return auroraScene(uv,t);\n  if(id<1.5) return photoScene(1.,uv,t);\n  if(id<3.5) return photoScene(2.,uv,t);\n  return photoScene(3.,uv,t);\n}\nvoid main(){\n  vec2 uv=gl_FragCoord.xy/u_res; float asp=u_res.x/u_res.y; vec2 p=(uv-.5)*vec2(asp,1.);\n  float t=u_t; float mm=u_m;\n  float nz=fbm(uv*vec2(asp,1.)*2.6+vec2(t*.04,-t*.03));\n  float edge=smoothstep(nz-.16,nz+.16,mm*1.32-.16);\n  vec2 dir=vec2(.7,.45);\n  vec3 A=vec3(0.),B=vec3(0.);\n  if(mm<.999) A=sceneCol(u_a,uv+dir*(nz-.5)*.10*mm,t);\n  if(mm>.001) B=sceneCol(u_b,uv-dir*(nz-.5)*.10*(1.-mm),t);\n  vec3 c=mix(A,B,edge);\n  float front=exp(-pow((mm*1.32-.16-nz)*7.,2.))*sin(mm*3.14159);\n  c+=vec3(.95,.8,.55)*front*.22;\n  // breath orb + crystal rings\n  if(u_orbw>.01){\n    vec2 o=(u_orb-.5)*vec2(asp,1.); vec2 od=p-o; float d=length(od); float R=.14+.045*u_breath;\n    float core=exp(-pow(d/R,2.)*1.5); float halo=exp(-d*3.0)*(.45+.55*u_breath);\n    float a=atan(od.y,od.x); float facet=.5+.5*abs(sin(a*3.+t*.15)); float rr=R*1.75;\n    vec3 prism=vec3(exp(-pow((d-rr*.95)*34.,2.)),exp(-pow((d-rr)*34.,2.)),exp(-pow((d-rr*1.05)*34.,2.)))*(.5+.5*u_breath);\n    prism+=vec3(exp(-pow((d-rr*1.75*(.96+.06*u_breath))*26.,2.)))*.3*vec3(1.,.9,.8);\n    c+=u_orbw*(vec3(1.,.94,.82)*core*.24+vec3(.86,.68,.36)*halo*.2+prism*(.14+.26*facet));\n  }\n  // ripples (taps, and the music)\n  float rip=0.;\n  for(int i=0;i<6;i++){vec4 w=u_rip[i];if(w.w>0.){float age=t-w.z;vec2 cc=(w.xy-.5)*vec2(asp,1.);float dd=length(p-cc);float rad=age*.30;rip+=exp(-pow((dd-rad)*13.,2.))*exp(-age*.75)*w.w;rip+=exp(-pow((dd-rad*.62)*18.,2.))*exp(-age*1.1)*w.w*.5;}}\n  c+=vec3(.9,.95,.95)*rip*.42;\n  c*=1.+u_music*.18;\n  c*=1.-.32*dot(p,p);\n  c+=(h(gl_FragCoord.xy+t)-.5)/200.;\n  gl_FragColor=vec4(clamp(c,0.,1.),1.);\n}\n";
  var PHOTOS = ['img/hero-intro-poster.webp', 'img/lux-stone-water.webp', 'img/lux-infinity-pool.webp', 'img/lux-glass-pavilion.webp'];
  // scene id at each stop, and the section each stop belongs to
  var STOPS = [
    { sel: '.hero', scene: 0, top: true },
    { sel: '.problems', scene: 1 },
    { sel: '.services', scene: 2 },
    { sel: '.wellbeing', scene: 3 },
    { sel: '.statement', scene: 4 },
    { sel: '.who', scene: 5 },
    { sel: '.assess', scene: 2 },
    { sel: '.final', scene: 4 }
  ];

  var cv = document.createElement('canvas'); cv.className = 'film'; cv.setAttribute('aria-hidden', 'true');
  var gl = null;
  try{ gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); }catch(e){}
  if(!gl){ root.classList.add('film-off'); return; }
  function sh(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var prog;
  try{ prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if(!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link'); }
  catch(e){ root.classList.add('film-off'); try{ console.warn('film shader unavailable'); }catch(_){} return; }
  gl.useProgram(prog);
  document.body.insertBefore(cv, document.body.firstChild);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  var aLoc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['u_res','u_orb','u_t','u_breath','u_music','u_a','u_b','u_m','u_orbw','u_rip','u_p0','u_p1','u_p2','u_p3','u_ia','u_ld'].forEach(function(k){ U[k] = gl.getUniformLocation(prog, k); });

  /* textures */
  var ia = [1.5, 0.68, 0.67, 1.5], ld = [0, 0, 0, 0], tex = [];
  for(var i = 0; i < 4; i++){
    var tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 34, 26, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U['u_p' + i], i); tex.push(tx);
  }
  var started = false;
  function loadTex(k, cb){
    var im = new Image(); im.decoding = 'async';
    im.onload = function(){
      var max = small() ? 768 : 1280, sc = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      var c = document.createElement('canvas'); c.width = Math.max(2, Math.round(im.naturalWidth * sc)); c.height = Math.max(2, Math.round(im.naturalHeight * sc));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[k]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      ia[k] = im.naturalWidth / im.naturalHeight; ld[k] = 1; if(cb) cb();
    };
    im.onerror = function(){ if(cb && k === 0) cb(); };
    im.src = PHOTOS[k];
  }

  /* size: render low-res and let CSS scale it up; fixed height so mobile address bars never resize it */
  var scale = small() ? 0.5 : 0.6, W = 2, H = 2, lastW = 0;
  function resize(){
    var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    var cw = window.innerWidth, ch = Math.max(window.innerHeight, window.screen ? Math.min(window.screen.height, 1400) : 0);
    if(Math.abs(cw - lastW) < 2 && W > 2) return; lastW = cw;
    W = Math.max(2, Math.round(cw * scale * dpr)); H = Math.max(2, Math.round(ch * scale * dpr));
    cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
  }
  resize(); window.addEventListener('resize', resize);

  /* stops follow the sections */
  var ys = [];
  function measure(){
    ys = STOPS.map(function(s){
      var el = document.querySelector(s.sel); if(!el) return null;
      var r = el.getBoundingClientRect(), top = r.top + window.scrollY;
      return s.top ? 0 : top + r.height / 2;
    });
    // drop missing stops
    for(var i = ys.length - 1; i >= 0; i--){ if(ys[i] === null){ ys.splice(i, 1); STOPS = STOPS.slice(0, i).concat(STOPS.slice(i + 1)); } }
  }
  measure();
  if('ResizeObserver' in window){ new ResizeObserver(function(){ measure(); }).observe(document.body); }
  window.addEventListener('load', function(){ measure(); setTimeout(measure, 1200); });
  function sstep(a, b, x){ x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function target(){
    var yc = window.scrollY + window.innerHeight * 0.5, n = ys.length;
    if(yc <= ys[0]) return 0; if(yc >= ys[n - 1]) return n - 1;
    for(var i = 0; i < n - 1; i++){ if(yc < ys[i + 1]){ var fr = (yc - ys[i]) / Math.max(1, ys[i + 1] - ys[i]); return i + sstep(0.2, 0.8, fr); } }
    return n - 1;
  }

  /* orb, breath, ripples, music */
  var rips = new Float32Array(24), ripI = 0, T0 = performance.now();
  function now(){ return (performance.now() - T0) / 1000; }
  function addRipple(x, y, s){ rips[ripI * 4] = x; rips[ripI * 4 + 1] = y; rips[ripI * 4 + 2] = now(); rips[ripI * 4 + 3] = s; ripI = (ripI + 1) % 6; }
  function defOrb(){ return small() ? [0.62, 0.70] : [0.72, 0.52]; }
  var orb = defOrb().slice(), orbT = defOrb().slice(), lastPtr = -99, music = 0, lastEmit = 0, breath = 0, lastPhase = '';
  var CYCLE = 11, INH = 0.42;
  function ease(x){ x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  var cue = document.createElement('div'); cue.className = 'breath-cue'; cue.setAttribute('aria-hidden', 'true'); cue.textContent = 'Breathe in'; hero.appendChild(cue);
  var soundBtn = null, tries = 0, iv = setInterval(function(){ soundBtn = document.querySelector('.sound-toggle'); if(soundBtn || ++tries > 40) clearInterval(iv); }, 500);
  window.__auroraRipple = function(x, y, s){ addRipple(x, y, s || 1); };
  window.__auroraOrb = function(){ return orb.slice(); };
  window.__filmState = function(){ return { t: ts, ys: ys.slice(), loaded: ld.slice() }; };

  document.addEventListener('pointermove', function(e){
    if(e.pointerType === 'mouse' && !fine) return; if(ts > 0.7) return;
    var r = hero.getBoundingClientRect(); if(r.bottom < 0 || r.top > window.innerHeight) return;
    orbT[0] = e.clientX / window.innerWidth; orbT[1] = 1 - (e.clientY - r.top) / Math.max(1, r.height); lastPtr = now();
  }, { passive: true });
  document.addEventListener('pointerdown', function(e){
    if(e.target.closest && e.target.closest('a,button,input,select,textarea,label,summary,.sound-toggle,.breathe')) return;
    addRipple(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight, 0.9);
    if(ts < 0.7){ orbT[0] = e.clientX / window.innerWidth; var r = hero.getBoundingClientRect(); orbT[1] = 1 - (e.clientY - r.top) / Math.max(1, r.height); lastPtr = now(); }
  }, { passive: true });

  /* loop */
  var ts = 0, last = performance.now(), running = false, frames = 0, slow = 0, parity = 0, ready = false;
  function drawFrame(dt){
    var t = now(), n = ys.length;
    var tg = target(); ts += (tg - ts) * (1 - Math.exp(-dt * 5.5));
    var i = Math.min(n - 2, Math.max(0, Math.floor(ts))), m = Math.min(1, Math.max(0, ts - i));
    if(ts >= n - 1){ i = n - 2; m = 1; }
    var sa = STOPS[i].scene, sb = STOPS[i + 1].scene;
    var ph = (t % CYCLE) / CYCLE, b = ph < INH ? ease(ph / INH) : 1 - ease((ph - INH) / (1 - INH));
    breath += (b - breath) * 0.2;
    var phase = ph < INH ? 'Breathe in' : 'Breathe out'; if(phase !== lastPhase){ lastPhase = phase; cue.textContent = phase; }
    music += ((soundBtn && soundBtn.classList.contains('is-on') ? 1 : 0) - music) * 0.03;
    var d = defOrb(); if(t - lastPtr > 5){ orbT[0] = d[0] + Math.sin(t * 0.21) * 0.05; orbT[1] = d[1] + Math.cos(t * 0.17) * 0.04; }
    orb[0] += (orbT[0] - orb[0]) * 0.055; orb[1] += (orbT[1] - orb[1]) * 0.055;
    // orb belongs to the mist scene (follows you) and the aurora scene (centered, breathing)
    var wa = sa === 0 || sa === 4 ? 1 : 0, wb = sb === 0 || sb === 4 ? 1 : 0, ow = wa * (1 - m) + wb * m;
    var pa = sa === 4 ? [0.5, 0.5] : orb, pb = sb === 4 ? [0.5, 0.5] : orb;
    var ox = pa[0] * (1 - m) + pb[0] * m, oy = pa[1] * (1 - m) + pb[1] * m;
    if(music > 0.6 && t - lastEmit > 3.6){ lastEmit = t; addRipple(ox, oy, 0.7); }
    gl.uniform2f(U.u_res, W, H); gl.uniform2f(U.u_orb, ox, oy); gl.uniform1f(U.u_t, t); gl.uniform1f(U.u_breath, breath);
    gl.uniform1f(U.u_music, music); gl.uniform1f(U.u_a, sa); gl.uniform1f(U.u_b, sb); gl.uniform1f(U.u_m, m); gl.uniform1f(U.u_orbw, ow);
    gl.uniform4fv(U.u_rip, rips); gl.uniform4f(U.u_ia, ia[0], ia[1], ia[2], ia[3]); gl.uniform4f(U.u_ld, ld[0], ld[1], ld[2], ld[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    cue.style.opacity = String(Math.max(0, 1 - ts * 2.2));
  }
  function loop(){
    if(!running) return;
    var tn = performance.now(), dt = Math.min(0.1, (tn - last) / 1000); last = tn;
    frames++; if(frames > 20 && frames < 150 && dt > 0.028) slow++;
    if(frames === 150 && slow > 60 && scale > 0.36){ scale = Math.max(0.36, scale * 0.72); lastW = 0; resize(); }
    if(small()){ parity ^= 1; if(parity){ requestAnimationFrame(loop); return; } dt = Math.min(0.1, dt * 2); }
    drawFrame(dt); requestAnimationFrame(loop);
  }
  function start(){ if(running || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', function(){ if(document.hidden) running = false; else start(); });
  cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); running = false; root.classList.remove('film-on'); root.classList.add('film-off'); });

  loadTex(0, function(){
    if(ready) return; ready = true;
    ts = target(); drawFrame(0.016);
    root.classList.add('film-on'); start();
    var k = 1; (function next(){ if(k > 3) return; loadTex(k++, function(){ setTimeout(next, 350); }); })();
  });
})();

/* Round 6: the AI intro film in the hero fades into the scroll film (same still), so the hand-off is seamless. */
(function(){
  var v = document.querySelector('.hero-video'), m = document.querySelector('.hero-media');
  if(!v || !m) return;
  v.addEventListener('playing', function(){ v.classList.add('is-playing'); });
  var tick = false;
  function f(){ tick = false; if(!document.documentElement.classList.contains('film-on')){ m.style.opacity = ''; return; }
    var h = window.innerHeight || 800, k = Math.min(1, Math.max(0, window.scrollY / (h * 0.8)));
    m.style.opacity = (1 - k * k).toFixed(3); }
  window.addEventListener('scroll', function(){ if(!tick){ tick = true; requestAnimationFrame(f); } }, { passive: true });
  f();
})();
