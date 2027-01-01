/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
// The interviewer in 3D, from docs/Design: Presence.view(canvas, { kind, mode, dark }).

/* The interviewer as a 3D object. No library: one small WebGL renderer, shared by every view on the page.

   const v = Presence.view(canvas, { kind: 'layers', mode: 'wait', dark: false });
   v.set({ mode: 'ask' });      wait | ask | hear | think
   v.level = () => 0.4;         how loud the voice is right now, 0 to 1 (yours or the interviewer's)
   v.stop();                                                                                              */
(function (root) {
'use strict';
const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max, sqrt, pow, floor, round, exp } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => { k = clamp(k); return k * k * k * (k * (6 * k - 15) + 10); };
/* smooth random wave, always the same for the same input */
const wob = (t, s) => (sin(t * 1.7 + s * 12.9) + sin(t * 2.9 + s * 78.2) * 0.7 + sin(t * 4.3 + s * 37.7) * 0.45) / 2.15;

/* ---------- small matrices (3x3 rotations, 4x4 camera) ---------- */
const rx = (a) => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }, ry = (a) => { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, rz = (a) => { const c = cos(a), s = sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
const m3 = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]); return o; };
const at3 = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2], m[1] * p[0] + m[4] * p[1] + m[7] * p[2], m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];
const m4 = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const norm = (v) => { const l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const camera = (eye, to, fov, ratio) => { const z = norm([eye[0] - to[0], eye[1] - to[1], eye[2] - to[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x), f = 1 / Math.tan(fov / 2), n = 0.1, r = 60; return m4([f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]); };

/* ---------- shapes: every edge is rounded, so it catches the light ---------- */
const grid = (P, cols, rows, close) => { const I = []; for (let j = 0; j < rows - 1; j++) for (let i = 0; i < (close ? cols : cols - 1); i++) { const a = j * cols + i, b = j * cols + ((i + 1) % cols), c = a + cols, d = b + cols; I.push(a, c, b, b, c, d); } return I; };
/* a square plate with round corners */
const plate = (w, h, r, b, n = 9) => { const V = [], C = w / 2 - r, ring = []; for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) { const a = (q + i / n) * PI / 2; ring.push([[1, -1, -1, 1][q] * C, [1, 1, -1, -1][q] * C, cos(a), sin(a)]); }
  const rows = [[-1, 0]]; for (let i = 0; i <= 7; i++) rows.push([-1 + i / 7, 1]); for (let i = 0; i <= 7; i++) rows.push([i / 7, 1]); rows.push([1, 0]);
  rows.forEach(([k, on]) => ring.forEach(([cx, cz, dx, dz]) => { const a = k * PI / 2, o = on ? r - b + b * cos(a) : 0, y = (k < 0 || (k === 0 && 0) ? -1 : 1) * (h / 2 - b) + b * sin(a), nx = on ? cos(a) : 0; V.push(on ? cx + dx * o : 0, k === 0 ? 0 : y, on ? cz + dz * o : 0, dx * nx, on ? sin(a) : k, dz * nx, 0); }));
  /* the two middle rows meet on the side wall */
  const R = ring.length, fixY = (row, y) => { for (let i = 0; i < R; i++) V[(row * R + i) * 7 + 1] = y; }; fixY(8, -h / 2 + b); fixY(9, h / 2 - b); return { V, I: grid(V, R, rows.length, true) }; };
/* a shape turned on a lathe: pts are [radius, height, normal out, normal up] */
const lathe = (pts, n = 72) => { const V = []; pts.forEach(([r, y, a, b]) => { for (let i = 0; i < n; i++) { const t = (i / n) * TAU; V.push(r * cos(t), y, r * sin(t), a * cos(t), b, a * sin(t), 0); } }); return { V, I: grid(V, n, pts.length, true) }; };
const ball = (R, n = 40) => { const p = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + (i / n) * PI; p.push([R * cos(a), R * sin(a), cos(a), sin(a)]); } return lathe(p, 64); };
/* a flat ring with round edges */
const band = (R, w, h, b) => { const p = []; [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]].forEach(([sx, sy, q]) => { for (let i = 0; i <= 6; i++) { const a = (q + i / 6) * PI / 2; p.push([R + sx * (w / 2 - b) + b * cos(a), sy * (h / 2 - b) + b * sin(a), cos(a), sin(a)]); } }); p.push(p[0].slice()); return lathe(p, 128); };

/* ---------- light: a photo studio. One big lamp above, a strip on the left, a thin one behind ---------- */
const VS = 'attribute vec3 aP;attribute vec3 aN;attribute float aS;uniform mat4 uV;uniform mat3 uR;uniform vec3 uT,uS;varying vec3 vN,vP,vL,vM;varying float vS;void main(){vL=aP*uS;vM=aN;vec3 p=uR*vL+uT;vP=p;vN=uR*(aN/uS);vS=aS;gl_Position=uV*vec4(p,1.);}';
const LIGHT = 'precision highp float;uniform vec3 uE;uniform float uD;float lamp(vec3 d,vec3 z,vec2 s,float f){float k=dot(d,z);if(k<.02)return 0.;vec3 x=normalize(cross(vec3(0.,1.,.001),z));vec3 y=cross(z,x);vec2 p=abs(vec2(dot(d,x),dot(d,y))/k);vec2 q=smoothstep(s+f,s-f*.6,p);return q.x*q.y;}' +
  'vec3 room(vec3 d,float r){float f=.05+r*.9;vec3 lo=mix(vec3(.50,.50,.49),vec3(.012,.013,.02),uD),hi=mix(vec3(.80,.80,.80),vec3(.05,.055,.075),uD);vec3 c=mix(lo,hi,smoothstep(-.5,.7,d.y));c+=vec3(1.)*lamp(d,normalize(vec3(-.25,1.,.35)),vec2(.95,.62),f)*mix(1.5,1.15,uD);c+=vec3(.93,.96,1.)*lamp(d,normalize(vec3(-1.,.28,.55)),vec2(.22,1.1),f)*mix(1.2,1.3,uD);c+=vec3(.86,.91,1.)*lamp(d,normalize(vec3(1.,.42,-.55)),vec2(.3,1.2),f)*mix(1.1,1.9,uD);return c;}' +
  'vec3 out3(vec3 c){c=c/(1.+max(c-vec3(.72),0.)*.55);return pow(clamp(c,0.,1.),vec3(1./2.2));}';
