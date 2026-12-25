// The coat, on the home page. You scroll: a light finds it, reads it, something wakes up inside it, and what it carried rises and becomes its wings.
// It never moves by itself; only the site tour (js/build.js) plays it, through window.SGCoat. The photos come from tools/certs.py, in the order of the climb.
const CERTS = [
  ['imo-2019', 'Gold medal, school level', 'International Mathematics Olympiad, 2019'], ['archery-2023', 'Archery', 'Summer camp, 2023'], ['chess-2023', 'Chess', 'Summer camp, 2023'], ['swimming-2023', 'Swimming', 'Summer camp, 2023'], ['archery-2024', 'Archery', 'Summer camp, 2024'], ['swimming-2024', 'Swimming', 'Summer camp, 2024'],
  ['sololearn-intro', 'Introduction to Java', 'SoloLearn, May 2025'], ['hackerrank-java', 'Java (Basic)', 'HackerRank, May 2025'], ['sololearn-intermediate', 'Java Intermediate', 'SoloLearn, May 2025'], ['infosys-foundation', 'Java Foundation Certification', 'Infosys Springboard, May 2025'], ['infosys-programming', 'Programming using Java', 'Infosys Springboard, May 2025'], ['coursera-language', 'The Java Language', 'LearnQuest on Coursera, May 2025'], ['infosys-features', 'Java Language Features', 'Infosys Springboard, May 2025'], ['infosys-tools', 'Java Tools', 'Infosys Springboard, May 2025'], ['infosys-fundamentals', 'Java Programming Fundamentals', 'Infosys Springboard, May 2025'], ['coursera-second-language', 'Java as a Second Language', 'LearnQuest on Coursera, May 2025'], ['coursera-application', 'Writing Java Application Code', 'LearnQuest on Coursera, May 2025'], ['coursera-loops', 'Loops & Arrays', 'Coursera Project Network, June 2025'], ['coursera-lambda', 'Lambda Expressions with Java', 'Coursera Project Network, June 2025'],
  ['aventia-2025', 'Second runner-up', 'Aventia research paper competition, July 2025'], ['hackerrank-problem-solving', 'Problem Solving (Basic)', 'HackerRank, August 2025'], ['lmun-2025', 'La Martiniere Model UN', 'Advisory Body on AI, November 2025'], ['techfest-2025', 'Android Development', 'Techfest, IIT Bombay, December 2025'], ['cisce-archery-2026', 'Archery, regional level', 'CISCE Regional Games, August 2026'], ['josephest-2026', 'Quiz volunteer', 'Josephest, October 2026'], ['sjcmun', 'Security Council', 'St. Joseph’s College Model UN'], ['sjcmun-special', 'Special mention', 'Security Council, St. Joseph’s College Model UN']
].map(([id, title, sub]) => ({ src: `assets/img/honours/certs/${id}.webp`, big: `assets/img/honours/certs/${id}-l.webp`, title, sub }));

const $ = (s, el = document) => el.querySelector(s), N = CERTS.length, stage = $('.hn-stage'), cv = $('canvas', stage), scene = $('.hn-scene'), room = $('#coat'), book = $('.hn-book');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, S = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bell = (a, b, c, d, x) => S(a, b, x) * (1 - S(c, d, x));

/* ---- the plain list, and the viewer ---- */
const view = $('.hn-view'); let cur = 0;
const show = i => { cur = (i + N) % N; const im = $('img', view), c = CERTS[cur]; im.src = c.src; im.alt = `${c.title}, ${c.sub}`; const big = new Image(), n = cur; big.onload = () => { if (n === cur) im.src = c.big; }; big.src = c.big; $('[data-v]', view).textContent = c.title; $('[data-w]', view).textContent = `${c.sub} (${cur + 1} of ${N})`; if (!view.open) view.showModal(); };
CERTS.forEach((c, i) => { const li = document.createElement('li'), b = document.createElement('button'), im = new Image(), t = document.createElement('span'), u = document.createElement('small'); b.type = 'button'; im.loading = 'lazy'; im.src = c.src; im.alt = ''; t.textContent = c.title; u.textContent = c.sub; b.append(im, t, u); li.append(b); $('[data-list]').append(li); b.addEventListener('click', () => show(i)); });
$('[data-prev]').addEventListener('click', () => show(cur - 1)); $('[data-next]').addEventListener('click', () => show(cur + 1)); for (const d of [view, book]) { $('.x', d).addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); } $('[data-book]').addEventListener('click', () => book.showModal()); view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });

