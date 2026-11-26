/* One persistent Three.js world: an AI agent network. Native scroll drives a fractional chapter value;
   the camera, light and set pieces all interpolate from that one number.
   (Architecture after the "scroll worlds" pattern in MengTo/Skills, MIT.) */
(function () {
  "use strict";
  var T = window.THREE;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t * t * (3 - 2 * t); };

  /* ───────────── authored shots: camera + world grade per chapter ───────────── */
  var ORG = new T.Vector3(30, 16, -95);
  var SHOTS = [
    /* 0 hero     */ { p: [0,6.5,40], t: [-40,11,-200], fov: 40, g: { top: [0.004,0.002,0.003], mid: [0.055,0.008,0.014], hor: [0.24,0.035,0.045], moon: [0.62,0.26,0.24], lit: [0.46,0.13,0.15], shd: [0.03,0.006,0.012], fog: [0.09,0.016,0.026], star: 1, aur: 0, org: 1, nodes: 0, tun: 0, expo: 0.62, bloom: 0.53 } },
    /* 1 approach */ { p: [-9,8,-38], t: [2,15,-95], fov: 42, g: { top: [0.004,0.002,0.004], mid: [0.06,0.008,0.016], hor: [0.27,0.04,0.05], moon: [0.56,0.24,0.22], lit: [0.44,0.12,0.14], shd: [0.03,0.006,0.012], fog: [0.09,0.016,0.026], star: 1, aur: 0, org: 1, nodes: 0.25, tun: 0, expo: 0.62, bloom: 0.62 } },
    /* 2 work A   */ { p: [0,11,-100], t: [14,13,-150], fov: 46, g: { top: [0.005,0.002,0.004], mid: [0.06,0.008,0.022], hor: [0.26,0.035,0.06], moon: [0.52,0.22,0.22], lit: [0.44,0.12,0.16], shd: [0.03,0.006,0.016], fog: [0.09,0.015,0.03], star: 1, aur: 0, org: 0.8, nodes: 1, tun: 0, expo: 0.62, bloom: 0.62 } },
    /* 3 work B   */ { p: [2,13,-138], t: [12,13,-190], fov: 46, g: { top: [0.005,0.002,0.004], mid: [0.058,0.008,0.026], hor: [0.25,0.034,0.07], moon: [0.5,0.2,0.22], lit: [0.44,0.11,0.17], shd: [0.03,0.006,0.018], fog: [0.09,0.014,0.032], star: 1, aur: 0, org: 0.5, nodes: 1, tun: 0, expo: 0.62, bloom: 0.62 } },
    /* 4 work C   */ { p: [0,12,-176], t: [10,12,-232], fov: 46, g: { top: [0.005,0.002,0.004], mid: [0.056,0.008,0.028], hor: [0.24,0.032,0.075], moon: [0.5,0.2,0.22], lit: [0.43,0.11,0.18], shd: [0.03,0.006,0.02], fog: [0.085,0.014,0.034], star: 1, aur: 0, org: 0.3, nodes: 1, tun: 0.15, expo: 0.62, bloom: 0.62 } },
    /* 5 stack    */ { p: [10,9.5,-246], t: [10,10,-330], fov: 58, g: { top: [0.002,0.001,0.003], mid: [0.04,0.006,0.014], hor: [0.18,0.026,0.04], moon: [0.4,0.16,0.16], lit: [0.3,0.08,0.1], shd: [0.02,0.004,0.01], fog: [0.06,0.01,0.02], star: 0.8, aur: 0, org: 0, nodes: 0.2, tun: 1, expo: 0.62, bloom: 0.71 } },
    /* 6 services */ { p: [8,7,-318], t: [10,32,-420], fov: 48, g: { top: [0.002,0.001,0.004], mid: [0.05,0.008,0.03], hor: [0.2,0.03,0.07], moon: [0.4,0.16,0.2], lit: [0.3,0.08,0.14], shd: [0.022,0.005,0.014], fog: [0.065,0.012,0.03], star: 1, aur: 1, org: 0, nodes: 0, tun: 0.2, expo: 0.62, bloom: 0.68 } },
    /* 7 contact  */ { p: [8,22,-352], t: [10,9,-440], fov: 42, g: { top: [0.012,0.006,0.012], mid: [0.15,0.03,0.05], hor: [0.72,0.22,0.1], moon: [1.0,0.5,0.34], lit: [1.0,0.46,0.34], shd: [0.12,0.025,0.05], fog: [0.4,0.11,0.09], star: 0.35, aur: 0.35, org: 0, nodes: 0, tun: 0, expo: 0.8, bloom: 0.6 } }
  ];

  SHOTS.forEach(function (sh, i) { if (i > 0) { sh.p[0] += 16; sh.t[0] += 16; } });
  SHOTS.forEach(function (sh) { sh.g.net = 1; sh.g.ckt = 1; });
  SHOTS[5].g.ckt = .55; SHOTS[6].g.ckt = .7; SHOTS[7].g.net = .55; SHOTS[7].g.ckt = .8;
  var NODE_COLORS = [0xff3b4d, 0xff7a59, 0xd6246e, 0xffb26b, 0xff5c7a, 0xc41e3a];

  /* ───────────── shaders ───────────── */
  var SKY_V = "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }";
  var SKY_F = [
    "uniform vec3 uTop, uMid, uHor; varying vec3 vDir;",
    "void main(){ vec3 d = normalize(vDir); float h = clamp(d.y, -.3, 1.);",
    "  vec3 col = mix(uHor, uMid, smoothstep(0., .32, h)); col = mix(col, uTop, smoothstep(.22, .85, h));",
    "  col = mix(col*.35, col, smoothstep(-.3, .0, d.y));",
    "  col += uHor * exp(-abs(d.y)*10.) * .5;",
    "  gl_FragColor = vec4(col, 1.); }"
  ].join("\n");

  /* circuit-board plane: orthogonal traces, junction pads, pulses running along the traces (CRM data flow) */
  var CKT_V = "varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }";
  var CKT_F = [
    "uniform float uTime, uI; uniform vec3 uCam, uColor;", "varying vec3 vW;",
    "float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }",
    "void main(){",
    "  float dist = length(vW.xz - uCam.xz);",
    "  vec2 p = vW.xz/6.; vec2 id = floor(p), f = fract(p);",
    "  float rh = h21(id), rv = h21(id + 7.7), rd = h21(id + 3.3);",
    "  float w = .028 + dist*.00006;",
    "  float hOn = step(.42, rh), vOn = step(.42, rv);",
    "  float th = hOn*(1. - smoothstep(w, w*2.4, abs(f.y - .5)));",
    "  float tv = vOn*(1. - smoothstep(w, w*2.4, abs(f.x - .5)));",
    "  float pad = hOn*vOn*(1. - smoothstep(.07, .11, length(f - .5)));",
    "  float ring = hOn*vOn*step(.55, rd)*(smoothstep(.15,.17,length(f-.5)) - smoothstep(.19,.21,length(f-.5)));",
    "  float ph = fract(p.x*.16 - uTime*(.3 + rh*.55) + rh*9.);",
    "  float pv = fract(p.y*.16 - uTime*(.3 + rv*.55) + rv*9.);",
    "  float pulse = th*smoothstep(.0, .03, ph)*(1.-smoothstep(.03, .14, ph)) + tv*smoothstep(.0, .03, pv)*(1.-smoothstep(.03, .14, pv));",
    "  float a = (th + tv)*.22 + pad*.6 + ring*.5 + pulse*1.7;",
    "  float fade = (1. - smoothstep(60., 460., dist))*smoothstep(0., 18., dist);",
    "  gl_FragColor = vec4(uColor*a*fade*uI, a*fade*uI*.6); }"
  ].join("\n");

  /* generic node/edge/signal graph shaders */
  var EDGE_V = "uniform vec3 uCam; uniform float uFar; varying float vA; void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); float d = length(position - uCam); vA = (1.-smoothstep(uFar*.5, uFar, d))*smoothstep(5., 18., d); }";
  var EDGE_F = "uniform vec3 uColor; uniform float uI; varying float vA; void main(){ gl_FragColor = vec4(uColor*uI*vA*.8, uI*vA*.5); }";
  var SIG_V = [
    "attribute vec3 aB; attribute float aSpd, aPh, aSz; uniform float uTime, uPR, uI, uFar; uniform vec3 uCam; varying float vA;",
    "void main(){ float u = fract(uTime*aSpd + aPh); vec3 p = mix(position, aB, u);",
    "  vec4 mv = modelViewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*mv; float d = length(p - uCam);",
    "  gl_PointSize = clamp(aSz*uPR*(70./max(-mv.z, 1.)), 2., 11.*uPR);",
    "  vA = sin(u*3.14159)*(1.-smoothstep(uFar*.4, uFar, d))*smoothstep(5., 18., d)*uI; }"
  ].join("\n");
  var SIG_F = "uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(mix(uColor, vec3(1.), .55)*a*vA*1.7, a*vA); }";
  var NODE_V = [
    "attribute float aSz, aPh; uniform float uTime, uPR, uI, uFar; uniform vec3 uCam; varying float vA;",
    "void main(){ vec4 mv = modelViewMatrix*vec4(position, 1.); gl_Position = projectionMatrix*mv; float d = length(position - uCam);",
    "  float pulse = .8 + .2*sin(uTime*1.6 + aPh);",
    "  gl_PointSize = clamp(aSz*pulse*uPR*(70./max(-mv.z, 1.)), 2., 22.*uPR);",
    "  vA = (1.-smoothstep(uFar*.5, uFar, d))*smoothstep(5., 18., d)*uI; }"
  ].join("\n");
  var NODE_F = "uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord-.5); float core = smoothstep(.2, .0, d); float halo = smoothstep(.5, .0, d)*.5; gl_FragColor = vec4(mix(uColor, vec3(1.), .5)*(core + halo)*vA*1.4, (core + halo)*vA); }";

  var BEAM_V = "varying vec3 vN, vV; varying float vY; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix*mv; }";
  var BEAM_F = [
    "uniform vec3 uColor; uniform float uI, uH; varying vec3 vN, vV; varying float vY;",
    "void main(){ float f = pow(1.-abs(dot(normalize(vN), normalize(vV))), 1.5);",
    "  float t = vY/uH + .5; float fade = smoothstep(0., .42, t)*(1.-smoothstep(.55, 1., t));",
    "  float a = f*fade*uI; gl_FragColor = vec4(uColor*(.6+f), a); }"
  ].join("\n");
  var UV_V = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }";
  var POOL_F = "uniform vec3 uColor; uniform float uI; varying vec2 vUv; void main(){ vec2 c = vUv-.5; float r = length(c)*2.; float a = pow(max(1.-r,0.), 2.4); gl_FragColor = vec4(uColor*a*uI, a*uI); }";

  var TUN_V = [
    "attribute vec3 aP; uniform float uTime, uPR, uI; uniform vec3 uC; varying float vA;",
    "void main(){ float L = 100.; float z = mod(aP.z + uTime*(6. + aP.y*1.5), L);",
    "  vec3 w = vec3(uC.x + cos(aP.x)*aP.y, uC.y + sin(aP.x)*aP.y, uC.z + 8. - z);",
    "  vec4 mv = viewMatrix*vec4(w, 1.); gl_Position = projectionMatrix*mv;",
    "  gl_PointSize = clamp(2.2*uPR*(30./max(-mv.z,1.)), 1., 6.*uPR);",
    "  vA = uI*smoothstep(0., 8., z)*(1.-smoothstep(78., 100., z))*(.35 + .65*smoothstep(3.,14.,aP.y)); }"
  ].join("\n");

  var FS_V = "varying vec2 vUv; void main(){ vUv = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
  var BRIGHT_F = "uniform sampler2D tScene; uniform float uThr; varying vec2 vUv; void main(){ vec3 c = texture2D(tScene, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c*clamp((l-uThr)/(l+1e-4), 0., 1.), 1.); }";
  var BLUR_F = [
    "uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;",
    "void main(){ vec3 c = texture2D(tMap, vUv).rgb*.227027;",
    "  c += (texture2D(tMap, vUv+uDir*1.3846).rgb + texture2D(tMap, vUv-uDir*1.3846).rgb)*.3162162;",
    "  c += (texture2D(tMap, vUv+uDir*3.2308).rgb + texture2D(tMap, vUv-uDir*3.2308).rgb)*.0702703;",
    "  gl_FragColor = vec4(c, 1.); }"
  ].join("\n");
  var COMP_F = [
    "uniform sampler2D tScene, tB0, tB1, tB2; uniform float uBloom, uExpo, uTime, uFade, uGrain; uniform vec2 uRes;",
    "uniform vec4 uG[32]; uniform float uGR[32]; uniform float uGA[32]; uniform int uGN; uniform float uRefr, uRain, uFrost, uLight, uDPR, uBezel; uniform vec2 uPtr; varying vec2 vUv;",
    "float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }",
    "vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }",
    "vec3 bloomAt(vec2 uv){ return (texture2D(tB0, uv).rgb*.55 + texture2D(tB1, uv).rgb*.8 + texture2D(tB2, uv).rgb*1.1)*uBloom; }",
    "vec3 gradeAt(vec2 uv){ vec3 c = texture2D(tScene, uv).rgb + bloomAt(uv); return pow(aces(c*uExpo), vec3(1./2.2)); }",
    "float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }",
    "void main(){",
    "  vec2 d0 = vUv - .5; float r2 = dot(d0, d0); vec2 ca = d0*r2*.012;",
    "  vec3 c = vec3(texture2D(tScene, vUv + ca).r, texture2D(tScene, vUv).g, texture2D(tScene, vUv - ca).b) + bloomAt(vUv);",
    "  c = pow(aces(c*uExpo), vec3(1./2.2));",
    "  vec2 px = gl_FragCoord.xy; float inside = -1.; vec2 gp = vec2(0.); vec4 gg = vec4(0.); float gr = 0., ga = 1., shadow = 0.;",
    "  for (int i = 0; i < 32; i++) {",
    "    if (i >= uGN) break;",
    "    vec4 g = uG[i]; vec2 p = px - g.xy; float sd = sdRR(p, g.zw, uGR[i]);",
    "    if (sd < 0.) { inside = float(i); gp = p; gg = g; gr = uGR[i]; ga = uGA[i]; }",
    "    else if (abs(p.x) < g.z + 160.*uDPR && abs(p.y) < g.w + 160.*uDPR) { float s = sdRR(p + vec2(0., 9.*uDPR), g.zw, uGR[i]); shadow = max(shadow, exp(-max(s, 0.)/(20.*uDPR))*.36*uGA[i]); }",
    "  }",
    "  if (inside >= 0.) {",
    "    float depth = -sdRR(gp, gg.zw, gr);",
    "    float B = min(uBezel*uDPR, min(gg.z, gg.w)*.9); float t = clamp(depth/B, 0., 1.);",
    "    vec2 e = vec2(1.5, 0.);",
    "    vec2 n = normalize(vec2(sdRR(gp + e.xy, gg.zw, gr) - sdRR(gp - e.xy, gg.zw, gr), sdRR(gp + e.yx, gg.zw, gr) - sdRR(gp - e.yx, gg.zw, gr)) + 1e-6);",
    "    float prof = pow(1. - t, 2.2);",
    "    vec2 off = -n*prof*uRefr*B*1.7;",
    "    vec3 col;",
    "    if (uFrost < .02) {",
    "      float k = uRain*.18;",
    "      col = vec3(gradeAt((px + off*(1. + k))/uRes).r, gradeAt((px + off)/uRes).g, gradeAt((px + off*(1. - k))/uRes).b);",
    "    } else {",
    "      float rad = uFrost*18.*uDPR; vec2 o = px + off; vec3 s = vec3(0.);",
    "      s += texture2D(tScene, (o + vec2( rad, 0.))/uRes).rgb; s += texture2D(tScene, (o + vec2(-rad, 0.))/uRes).rgb;",
    "      s += texture2D(tScene, (o + vec2(0.,  rad))/uRes).rgb; s += texture2D(tScene, (o + vec2(0., -rad))/uRes).rgb;",
    "      s += texture2D(tScene, (o + vec2( rad,  rad)*.7)/uRes).rgb; s += texture2D(tScene, (o + vec2(-rad,  rad)*.7)/uRes).rgb;",
    "      s += texture2D(tScene, (o + vec2( rad, -rad)*.7)/uRes).rgb; s += texture2D(tScene, (o + vec2(-rad, -rad)*.7)/uRes).rgb;",
    "      s = s/8. + bloomAt(o/uRes); col = pow(aces(s*uExpo), vec3(1./2.2));",
    "    }",
    "    vec2 L = normalize(uPtr - gg.xy + vec2(1e-3));",
    "    float edge = pow(1. - t, 3.);",
    "    float s1 = pow(max(dot(n, L), 0.), 2.5), s2 = pow(max(dot(n, -L), 0.), 2.5)*.5;",
    "    col += vec3(1., .96, .96)*(s1 + s2)*edge*uLight*1.15;",
    "    col += vec3(1., .8, .82)*pow(1. - t, 6.)*.09*uLight;",
    "    col *= 1. - .14*edge*uRefr;",
    "    col = mix(col, col*.55 + vec3(.05, .008, .016), clamp(uFrost*.85, 0., 1.));",
    "    c = mix(c, col, smoothstep(0., 1.5*uDPR, depth)*ga);",
    "  } else c *= 1. - shadow;",
    "  float v = smoothstep(1.0, .2, length(d0*vec2(1., .92))*1.3); c *= mix(.5, 1., v);",
    "  float g2 = hash(vUv*uRes + fract(uTime*24.)*97.) - .5; c += g2*uGrain;",
    "  gl_FragColor = vec4(c*uFade, 1.); }"
  ].join("\n");

  /* ───────────── helpers ───────────── */
  function glowTexture(size, stops) {
    var c = document.createElement("canvas"); c.width = c.height = size;
    var g = c.getContext("2d"), r = size / 2, grd = g.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(function (s) { grd.addColorStop(s[0], s[1]); });
    g.fillStyle = grd; g.fillRect(0, 0, size, size);
    return new T.CanvasTexture(c);
  }
  function mix3(out, a, b, t) { out.r = lerp(a[0], b[0], t); out.g = lerp(a[1], b[1], t); out.b = lerp(a[2], b[2], t); }
  function mixG(a, b, t, k) { return lerp(a[k], b[k], t); }
  function rnd(seedObj) { seedObj.s = (seedObj.s * 16807) % 2147483647; return (seedObj.s - 1) / 2147483646; }

  /* A graph = glowing edges + signals travelling along them + pulsing nodes. Three draw calls, all GPU-animated. */
  function buildGraph(pts, edges, U, o) {
    var group = new T.Group(), E = edges.length;
    var lp = new Float32Array(E * 6);
    edges.forEach(function (e, i) { var a = pts[e[0]], b = pts[e[1]]; lp.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); });
    var lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(lp, 3));
    var shared = { uCam: U.cam, uFar: { value: o.far }, uColor: { value: o.color }, uI: { value: 1 } };
    var lines = new T.LineSegments(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uCam: shared.uCam, uFar: shared.uFar, uColor: shared.uColor, uI: shared.uI }, vertexShader: EDGE_V, fragmentShader: EDGE_F }));
    lines.frustumCulled = false; group.add(lines);

    var per = o.signalsPerEdge || 1, S = E * per, sa = new Float32Array(S * 3), sb = new Float32Array(S * 3), sp = new Float32Array(S), sph = new Float32Array(S), sz = new Float32Array(S), seed = { s: o.seed || 7 };
    for (var i = 0; i < E; i++) for (var k = 0; k < per; k++) {
      var j = i * per + k, a = pts[edges[i][0]], b = pts[edges[i][1]], fwd = rnd(seed) > .5;
      var A = fwd ? a : b, B = fwd ? b : a;
      sa.set([A.x, A.y, A.z], j * 3); sb.set([B.x, B.y, B.z], j * 3);
      sp[j] = .07 + rnd(seed) * .16; sph[j] = rnd(seed); sz[j] = 2.6 + rnd(seed) * 2.4;
    }
    var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sa, 3)); sg.setAttribute("aB", new T.BufferAttribute(sb, 3));
    sg.setAttribute("aSpd", new T.BufferAttribute(sp, 1)); sg.setAttribute("aPh", new T.BufferAttribute(sph, 1)); sg.setAttribute("aSz", new T.BufferAttribute(sz, 1));
    var sigMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.time, uPR: U.pr, uCam: U.cam, uFar: shared.uFar, uColor: shared.uColor, uI: shared.uI }, vertexShader: SIG_V, fragmentShader: SIG_F });
    var sigs = new T.Points(sg, sigMat); sigs.frustumCulled = false; group.add(sigs);

    var N = pts.length, np = new Float32Array(N * 3), ns = new Float32Array(N), nph = new Float32Array(N);
    pts.forEach(function (p, i) { np.set([p.x, p.y, p.z], i * 3); ns[i] = (o.hubs && o.hubs[i]) ? 30 : 8 + rnd(seed) * 6; nph[i] = rnd(seed) * 6.28; });
    var ng = new T.BufferGeometry(); ng.setAttribute("position", new T.BufferAttribute(np, 3)); ng.setAttribute("aSz", new T.BufferAttribute(ns, 1)); ng.setAttribute("aPh", new T.BufferAttribute(nph, 1));
    var nodeMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.time, uPR: U.pr, uCam: U.cam, uFar: shared.uFar, uColor: shared.uColor, uI: shared.uI }, vertexShader: NODE_V, fragmentShader: NODE_F });
    var nodes = new T.Points(ng, nodeMat); nodes.frustumCulled = false; group.add(nodes);
    group.userData.setI = function (v) { shared.uI.value = v; group.visible = v > .01; };
    return group;
  }

  /* ───────────── world ───────────── */
  function create(canvas, opts) {
    opts = opts || {};
    var mobile = !!opts.mobile;
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch (e) { return null; }
    if (!renderer.getContext()) return null;
    renderer.setClearColor(0x070304, 1);
    renderer.info.autoReset = false;

    var isGL2 = renderer.capabilities.isWebGL2;
    var floatOK = isGL2 && (renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float"));
    var maxPR = mobile ? 1.25 : 1.5;
    var pr = Math.min(window.devicePixelRatio || 1, maxPR);
    var prQ = /[?&]pr=([0-9.]+)/.exec(location.search); if (prQ) pr = Math.max(.2, parseFloat(prQ[1]) || pr); /* test/debug: render at a lower resolution */
    var quality = { pr: pr, bloomLevels: mobile ? 2 : 3, bloomEvery: mobile ? 2 : 1 };

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(40, 1, 0.5, 1400);
    var clock = { t: 0 };
    var cam = new T.Vector3(), look = new T.Vector3();
    var pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    var hover = -1;

    var posCurve = new T.CatmullRomCurve3(SHOTS.map(function (s) { return new T.Vector3(s.p[0], s.p[1], s.p[2]); }), false, "centripetal");
    var tgtCurve = new T.CatmullRomCurve3(SHOTS.map(function (s) { return new T.Vector3(s.t[0], s.t[1], s.t[2]); }), false, "centripetal");

    var U = {
      time: { value: 0 }, cam: { value: new T.Vector3() }, pr: { value: pr },
      top: { value: new T.Color() }, mid: { value: new T.Color() }, hor: { value: new T.Color() },
      lit: { value: new T.Color() }, shd: { value: new T.Color() }
    };

    /* backdrop dome (deep red gradient) follows the camera */
    var skyGroup = new T.Group(); scene.add(skyGroup);
    var sky = new T.Mesh(new T.SphereGeometry(900, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uTop: U.top, uMid: U.mid, uHor: U.hor }, vertexShader: SKY_V, fragmentShader: SKY_F }));
    sky.renderOrder = -10; skyGroup.add(sky);

    /* circuit-board floor and a fainter ceiling */
    var ckt = [];
    [{ y: -14, i: 1 }, { y: 48, i: .4 }].forEach(function (L, k) {
      var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uTime: U.time, uI: { value: L.i }, uCam: U.cam, uColor: { value: new T.Color(1, .2, .26) } }, vertexShader: CKT_V, fragmentShader: CKT_F });
      var mesh = new T.Mesh(new T.PlaneGeometry(1700, 1700, 1, 1), m);
      mesh.rotation.x = -Math.PI / 2; mesh.position.y = L.y; mesh.frustumCulled = false; mesh.renderOrder = k; scene.add(mesh); ckt.push({ mesh: mesh, base: L.i });
    });

    /* ambient neural network: nodes in a tube along the flight path, nearest-neighbour links, signals running along them */
    var seed = { s: 20260 }, pts = [], hubs = {}, NN = mobile ? 70 : 130;
    for (var i = 0; i < NN; i++) {
      var z = 70 - rnd(seed) * 540, x = 22 + (rnd(seed) - .5) * 130, y = -6 + rnd(seed) * 48;
      pts.push(new T.Vector3(x, y, z)); if (rnd(seed) < .09) hubs[i] = true;
    }
    var edges = [], seen = {};
    pts.forEach(function (a, i) {
      var order = pts.map(function (b, j) { return [j, a.distanceTo(b)]; }).filter(function (d) { return d[0] !== i && d[1] < 40; }).sort(function (p, q) { return p[1] - q[1]; }).slice(0, 3);
      order.forEach(function (d) { var key = Math.min(i, d[0]) + "-" + Math.max(i, d[0]); if (!seen[key]) { seen[key] = 1; edges.push([i, d[0]]); } });
    });
    var network = buildGraph(pts, edges, U, { far: mobile ? 220 : 300, color: new T.Color(1, .22, .3), signalsPerEdge: 1, hubs: hubs, seed: 11 });
    scene.add(network);

    /* reasoning network (services chapter): layered nodes, fully linked between layers, signals flowing left to right */
    var rp = [], rl = [4, 7, 9, 7, 4], rEdges = [], layerIdx = [], rseed = { s: 99 };
    rl.forEach(function (n, li) {
      var ids = [];
      for (var k = 0; k < n; k++) { rp.push(new T.Vector3(26 + (li - 2) * 26, 32 + (k - (n - 1) / 2) * 7, -440 + (rnd(rseed) - .5) * 10)); ids.push(rp.length - 1); }
      layerIdx.push(ids);
    });
    for (var li = 0; li < rl.length - 1; li++) layerIdx[li].forEach(function (a) { layerIdx[li + 1].forEach(function (b) { if (rnd(rseed) < .7) rEdges.push([a, b]); }); });
    var reasoning = buildGraph(rp, rEdges, U, { far: 380, color: new T.Color(1, .24, .34), signalsPerEdge: 1, seed: 5 });
    scene.add(reasoning);

    scene.add(new T.AmbientLight(0xb04a55, .5));
    var coreLight = new T.PointLight(0xff3b4d, 2.2, 80, 1.6); coreLight.position.copy(ORG); scene.add(coreLight);

    /* ───────────── the central Agentforce hub: core, orbiting rings, shell, data beam ───────────── */
    var org = new T.Group(); org.position.copy(ORG); scene.add(org);
    var core = new T.Mesh(new T.IcosahedronGeometry(2.3, 1), new T.MeshStandardMaterial({ color: 0x2a0a10, emissive: 0xff2a3d, emissiveIntensity: 1.25, metalness: .5, roughness: .28, flatShading: true }));
    org.add(core);
    var coreWire = new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(2.55, 1)), new T.LineBasicMaterial({ color: 0xffc2c8, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }));
    org.add(coreWire);
    var shell = new T.LineSegments(new T.EdgesGeometry(new T.IcosahedronGeometry(5.2, 2)), new T.LineBasicMaterial({ color: 0xff3b4d, transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false }));
    org.add(shell);
    var coreGlow = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(256, [[0, "rgba(255,200,200,1)"], [.25, "rgba(255,60,75,.45)"], [1, "rgba(255,60,75,0)"]]), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    coreGlow.scale.set(30, 30, 1); org.add(coreGlow);
    var rings = [], ringDefs = [[7.2, .05, [.5, 0, .2], .18], [9.6, .04, [1.2, .3, -.4], -.12], [12.2, .035, [-.3, .9, .6], .08]], sats = [];
    ringDefs.forEach(function (d, k) {
      var g = new T.Group(); g.rotation.set(d[2][0], d[2][1], d[2][2]);
      g.add(new T.Mesh(new T.TorusGeometry(d[0], d[1], 8, 180), new T.MeshBasicMaterial({ color: k === 1 ? 0xffb07a : 0xff9aa5, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false })));
      for (var s2 = 0; s2 < 3; s2++) {
        var sat = new T.Mesh(new T.OctahedronGeometry(.28 + s2 * .06), new T.MeshBasicMaterial({ color: 0xffffff }));
        sat.userData = { r: d[0], a: s2 * 2.1 + k, sp: d[3] * (1 + s2 * .25) }; g.add(sat); sats.push(sat);
      }
      org.add(g); rings.push({ g: g, sp: d[3] });
    });
    var beam = new T.Mesh(new T.CylinderGeometry(.9, .9, 280, 28, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uColor: { value: new T.Color(1., .32, .36) }, uI: { value: .8 }, uH: { value: 280 } }, vertexShader: BEAM_V, fragmentShader: BEAM_F }));
    beam.position.set(ORG.x, 20, ORG.z); scene.add(beam);
    var pool = new T.Mesh(new T.PlaneGeometry(150, 150), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uColor: { value: new T.Color(.9, .12, .18) }, uI: { value: 1 } }, vertexShader: UV_V, fragmentShader: POOL_F }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(ORG.x, -13.4, ORG.z); pool.renderOrder = 6; scene.add(pool);

    /* ───────────── project nodes + integration thread ───────────── */
    var nodesGroup = new T.Group(); scene.add(nodesGroup);
    var nodes = [], glowTex = glowTexture(128, [[0, "rgba(255,255,255,1)"], [.3, "rgba(255,255,255,.4)"], [1, "rgba(255,255,255,0)"]]);
    var curvePts = [ORG.clone().add(new T.Vector3(0, -2, -8))];
    for (var n = 0; n < 6; n++) {
      var pos = new T.Vector3(30 + Math.sin(n * 1.3) * 16, 13 + Math.cos(n * 1.1) * 4, -118 - n * 24);
      var col = new T.Color(NODE_COLORS[n]);
      var grp = new T.Group(); grp.position.copy(pos);
      var body = new T.Mesh(new T.OctahedronGeometry(1.15), new T.MeshStandardMaterial({ color: col.clone().multiplyScalar(.25), emissive: col, emissiveIntensity: 1.1, metalness: .6, roughness: .3, flatShading: true }));
      var wire = new T.LineSegments(new T.EdgesGeometry(new T.OctahedronGeometry(1.5)), new T.LineBasicMaterial({ color: col, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false }));
      var ring = new T.Mesh(new T.TorusGeometry(2.4, .03, 8, 96), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }));
      ring.rotation.set(1.2 + n * .2, .3, n);
      var halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: .7, depthWrite: false, blending: T.AdditiveBlending }));
      halo.scale.set(10, 10, 1);
      var stem = new T.Mesh(new T.CylinderGeometry(.06, .06, 40, 6, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uColor: { value: col }, uI: { value: .5 }, uH: { value: 40 } }, vertexShader: BEAM_V, fragmentShader: BEAM_F }));
      stem.position.y = -22;
      grp.add(body, wire, ring, halo, stem); nodesGroup.add(grp);
      nodes.push({ g: grp, body: body, ring: ring, halo: halo, wire: wire, base: pos.y, ph: n * 1.7, boost: 0 });
      curvePts.push(pos.clone());
    }
    var threadCurve = new T.CatmullRomCurve3(curvePts, false, "catmullrom", .5);
    var thread = new T.Mesh(new T.TubeGeometry(threadCurve, 240, .045, 6, false), new T.MeshBasicMaterial({ color: 0xff8a95, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false }));
    nodesGroup.add(thread);
    var pulseN = mobile ? 14 : 26, pulseGeo = new T.BufferGeometry(), pulsePos = new Float32Array(pulseN * 3), tmpV = new T.Vector3();
    pulseGeo.setAttribute("position", new T.BufferAttribute(pulsePos, 3));
    var pulses = new T.Points(pulseGeo, new T.PointsMaterial({ size: 1.4, map: glowTex, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }));
    pulses.frustumCulled = false; nodesGroup.add(pulses);

    /* ───────────── data-stream tunnel (stack chapter) ───────────── */
    var tunnel = new T.Group(); scene.add(tunnel);
    var TC = new T.Vector3(26, 10, -250);
    var tn = mobile ? 600 : 1400, tp = new Float32Array(tn * 3);
    for (var q = 0; q < tn; q++) { tp[q * 3] = Math.random() * 6.2832; tp[q * 3 + 1] = 3 + Math.pow(Math.random(), .8) * 13; tp[q * 3 + 2] = Math.random() * 100; }
    var tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(new Float32Array(tn * 3), 3)); tg.setAttribute("aP", new T.BufferAttribute(tp, 3));
    var tunMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.time, uPR: U.pr, uI: { value: 1 }, uC: { value: TC } }, vertexShader: TUN_V, fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,0.,d)*vA; gl_FragColor = vec4(vec3(1.,.42,.44)*1.4, a); }" });
    var tunPts = new T.Points(tg, tunMat); tunPts.frustumCulled = false; tunnel.add(tunPts);
    var gates = [];
    for (var gI = 0; gI < 9; gI++) {
      var gm = new T.Mesh(new T.TorusGeometry(10.5, .07, 8, 120), new T.MeshBasicMaterial({ color: 0xff6a75, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false }));
      gm.position.set(TC.x, TC.y, TC.z - 8 - gI * 10.5); tunnel.add(gm); gates.push(gm);
    }

    /* ───────────── post-processing: bloom · grade · vignette · grain ───────────── */
    var quadGeo = new T.BufferGeometry(); quadGeo.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    var quad = new T.Mesh(quadGeo, null); quad.frustumCulled = false;
    var qScene = new T.Scene(); qScene.add(quad); var qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    function fsMat(frag, uniforms) { return new T.ShaderMaterial({ vertexShader: FS_V, fragmentShader: frag, uniforms: uniforms, depthTest: false, depthWrite: false }); }
    var brightMat = fsMat(BRIGHT_F, { tScene: { value: null }, uThr: { value: .62 } });
    var blurMat = fsMat(BLUR_F, { tMap: { value: null }, uDir: { value: new T.Vector2() } });
    var P = { uBloom: { value: .8 }, uExpo: { value: 1 }, uFade: { value: 0 }, uGrain: { value: .028 }, uRes: { value: new T.Vector2(1, 1) } };
    var GMAX = 32, GU = { uG: { value: [] }, uGR: { value: new Float32Array(GMAX) }, uGA: { value: new Float32Array(GMAX) }, uGN: { value: 0 }, uRefr: { value: .6 }, uRain: { value: .3 }, uFrost: { value: 0 }, uLight: { value: .8 }, uDPR: { value: 1 }, uBezel: { value: 24 }, uPtr: { value: new T.Vector2(-5000, 5000) } };
    for (var gi = 0; gi < GMAX; gi++) GU.uG.value.push(new T.Vector4());
    var glassCfg = { refr: .6, rain: .3, frost: 0, light: .8 }, glassLite = false;
    var compMat = fsMat(COMP_F, { tScene: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, uBloom: P.uBloom, uExpo: P.uExpo, uTime: U.time, uFade: P.uFade, uGrain: P.uGrain, uRes: P.uRes, uG: GU.uG, uGR: GU.uGR, uGA: GU.uGA, uGN: GU.uGN, uRefr: GU.uRefr, uRain: GU.uRain, uFrost: GU.uFrost, uLight: GU.uLight, uDPR: GU.uDPR, uBezel: GU.uBezel, uPtr: GU.uPtr });
    var sceneRT, rtBright, tmpRT = [], blurRT = [], rtType = floatOK ? T.HalfFloatType : T.UnsignedByteType;
    function mkRT(w, h, depth, samples) { return new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: rtType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: !!depth, stencilBuffer: false, samples: samples || 0 }); }
    function buildTargets(w, h) {
      [sceneRT, rtBright].concat(tmpRT, blurRT).forEach(function (r) { if (r) r.dispose(); });
      tmpRT = []; blurRT = [];
      sceneRT = mkRT(w, h, true, isGL2 && !mobile ? 2 : 0);
      rtBright = mkRT(w / 2, h / 2, false);
      for (var l = 0; l < 3; l++) { var d = Math.pow(2, l + 1); tmpRT.push(mkRT(w / d, h / d, false)); blurRT.push(mkRT(w / d, h / d, false)); }
    }
    var W = 1, H = 1;
    function resize() {
      W = canvas.clientWidth || window.innerWidth; H = canvas.clientHeight || window.innerHeight;
      renderer.setPixelRatio(quality.pr); renderer.setSize(W, H, false);
      var bw = Math.floor(W * quality.pr), bh = Math.floor(H * quality.pr);
      camera.aspect = W / H; camera.updateProjectionMatrix();
      P.uRes.value.set(bw, bh); U.pr.value = quality.pr; GU.uDPR.value = quality.pr; buildTargets(bw, bh); bloomDirty = true;
    }
    function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }

    /* ───────────── per-frame ───────────── */
    var right = new T.Vector3(), up = new T.Vector3(0, 1, 0), fwd = new T.Vector3();
    var frames = 0, ema = 16, lastFade = 0, bloomDirty = true, bloomTick = 0;

    function render(dt, state, opts2) {
      opts2 = opts2 || {}; renderer.info.reset();
      clock.t += dt; U.time.value = clock.t;
      var prog = clamp(state.smooth, 0, SHOTS.length - 1);
      var i0 = Math.min(SHOTS.length - 2, Math.floor(prog)), lt = ease(clamp(prog - i0, 0, 1));
      var A = SHOTS[i0].g, B = SHOTS[i0 + 1].g;

      var tt = prog / (SHOTS.length - 1);
      posCurve.getPoint(tt, cam); tgtCurve.getPoint(tt, look);
      var fov = lerp(SHOTS[i0].fov, SHOTS[i0 + 1].fov, lt);
      if (camera.aspect < .8) { var k = (.8 - camera.aspect) / .8; fwd.copy(look).sub(cam).normalize(); cam.addScaledVector(fwd, -14 * k); fov += 12 * k; }
      pointer.sx = lerp(pointer.sx, pointer.x, 1 - Math.exp(-3 * dt)); pointer.sy = lerp(pointer.sy, pointer.y, 1 - Math.exp(-3 * dt));
      fwd.copy(look).sub(cam).normalize(); right.crossVectors(fwd, up).normalize();
      var par = opts2.reduced ? 0 : 1;
      cam.addScaledVector(right, pointer.sx * .9 * par).addScaledVector(up, pointer.sy * .5 * par);
      look.addScaledVector(right, pointer.sx * .5 * par).addScaledVector(up, pointer.sy * .3 * par);
      camera.position.copy(cam); camera.lookAt(look);
      if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      U.cam.value.copy(cam); skyGroup.position.copy(cam);

      mix3(U.top.value, A.top, B.top, lt); mix3(U.mid.value, A.mid, B.mid, lt); mix3(U.hor.value, A.hor, B.hor, lt);
      mix3(U.lit.value, A.lit, B.lit, lt); mix3(U.shd.value, A.shd, B.shd, lt);
      renderer.setClearColor(U.hor.value, 1);
      var orgV = mixG(A, B, lt, "org"), nodesV = mixG(A, B, lt, "nodes"), tunV = mixG(A, B, lt, "tun"), reaV = mixG(A, B, lt, "aur"), netV = mixG(A, B, lt, "net"), cktV = mixG(A, B, lt, "ckt");

      ckt.forEach(function (c) { c.mesh.position.x = cam.x; c.mesh.position.z = cam.z; c.mesh.material.uniforms.uI.value = c.base * cktV; });
      network.userData.setI(netV); reasoning.userData.setI(reaV);

      org.visible = orgV > .01; shell.visible = org.visible; org.scale.setScalar(.6 + orgV * .4);
      core.rotation.y += dt * .3; core.rotation.x += dt * .12; coreWire.rotation.y -= dt * .18; shell.rotation.y += dt * .05;
      rings.forEach(function (r, ri) { r.g.rotation.z += dt * r.sp * (ri % 2 ? -1 : 1); });
      sats.forEach(function (s) { s.userData.a += dt * s.userData.sp * 2; s.position.set(Math.cos(s.userData.a) * s.userData.r, Math.sin(s.userData.a) * s.userData.r, 0); });
      coreGlow.material.opacity = .55 * orgV + .25; coreLight.intensity = 1.0 + 1.6 * orgV;
      beam.material.uniforms.uI.value = .5 + .45 * (1 - clamp(prog / 6, 0, 1));
      pool.material.uniforms.uI.value = .3 + .8 * orgV;

      nodesGroup.visible = nodesV > .01; thread.material.opacity = .55 * nodesV;
      nodes.forEach(function (nd, ni) {
        nd.g.position.y = nd.base + Math.sin(clock.t * .6 + nd.ph) * .6;
        nd.body.rotation.y += dt * .5; nd.body.rotation.x += dt * .2; nd.wire.rotation.copy(nd.body.rotation); nd.ring.rotation.z += dt * .35;
        nd.boost = lerp(nd.boost, hover === ni ? 1 : 0, 1 - Math.exp(-6 * dt));
        var s = 1 + nd.boost * .45; nd.body.scale.setScalar(s); nd.wire.scale.setScalar(s); nd.ring.scale.setScalar(1 + nd.boost * .25);
        nd.halo.material.opacity = (.45 + nd.boost * .5) * nodesV; nd.halo.scale.setScalar(10 + nd.boost * 6);
        nd.body.material.emissiveIntensity = 1.1 + nd.boost * 1.4;
      });
      for (var pI = 0; pI < pulseN; pI++) {
        var u = ((clock.t * .035 + pI / pulseN) % 1); threadCurve.getPoint(u, tmpV);
        pulsePos[pI * 3] = tmpV.x; pulsePos[pI * 3 + 1] = tmpV.y; pulsePos[pI * 3 + 2] = tmpV.z;
      }
      pulseGeo.attributes.position.needsUpdate = true; pulses.material.opacity = nodesV;

      tunnel.visible = tunV > .01; tunMat.uniforms.uI.value = tunV;
      gates.forEach(function (g, gi) { var wave = .5 + .5 * Math.sin(clock.t * 2.2 - gi * .7); g.material.opacity = (.12 + .5 * wave) * tunV; });

      P.uBloom.value = mixG(A, B, lt, "bloom") * (quality.bloomLevels > 2 ? 1 : .85);
      P.uExpo.value = mixG(A, B, lt, "expo");
      if (P.uFade.value < 1) P.uFade.value = clamp(P.uFade.value + dt * 1.1, 0, 1);

      renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera);
      /* bloom is soft and slow-changing: on phones it is rebuilt every 2nd frame (every 3rd while scrolling) and the last result reused.
         That removes 7 of the 9 render-target passes on those frames (tile-based GPUs pay for every pass) with no visible difference */
      var bStep = !mobile ? 1 : (opts2 && opts2.scrolling ? Math.max(3, quality.bloomEvery) : quality.bloomEvery);
      if (bloomDirty || bStep <= 1 || (++bloomTick % bStep) === 0) {
        bloomDirty = false;
        brightMat.uniforms.tScene.value = sceneRT.texture; pass(brightMat, rtBright);
        var src = rtBright.texture;
        for (var l = 0; l < 3; l++) {
          var tr = tmpRT[l], br = blurRT[l];
          blurMat.uniforms.tMap.value = src; blurMat.uniforms.uDir.value.set(1 / tr.width, 0); pass(blurMat, tr);
          blurMat.uniforms.tMap.value = tr.texture; blurMat.uniforms.uDir.value.set(0, 1 / br.height); pass(blurMat, br);
          src = br.texture;
        }
      }
      compMat.uniforms.tScene.value = sceneRT.texture; compMat.uniforms.tB0.value = blurRT[0].texture; compMat.uniforms.tB1.value = blurRT[1].texture; compMat.uniforms.tB2.value = blurRT[2].texture;
      pass(compMat, null);

      frames++; ema = lerp(ema, dt * 1000, .05);
      /* a shader that fails to link on a GPU would leave a black screen: detect it on the first frames and hand over to the DOM glass */
      if ((frames === 3 || frames === 12 || frames === 60) && renderer.info.programs && renderer.info.programs.some(function (p) { return p.diagnostics && p.diagnostics.runnable === false; }) && opts.onFail) opts.onFail("shader");
      if (mobile && frames > 40 && frames - lastFade > 45 && ema > 21 && quality.bloomEvery < 3) { quality.bloomEvery = 3; lastFade = frames; }  /* first step: cheaper bloom, no resize hitch */
      else if (frames > (mobile ? 40 : 90) && frames - lastFade > (mobile ? 45 : 90) && ema > (mobile ? 21 : 30) && quality.pr > .8) { quality.pr = Math.max(.8, quality.pr - .25); lastFade = frames; resize(); if (opts.onSlow) opts.onSlow(); }
    }

    resize();
    return {
      resize: resize, render: render,
      stats: function () { var i = renderer.info.render; return { pr: quality.pr, bloomEvery: quality.bloomEvery, calls: i.calls, tris: i.triangles, ema: ema }; },
      setPointer: function (x, y) { pointer.x = x; pointer.y = y; },
      setHover: function (i) { hover = i; },
      /* real glass: list of {x,y,w,h,r,a} in CSS pixels (top-left origin) */
      setGlass: function (list) {
        var n = Math.min(list.length, GMAX), p = quality.pr;
        for (var i = 0; i < n; i++) { var g = list[i]; GU.uG.value[i].set((g.x + g.w / 2) * p, (H - (g.y + g.h / 2)) * p, g.w / 2 * p, g.h / 2 * p); GU.uGR.value[i] = Math.min(g.r, g.w / 2, g.h / 2) * p; GU.uGA.value[i] = g.a; }
        GU.uGN.value = n;
      },
      setGlassParams: function (o) {
        for (var k in o) glassCfg[k] = o[k];
        GU.uRefr.value = glassCfg.refr; GU.uRain.value = glassLite ? 0 : glassCfg.rain; GU.uFrost.value = glassCfg.frost; GU.uLight.value = glassCfg.light;
      },
      setGlassLite: function (b) { glassLite = !!b; GU.uRain.value = glassLite ? 0 : glassCfg.rain; },
      setLight: function (x, y) { GU.uPtr.value.set(x * quality.pr, (H - y) * quality.pr); },
      getCanvas: function () { return canvas; },
      renderer: renderer
    };
  }

  window.createWorld = create;
})();