const FS = LIGHT + 'uniform vec3 uC,uC2,uB;uniform vec4 uA;uniform float uG,uW,uM;varying vec3 vN,vP,vL,vM;varying float vS;' +
  'void main(){vec3 n=normalize(vN),e=normalize(uE-vP);vec3 a=mix(uC,uC2,step(.5,vS));float nv=max(dot(n,e),0.);' +
  /* uA: how close the neighbours above and below are, and how strongly the light between them glows */
  'vec3 m=normalize(vM);float up=max(m.y,0.),dn=max(-m.y,0.),cu=smoothstep(.78,.98,up),cd=smoothstep(.78,.98,dn);float hood=1.-up*uA.x-dn*uA.y;vec3 L=normalize(vec3(-.42,.82,.5));float k=max(dot(n,L),0.);' +
  'vec3 amb=mix(mix(vec3(.46),vec3(.035,.04,.06),uD),mix(vec3(.86),vec3(.13,.14,.18),uD),n.y*.5+.5);vec3 dif=amb*mix(1.,hood,.9)+vec3(1.)*k*mix(.62,.82,uD)*mix(1.,hood,.75)+vec3(.8,.87,1.)*max(dot(n,normalize(vec3(1.,.3,-.4))),0.)*mix(.1,.42,uD);' +
  'float F=uM+(1.-uM)*pow(1.-nv,5.)*(1.-uG*.75);vec3 c=a*dif+room(reflect(-e,n),uG)*F*mix(1.,hood,.8);' +
  'float r=length(vL.xz)/uW;float g=(cu*uA.z+cd*uA.w)*exp(-r*r*2.2);c+=uB*g;gl_FragColor=vec4(out3(c),1.);}';
/* the soft shadow on the floor, and the blue light that falls on it */
const VF = 'attribute vec3 aP;uniform mat4 uV;uniform float uY,uZ;uniform vec2 uO;varying vec2 vQ;void main(){vQ=aP.xz*uZ;gl_Position=uV*vec4(vQ.x+uO.x,uY,vQ.y+uO.y,1.);}';
const FF = 'precision highp float;varying vec2 vQ;uniform vec4 uH;uniform vec4 uK;uniform vec3 uB;uniform float uD;uniform vec2 uPx;void main(){vec2 p=mat2(uH.x,-uH.y,uH.y,uH.x)*vQ;float s=uH.z;vec2 q=abs(p)-s*uH.w*.62;float d=mix(length(vQ)-s,length(max(q,0.))+min(max(q.x,q.y),0.)-s*(1.-uH.w*.62),uH.w);float a=uK.x*(1.-smoothstep(-uK.y,uK.y,d));a+=uK.x*.27*exp(-max(d+.1,0.)*2.4)*min(1.,s*s*1.4);float g=uK.z*exp(-dot(vQ,vQ)*.42)*smoothstep(4.4,1.6,length(vQ));vec3 c=uB*g;float al=clamp(a+g*.8,0.,1.)*smoothstep(4.6,3.,length(vQ));vec2 z=gl_FragCoord.xy/uPx;float rim=smoothstep(0.,.14,min(min(z.x,1.-z.x),min(z.y,1.-z.y)));gl_FragColor=vec4(pow(c,vec3(1./2.2))*g*.9,al)*rim;}';
/* dots, each one a tiny shaded ball */
const VD = 'attribute vec4 aP;attribute vec4 aC;uniform mat4 uV;uniform float uZ;varying vec4 vC;void main(){gl_Position=uV*vec4(aP.xyz,1.);gl_PointSize=aP.w*uZ/gl_Position.w;vC=aC;}';
const FD = LIGHT + 'varying vec4 vC;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float d=dot(p,p);if(d>1.)discard;vec3 n=vec3(p,sqrt(1.-d));float k=max(dot(n,normalize(vec3(-.4,.75,.55))),0.);vec3 c=vC.rgb*(mix(.42,.2,uD)+k*.85)+vec3(1.)*pow(max(dot(n,normalize(vec3(-.3,.7,.8))),0.),26.)*.35;c=mix(c,vC.rgb*1.15,vC.a);gl_FragColor=vec4(out3(c),1.);}';