const gl = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-js') ? null : cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });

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

/* ---- the timeline. Each mark: [seconds when the tour plays it at 1x, place in the animation, scroll in % of the screen height]. Every certificate gets 46% of a screen ---- */
const EACH = 1.35, WAY = 46, up = (N - 1) * EACH, far = (N - 1) * WAY;
const MARKS = [[0, 0, 0], [4, .010, 24], [8, .108, 110], [10.2, .130, 140], [12.8, .190, 200], [14.8, .215, 230], [17.5, .268, 290], [22, .345, 370], [25, .400, 430], [27.5, .432, 470], [30, .465, 510], [33, .506, 570], [35, .520, 610], [35 + up, .795, 610 + far], [36.5 + up, .8005, 650 + far], [41 + up, .872, 750 + far], [45 + up, .918, 830 + far], [48 + up, .955, 890 + far], [51.5 + up, .958, 940 + far], [55.5 + up, .990, 1010 + far], [57.5 + up, 1, 1040 + far]];
const END = MARKS.at(-1)[0], TALL = MARKS.at(-1)[2];
/* a smooth curve through the marks that never runs backwards */
const curve = (a, b) => { const n = MARKS.length, X = MARKS.map(m => m[a]), Y = MARKS.map(m => m[b]), D = X.map((x, i) => i < n - 1 ? (Y[i + 1] - Y[i]) / (X[i + 1] - x) : 0), M = X.map((x, i) => !i ? D[0] : i === n - 1 ? D[n - 2] : D[i - 1] * D[i] <= 0 ? 0 : 2 * D[i - 1] * D[i] / (D[i - 1] + D[i])); return x => { x = clamp(x, X[0], X[n - 1]); let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = X[i + 1] - X[i], u = (x - X[i]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * M[i] + (3 * u2 - 2 * u3) * Y[i + 1] + (u3 - u2) * h * M[i + 1]; }; };
const placeAt = curve(0, 1), scrollAt = curve(0, 2), secAt = curve(2, 0);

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
  const TW = small ? 760 : 1280, TH = small ? 540 : 910, aspect = CERTS.map(() => 1.414);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 6, gl.RGBA8, TW, TH, N); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, w, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  const c2 = Object.assign(document.createElement('canvas'), { width: TW, height: TH }), x2 = c2.getContext('2d'); let mips = false, got = 0;
  CERTS.forEach((c, i) => load(c.src).catch(() => null).then(im => { x2.fillStyle = '#fff'; x2.fillRect(0, 0, TW, TH); if (im) { x2.drawImage(im, 0, 0, TW, TH); aspect[i] = im.naturalWidth / im.naturalHeight; } gl.activeTexture(gl.TEXTURE2); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TW, TH, 1, gl.RGBA, gl.UNSIGNED_BYTE, c2); if (++got === N || got % 9 === 0) mips = true; }));

  let W, H, asp, tall; const size = () => { const d = Math.min(devicePixelRatio || 1, small ? 2 : 1.6); W = stage.clientWidth; H = stage.clientHeight; cv.width = W * d; cv.height = H * d; asp = W / H; tall = asp < .85; }; new ResizeObserver(size).observe(stage); size();

  /* ---- where the camera is, along the scroll. d: distance, so that `w` units fit across and `h` up ---- */
  const FOV = .61, fit = (w, h) => Math.max(h, w / asp) / (2 * Math.tan(FOV / 2)), RISE = [.44, .52], CLIMB = [.50, .80], FAN = [.80, .915], Y0 = 2.05, STEP = .5, RAD = 1.55;
  const face = i => ({ p: [tall ? 0 : -.21, Y0 + i * STEP - (tall ? .13 : 0), 0], z: RAD + fit(tall ? 1.2 : 2.12, tall ? 1.7 : 1.32), u: [0, 1, 0] });
  const KEYS = () => [
    [0, [0, .02, 0], fit(1.75, 2.5), [0, 1, 0]], [.035, [0, .02, 0], fit(1.7, 2.35), [0, 1, 0]],
    [.10, [-.30, .53, 0], fit(.62, .62), [.10, 1, 0]], [.13, [-.27, .50, 0], fit(.60, .60), [.16, 1, 0]],
    [.185, [.20, .39, 0], fit(.62, .60), [-.04, 1, 0]], [.215, [.21, .36, 0], fit(.60, .56), [-.02, 1, 0]],
    [.27, [-.07, .10, 0], fit(tall ? .98 : 1.0, .60), [.862, .507, 0]], [.335, [.10, -.23, 0], fit(tall ? .98 : 1.04, .60), [.862, .507, 0]],
    [.39, [tall ? 0 : -.34, tall ? -.16 : .02, 0], fit(tall ? 1.75 : 2.6, tall ? 3.3 : 2.45), [0, 1, 0]], [.44, [tall ? 0 : -.30, tall ? -.12 : .1, 0], fit(tall ? 1.75 : 2.6, tall ? 3.2 : 2.45), [0, 1, 0]],
    [.475, [0, .62, 0], fit(1.7, 1.9), [0, 1, 0]], [.505, [0, 1.35, 0], fit(1.9, 2.1), [0, 1, 0]]];
  const pose = t => { if (t >= CLIMB[0] + .025) { const f = face(fD); if (t < FAN[0]) return { t: f.p, d: f.z, u: f.u }; const k = S(FAN[0], .872, t), end = { t: [0, tall ? .55 : .46, 0], d: fit(tall ? 3.5 : 5.5, tall ? 5.3 : 4.4) * lerp(1, 1.06, S(.90, 1, t)) }; return { t: V.mix(f.p, end.t, k), d: lerp(f.z, end.d, S(FAN[0], .86, t)), u: [0, 1, 0] }; }
    const K = KEYS(); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1]], k = S(a[0], b[0], t); const f = { t: V.mix(a[1], b[1], k), d: Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), k)), u: V.mix(a[3], b[3], k) }; const j = S(.49, CLIMB[0] + .025, t); if (j) { const g = face(fD); f.t = V.mix(f.t, g.p, j); f.d = lerp(f.d, g.z, j); f.u = V.mix(f.u, g.u, j); } return f; };
  /* which certificate is in front: it lingers on each one, and when you stop scrolling it settles on the nearest */
  let fD = 0; const front01 = (t, calm) => { const x = clamp((t - .52) / .275) * (N - 1); if (calm) return Math.round(x); const i = Math.floor(x), q = x - i; return lerp(x, i + S(.14, .86, q), .8); };

  /* the wings: long feathers outside, short ones inside */
  const half = Math.ceil(N / 2), feather = i => { const n = N - 1 - i, side = n % 2 ? 1 : -1, k = n >> 1, long = Math.round(half * .57), outer = k < long, j = outer ? k / Math.max(1, long - 1) : (k - long) / Math.max(1, half - long - 1); return { side, outer, j, k }; };
  const wing = (i, open, T) => { const f = feather(i), beat = Math.sin(T * .85) * .05 * open, arm = lerp(-.95, tall ? 1.12 : .74, open) + beat, al = lerp(.45, tall ? 1.02 : 1.12, open), sh = [.30, .40], wr = [sh[0] + Math.cos(arm) * al, sh[1] + Math.sin(arm) * al], lag = Math.sin(T * .85 - .8 - f.j) * .05 * open; let a, root, len, s;
    if (f.outer) { a = lerp(-1.35, lerp(tall ? 1.5 : 1.22, tall ? -.18 : -.44, Math.pow(f.j, .95)), open) + lag; root = wr; len = lerp(.70, .56, f.j); s = lerp(1.16, .98, f.j); } else { const u = lerp(.80, .06, f.j); a = lerp(-1.45, lerp(tall ? -.35 : -.58, -1.12, f.j), open) + lag * .6; root = [lerp(sh[0], wr[0], u), lerp(sh[1], wr[1], u)]; len = lerp(.50, .36, f.j); s = lerp(.94, .72, f.j); }
    const x = root[0] + Math.cos(a) * len, y = root[1] + Math.sin(a) * len; return { p: [f.side * x, y, -.36 - f.k * .036], q: Q.euler(0, f.side * -.16, f.side > 0 ? a : -a), s }; };

  /* ---- what's true at scroll position t ---- */
  const light = [-1.4, .9, 1.1], ptr = { x: .5, y: .4, on: 0 }, sound = music(); let T0 = performance.now(), born = 0, sec = -1, last = 0, calm = 0, wasY = -1, t = 0, lastN = -1, lastP = '', hot = -1, seen = true, inv = null; const quads = [];
  const line = $('.hn-line i'), tag = $('.hn-tag'); stage.addEventListener('pointermove', e => { const b = stage.getBoundingClientRect(); ptr.x = (e.clientX - b.left) / W; ptr.y = (e.clientY - b.top) / H; ptr.on = performance.now(); }, { passive: true });
  new IntersectionObserver(e => { const s = e[0].isIntersecting; if (s && !seen) { seen = true; sec = -1; requestAnimationFrame(frame); } if (!s) document.documentElement.classList.remove('hn-on'); seen = s; }).observe(stage);
  room.classList.add('ready');
  const caps = Object.fromEntries([...document.querySelectorAll('[data-cap]')].map(e => [e.dataset.cap, e])), hint = $('[data-hint]'); hint.textContent = touch ? 'Scroll' : 'Move the light, then scroll';
  const cap = (e, o, y = 0) => { e.style.opacity = o.toFixed(3); e.style.transform = `translateY(${(y * (1 - o)).toFixed(1)}px)`; };

  function frame(now) {
    if (!seen) return; requestAnimationFrame(frame);
    /* follows the scroll at the same pace on every screen (60 or 165 Hz), and a hard flick doesn't fast-forward it */
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; const T = (now - T0) / 1000, r = scene.getBoundingClientRect(), goal = secAt(clamp(-r.top / (r.height - H)) * TALL), ease = v => 1 - Math.exp(-dt * v);
    if (Math.abs(r.top - wasY) > .5) calm = now; wasY = r.top; const lag = goal - sec, max = 3 * (1 + (lag / 7) ** 2) * dt;
    if (sec < 0 || Math.abs(lag) > 45) { sec = goal; fD = front01(placeAt(sec), true); } else sec += clamp(lag * ease(6), -max, max); t = placeAt(sec); const still = now - calm > 260; fD += (front01(t, still) - fD) * ease(still ? 3.4 : 9);
    tag.style.opacity = 1 - S(.02, .06, t); line.style.opacity = 1 - S(.985, 1, t); line.style.transform = `scaleX(${clamp(sec / END)})`; document.documentElement.classList.toggle('hn-on', r.top <= 1 && r.bottom >= H - 1);
    if (!born && r.top < H * .55 && !$('.gate') && getComputedStyle(stage).visibility === 'visible') born = now;
    if (mips) { mips = false; gl.activeTexture(gl.TEXTURE2); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
    const wake = born ? S(500, 3800, now - born) : 0, c = pose(t), sway = 1 - S(.05, .1, t) * .6, mx = (ptr.x - .5) * (touch ? 0 : 1), my = (ptr.y - .5) * (touch ? 0 : 1);
    const wide = clamp(c.d / 4, .15, 1.2), E = [c.t[0] + Math.sin(T * .17) * .10 * sway * wide + mx * .38 * wide, c.t[1] + Math.sin(T * .13 + 1) * .05 * sway * wide - my * .22 * wide - S(FAN[0], .9, t) * .55, c.d + .12], L = look(E, c.t, c.u), pr = persp(FOV, asp, .05, 40), VP = mul(pr, L.m);

    /* the light in your hand; on its own it wanders */
    const near = S(.05, .10, t) * (1 - S(.35, .39, t)), idle = touch || now - ptr.on > 4000 || !ptr.on, hh = Math.tan(FOV / 2) * c.d, sx = idle ? Math.sin(T * .43) * .55 : ptr.x * 2 - 1, sy = idle ? Math.sin(T * .61 + .8) * .45 : 1 - ptr.y * 2, lz = lerp(.62, .42, near), at = [0, 1, 2].map(k => c.t[k] + L.x[k] * sx * hh * asp * .9 + L.y[k] * sy * hh * .9 + (k === 2 ? lz : 0));
    for (let k = 0; k < 3; k++) light[k] += (at[k] - light[k]) * ease(8);
    const inner = S(.425, .475, t) * (1 - S(.52, .56, t)) * (1 + Math.sin(T * 2.1) * .05) + S(.83, .89, t) * .8, fan = S(FAN[0] + .02, FAN[1], t), out = S(.957, .992, t), flash = Math.exp(-Math.pow((t - .478) / .012, 2)) * .9, full = S(.35, .40, t) * (1 - S(.43, .46, t)), day = S(.84, .91, t);
    const I = wake * lerp(1, .55, near) * (1 - S(.425, .46, t) * .75) * (1 - out), glowS = full * .22 + day * .55 * (1 - out * .15) + out * .28, sweep = t < .25 ? -2 : t < .36 ? lerp(-.75, .85, S(.25, .345, t)) : lerp(-1.5, 2.2, ((T * .16) % 1)) * (1 - out) - out * 9;

    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(.0118, .0157, .0275, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    /* light behind everything */
    const glow = (p, z, col, rays) => { const { p: pg, u } = P.glow; gl.useProgram(pg); gl.disable(gl.DEPTH_TEST); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.P, p); gl.uniform3fv(u.X, L.x); gl.uniform3fv(u.Y, L.y); gl.uniform2fv(u.Z, z); gl.uniform3fv(u.C, col); gl.uniform1f(u.T, T); gl.uniform1f(u.R, rays); gl.bindVertexArray(G.quad.a); gl.drawElements(gl.TRIANGLES, G.quad.n, gl.UNSIGNED_INT, 0); gl.enable(gl.DEPTH_TEST); };
    glow([0, 0, -.5], [2.6, 2.3], [.030, .042, .085].map(v => v * (wake * (1 - near * .7) * (1 - out) + full * 1.3)), 0);
    if (inner > .01) glow([0, .74, -.3], [2.1 + day * 1.7, 2.1 + day * 1.7], [.62, .40, .20].map(v => v * inner * (1 - out) * lerp(1, .62, day)), 1); if (flash > .01) glow([0, .74, -.25], [4.2, 4.2], [.9, .62, .34].map(v => v * flash), 1);

    /* certificates */
    const f = fD, k0 = [E[0] * .2 - .9, c.t[1] + 1.1, lerp(RAD + 1.5, 2.6, fan)], KC = (lerp(2.45, 5.4, fan) + bell(.80, .82, .87, .90, t) * 3) * (1 - out); quads.length = 0;
    if (t > RISE[0]) { const { p: pg, u } = P.cert; gl.useProgram(pg); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform1i(u.A, 2); gl.uniform3fv(u.E, E); gl.uniform3fv(u.K, k0); gl.uniform3fv(u.KC, [KC, KC * .985, KC * .95]); gl.uniform3fv(u.BK, [0, .74, t < .6 ? 0 : -1.1]); gl.bindVertexArray(G.cert.a);
      for (let i = 0; i < N; i++) { const t0 = RISE[0] + .012 + (i / N) * .045, e = clamp((t - t0) / .045); if (!e) continue; const es = 1 - Math.pow(1 - e, 3), rel = i - f, th = rel * .86, front = Math.exp(-rel * rel * 2.4), rad = RAD + front * .42;
        /* out of the collar, up the spiral */
        const hel = [Math.sin(th) * rad, Y0 + i * STEP + Math.sin(T * .7 + i) * .02, Math.cos(th) * rad], hq = Q.euler(Math.sin(T * .5 + i * 2) * .03 * (1 - front), th, Math.sin(T * .6 + i) * .035 * (1 - front)), from = [Math.sin(i * 2.4) * .05, .55, .02]; const arc = Math.sin(e * Math.PI) * .5; let p = [lerp(from[0], hel[0], es) + Math.sin(e * 5 + i * 1.7) * .22 * (1 - e) * es, lerp(from[1], hel[1], Math.pow(e, 1.5)) , lerp(from[2], hel[2], es) + arc * .25], q = Q.mix(Q.euler(-1.1, i * 1.3, i * .7), hq, es), s = lerp(.06, lerp(.82, 1.0, front), S(0, .75, e));
        const b = S(FAN[0] + .005 + feather(i).j * .012, FAN[0] + .062 + feather(i).j * .014, t); if (b) { const w = wing(i, S(.845 + feather(i).j * .008, FAN[1], t), T); p = V.mix(p, w.p, b); p[2] += Math.sin(b * Math.PI) * -1.2; q = Q.mix(q, w.q, b); s = lerp(s, w.s, b); }
        const A = aspect[i], sh = Math.min(s / A, s * .8), sw = sh * A, m = Q.mat(q, p, sw, sh), far = Math.abs(p[1] - c.t[1]);
        gl.uniformMatrix4fv(u.W, false, m); gl.uniform1f(u.I, i); gl.uniform1f(u.WG, S(.4, 1, b) * (feather(i).k ? 1 : .35)); gl.uniform1f(u.RT, feather(i).side); gl.uniform1f(u.T, T + i); gl.uniform1f(u.B, lerp(.18 + (1 - front) * .30, .015, b)); gl.uniform1f(u.G, inner * lerp(1.5, .55, day) * (1 - out) + (1 - e) * 1.5); gl.uniform1f(u.F, lerp(lerp(lerp(.55, .16, S(.50, .53, t)), 1, front) * clamp(1.25 - far * .22), 1, clamp(b * 4)) * (1 - out * .985)); gl.drawElements(gl.TRIANGLES, G.cert.n, gl.UNSIGNED_INT, 0);
        if (e > .9) quads.push({ i, z: p[2], c: [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]].map(([x, y]) => { const v = [0, 1, 2, 3].map(r => m[r] * x + m[4 + r] * y + m[12 + r]), o = [0, 1, 3].map(r => VP[r] * v[0] + VP[4 + r] * v[1] + VP[8 + r] * v[2] + VP[12 + r]); return [o[0] / o[2], o[1] / o[2], o[2]]; }) }); } }

    /* the coat */
    if (E[1] < 5.5) { const { p: pg, u } = P.coat; gl.useProgram(pg); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform1i(u.C, 0); gl.uniform1i(u.M, 1); gl.uniform1i(u.NM, 3); gl.uniform1f(u.SPOT, (1 - S(.36, .40, t)) * lerp(1, .35, near)); gl.uniform3fv(u.E, E); gl.uniform3fv(u.L, light); gl.uniform3fv(u.LC, [1.02 * I, 1.0 * I, .95 * I].map(v => v * lerp(1.75, .72, near))); gl.uniform3fv(u.K, [-1.5, 1.7, 2.3]); const kk = full * 3.6 + day * 3.0 * (1 - out) + near * .5; gl.uniform3fv(u.KC, [kk * .92, kk * .97, kk * 1.08]); gl.uniform1f(u.D, .30); gl.uniform1f(u.IN, inner * (1 - out)); gl.uniform1f(u.SW, sweep); gl.uniform1f(u.SG, glowS); gl.uniform1f(u.AMB, .012 * wake * (1 - out) + full * .05 + day * .07 * (1 - out)); gl.uniform1f(u.DIM, 1); gl.uniform1f(u.T, T); gl.bindVertexArray(G.coat.a); gl.drawElements(gl.TRIANGLES, G.coat.n, gl.UNSIGNED_INT, 0); }

    /* dust in the light */
    { const { p: pg, u } = P.dust; gl.useProgram(pg); gl.depthMask(false); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.L, t > .47 && t < .82 ? k0 : light); gl.uniform1f(u.T, T); gl.uniform1f(u.Y, c.t[1]); gl.uniform1f(u.PX, cv.height); gl.uniform1f(u.DIM, wake * (1 - out)); gl.bindVertexArray(G.dust.a); gl.drawArrays(gl.POINTS, 0, G.dust.n); gl.depthMask(true); }

    /* words */
    hint.style.opacity = wake > .9 && t < .012 ? 1 : 0; cap(caps.who, bell(.375, .40, .425, .445, t), 26); cap(caps.num, bell(CLIMB[0] + .008, CLIMB[0] + .019, CLIMB[1] - .006, CLIMB[1] + .01, t)); cap(caps.end, S(.925, .955, t), 34);
    const n = Math.round(f); if (n !== lastN) { if (t > CLIMB[0] + .015 && t < CLIMB[1] + .01 && lastN >= 0) sound.step(n / N); lastN = n; $('[data-n]').textContent = n + 1; $('[data-t]').textContent = CERTS[n].title; $('[data-s]').textContent = CERTS[n].sub; } sound.mood(wake * (1 - out * .6), inner, day);
    hot = t > CLIMB[0] + .02 && !out ? pick() : -1; cv.classList.toggle('hot', hot >= 0);
  }
  /* which certificate is under the pointer */
  function pick() { const x = ptr.x * 2 - 1, y = 1 - ptr.y * 2; let best = -1, bw = 1e9; for (const q of quads) { if (q.c.some(c => c[2] <= 0)) continue; let s = 0; for (let k = 0; k < 4; k++) { const a = q.c[k], b = q.c[(k + 1) % 4]; s += Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); } const w = q.c.reduce((a, c) => a + c[2], 0); if (Math.abs(s) === 4 && w < bw) { bw = w; best = q.i; } } return best; }
  cv.addEventListener('click', e => { const b = stage.getBoundingClientRect(); ptr.x = (e.clientX - b.left) / W; ptr.y = (e.clientY - b.top) / H; const i = t > CLIMB[0] + .02 && t < .957 ? pick() : -1; if (i >= 0) show(i); });
  requestAnimationFrame(frame);
}

