/* The wall: 128 x 96 machined pins, one draw call, no libraries.
   Each picture is a tiny 128 x 96 height map:
     red   = how far the pin stands out
     green = where the pin sits on the booking's route (0 = not on it)
     blue  = how hot (accent coloured) the pin is by default
   To add a picture, add a painter to PAINT and a scene in main.js. */
{
const W = 128, H = 96, N = W * H;

const VS = `#version 300 es
precision highp float; precision highp sampler2DArray;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform sampler2DArray uMap;
uniform float uA,uB,uMix,uTime,uAsp,uChaos,uPulse,uS,uVel,uCalm;
uniform mat3 uR; uniform vec3 uO; uniform vec2 uPtr;
out vec3 vN,vL; out float vH,vHot,vZ,vK;
vec3 h3(float n){return fract(sin(vec3(n*12.9898,n*78.233,n*39.425))*vec3(43758.5453,22578.146,19642.349));}
mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(
 a.x*a.x*k+c,a.x*a.y*k+a.z*s,a.x*a.z*k-a.y*s, a.x*a.y*k-a.z*s,a.y*a.y*k+c,a.y*a.z*k+a.x*s, a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,a.z*a.z*k+c);}
void main(){
  int id=gl_InstanceID; ivec2 c=ivec2(id%${W},id/${W});
  vec2 uv=(vec2(c)+.5)/vec2(${W}.,${H}.);
  vec3 r=h3(float(id)+1.);
  vec3 a=texelFetch(uMap,ivec3(c,int(uA)),0).rgb, b=texelFetch(uMap,ivec3(c,int(uB)),0).rgb;

  // each pin changes picture on its own cue, so the change sweeps across
  float d=uv.x*.5+(1.-uv.y)*.2+r.x*.3;
  float t=smoothstep(0.,1.,clamp((uMix*1.8-d)/.8,0.,1.));
  vec3 m=mix(a,b,t); float route=t<.5?a.g:b.g;
  float fly=sin(t*3.14159);

  // the booking travelling along its route
  float head=0.,done=0.;
  if(route>.01){head=exp(-pow((uPulse-route)*26.,2.));done=smoothstep(route-.005,route+.02,uPulse);}
  float hot=clamp(max(m.b,max(head,done)),0.,1.);

  float h=m.r;
  h+=.045*sin(uv.x*17.+uTime*.9)*sin(uv.y*13.-uTime*.7)*uCalm;
  h+=head*.55+done*.12;
  h+=uVel*(.5+.5*sin(uv.y*26.+uTime*3.))*.5;
  h=max(h,0.);

  // the edge breaks up instead of ending in a straight line
  float e=min(min(uv.x,1.-uv.x)*1.33,min(uv.y,1.-uv.y))*7.;
  float keep=smoothstep(r.y-.15,r.y+.05,e);

  vec3 base=vec3((uv.x-.5)*16.,(.5-uv.y)*12.,0.);
  vec3 bw=uR*(base*uS)+uO; float F=3.487;
  vec2 bn=vec2(bw.x*F/uAsp,bw.y*F)/(24.-bw.z);
  float pd=length((bn-uPtr)*vec2(uAsp,1.));
  h+=exp(-pd*pd*26.)*.75*uCalm;

  float k=smoothstep(0.,1.,clamp(uChaos*1.7-(d+r.y*.2)*.7,0.,1.));
  float len=.12+h*1.7;
  vec3 sz=vec3(.106,.106,len)*mix(keep,1.,k); sz=mix(sz,vec3(.05+r.z*.16),k);
  vec3 p=aP*sz; p.z+=sz.z*.5*(1.-k);
  float ang=(k+fly*.35*r.y)*(4.+r.x*5.)+uTime*k*(.3+r.y);
  mat3 q=rot(normalize(r-.5+.001),ang);
  p=q*p; vec3 n=q*aN;

  vec3 cha=(vec3(r.x,r.y,r.z)-.5)*vec3(38.,24.,22.);
  cha+=vec3(sin(uTime*.4+r.y*20.),cos(uTime*.33+r.z*20.),0.)*.7;
  vec3 org=base; org.z+=fly*(.3+r.z*2.6);
  vec3 w=mix(uR*((org+p)*uS)+uO, cha+p, k);
  vN=mix(uR*n,n,k); vL=aP; vH=h; vHot=hot*(1.-k)+k*step(.955,r.x); vK=k;
  float vz=24.-w.z; vZ=vz;
  gl_Position=vec4(w.x*F/uAsp,w.y*F,(vz*1.0033-1.0033)*1.,vz);
  gl_Position.z=(60.+.5)/(60.-.5)*vz-2.*60.*.5/(60.-.5);
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vN,vL; in float vH,vHot,vZ,vK; out vec4 o;
uniform vec3 uBg,uLow,uHigh,uHotC;
void main(){
  vec3 n=normalize(vN);
  float top=step(.499,vL.z);
  vec3 col=mix(uLow,uHigh,smoothstep(.06,.95,vH));
  col=mix(col,mix(uLow,uHigh,.75),vK*.6);
  col=mix(col,uHotC,vHot);
  float dif=max(dot(n,normalize(vec3(-.45,.7,.75))),0.);
  float side=mix(.38,1.,smoothstep(-.5,.5,vL.z));          // darker toward the foot of the pin
  float lit=.42+.72*dif;
  col=mix(mix(col,uLow*.62,.55*(1.-vHot)),col,max(top,vK));  // sides pick up the ground colour
  col*=mix(lit*mix(side,1.,vK),.72+.34*dif,top*(1.-vK));
  vec2 g=abs(vL.xy)*2.;                                     // bevel catches the light
  float ed=smoothstep(.74,.96,max(g.x,g.y))*top;
  col=mix(col,col*1.25+.05,ed*(1.-vHot*.6));
  vec3 hv=normalize(normalize(vec3(.35,.8,.6))+vec3(0,0,1));
  col+=pow(max(dot(n,hv),0.),40.)*.28*(uHigh*.6+.4)*(1.-vHot);
  col+=uHotC*vHot*.14;
  float fog=smoothstep(26.,37.,vZ);
  o=vec4(mix(col,uBg,fog),1.);
}`;

/* ---------- pictures ---------- */
const c = (h, r = 0, hot = 0) => `rgb(${h * 255 | 0},${r * 255 | 0},${hot * 255 | 0})`;
const box = (g, x, y, w, h, z, r, hot) => { g.fillStyle = c(z, r, hot); g.fillRect(x, y, w, h); };

const PAINT = {
  // four small modules joined by one route
  system(g) {
    const slab = (x, y) => box(g, x, y, 48, 34, .3);
    slab(8, 8); box(g, 8, 8, 48, 5, .55); [11, 15, 19].forEach(x => box(g, x, 10, 2, 2, .95));
    box(g, 12, 17, 24, 4, .8); box(g, 12, 23, 18, 2, .6); box(g, 12, 27, 14, 2, .6);
    for (let i = 0; i < 14; i++) box(g, 12 + i, 33, 1, 5, .62, .02 + i * .008);
    box(g, 40, 17, 12, 21, .7);
    for (let i = 0; i < 16; i++) box(g, 56 + i, 24, 1, 3, .2, .15 + i * .008);
    slab(72, 8); box(g, 72, 8, 48, 5, .55);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) box(g, 75 + x * 6, 16 + y * 6, 5, 5, [.5, .5, .85, .5, .62][(x * 3 + y * 5) % 5]);
    box(g, 93, 22, 5, 5, .7, .32);
    for (let i = 0; i < 14; i++) box(g, 94, 42 + i, 3, 1, .2, .4 + i * .008);
    slab(72, 56); box(g, 72, 62, 48, 6, .75); box(g, 77, 73, 9, 7, .7, .56);
    [90, 97, 104, 111].forEach(x => box(g, x, 82, 5, 2, .75));
    for (let i = 0; i < 16; i++) box(g, 71 - i, 71, 1, 3, .2, .64 + i * .008);
    slab(8, 56);
    for (let i = 0; i < 7; i++) { const h = [7, 10, 9, 14, 17, 20, 26][i]; box(g, 49 - i * 0 - (6 - i) * 6, 87 - h, 4, h, .5 + h / 60, .76 + i * .025); }
    box(g, 56, 61, 2, 3, .2, .93);                                        // last stop: the phone in the middle
    box(g, 58, 32, 13, 33, .62); box(g, 60, 36, 9, 24, .3, .96); box(g, 60, 38, 9, 5, .85, .975); box(g, 60, 45, 9, 2, .6, .985); box(g, 60, 49, 9, 2, .6, .99); box(g, 63, 62, 3, 1, .95);
  },
  website(g) {
    box(g, 8, 8, 112, 80, .28); box(g, 8, 8, 112, 9, .55);
    [12, 17, 22].forEach(x => box(g, x, 11, 3, 3, .95)); box(g, 34, 11, 60, 3, .8);
    box(g, 14, 24, 48, 7, .95); box(g, 14, 34, 38, 7, .95);
    [46, 50, 54].forEach((y, i) => box(g, 14, y, 40 - i * 6, 2, .6));
    box(g, 14, 62, 26, 9, .85, 0, 1);
    box(g, 70, 23, 44, 48, .45);
    for (let x = 0; x < 44; x++) { const h = 12 + 9 * Math.sin(x * .13) + 5 * Math.sin(x * .31 + 1); box(g, 70 + x, 71 - h | 0, 1, h | 0, .75); }
    g.fillStyle = c(1); g.beginPath(); g.arc(101, 34, 5.5, 0, 7); g.fill();
    [14, 41, 68, 95].forEach(x => box(g, x, 77, 19, 8, .6));
  },
  booking(g) {
    box(g, 9, 7, 110, 82, .22); box(g, 9, 7, 110, 11, .6);
    [26, 60, 94].forEach(x => box(g, x, 3, 5, 10, .95));
    for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) {
      const v = [.42, .42, .9, .42, .72, .42, .42, .9][(x * 5 + y * 3 + (x * y)) % 8];
      box(g, 14 + x * 15, 23 + y * 13, 12, 10, v);
    }
    box(g, 14 + 5 * 15, 23 + 2 * 13, 12, 10, 1, 0, 1);
  },
  payment(g) {
    const card = (x, y, w, h, r, z) => { g.fillStyle = c(z); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    card(8, 18, 88, 58, 6, .42); box(g, 8, 27, 88, 10, .85);
    box(g, 17, 45, 13, 10, .8, 0, 1); box(g, 21, 45, 1, 10, .5, 0, .7); box(g, 25, 45, 1, 10, .5, 0, .7); box(g, 17, 49, 13, 1, .5, 0, .7);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box(g, 17 + i * 18 + j * 3, 62, 2, 4, .85);
    g.lineWidth = 3.4; [10, 18, 26].forEach((r, i) => { g.strokeStyle = c(.75 + i * .1, 0, 1); g.beginPath(); g.arc(94, 47, r, -.72, .72); g.stroke(); });
  },
  dashboard(g) {
    box(g, 8, 7, 112, 82, .22);
    [12, 49, 86].forEach((x, i) => { box(g, x, 12, 31, 15, .42); box(g, x + 4, 16, [14, 19, 10][i], 3, .95); box(g, x + 4, 21, 22, 2, .6); });
    [13, 19, 16, 24, 28, 25, 33, 31, 40, 44, 50].forEach((h, i) => box(g, 13 + i * 9.6 | 0, 85 - h, 7, h, .4 + h / 95, 0, i == 10 ? 1 : 0));
  },
  app(g) {
    const slab = (x, y, w, h, r, z, hot = 0) => { g.fillStyle = c(z, 0, hot); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    [[10, 22], [88, 22]].forEach(([x, y], k) => {                         // two quieter phones behind
      slab(x, y, 30, 56, 4, .26); box(g, x + 3, y + 5, 24, 46, .16);
      if (k) [14, 22, 18, 30].forEach((h, i) => box(g, x + 5 + i * 5, y + 48 - h, 4, h, .5));
      else for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) box(g, x + 5 + q * 7, y + 9 + r * 10, 6, 8, (r + q) % 3 ? .36 : .56);
    });
    slab(41, 6, 46, 84, 6, .58); slab(44, 10, 40, 76, 3, .3); box(g, 57, 10, 14, 3, .58);
    box(g, 48, 17, 20, 4, .85);
    [44, 54, 64].forEach(y => { box(g, 48, y, 7, 7, .8); box(g, 58, y, 20, 2, .7); box(g, 58, y + 4, 13, 2, .5); });
    [49, 58, 67, 76].forEach((x, i) => box(g, x, 77, 4, 4, i ? .55 : .9, 0, i ? 0 : 1));
    slab(34, 25, 60, 14, 3, .97); box(g, 38, 28, 8, 8, 1, 0, 1); box(g, 50, 29, 32, 2, .55); box(g, 50, 33, 22, 2, .55);   // the alert
  },
  portrait(g) {
    const s = atob(FACE), im = g.createImageData(W, H);
    for (let i = 0; i < N; i++) { const v = s.charCodeAt(i) / 255; im.data[i * 4] = Math.pow(v, 1.15) * 255; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
  },
  yes: g => word(g, 'YES'),
  si: g => word(g, 'SÍ')
};
function word(g, s) {
  g.fillStyle = c(1); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  let f = 80; const set = () => g.font = `900 ${f}px Anybody, Impact, sans-serif`;
  set(); const w = g.measureText(s).width; f = Math.min(74, f * 108 / w); set();
  g.fillText(s, W / 2, s === 'SÍ' ? 80 : 48 + f * .36);
}

/* ---------- renderer ---------- */
window.Wall = {
  names: Object.keys(PAINT),
  start(cv) {
    const cvs = this.names.map(n => {
      const k = document.createElement('canvas'); k.width = W; k.height = H;
      const g = k.getContext('2d', { willReadFrequently: true });
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); PAINT[n](g); return g;
    });
    const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(P));
    gl.useProgram(P);
    const v = [];
    [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]].forEach(([n, a, b, s]) => {
      const q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      (s > 0 ? q : q.slice().reverse()).forEach(([x, y]) => { const p = [0, 0, 0], m = [0, 0, 0]; p[n] = s * .5; p[a] = x * .5; p[b] = y * .5; m[n] = s; v.push(...p, ...m); });
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    [0, 1].forEach(i => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); });
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, W, H, cvs.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    cvs.forEach((g, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(g.getImageData(0, 0, W, H).data.buffer)));
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(f => gl.texParameteri(gl.TEXTURE_2D_ARRAY, f, gl.NEAREST));
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    const U = {}; for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(P, i).name; U[a] = gl.getUniformLocation(P, a); }
    let dpr = Math.min(devicePixelRatio || 1, 2);
    const size = () => { cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    return {
      softer() { if (dpr > 1) { dpr = Math.max(1, dpr - .5); size(); } },
      draw(s) {
        const [rx, ry, rz] = s.rot, cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
        gl.clearColor(...s.bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix3fv(U.uR, false, [cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz, -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz, sy, -sx * cy, cx * cy]);
        gl.uniform3fv(U.uO, s.off); gl.uniform2fv(U.uPtr, s.ptr);
        gl.uniform3fv(U.uBg, s.bg); gl.uniform3fv(U.uLow, s.low); gl.uniform3fv(U.uHigh, s.high); gl.uniform3fv(U.uHotC, s.hot);
        const f = { uA: s.a, uB: s.b, uMix: s.mix, uTime: s.time, uAsp: cv.width / cv.height, uChaos: s.chaos, uPulse: s.pulse, uS: s.scale, uVel: s.vel, uCalm: s.calm };
        for (const n in f) gl.uniform1f(U[n], f[n]);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
      }
    };
  }
};
}