/* liquid: balls that melt into each other, drawn by following a ray through each pixel */
const VG = 'attribute vec3 aP;varying vec2 vQ;void main(){vQ=aP.xz;gl_Position=vec4(aP.xz,0.,1.);}';
const FG = LIGHT + 'varying vec2 vQ;uniform vec4 uBall[6];uniform float uHue[6];uniform vec3 uX,uY,uZ,uC,uC2;uniform vec4 uK;uniform vec2 uF;' +
  'vec2 body(vec3 p){float d=9.,h=0.;for(int i=0;i<6;i++){float e=length(p-uBall[i].xyz)-uBall[i].w;float m=clamp(.5+.5*(d-e)/uK.x,0.,1.);d=mix(d,e,m)-uK.x*m*(1.-m);h=mix(h,uHue[i],smoothstep(0.,1.,m));}d-=uK.y*(sin(p.y*3.6+uK.z)+sin(p.x*3.1-uK.z*.8+1.)*sin(p.z*3.3+uK.z*.6));return vec2(d,h);}' +
  'void main(){vec3 e=uE,d=normalize(-uZ+uX*vQ.x*uF.x+uY*vQ.y*uF.y);float bb=dot(e,d),cc=dot(e,e)-5.3,dd=bb*bb-cc;if(dd<0.)discard;float t=-bb-sqrt(dd),end=-bb+sqrt(dd),near=1e3,hit=0.;vec2 q=vec2(0.);for(int i=0;i<96;i++){q=body(e+d*t);near=min(near,q.x/(t*uF.y)*uK.w);if(q.x<.0025){hit=1.;break;}t+=q.x*.86;if(t>end)break;}if(hit<.5&&t<=end&&q.x<.05)hit=1.;float a=hit>.5?1.:clamp(.75-near,0.,1.);if(a<=0.)discard;' +
  'vec3 p=e+d*t;if(hit<.5)q=body(p);vec2 o=vec2(.004,0.);vec3 n=normalize(vec3(body(p+o.xyy).x-body(p-o.xyy).x,body(p+o.yxy).x-body(p-o.yxy).x,body(p+o.yyx).x-body(p-o.yyx).x));vec3 v=-d;float nv=max(dot(n,v),0.);vec3 c=mix(uC,uC2,smoothstep(.12,.88,q.y));vec3 am=mix(mix(vec3(.46),vec3(.035,.04,.06),uD),mix(vec3(.86),vec3(.13,.14,.18),uD),n.y*.5+.5);float k=max(dot(n,normalize(vec3(-.42,.82,.5))),0.);float ao=clamp(.55+body(p+n*.22).x*2.1,0.,1.);c=c*(am*ao+k*mix(.62,.82,uD)*ao)+room(reflect(d,n),.09)*(.045+.955*pow(1.-nv,5.)*.8)*mix(ao,1.,.3);gl_FragColor=vec4(out3(c),1.)*a;}';

let G = null;
const boot = () => {
  if (G !== null) return G; const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return (G = false);
  const prog = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); gl.linkProgram(p); const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); } return { p, u, a }; };
  G = { cv, gl, solid: prog(VS, FS), floor: prog(VF, FF), dots: prog(VD, FD), goo: null, prog, mesh: {}, made: {} };
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = null; }); return G;
};
const shape = (id) => { const g = G; if (g.mesh[id]) return g.mesh[id]; const { V, I } = SHAPES[id](), gl = g.gl, vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); return (g.mesh[id] = { vb, ib, n: I.length }); };

const SHAPES = { plate: () => plate(2.1, 0.36, 0.42, 0.075), head: () => plate(2.1, 0.86, 0.46, 0.13), eye: () => plate(0.27, 0.1, 0.13, 0.045), ball: () => ball(1), tube: () => lathe([[1, -1, 1, 0], [1, 1, 1, 0]], 64), ring0: () => band(0.62, 0.19, 0.24, 0.075), ring1: () => band(0.96, 0.19, 0.24, 0.075), ring2: () => band(1.3, 0.19, 0.24, 0.075) };

/* ---------- colours (linear light) ---------- */
const lin = (h) => [1, 3, 5].map((i) => pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)), BLUE = lin('#4a6bff'), GLOW = lin('#5d7cff');
const paint = (dark) => ({ ink: dark ? { c: lin('#eeeeec'), g: 0.5, m: 0.05 } : { c: lin('#111112'), g: 0.27, m: 0.045 }, pale: dark ? { c: lin('#5a5c66'), g: 0.4, m: 0.06 } : { c: lin('#f4f4f1'), g: 0.5, m: 0.04 }, blue: { c: dark ? lin('#6883ff') : BLUE, g: 0.32, m: 0.05 }, black: { c: lin('#121213'), g: 0.26, m: 0.06 }, lit: { c: lin('#ffffff'), g: 1, m: 0, glow: 1 } });

/* ---------- time: a loop that opens, rests, closes and rests, for ever ---------- */
const loop = (t, T, d = 0) => { const k = ((((t - d) / T) % 1) + 1) % 1, s = (x) => { const e = ease(x); return e + sin(clamp(x) * PI) * sin(clamp(x) * PI * 2) * -0.035; }; return k < 0.36 ? s(k / 0.36) : k < 0.52 ? 1 : k < 0.86 ? 1 - s((k - 0.52) / 0.34) : 0; };
/* turns done so far, one quarter each time it closes */
const quarter = (t, T, d = 0) => { const q = (t - d) / T, n = floor(q), k = q - n; return (n + ease((k - 0.44) / 0.5)) * PI / 2; };
/* a voice nobody recorded: syllables, words and little pauses */
const talk = (t) => { const w = clamp(sin(t * 1.15 + sin(t * 0.37) * 2) * 2.4 + 1.5), s = pow(max(0, sin(t * 12.5 + sin(t * 2.1) * 2.2) * 0.55 + 0.45), 1.3); return w * (0.22 + 0.78 * s) * (0.72 + 0.28 * wob(t * 1.3, 4)); };

/* ---------- the designs. Each one says where its parts are at time t ----------
   w = how much of each mode there is right now, l = loudness, b(i) = loudness of one part of the voice */