/* ---- for the site tour: while the scene fills the screen, how far to scroll next. null: nothing to play, carry on ---- */
let reel = -1; const topOf = () => scrollY + scene.getBoundingClientRect().top, span = () => scene.offsetHeight - stage.offsetHeight;
window.SGCoat = { glide: d => { const top = topOf(), all = span(), y = scrollY - top; if (!room.classList.contains('ready') || y < -2 || y >= all - 1 || stage.getAttribute('data-sw') === '0') { reel = -1; return null; } if (reel < 0 || Math.abs(scrollAt(reel) / TALL * all - y) > 4) reel = secAt(clamp(y / all) * TALL); reel = Math.min(END, reel + d); return top + (reel >= END ? all : scrollAt(reel) / TALL * all); } };
/* a link that crosses the scene jumps over it instead of rushing through */
document.addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'), to = a && a.hash.length > 1 && document.getElementById(a.hash.slice(1)); if (!to || to === room || room.classList.contains('still')) return; const y = to.getBoundingClientRect().top + scrollY, mid = topOf() + span() / 2; if ((scrollY < mid) === (y < mid)) return; e.preventDefault(); scrollTo({ top: y - 70, behavior: 'instant' }); history.replaceState(null, '', a.hash); });

/* ---- sound, only if asked: a low hum, a step up the scale for every certificate, and a chord when the wings open ---- */
function music() {
  const b = $('[data-sound]'); let ac, hum, hi, lp, on = false, opened = false; const SC = [0, 2, 4, 7, 9];
  const note = (f, v, len) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(1e-4, t + len); o.connect(g).connect(lp); o.start(); o.stop(t + len + .1); };
  const flip = () => { on = !on; b.textContent = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', on); if (!ac) { ac = new AudioContext(); lp = ac.createDynamicsCompressor(); lp.connect(ac.destination); hum = ac.createGain(); hum.gain.value = 0; hi = ac.createBiquadFilter(); hi.type = 'lowpass'; hi.frequency.value = 160; for (const [f, d] of [[55, -4], [55, 5], [82.4, 3], [110, -6]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(hi); o.start(); } hi.connect(hum).connect(lp); } on ? ac.resume() : ac.suspend(); };
  b.addEventListener('click', flip);
  return { step: u => { if (!on) return; const k = Math.round(u * 14); note(220 * 2 ** ((SC[k % 5] + 12 * Math.floor(k / 5)) / 12), .10, 1.8); }, mood: (v, inner, day) => { if (!on) return; hum.gain.setTargetAtTime(v * (.10 + inner * .07 + day * .05), ac.currentTime, .3); hi.frequency.setTargetAtTime(150 + inner * 420 + day * 900, ac.currentTime, .4); if (day > .35 && !opened) { opened = true; [110, 220, 277.2, 329.6, 440, 554.4].forEach((f, i) => setTimeout(() => on && note(f, .09, 6), i * 90)); } if (day < .1) opened = false; } };
}

const plain = () => { room.classList.remove('ready'); room.classList.add('still'); room.append($('[data-list]')); for (const q of ['[data-sound]', '[data-book]']) $(q).hidden = true; };
if (!gl) plain(); else { scene.style.height = `calc(${TALL}vh + 100vh)`; const io = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; io.disconnect(); run().catch(err => { console.error(err); scene.style.height = ''; plain(); }); }, { rootMargin: '250% 0px' }); io.observe(scene); }
