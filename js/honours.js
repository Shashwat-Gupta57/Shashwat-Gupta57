// The coat. One scroll: a light finds it, reads it, something wakes up inside it, and what it carried rises and becomes its wings.
// To use the real certificates: put them in assets/img/honours/ and list them here. Any number and any format works.
const CERTS = Array.from({ length: 28 }, (_, i) => ({ src: `assets/img/honours/photo-${i + 1}.webp`, title: `photo-${i + 1}` }));

const $ = (s, el = document) => el.querySelector(s), N = CERTS.length, stage = $('.hn-stage'), cv = $('canvas', stage), scene = $('.hn-scene');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bell = (a, b, c, d, x) => S(a, b, x) * (1 - S(c, d, x));

/* ---- the plain list, and the viewer ---- */
const view = $('.hn-view'); let cur = 0;
const show = i => { cur = (i + N) % N; const im = $('img', view); im.src = CERTS[cur].src; im.alt = CERTS[cur].title; $('[data-v]', view).textContent = `${CERTS[cur].title} (${cur + 1} of ${N})`; if (!view.open) view.showModal(); };
CERTS.forEach((c, i) => { const li = document.createElement('li'), b = document.createElement('button'), im = new Image(), t = document.createElement('span'); b.type = 'button'; im.src = c.src; im.alt = ''; im.loading = 'lazy'; im.width = 1414; im.height = 1000; t.textContent = c.title; b.append(im, t); li.append(b); $('[data-list]').append(li); b.addEventListener('click', () => show(i)); });
$('[data-prev]').addEventListener('click', () => show(cur - 1)); $('[data-next]').addEventListener('click', () => show(cur + 1)); $('[data-close]').addEventListener('click', () => view.close()); view.addEventListener('click', e => { if (e.target === view) view.close(); }); view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });

const gl = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });

/* ---- a little maths ---- */
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix: (a, b, t) => a.map((v, i) => lerp(v, b[i], t)) };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const persp = (f, asp, n, fr) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]); };
const look = (e, t, up) => { const z = V.norm(V.sub(e, t)), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]), x, y, z }; };
const Q = { euler: (x, y, z) => { const q = (a, i) => { const r = [0, 0, 0, Math.cos(a / 2)]; r[i] = Math.sin(a / 2); return r; }; return Q.mul(q(z, 2), Q.mul(q(y, 1), q(x, 0))); }, mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]], mix: (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => lerp(v, b[i] * s, t)), l = Math.hypot(...q); return q.map(v => v / l); }, mat: ([x, y, z, w], p, sx, sy) => new Float32Array([(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, ...p, 1]) };

const HEAD = `#version 300 es
precision highp float; precision highp sampler2DArray;
`, OUT = `vec3 tone(vec3 c){c=c*(1.+c*.12)/(1.+c*.62);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const GLSL = {
  coat: [`${HEAD}layout(location=0) in vec2 a;uniform mat4 VP;uniform sampler2D NM;uniform float D,T;out vec2 uv;out vec3 w;
void main(){uv=a;float h=textureLod(NM,a,1.).b;w=vec3((a.x-.5)*1.5024,(.5-a.y)*2.,h*D);w.z+=sin(w.y*2.+T*.5)*.006;w.x+=sin(T*.43)*.004*(1.-w.y);gl_Position=VP*vec4(w,1.);}`,
  `${HEAD}in vec2 uv;in vec3 w;uniform sampler2D C,M,NM;uniform vec3 E,L,LC,K,KC;uniform float SPOT,IN,SW,SG,AMB,DIM,T;out vec4 o;${OUT}