const DESIGN = {
  /* the logo */
  layers(v, t, dt, w, l, b, p) {
    const S = v.s, T = 5.6, o = loop(t, T), th = w.think; S.a = S.a || [0, 0, 0]; S.y = S.y || 0;
    const turn = PI / 4 + quarter(t, T) + 0.06 * sin(t * 0.83), gap = 0.42 + w.wait * mix(0.02, 0.66, o) + w.ask * (0.22 + l * 0.2) + w.hear * (0.03 + l * 0.05) + th * 0.34;
    [0, 1, 2].forEach((i) => { const sp = [2.1, -1.5, 1.1][i]; if (th > 0.4) S.a[i] += sp * dt * th; else { const to = round(S.a[i] / (PI / 2)) * PI / 2; S.a[i] += (to - S.a[i]) * (1 - exp(-dt * 6)); } });
    const tilt = m3(rx(w.hear * 0.2 + w.ask * wob(t * 0.9, 2) * 0.05), rz(w.ask * wob(t * 0.8, 1) * 0.05 + w.hear * sin(t * 1.1) * 0.045)), bob = sin(t * 1.12) * 0.05 * (1 - w.hear);
    [0, 1, 2].forEach((i) => { const k = 1 - i, late = w.wait * (loop(t, T, i * 0.1) - o) * 0.5, dance = w.ask * (b(i) - 0.35) * 0.34 * (i === 1 ? 0.4 : 1) * (i === 2 ? -1 : 1), y = k * gap + late * k + dance, size = 1 + w.hear * l * [0.13, 0.07, 0.03][i] + w.ask * b(i + 3) * 0.05, R = m3(tilt, ry(turn + S.a[i] + (i - 1) * w.wait * sin(o * PI) * 0.12)), near = clamp(1.05 - (gap - 0.36) * 1.5), g = (0.12 * w.wait * o + w.ask * l * 1.25 + w.hear * l * 0.7 + th * 0.35) * (v.dark ? 1 : 0.8);
      p.put('plate', at3(tilt, [0, y + bob, 0]), R, [size, 1, size], i === 0 ? 'blue' : 'ink', { a: [i ? near * 0.8 : 0, i < 2 ? near * 0.9 : 0.25, i ? g : 0, i < 2 ? g * 1.1 : 0], w: 1.2 }); });
    p.floor(-1.62, { r: 1.0 - gap * 0.08, square: 1, turn: turn + S.a[2], soft: 0.32 + gap * 0.22, a: 0.36, g: (w.ask * l + w.think * 0.25) * 0.5 }); return { eye: [0, 5.0, 9.2], fov: 0.33 };
  },
  /* seven round bars: dots when it is quiet, a voice when it talks, a circle when it thinks */
  bars(v, t, dt, w, l, b, p) {
    const N = 7, T = 5.2, S = v.s, th = w.think; S.k = (S.k || 0) + dt * (0.25 + th * 1.5); const yaw = 0.42 + 0.14 * sin(t * 0.45) * w.wait - w.hear * 0.3, turn = m3(rx(0.02), ry(yaw)), lift = 0.12;
    for (let i = 0; i < N; i++) { const c = i - (N - 1) / 2, k = abs(c) / ((N - 1) / 2), o = loop(t, T, 0.2 + c * 0.13), r = 0.205 + w.hear * 0.015 + w.ask * 0.012, tall = [0.42, 0.86, 0.62, 1.08, 0.7, 0.94, 0.38][i];
      const half = w.wait * mix(0.02, tall, o) + w.ask * (0.05 + b(i * 1.37) * mix(1.25, 0.55, k)) + w.hear * (0.03 + l * 0.3 * (1 - k * 0.7)) + th * 0.02, a = (i / N) * TAU + S.k * 1.35, ring = [cos(a) * 0.92, sin(a * 2 + t) * 0.12, sin(a) * 0.92], hop = w.hear * l * 0.16 * sin(t * 9 - abs(c) * 1.1), at = [mix(c * 0.52, ring[0], ease(th)), mix(hop, ring[1], ease(th)), mix(0, ring[2], ease(th))], P = at3(turn, at), m = i === 3 ? 'blue' : 'ink', lit = i === 3 ? 0.15 + l * 0.5 * (w.ask + w.hear) : 0, O = { a: [0, 0, 0, 0], w: 9, lit };
      if (half > 0.004) p.put('tube', [P[0], P[1] + lift, P[2]], turn, [r, half, r], m, O); [1, -1].forEach((q) => p.put('ball', [P[0], P[1] + lift + q * half, P[2]], turn, [r, r, r], m, O)); p.floor(-1.42, { x: P[0], z: P[2], r: 0.17, soft: 0.3, a: 0.34, g: 0 }); }
    return { eye: [0, 2.5, 10], fov: 0.315 };
  },
  /* three rings and a core: flat like a target, or open like a globe */
  rings(v, t, dt, w, l, b, p) {
    const T = 6.4, S = v.s, o = loop(t, T); S.k = (S.k || 0) + dt * (0.45 + w.think * 2.6 + w.ask * 0.5); const open = clamp(w.wait * o + w.ask * 0.82 + w.think + w.hear * 0.0), face = m3(rx(mix(0.42, PI / 2 - 0.12, w.hear)), rz(0));
    const float = 0.12 + sin(t * 1.05) * 0.055, base = m3(rz((-0.22 + 0.09 * sin(t * 0.55)) * (1 - w.hear * 0.8)), face), ang = [[1.2, 0.35], [-1.05, 1.0], [0.72, -0.75]];
    [0, 1, 2].forEach((i) => { const wv = w.hear * l * 0.42 * max(0, sin(t * 7 - i * 1.5)), sh = 1 - 0.0 * i + w.ask * (b(i) - 0.35) * 0.2 + w.hear * l * 0.1 * sin(t * 7 - i * 1.4), R = m3(base, m3(ry(S.k * [1, -0.8, 0.6][i]), m3(rx(ang[i][0] * open), rz(ang[i][1] * open)))); p.put('ring' + i, at3(base, [0, wv, 0]).map((x, j) => (j === 1 ? x + float : x)), R, [sh, 1 + w.ask * b(i + 2) * 0.5, sh], 'ink', { a: [0, 0, 0, 0], w: 9, b: 1 }); });
    const r = 0.3 + w.wait * o * 0.07 + w.ask * (0.03 + l * 0.2) + w.hear * l * 0.09 + w.think * 0.03 * sin(t * 3); p.put('ball', [0, float, 0], ry(0), [r, r, r], 'blue', { a: [0, 0, 0, 0], w: 1, lit: 0.25 + l * (w.ask + w.hear) * 0.7 });
    p.floor(-1.62, { r: 0.75 + 0.3 * (1 - open), soft: 0.65, a: 0.26, g: (0.12 + l * w.ask * 0.6) * 0.5 }); return { eye: [0, 2.2, 10], fov: 0.335 };
  },
  /* liquid: one big drop that splits, and always finds itself again */
  drops(v, t, dt, w, l, b, p) {
    const S = v.s, T = 6.4, o = loop(t, T); S.k = (S.k || 0) + dt * (0.5 + w.think * 2.1); const B = [];
    const main = 0.98 - w.wait * o * 0.3 - w.think * 0.52 - w.ask * 0.16 + w.hear * l * 0.07; B.push([w.ask * wob(t * 1.2, 1) * 0.05, 0.02 + sin(t * 1.1) * 0.03, w.hear * 0.1, main, 0]);
    for (let i = 0; i < 5; i++) { const a = S.k + (i / 5) * TAU, late = loop(t, T, i * 0.07), lift = sin(a * 1 + i * 2.1) * 0.42, out = w.wait * mix(0.35, 1.3, late) + w.ask * (0.5 + b(i) * 1.05) + w.hear * 0.42 + w.think * 1.02, tall = w.think * 0.12 * sin(a * 2 + t) + (w.wait * late + w.ask * b(i)) * lift * 1.25; B.push([cos(a) * out, 0.02 + tall, sin(a) * out, (i === 0 ? 0.46 : 0.31 + 0.05 * (i % 3)) + w.think * 0.07 + w.ask * b(i) * 0.05, i === 0 ? 1 : 0]); }
    p.goo(B, { k: 0.34, wave: w.ask * l * 0.05 + w.hear * l * 0.035, speed: t * 7, ear: w.hear }); p.floor(-1.62, { r: 0.7 + w.wait * o * 0.25 + w.think * 0.25, soft: 0.7, a: 0.3, g: l * w.ask * 0.15 }); return { eye: [0, 3.2, 9.6], fov: 0.325 };
  },
  /* 1,900 dots: the logo when it is quiet, a globe when it talks */
  dots(v, t, dt, w, l, b, p) {
    const N = 1900, S = v.s, T = 7; if (!S.A) { S.A = []; const n3 = N / 3; for (let i = 0; i < N; i++) { const L = min(2, floor(i / n3)), k = i - L * n3, h = 0.36, side = k > n3 * 0.62; let x, z, y; if (!side) { const q = n3 * 0.62, c = Math.ceil(sqrt(q)), a = (k % c) / (c - 1) * 2 - 1, d = floor(k / c) / (c - 1) * 2 - 1, m = max(abs(a), abs(d), 1e-6), e = Math.atan2(d, a), f = 1.03 * m / pow(pow(abs(cos(e)), 5) + pow(abs(sin(e)), 5), 0.2); x = cos(e) * f; z = sin(e) * f; y = h / 2; } else { const q = k - n3 * 0.62, per = n3 * 0.38 / 3, r3 = floor(q / per), a = ((q % per) / per) * TAU, c = cos(a), s = sin(a), m = 1.03 / pow(pow(abs(c), 5) + pow(abs(s), 5), 0.2); x = c * m; z = s * m; y = h / 2 - (r3 + 1) * h / 3.4; } const g = (i + 0.5) / N, ph = Math.acos(1 - 2 * g), ga = i * 2.399963; S.A.push([x, y + (1 - L) * 0.66, z, L, sin(ph) * cos(ga), cos(ph), sin(ph) * sin(ga), abs(sin(i * 12.9898) * 43758.5453) % 1]); } S.V = new Float32Array(N * 8); S.k = 0; S.w = { ...w }; }
    Object.keys(S.w).forEach((q) => { S.w[q] += (w[q] - S.w[q]) * (1 - exp(-dt * 4)); }); w = S.w;
    S.k += dt * (0.3 + w.think * 1.1); const float = 0.02 + sin(t * 1.1) * 0.05, logo = ry(PI / 4 + 0.2 * sin(t * 0.45)), globe = ry(S.k), ink = lin(v.dark ? '#e9e9e6' : '#1a1a1c'), bl = v.dark ? lin('#6f8bff') : BLUE;
    for (let i = 0; i < N; i++) { const q = S.A[i], d = q[7], open = clamp(w.wait * ease(clamp(loop(t, T, 0) * 1.35 - d * 0.35)) + w.ask + w.hear + w.think), a = at3(logo, [q[0], q[1], q[2]]), n = at3(globe, [q[4], q[5], q[6]]); let r = 1.22, wv = 0;
      if (w.ask > 0.01) { wv = sin(n[1] * 7 - t * 9) * 0.5 + sin(n[0] * 6 + t * 6.5) * 0.5; r += w.ask * l * (0.1 + 0.34 * wv); } if (w.hear > 0.01) r += w.hear * (-0.12 + l * 0.2 * pow(max(0, n[2]), 2) * (0.6 + 0.4 * sin(t * 11 - n[2] * 6)));
      let g = [n[0] * r, n[1] * r, n[2] * r]; if (w.think > 0.01) { const e = (q[7] - 0.5) * 0.5, c = Math.atan2(n[2], n[0]) + t * (0.5 + 0.7 * q[7]), rr = 0.75 + q[7] * 0.75, h = [cos(c) * rr, e * 0.35 + 0.35 * cos(c) + sin(t * 2 + c * 3) * 0.05, sin(c) * rr]; g = g.map((x, j) => mix(x, h[j], ease(w.think))); }
      const burst = sin(open * PI) * 0.28 * (0.4 + d), P = a.map((x, j) => mix(x, g[j], open) + n[j] * burst), top = q[3] === 0, hot = clamp(w.ask * l * (wv - 0.25) * 2.2 + w.hear * l * pow(max(0, n[2]), 3) * 1.4), c = top ? bl : ink, m = clamp(hot), O = i * 8; S.V[O] = P[0]; S.V[O + 1] = P[1] + float; S.V[O + 2] = P[2]; S.V[O + 3] = 0.064 + hot * 0.03; S.V[O + 4] = mix(c[0], bl[0], m); S.V[O + 5] = mix(c[1], bl[1], m); S.V[O + 6] = mix(c[2], bl[2], m); S.V[O + 7] = 0; }
    p.dots(S.V, N); p.floor(-1.62, { r: 0.8, soft: 0.75, a: 0.22, g: l * w.ask * 0.2 }); return { eye: [0, mix(5.0, 3.0, clamp(w.ask + w.hear + w.think)), 9.4], fov: 0.335 };
  },
  /* the logo with a face: the gap is its mouth */
  face(v, t, dt, w, l, b, p) {
    const T = 5.6, o = loop(t, T), S = v.s; S.b = S.b == null ? 2 : S.b - dt; if (S.b < -0.16) S.b = 2.2 + (wob(t * 9, 3) + 1) * 1.7; const lid = S.b < 0 ? abs(S.b + 0.08) / 0.08 : 1;
    const lx = w.wait * wob(t * 0.32, 3) * 0.55 + w.think * -0.6 + w.ask * wob(t * 0.5, 7) * 0.22, ly = w.wait * wob(t * 0.27, 8) * 0.3 + w.think * 0.75 + w.hear * -0.05, nod = w.hear * pow(max(0, sin(t * 0.9)), 8) * sin(t * 7) * 0.09, H = m3(ry(lx * 0.42 + w.think * sin(t * 0.8) * 0.06), m3(rx(-ly * 0.16 + nod + w.hear * 0.09), rz(w.hear * 0.09 + w.ask * wob(t * 0.8, 1) * 0.05 + w.think * 0.07)));
    const cap = 0.08 + w.wait * o * 0.42 + w.ask * b(1) * 0.16 + w.think * (0.2 + 0.08 * sin(t * 2.6)) + w.hear * (0.03 + l * 0.05), jaw = 0.06 + w.wait * o * 0.36 + w.ask * l * 0.46 + w.think * 0.05 + w.hear * 0.03, up = sin(t * 1.12) * 0.055 + 0.08, near = (g) => clamp(1 - g * 2.4), g = w.ask * l * 1.6 + w.wait * o * 0.35;
    p.put('plate', at3(H, [0, 0.61 + cap + up, 0]), m3(H, ry(w.think * sin(t * 1.3) * 0.5)), [1, 1.05, 1], 'blue', { a: [0, near(cap) * 0.8, 0, w.wait * o * 0.3], w: 1.2 });
    p.put('head', at3(H, [0, up, 0]), H, [1, 1, 1], 'ink', { a: [near(cap) * 0.8, near(jaw) * 0.8, w.wait * o * 0.3, g], w: 1.2 });
    p.put('plate', at3(H, [0, -0.61 - jaw + up, 0]), H, [1, 1, 1], 'ink', { a: [near(jaw) * 0.8, 0, g, 0], w: 1.2 });
    [-1, 1].forEach((s) => { const wide = 1 + w.hear * 0.12 - w.think * 0.12, h = (1.5 + w.hear * 0.22 + w.ask * l * 0.12 - w.think * 0.35) * max(0.09, lid); p.put('eye', at3(H, [s * 0.36 + lx * 0.2, up + 0.03 + ly * 0.1, 1.02]), m3(H, rx(PI / 2)), [wide, 1, h], v.dark ? 'blue' : 'lit', { a: [0, 0, 0, 0], w: 9, lit: v.dark ? 0.2 : 0 }); });
    p.floor(-1.42, { r: 1.02, square: 1, turn: lx * 0.42, soft: 0.34, a: 0.36, g: 0 }); return { eye: [0, 1.75, 10], to: [0, 0.02, 0], fov: 0.31 };
  }
};

/* ---------- one place on the page where an interviewer is drawn ---------- */
const views = new Set(); let raf = 0, last = 0, still = false;
/* detail: 1 is sharp. It starts light, sharpens when there is power to spare, and steps down when there isn't.
   On a computer that is really struggling it also rests between frames, so the rest of the page keeps answering. */
let detail = 0.6, top = 1, n = 0, sum = 0, rest = 0, was = 0, sure = false;
const pace = (ms) => {
  sum += min(ms, 1200); if (++n < (sum > 900 ? 3 : 14)) return; const avg = sum / n; n = 0; sum = 0; rest = avg > 45 ? min(avg, 300) : 0;
  if (avg > 45) { detail = max(0.3, detail * 0.62); top = detail; was = 0; sure = false; } else if (avg > 25) { if (sure) return; if (was && avg > was * 0.88) { detail = top = 1; sure = true; was = 0; return; } was = avg; detail = max(0.4, detail * 0.78); top = detail; } else { was = 0; if (avg < 20 && detail < top) detail = min(top, detail * 1.35); }
};
const wants = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }; still = wants.matches; if (wants.addEventListener) wants.addEventListener('change', () => { still = wants.matches; views.forEach((v) => { v.drawn = false; }); go(); });
let live0 = false; const tick = (now) => { raf = 0; const dt = min(0.05, max(0.001, (now - last) / 1000)); if (!still && live0) pace(now - last - rest); last = now; let live = false; views.forEach((v) => { if (!v.cv.isConnected) return; if (!v.seen) return; if (still && v.drawn) return; live = true; if (!still && v.cv.clientWidth < 100) { v.odd = !v.odd; v.owe = (v.owe || 0) + dt; if (v.odd) return; v.step(v.owe); v.owe = 0; return; } v.step(still ? 0 : dt); }); if (views.size && !document.hidden && (live || !still)) { if (rest) { raf = -1; setTimeout(() => { raf = requestAnimationFrame(tick); }, rest); } else raf = requestAnimationFrame(tick); } live0 = live; };
const go = () => { if (!raf && views.size) raf = requestAnimationFrame(tick); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); go(); } });