float n2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n2(i),n2(i+vec2(1,0)),f.x),mix(n2(i+vec2(0,1)),n2(i+vec2(1,1)),f.x),f.y);}
vec3 lit(vec3 P,vec3 col,vec3 N,vec3 V,vec3 a,float sash,float sp0){vec3 l=P-w;float d2=dot(l,l);float at=1./(.25+d2*1.6)*mix(1.,exp(-dot(l.xy,l.xy)*3.4),sp0);l=normalize(l);float df=clamp((dot(N,l)+.22)/1.22,0.,1.);vec3 h=normalize(l+V);vec3 td=normalize(vec3(.507,-.862,0.)-N*dot(N,vec3(.507,-.862,0.)));float th=dot(td,h);float sat=pow(max(0.,1.-th*th),70.)*.55*clamp(dot(N,l)*2.,0.,1.);float sp=pow(max(dot(N,h),0.),22.)*.05;return col*at*(a*df+mix(vec3(sp),vec3(sat)*(a*.7+.3),sash));}
void main(){vec4 c=texture(C,uv);if(c.a<.02)discard;vec2 m2=texture(M,uv).rg;vec3 m=vec3(0.,m2);float sash=m.g;vec2 g=(texture(NM,uv).rg-.5)*2.8;
/* the weave: the photo runs out of detail up close, cloth doesn't */
vec2 q=uv*vec2(1.5024,2.)*mat2(.507,-.862,.862,.507);float px=fwidth(uv.x)*1087.;float close=smoothstep(1.1,.35,px);
vec2 fz=vec2(vn(uv*vec2(1087.,1447.)*1.7)-.5,vn(uv.yx*vec2(1447.,1087.)*1.7+9.)-.5);vec2 sat=vec2(vn(q*vec2(190.,2300.))-.5,vn(q*vec2(210.,2100.)+5.)-.5)*.35;
vec3 N=normalize(vec3(g,1.)+vec3(mix(fz*.5,sat*.55,sash)*close,0.));vec3 V=normalize(E-w);
vec3 a=pow(c.rgb,vec3(2.2));a=mix(a*1.75,a,sash);
vec3 r=lit(L,LC,N,V,a,sash,SPOT)+lit(K,KC,N,V,a,sash,0.)+a*AMB*(.55+.45*N.y);
float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);r+=rim*mix(vec3(.10,.15,.38),vec3(.25),sash)*(AMB*5.+KC*.12);
/* the inside wakes up, and spills over the collar */
vec2 cp=vec2(w.x-.005,w.y-.66);float cd=length(cp*vec2(1.,.72));r+=IN*vec3(1.,.72,.40)*(m.b*(a*9.+.16)*(1.2-cd*.9)+(1.-m.b)*a*3.2*exp(-cd*cd*17.)*clamp(.35+.65*dot(N,normalize(vec3(-cp,.12))),0.,1.));
/* a band of light walks down the sash, and later the cloth itself glows */
float s=dot(w.xy,vec2(.507,-.862));float b=exp(-pow((s-SW)/.085,2.))+.45*exp(-pow((s-SW+.17)/.03,2.));r+=sash*b*(a*1.5+.10)*vec3(.95,.97,1.);r+=sash*SG*a*vec3(.80,.88,1.12);
r*=DIM;o=vec4(tone(r)*c.a,c.a);}`],
  cert: [`${HEAD}layout(location=0) in vec2 a;uniform mat4 VP,W;uniform float B,T;out vec2 uv;out vec3 w;out vec3 n;
void main(){uv=vec2(a.x,a.y);vec2 p=a-.5;float k=B*2.6;float z=-(p.x*p.x)*B*.55+sin(p.x*5.+T*1.6)*B*.05;w=(W*vec4(p.x,-p.y,z,1.)).xyz;n=normalize((W*vec4(p.x*B*1.1,0.,1.,0.)).xyz);gl_Position=VP*vec4(w,1.);}`,
  `${HEAD}in vec2 uv;in vec3 w,n;uniform sampler2DArray A;uniform vec3 E,K,KC,BK;uniform float I,G,F,WG,RT;out vec4 o;${OUT}
void main(){vec3 V=normalize(E-w),N=normalize(n);bool fr=dot(N,V)>0.;vec3 c=fr?pow(texture(A,vec3(uv,I)).rgb,vec3(2.2)):vec3(.62,.60,.56);if(!fr)N=-N;vec3 l=K-w;float d2=dot(l,l);l=normalize(l);float df=clamp((dot(N,l)+.12)/1.12,0.,1.);vec3 h=normalize(l+V);
vec3 r=c*KC*df/(.4+d2*.32)+KC*pow(max(dot(N,h),0.),36.)*.05/(.4+d2*.32);
/* paper lets light through */
vec3 bl=BK-w;float bd=dot(bl,bl);r+=c*vec3(1.,.80,.55)*G*(.35+.65*clamp(dot(-N,normalize(bl)),0.,1.))/(.35+bd*.55);
vec2 ed=min(uv,1.-uv);r+=vec3(1.,.85,.62)*G*.35*exp(-min(ed.x,ed.y)*46.)/(.5+bd*.4);
/* in the wing each feather lies in the shade of the one above */
float q=RT>0.?uv.x:1.-uv.x;r*=mix(1.,mix(.10,1.,smoothstep(.34,1.02,uv.y))*mix(.42,1.,smoothstep(.0,.75,q)),WG);
r*=F;o=vec4(tone(r),1.);}`],
  glow: [`${HEAD}layout(location=0) in vec2 a;uniform mat4 VP;uniform vec3 P,X,Y;uniform vec2 Z;out vec2 p;void main(){p=a*2.-1.;gl_Position=VP*vec4(P+X*p.x*Z.x+Y*p.y*Z.y,1.);}`,
  `${HEAD}in vec2 p;uniform vec3 C;uniform float T,R;out vec4 o;
float h(float x){return fract(sin(x*127.1)*43758.5);}float n(float x){float i=floor(x);return mix(h(i),h(i+1.),smoothstep(0.,1.,x-i));}
void main(){float d=length(p),a=atan(p.y,p.x);float ray=n(a*7.+T*.13)*n(a*13.-T*.09+4.);float f=max(0.,1.-d);float g=pow(f,3.2)+R*pow(f,1.6)*ray*.75;g+=(h(dot(gl_FragCoord.xy,vec2(1.,57.)))-.5)*.006*step(.001,f);o=vec4(C*max(g,0.),0.);}`],
  dust: [`${HEAD}layout(location=0) in vec3 a;uniform mat4 VP;uniform vec3 E,L;uniform float T,PX,Y;out float b;void main(){vec3 p=a;p.y=mod(p.y+T*.035-Y+3.5,7.)-3.5+Y;p.x+=sin(T*.21+a.z*9.)*.14;gl_Position=VP*vec4(p,1.);float d=distance(p,L);b=.05+.9/(1.+d*d*5.);gl_PointSize=PX*(.006+.008*fract(a.x*77.))/max(gl_Position.w,.2)*1.1;b*=smoothstep(.25,.9,gl_Position.w);}`,
  `${HEAD}in float b;uniform float DIM;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;o=vec4(vec3(.72,.80,1.)*b*DIM*pow(max(0.,1.-d),1.8)*.55,0.);}`]
};

async function run() {
  const small = Math.min(innerWidth, innerHeight) < 600, touch = matchMedia('(pointer: coarse)').matches;
  const prog = ([v, f]) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const P = Object.fromEntries(Object.entries(GLSL).map(([k, v]) => [k, prog(v)]));
  const grid = (nx, ny) => { const v = [], ix = []; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) v.push(x / nx, y / ny); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * (nx + 1) + x; ix.push(i, i + nx + 1, i + 1, i + 1, i + nx + 1, i + nx + 2); } return buf(new Float32Array(v), 2, new Uint32Array(ix)); };
  const buf = (d, size, ix) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); if (ix) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); } return { a, n: ix ? ix.length : d.length / size }; };
  const G = { coat: small ? grid(120, 160) : grid(210, 280), cert: grid(14, 1), quad: grid(1, 1), dust: buf(new Float32Array(Array.from({ length: 380 * 3 }, (_, i) => (Math.random() - .5) * [6, 7, 4.5][i % 3])), 3) };
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error('missing ' + src)); i.src = src; });
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const tex = (unit, im) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); };
  const [coat, map, shape] = await Promise.all(['coat', 'coat-map', 'coat-shape'].map(n => load(`assets/img/honours/${n}.webp`))); tex(0, coat); tex(1, map); tex(3, shape);

  /* one layer per certificate; each keeps its own shape */
  const TW = small ? 720 : 1024, TH = small ? 512 : 724, aspect = CERTS.map(() => 1.414);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 6, gl.RGBA8, TW, TH, N); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, w, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  const c2 = Object.assign(document.createElement('canvas'), { width: TW, height: TH }), x2 = c2.getContext('2d'); let mips = false;
  CERTS.forEach((c, i) => load(c.src).catch(() => null).then(im => { x2.fillStyle = '#fff'; x2.fillRect(0, 0, TW, TH); if (im) { x2.drawImage(im, 0, 0, TW, TH); aspect[i] = im.naturalWidth / im.naturalHeight; } gl.activeTexture(gl.TEXTURE2); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TW, TH, 1, gl.RGBA, gl.UNSIGNED_BYTE, c2); mips = true; }));

  let W, H, asp, tall; const size = () => { const d = Math.min(devicePixelRatio || 1, small ? 2 : 1.6); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * d; cv.height = H * d; asp = W / H; tall = asp < .85; }; new ResizeObserver(size).observe(stage); size();

  /* ---- where the camera is, along the scroll. d: distance, so that `w` units fit across and `h` up ---- */
  const FOV = .61, fit = (w, h) => Math.max(h, w / asp) / (2 * Math.tan(FOV / 2)), RISE = [.44, .52], CLIMB = [.50, .80], FAN = [.80, .915], Y0 = 2.05, STEP = .5, RAD = 1.55;
  const face = i => ({ p: [0, Y0 + i * STEP, 0], z: RAD + fit(tall ? 1.12 : 2.5, tall ? 1.7 : 1.62), u: [0, 1, 0] });
  const KEYS = () => [
    [0, [0, .02, 0], fit(1.75, 2.5), [0, 1, 0]], [.035, [0, .02, 0], fit(1.7, 2.35), [0, 1, 0]],
    [.10, [-.30, .53, 0], fit(.62, .62), [.10, 1, 0]], [.13, [-.27, .50, 0], fit(.60, .60), [.16, 1, 0]],
    [.185, [.20, .39, 0], fit(.62, .60), [-.04, 1, 0]], [.215, [.21, .36, 0], fit(.60, .56), [-.02, 1, 0]],
    [.27, [-.07, .10, 0], fit(tall ? .98 : 1.0, .60), [.862, .507, 0]], [.335, [.10, -.23, 0], fit(tall ? .98 : 1.04, .60), [.862, .507, 0]],
    [.39, [tall ? 0 : -.34, tall ? -.16 : .02, 0], fit(tall ? 1.75 : 2.6, tall ? 3.3 : 2.45), [0, 1, 0]], [.44, [tall ? 0 : -.30, tall ? -.12 : .1, 0], fit(tall ? 1.75 : 2.6, tall ? 3.2 : 2.45), [0, 1, 0]],
    [.475, [0, .62, 0], fit(1.7, 1.9), [0, 1, 0]], [.505, [0, 1.35, 0], fit(1.9, 2.1), [0, 1, 0]]];
  const pose = t => { if (t >= CLIMB[0] + .025) { const f = face(prog01(t)); if (t < FAN[0]) return { t: f.p, d: f.z, u: f.u }; const k = S(FAN[0], .872, t), end = { t: [0, tall ? .55 : .46, 0], d: fit(tall ? 3.5 : 5.5, tall ? 5.3 : 4.4) * lerp(1, 1.06, S(.90, 1, t)) }; return { t: V.mix(f.p, end.t, k), d: lerp(f.z, end.d, S(FAN[0], .86, t)), u: [0, 1, 0] }; }
    const K = KEYS(); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1]], k = S(a[0], b[0], t); const f = { t: V.mix(a[1], b[1], k), d: Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), k)), u: V.mix(a[3], b[3], k) }; const j = S(.49, CLIMB[0] + .025, t); if (j) { const g = face(prog01(t)); f.t = V.mix(f.t, g.p, j); f.d = lerp(f.d, g.z, j); f.u = V.mix(f.u, g.u, j); } return f; };
  /* which certificate is in front: rests on each one for a moment */
  function prog01(t) { const x = clamp((t - CLIMB[0] - .02) / (CLIMB[1] - CLIMB[0] - .025)) * (N - 1), i = Math.floor(x), r = x - i; return i + S(.22, .78, r); }

  /* the wings: long feathers outside, short ones inside */
  const half = Math.ceil(N / 2), feather = i => { const side = i % 2 ? 1 : -1, k = i >> 1, long = Math.round(half * .57), outer = k < long, j = outer ? k / Math.max(1, long - 1) : (k - long) / Math.max(1, half - long - 1); return { side, outer, j, k }; };
  const wing = (i, open, T) => { const f = feather(i), beat = Math.sin(T * .85) * .05 * open, arm = lerp(-.95, tall ? 1.12 : .74, open) + beat, al = lerp(.45, tall ? 1.02 : 1.12, open), sh = [.30, .40], wr = [sh[0] + Math.cos(arm) * al, sh[1] + Math.sin(arm) * al], lag = Math.sin(T * .85 - .8 - f.j) * .05 * open; let a, root, len, s;
    if (f.outer) { a = lerp(-1.35, lerp(tall ? 1.5 : 1.22, tall ? -.18 : -.44, Math.pow(f.j, .95)), open) + lag; root = wr; len = lerp(.70, .56, f.j); s = lerp(1.16, .98, f.j); } else { const u = lerp(.80, .06, f.j); a = lerp(-1.45, lerp(tall ? -.35 : -.58, -1.12, f.j), open) + lag * .6; root = [lerp(sh[0], wr[0], u), lerp(sh[1], wr[1], u)]; len = lerp(.50, .36, f.j); s = lerp(.94, .72, f.j); }
    const x = root[0] + Math.cos(a) * len, y = root[1] + Math.sin(a) * len; return { p: [f.side * x, y, -.36 - f.k * .036], q: Q.euler(0, f.side * -.16, f.side > 0 ? a : -a), s }; };

  /* ---- what's true at scroll position t ---- */
  const film = tour(() => scene.offsetHeight - H, () => sound);
  const light = [-1.4, .9, 1.1], ptr = { x: .5, y: .4, on: 0 }, sound = music(); let T0 = performance.now(), born = 0, tt = 0, lastN = -1, lastP = '', hot = -1, seen = true, inv = null; const quads = [];
  addEventListener('pointermove', e => { ptr.x = e.clientX / W; ptr.y = e.clientY / H; ptr.on = performance.now(); }, { passive: true });
  new IntersectionObserver(e => { const s = e[0].isIntersecting; if (s && !seen) { seen = true; requestAnimationFrame(frame); } seen = s; }).observe(stage);
  const start = () => { born = performance.now(); film.play(); }; document.documentElement.classList.contains('sg-gated') || $('.gate') ? document.addEventListener('sg:gate-closed', start, { once: true }) : start(); setTimeout(() => { if ($('.gate')) { born = 0; document.addEventListener('sg:gate-closed', start, { once: true }); } }, 50);
  const caps = Object.fromEntries([...document.querySelectorAll('[data-cap]')].map(e => [e.dataset.cap, e])), hint = $('[data-hint]'); hint.textContent = touch ? 'Scroll whenever you like' : 'The light is yours. Move it.';
  const cap = (e, o, y = 0) => { e.style.opacity = o.toFixed(3); e.style.transform = `translateY(${(y * (1 - o)).toFixed(1)}px)`; };

  function frame(now) {
    if (!seen) return film.rest(); requestAnimationFrame(frame); film.step(now);
    const T = (now - T0) / 1000, r = scene.getBoundingClientRect(), goal = clamp(-r.top / (r.height - H)); tt += (goal - tt) * (Math.abs(goal - tt) > .2 ? .2 : .11); if (Math.abs(goal - tt) < 1e-5) tt = goal; const t = tt;
    if (mips) { mips = false; gl.activeTexture(gl.TEXTURE2); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
    const wake = born ? S(500, 3800, now - born) : 0, c = pose(t), sway = 1 - S(.05, .1, t) * .6, mx = (ptr.x - .5) * (touch ? 0 : 1), my = (ptr.y - .5) * (touch ? 0 : 1);
    const wide = clamp(c.d / 4, .15, 1.2), E = [c.t[0] + Math.sin(T * .17) * .10 * sway * wide + mx * .38 * wide, c.t[1] + Math.sin(T * .13 + 1) * .05 * sway * wide - my * .22 * wide - S(FAN[0], .9, t) * .55, c.d + .12]; const pit = bell(FAN[0] - .004, .826, .842, .876, t); E[1] += pit * 2.4; E[2] -= pit * (c.d - .35); const L = look(E, [c.t[0], c.t[1] - pit * 3.2, c.t[2] - pit * .1], pit > 0 ? V.mix(c.u, [0, 0, -1], Math.min(1, pit * 1.1)) : c.u), pr = persp(lerp(FOV, 1.25, pit), asp, .05, 40), VP = mul(pr, L.m);

    /* the light in your hand; on its own it wanders */
    const near = S(.05, .10, t) * (1 - S(.35, .39, t)), idle = touch || now - ptr.on > 4000 || !ptr.on, hh = Math.tan(FOV / 2) * c.d, sx = idle ? Math.sin(T * .43) * .55 : ptr.x * 2 - 1, sy = idle ? Math.sin(T * .61 + .8) * .45 : 1 - ptr.y * 2, lz = lerp(.62, .42, near), at = [0, 1, 2].map(k => c.t[k] + L.x[k] * sx * hh * asp * .9 + L.y[k] * sy * hh * .9 + (k === 2 ? lz : 0));
    for (let k = 0; k < 3; k++) light[k] += (at[k] - light[k]) * .085;
    const inner = S(.425, .475, t) * (1 - S(.52, .56, t)) * (1 + Math.sin(T * 2.1) * .05) + S(.80, .825, t) * lerp(1.5, .8, S(.85, .89, t)), fan = S(FAN[0] + .02, FAN[1], t), out = S(.957, .992, t), flash = Math.exp(-Math.pow((t - .478) / .012, 2)) * .9, full = S(.35, .40, t) * (1 - S(.43, .46, t)), day = S(.84, .91, t);
    const I = wake * lerp(1, .55, near) * (1 - S(.425, .46, t) * .75) * (1 - out), glowS = full * .22 + day * .55 * (1 - out * .15) + out * .28, sweep = t < .25 ? -2 : t < .36 ? lerp(-.75, .85, S(.25, .345, t)) : lerp(-1.5, 2.2, ((T * .16) % 1)) * (1 - out) - out * 9;

    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(.0118, .0157, .0275, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* light behind everything */
    const glow = (p, z, col, rays) => { const { p: pg, u } = P.glow; gl.useProgram(pg); gl.disable(gl.DEPTH_TEST); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.P, p); gl.uniform3fv(u.X, L.x); gl.uniform3fv(u.Y, L.y); gl.uniform2fv(u.Z, z); gl.uniform3fv(u.C, col); gl.uniform1f(u.T, T); gl.uniform1f(u.R, rays); gl.bindVertexArray(G.quad.a); gl.drawElements(gl.TRIANGLES, G.quad.n, gl.UNSIGNED_INT, 0); gl.enable(gl.DEPTH_TEST); };
    glow([0, 0, -.5], [2.6, 2.3], [.030, .042, .085].map(v => v * (wake * (1 - near * .7) * (1 - out) + full * 1.3)), 0);
    if (inner > .01) glow([0, .74, -.3], [2.1 + day * 1.7, 2.1 + day * 1.7], [.62, .40, .20].map(v => v * inner * (1 - out) * lerp(1, .62, day)), 1); if (flash > .01) glow([0, .74, -.25], [4.2, 4.2], [.9, .62, .34].map(v => v * flash), 1);

    /* certificates */
    const f = prog01(t), k0 = [E[0] * .2 - .9, c.t[1] + 1.1, lerp(RAD + 1.5, 2.6, fan)], KC = (lerp(2.05, 5.4, fan) + bell(.80, .82, .87, .90, t) * 2.2) * (1 - out); quads.length = 0;
    if (t > RISE[0]) { const { p: pg, u } = P.cert; gl.useProgram(pg); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform1i(u.A, 2); gl.uniform3fv(u.E, E); gl.uniform3fv(u.K, k0); gl.uniform3fv(u.KC, [KC, KC * .985, KC * .95]); gl.uniform3fv(u.BK, [0, .74, t < .6 ? 0 : -1.1]); gl.bindVertexArray(G.cert.a);
      for (let i = 0; i < N; i++) { const t0 = RISE[0] + .012 + (i / N) * .045, e = clamp((t - t0) / .045); if (!e) continue; const es = 1 - Math.pow(1 - e, 3), rel = i - f, th = rel * .86, front = Math.exp(-rel * rel * 2.4), rad = RAD + front * .42;
        /* out of the collar, up the spiral */
        const hel = [Math.sin(th) * rad, Y0 + i * STEP + Math.sin(T * .7 + i) * .02, Math.cos(th) * rad], hq = Q.euler(Math.sin(T * .5 + i * 2) * .03 * (1 - front), th, Math.sin(T * .6 + i) * .035 * (1 - front)), from = [Math.sin(i * 2.4) * .05, .55, .02]; const arc = Math.sin(e * Math.PI) * .5; let p = [lerp(from[0], hel[0], es) + Math.sin(e * 5 + i * 1.7) * .22 * (1 - e) * es, lerp(from[1], hel[1], Math.pow(e, 1.5)) , lerp(from[2], hel[2], es) + arc * .25], q = Q.mix(Q.euler(-1.1, i * 1.3, i * .7), hq, es), s = lerp(.06, lerp(.82, 1.0, front), S(0, .75, e));
        const b = S(FAN[0] + .005 + feather(i).j * .012, FAN[0] + .062 + feather(i).j * .014, t); if (b) { const w = wing(i, S(.845 + feather(i).j * .008, FAN[1], t), T); p = V.mix(p, w.p, b); p[2] += Math.sin(b * Math.PI) * -1.2; q = Q.mix(q, w.q, b); s = lerp(s, w.s, b); }
        const A = aspect[i], sw = A >= 1 ? s : s * A * 1.05, sh = A >= 1 ? s / A : s * 1.05, m = Q.mat(q, p, sw, sh), far = Math.abs(p[1] - c.t[1]);
        gl.uniformMatrix4fv(u.W, false, m); gl.uniform1f(u.I, i); gl.uniform1f(u.WG, S(.4, 1, b) * (feather(i).k ? 1 : .35)); gl.uniform1f(u.RT, feather(i).side); gl.uniform1f(u.T, T + i); gl.uniform1f(u.B, lerp(.18 + (1 - front) * .30, .015, b)); gl.uniform1f(u.G, inner * lerp(1.5, .55, day) * (1 - out) + (1 - e) * 1.5); gl.uniform1f(u.F, lerp(lerp(.55, 1, front) * clamp(1.25 - far * .22), 1, clamp(b * 4 + pit * 2)) * (1 - out * .985)); gl.drawElements(gl.TRIANGLES, G.cert.n, gl.UNSIGNED_INT, 0);
        if (e > .9) quads.push({ i, z: p[2], c: [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]].map(([x, y]) => { const v = [0, 1, 2, 3].map(r => m[r] * x + m[4 + r] * y + m[12 + r]), o = [0, 1, 3].map(r => VP[r] * v[0] + VP[4 + r] * v[1] + VP[8 + r] * v[2] + VP[12 + r]); return [o[0] / o[2], o[1] / o[2], o[2]]; }) }); } }

    /* the coat */
    if (E[1] < 5.5 || t > .79) { const { p: pg, u } = P.coat; gl.useProgram(pg); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform1i(u.C, 0); gl.uniform1i(u.M, 1); gl.uniform1i(u.NM, 3); gl.uniform1f(u.SPOT, (1 - S(.36, .40, t)) * lerp(1, .35, near)); gl.uniform3fv(u.E, E); gl.uniform3fv(u.L, light); gl.uniform3fv(u.LC, [1.02 * I, 1.0 * I, .95 * I].map(v => v * lerp(1.75, .72, near))); gl.uniform3fv(u.K, [-1.5, 1.7, 2.3]); const kk = full * 3.6 + day * 3.0 * (1 - out) + near * .5; gl.uniform3fv(u.KC, [kk * .92, kk * .97, kk * 1.08]); gl.uniform1f(u.D, .30); gl.uniform1f(u.IN, inner * (1 - out)); gl.uniform1f(u.SW, sweep); gl.uniform1f(u.SG, glowS); gl.uniform1f(u.AMB, .012 * wake * (1 - out) + full * .05 + day * .07 * (1 - out)); gl.uniform1f(u.DIM, 1); gl.uniform1f(u.T, T); gl.bindVertexArray(G.coat.a); gl.drawElements(gl.TRIANGLES, G.coat.n, gl.UNSIGNED_INT, 0); }

    /* dust in the light */
    { const { p: pg, u } = P.dust; gl.useProgram(pg); gl.depthMask(false); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.L, t > .47 && t < .82 ? k0 : light); gl.uniform1f(u.T, T); gl.uniform1f(u.Y, c.t[1]); gl.uniform1f(u.PX, cv.height); gl.uniform1f(u.DIM, wake * (1 - out)); gl.bindVertexArray(G.dust.a); gl.drawArrays(gl.POINTS, 0, G.dust.n); gl.depthMask(true); }

    /* words */
    hint.style.opacity = wake > .9 && t < .012 ? 1 : 0; cap(caps.who, bell(.375, .40, .425, .445, t), 26); cap(caps.num, bell(CLIMB[0] + .02, CLIMB[0] + .035, CLIMB[1] - .006, CLIMB[1] + .01, t)); cap(caps.end, S(.925, .955, t), 34); film.end(t > .994);
    const n = Math.round(f); if (n !== lastN) { if (t > CLIMB[0] + .015 && t < CLIMB[1] + .01 && lastN >= 0) sound.step(n / N); lastN = n; $('[data-n]').textContent = n + 1; $('[data-t]').textContent = CERTS[n].title; } sound.mood(wake * (1 - out * .6), inner, day);
    hot = t > CLIMB[0] + .02 && !out ? pick() : -1; cv.classList.toggle('hot', hot >= 0);
  }
  /* which certificate is under the pointer */
  function pick() { const x = ptr.x * 2 - 1, y = 1 - ptr.y * 2; let best = -1, bw = 1e9; for (const q of quads) { if (q.c.some(c => c[2] <= 0)) continue; let s = 0; for (let k = 0; k < 4; k++) { const a = q.c[k], b = q.c[(k + 1) % 4]; s += Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); } const w = q.c.reduce((a, c) => a + c[2], 0); if (Math.abs(s) === 4 && w < bw) { bw = w; best = q.i; } } return best; }
  cv.addEventListener('click', e => { ptr.x = e.clientX / W; ptr.y = e.clientY / H; const i = tt > CLIMB[0] + .02 && tt < .957 ? pick() : -1; if (i >= 0) show(i); });
  requestAnimationFrame(frame);
}

/* ---- the film: [second, place in the scroll]. It moves the page itself, so scrolling just takes over ---- */
const REEL = [[0, 0], [5.5, .010], [10, .108], [12.8, .130], [16, .190], [18.6, .215], [22, .268], [27.5, .345], [31, .400], [34.5, .432], [37.5, .465], [41, .506], [44, .535], [48, .580], [53, .665], [57, .755], [60.5, .7985], [62, .806], [66.5, .872], [71, .918], [74.5, .955], [79, .958], [83.5, .990], [86, 1]];
function tour(span) {
  const b = $('[data-play]'), line = $('.hn-line i'), end = $('.hn-after'), n = REEL.length; let on = false, sec = 0, last = 0, want = -1;
  /* a smooth curve through the marks that never runs backwards */
  const slope = REEL.map((p, i) => { if (!i || i === n - 1) return 0; const a = (p[1] - REEL[i - 1][1]) / (p[0] - REEL[i - 1][0]), c = (REEL[i + 1][1] - p[1]) / (REEL[i + 1][0] - p[0]); return a * c <= 0 ? 0 : 2 * a * c / (a + c); });
  const at = s => { let i = 0; while (i < n - 2 && s > REEL[i + 1][0]) i++; const [a, p] = REEL[i], [c, q] = REEL[i + 1], h = c - a, u = clamp((s - a) / h), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * h * slope[i] + (3 * u2 - 2 * u3) * q + (u3 - u2) * h * slope[i + 1]; };
  const find = t => { let a = 0, c = REEL[n - 1][0]; for (let i = 0; i < 24; i++) { const m = (a + c) / 2; at(m) < t ? a = m : c = m; } return a; };
  const put = v => { on = v; b.textContent = v ? 'Pause' : 'Play'; b.setAttribute('aria-pressed', v); document.body.classList.toggle('playing', v); };
  const play = () => { const t = clamp(scrollY / span()); sec = t > .985 ? 0 : t < .004 ? 0 : find(t); if (t > .985) scrollTo(0, 0); want = -1; put(true); }, stop = () => on && put(false);
  b.addEventListener('click', () => on ? stop() : play()); $('[data-again]').addEventListener('click', play);
  for (const e of ['wheel', 'touchmove']) addEventListener(e, stop, { passive: true }); addEventListener('keydown', e => { if (view.open) return; if (e.key === ' ' && !/^(A|BUTTON|INPUT)$/.test(document.activeElement.tagName)) { e.preventDefault(); on ? stop() : play(); } else if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)) stop(); });
  return { play: () => { if (scrollY < 4) play(); }, rest: stop, end: v => { end.classList.toggle('on', v); end.inert = !v; }, step: now => { const dt = Math.min(.05, (now - last) / 1000); last = now; line.style.transform = `scaleX(${clamp(scrollY / span())})`; if (!on) return; if (view.open || (want >= 0 && Math.abs(scrollY - want) > 3)) return stop(); sec += dt; want = Math.round(at(sec) * span()); scrollTo({ top: want, behavior: 'instant' }); if (sec >= REEL[n - 1][0]) stop(); } };
}

/* ---- sound, only if asked: a low hum, a step up the scale for every certificate, and a chord when the wings open ---- */
function music() {
  const b = $('[data-sound]'); let ac, hum, hi, lp, on = false, opened = false; const SC = [0, 2, 4, 7, 9];
  const note = (f, v, len) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(1e-4, t + len); o.connect(g).connect(lp); o.start(); o.stop(t + len + .1); };
  const flip = () => { on = !on; b.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', on); if (!ac) { ac = new AudioContext(); lp = ac.createDynamicsCompressor(); lp.connect(ac.destination); hum = ac.createGain(); hum.gain.value = 0; hi = ac.createBiquadFilter(); hi.type = 'lowpass'; hi.frequency.value = 160; for (const [f, d] of [[55, -4], [55, 5], [82.4, 3], [110, -6]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(hi); o.start(); } hi.connect(hum).connect(lp); } on ? ac.resume() : ac.suspend(); };
  b.addEventListener('click', flip); if (location.hash === '#sound') { flip(); setTimeout(() => { if (ac.state !== 'running' && on) flip(); }, 400); }
  return { step: u => { if (!on) return; const k = Math.round(u * 14); note(220 * 2 ** ((SC[k % 5] + 12 * Math.floor(k / 5)) / 12), .10, 1.8); }, mood: (v, inner, day) => { if (!on) return; hum.gain.setTargetAtTime(v * (.10 + inner * .07 + day * .05), ac.currentTime, .3); hi.frequency.setTargetAtTime(150 + inner * 420 + day * 900, ac.currentTime, .4); if (day > .35 && !opened) { opened = true; [110, 220, 277.2, 329.6, 440, 554.4].forEach((f, i) => setTimeout(() => on && note(f, .09, 6), i * 90)); } if (day < .1) opened = false; } };
}

if (!gl) { document.body.classList.add('still'); for (const s of ['[data-sound]', '[data-play]']) $(s).hidden = true; } else run().catch(e => { console.error(e); window.__err = String(e); document.body.classList.add('still'); });