class View {
  constructor(cv, o) { this.cv = cv; this.cx = cv.getContext('2d'); this.kind = o.kind || 'layers'; this.mode = o.mode || 'wait'; this.dark = !!o.dark; this.zoom = o.zoom || 1; this.level = o.level || null; this.t = o.t || 0; this.w = { wait: 0, ask: 0, hear: 0, think: 0 }; this.w[this.mode] = 1; this.l = 0; this.s = {}; this.seen = true; this.drawn = false;
    if (!o.manual) { views.add(this); if (root.IntersectionObserver) { this.io = new IntersectionObserver((e) => { this.seen = e[e.length - 1].isIntersecting; if (this.seen) go(); }); this.io.observe(cv); } if (root.ResizeObserver) { this.ro = new ResizeObserver(() => { this.drawn = false; go(); }); this.ro.observe(cv); } last = performance.now(); go(); } }
  set(o) { if (o.kind && o.kind !== this.kind) { this.kind = o.kind; this.s = {}; this.fade = 0; } if (o.mode) this.mode = o.mode; if (o.dark != null) this.dark = !!o.dark; if (o.zoom) this.zoom = o.zoom; this.drawn = false; go(); }
  /* a spoken word starts now: call it from the voice's word event, and the movement keeps time with it */
  beat(letters) { this.word = { t: this.t, n: max(1, round((letters || 4) / 3)) }; }
  spoken() { const k = this.word; if (!k || this.t - k.t > 1.1) return null; const a = (this.t - k.t) / 0.17; return a > k.n ? 0.05 : 0.35 + 0.6 * pow(abs(sin(a * PI)), 0.7); }
  stop() { views.delete(this); if (this.io) this.io.disconnect(); if (this.ro) this.ro.disconnect(); }
  step(dt) {
    /* standing still: an open, calm pose */
    if (still) { this.t = 2.2; ['wait', 'ask', 'hear', 'think'].forEach((k) => { this.w[k] = k === this.mode ? 1 : 0; }); } else { this.t += dt; ['wait', 'ask', 'hear', 'think'].forEach((k) => { this.w[k] += ((k === this.mode ? 1 : 0) - this.w[k]) * (1 - exp(-dt * 5.5)); }); }
    const made = this.level ? this.level(this.mode) : null, to = still ? 0.35 : made == null ? (this.mode === 'ask' ? this.spoken() ?? talk(this.t) : this.mode === 'hear' ? talk(this.t * 0.9 + 40) * 0.8 : 0) : clamp(made); this.l += (to - this.l) * (1 - exp(-dt * (to > this.l ? 20 : 10))); if (still) this.l = to; this.draw(dt); this.drawn = true;
  }
  draw(dt) {
    const g = boot(), cv = this.cv, big = max(cv.clientWidth, cv.clientHeight, 1), d = min(min(2, root.devicePixelRatio || 1) * detail, (this.kind === 'drops' ? 900 : 1700) / big), W = max(2, round((cv.clientWidth || cv.width) * d)), H = max(2, round((cv.clientHeight || cv.height) * d)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const cx = this.cx; if (!g) { this.flat(W, H); return; }
    const gl = g.gl; if (g.cv.width < W || g.cv.height < H) { g.cv.width = max(g.cv.width, W); g.cv.height = max(g.cv.height, H); }
    const t = this.t, l = this.l, P = paint(this.dark), Q = [], F = [], D = [], b = (i) => clamp(l * (0.62 + 0.75 * wob(t * 3.1, i * 1.7 + 0.3)) + l * 0.12);
    const cam = DESIGN[this.kind](this, t, dt, this.w, l, b, { put: (id, T, R, S, m, o) => Q.push({ id, T, R, S, m, o }), floor: (y, o) => F.push({ y, ...o }), dots: (V, n) => D.push({ V, n }), goo: (B, o) => D.push({ B, o }) });
    gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const ratio = W / H, fov = 2 * Math.atan(Math.tan(cam.fov / 2) / this.zoom * max(1, 1 / ratio)) * 1.16, V = camera(cam.eye, cam.to || [0, -0.05, 0], fov, ratio), dk = this.dark ? 1 : 0;
    const F_ = g.floor; gl.useProgram(F_.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (!g.quad) { g.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW); }
    F.forEach((f) => { gl.bindBuffer(gl.ARRAY_BUFFER, g.quad); const A = F_.a.aP; gl.enableVertexAttribArray(A); gl.vertexAttribPointer(A, 3, gl.FLOAT, false, 12, 0); gl.uniformMatrix4fv(F_.u.uV, false, V); gl.uniform1f(F_.u.uY, f.y); gl.uniform1f(F_.u.uZ, 4.6); gl.uniform2f(F_.u.uO, f.x || 0, f.z || 0); gl.uniform4f(F_.u.uH, cos(f.turn || 0), sin(f.turn || 0), f.r, f.square || 0); gl.uniform4f(F_.u.uK, f.a * (dk ? 1.3 : 1), f.soft, (f.g || 0) * (dk ? 0.7 : 0.4), 0); gl.uniform3fv(F_.u.uB, GLOW); gl.uniform2f(F_.u.uPx, W, H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
    gl.disable(gl.BLEND); gl.depthMask(true);
    if (Q.length) { const s = g.solid, u = s.u; gl.useProgram(s.p); gl.uniformMatrix4fv(u.uV, false, V); gl.uniform3fv(u.uE, cam.eye); gl.uniform1f(u.uD, dk); gl.uniform3fv(u.uB, GLOW);
      Q.forEach((q) => { const M = shape(q.id), c = P[q.m], c2 = q.o.two ? P[q.o.two].c : c.c, lit = (c.glow || 0) + (q.o.lit || 0); gl.bindBuffer(gl.ARRAY_BUFFER, M.vb); [['aP', 3, 0], ['aN', 3, 12], ['aS', 1, 24]].forEach(([n, k, off]) => { const A = s.a[n]; gl.enableVertexAttribArray(A); gl.vertexAttribPointer(A, k, gl.FLOAT, false, 28, off); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.ib);
        gl.uniformMatrix3fv(u.uR, false, q.R); gl.uniform3fv(u.uT, q.T); gl.uniform3fv(u.uS, q.S); gl.uniform3fv(u.uC, c.c.map((x) => x * (1 + lit * 0.8))); gl.uniform3fv(u.uC2, c2); gl.uniform1f(u.uG, c.g); gl.uniform1f(u.uM, c.m); gl.uniform4fv(u.uA, q.o.a); gl.uniform1f(u.uW, q.o.w); gl.drawElements(gl.TRIANGLES, M.n, gl.UNSIGNED_SHORT, 0); }); }
    D.forEach((q) => { if (q.B) { const s = g.goo || (g.goo = g.prog(VG, FG)), u = s.u, e = cam.eye, to = cam.to || [0, -0.05, 0], z = norm([e[0] - to[0], e[1] - to[1], e[2] - to[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x), f = Math.tan(fov / 2), pale = this.dark;
        gl.useProgram(s.p); gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, g.quad); const A = s.a.aP; gl.enableVertexAttribArray(A); gl.vertexAttribPointer(A, 3, gl.FLOAT, false, 12, 0); gl.uniform3fv(u.uE, e); gl.uniform1f(u.uD, dk); gl.uniform3fv(u.uX, x); gl.uniform3fv(u.uY, y); gl.uniform3fv(u.uZ, z); gl.uniform2f(u.uF, f * ratio, f); gl.uniform4f(u.uK, q.o.k, q.o.wave, q.o.speed, H * 0.5); gl.uniform4fv(u['uBall[0]'], q.B.flatMap((h) => h.slice(0, 4))); gl.uniform1fv(u['uHue[0]'], q.B.map((h) => h[4])); gl.uniform3fv(u.uC, P.ink.c.map((h) => h * (pale ? 0.9 : 1))); gl.uniform3fv(u.uC2, P.blue.c); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); return; }
      const s = g.dots; gl.useProgram(s.p); if (!g.dyn) g.dyn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.dyn); gl.bufferData(gl.ARRAY_BUFFER, q.V, gl.DYNAMIC_DRAW); [['aP', 0], ['aC', 16]].forEach(([n, off]) => { const A = s.a[n]; gl.enableVertexAttribArray(A); gl.vertexAttribPointer(A, 4, gl.FLOAT, false, 32, off); }); gl.uniformMatrix4fv(s.u.uV, false, V); gl.uniform1f(s.u.uZ, H / Math.tan(fov / 2)); gl.uniform1f(s.u.uD, dk); gl.drawArrays(gl.POINTS, 0, q.n); });
    cx.clearRect(0, 0, W, H); this.fade = min(1, (this.fade == null ? 1 : this.fade) + dt * 4); cx.globalAlpha = still ? 1 : max(0.02, this.fade); cx.drawImage(g.cv, 0, g.cv.height - H, W, H, 0, 0, W, H); cx.globalAlpha = 1;
  }
  /* no 3D on this computer: the flat logo, opening and closing */
  flat(W, H) { const c = this.cx, s = min(W, H) * 0.012, o = loop(this.t, 5.6) * 3 + this.l * 2; c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.scale(s, s); [[2, 9 + o], [2, 3], [0, -3 - o]].forEach(([k, y]) => { c.fillStyle = k ? (this.dark ? '#f5f5f3' : '#121212') : '#5d7cff'; c.beginPath(); c.moveTo(0, y - 12); c.lineTo(22, y); c.lineTo(0, y + 12); c.lineTo(-22, y); c.closePath(); c.fill(); }); c.restore(); }
}
root.Presence = { view: (cv, o) => new View(cv, o || {}), kinds: ['layers', 'bars', 'rings', 'drops', 'dots', 'face'], ready: () => !!boot(), detail: () => detail };
})(window);
