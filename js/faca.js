// O canivete em 3D: cabo laranja e três ferramentas que abrem do mesmo eixo.
import * as T from '../vendor/three.js';

const LARANJA = '#ff6a13', PRETO = '#17190f', EIXO = 2.72;
const { PI, sin, cos, min, max, random } = Math;

/* ---------- formas ---------- */
const deSombra = m => { m.castShadow = m.receiveShadow = true; return m; };

function chapa(forma, espessura, chanfro = .03, vinco = .7) {
  let g = new T.ExtrudeGeometry(forma, { depth: espessura - chanfro * 2, bevelEnabled: chanfro > 0, bevelThickness: chanfro, bevelSize: chanfro, bevelOffset: -chanfro, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -espessura / 2 + chanfro);
  g = T.toCreasedNormals(g, vinco);
  // UV plano: a textura cobre a peça inteira, de 0 a 1
  g.computeBoundingBox();
  const { min: a, max: b } = g.boundingBox, p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - a.x) / (b.x - a.x), (p.getY(i) - a.y) / (b.y - a.y));
  return g;
}

// contorno do cabo: um estádio com leve cintura, que assenta na mão
function contornoCabo(folga = 0) {
  const L = 3.85 + folga, R = 1.1 + folga, pts = [];
  const cintura = y => 1 - .075 * cos((y / L) * PI * 1.35 + .35);
  for (let i = 0; i <= 40; i++) { const a = PI * i / 40; pts.push([R * cos(a), L - R + R * sin(a)]); }
  for (let i = 1; i < 26; i++) pts.push([-R, L - R - (2 * (L - R)) * i / 26]);
  for (let i = 0; i <= 40; i++) { const a = PI + PI * i / 40; pts.push([R * cos(a), -(L - R) + R * sin(a)]); }
  for (let i = 1; i < 26; i++) pts.push([R, -(L - R) + (2 * (L - R)) * i / 26]);
  const s = new T.Shape();
  pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x * cintura(y), y));
  return s;
}

// haste com olhal redondo no eixo, afinando até a largura final
function contornoHaste(comprimento, larguraIni, larguraFim) {
  const s = new T.Shape(), r = .66, a = Math.asin(larguraIni / 2 / r);
  s.absarc(0, 0, r, PI / 2 - a, -(PI * 1.5 - a), true);
  s.lineTo(-larguraIni / 2, .95);
  s.lineTo(-larguraFim / 2, comprimento);
  s.lineTo(larguraFim / 2, comprimento);
  s.lineTo(larguraIni / 2, .95);
  return s;
}

function contornoGarfo() {
  const s = new T.Shape(), r = .66, w = .36, a = Math.asin(w / r);
  s.absarc(0, 0, r, PI / 2 - a, -(PI * 1.5 - a), true);
  s.bezierCurveTo(-.34, 1.2, -.2, 2.0, -.21, 2.9);
  s.bezierCurveTo(-.22, 3.55, -.62, 3.5, -.64, 4.25);
  const d = .178, v = .189; let x = -.64;
  for (let i = 0; i < 4; i++) {
    s.lineTo(x + .015, 5.95);
    s.quadraticCurveTo(x + d / 2, 6.22, x + d - .015, 5.95);
    x += d;
    if (i < 3) { s.lineTo(x, 4.72); s.quadraticCurveTo(x + v / 2, 4.52, x + v, 4.72); x += v; }
  }
  s.lineTo(.64, 4.25);
  s.bezierCurveTo(.62, 3.5, .22, 3.55, .21, 2.9);
  s.bezierCurveTo(.2, 2.0, .34, 1.2, .36, .553);
  return s;
}

/* ---------- texturas desenhadas ---------- */
function tela(w, h, pinta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 8; return t;
}

function texturaCabo(cor) {
  return tela(512, 1792, (x, w, h) => {
    x.fillStyle = cor ? LARANJA : '#b4b4b4'; x.fillRect(0, 0, w, h);
    // trama fina do laminado
    x.globalAlpha = cor ? .07 : .3;
    for (let i = -h; i < w + h; i += 7) {
      x.strokeStyle = i % 2 ? '#fff' : '#000'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke();
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i - h, h); x.stroke();
    }
    x.globalAlpha = 1;
    // ranhuras de pegada
    for (let i = 0; i < 7; i++) {
      const y = h * .735 + i * 38;
      x.fillStyle = cor ? '#c94600' : '#3a3a3a'; x.beginPath(); x.roundRect(w * .22, y, w * .56, 15, 8); x.fill();
      if (cor) { x.fillStyle = '#ffa15f'; x.fillRect(w * .24, y + 13, w * .52, 3); }
    }
    // nome gravado
    x.save(); x.translate(w * .5, h * .46); x.rotate(-PI / 2);
    x.font = '800 122px Archivo, sans-serif'; try { x.fontStretch = 'expanded'; } catch {}
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (cor) { x.fillStyle = '#ffa15f'; x.fillText('canivete', 3, 5); }
    x.fillStyle = cor ? '#b93f00' : '#2a2a2a'; x.fillText('canivete', 0, 0);
    x.restore();
  });
}

const texturaEscovado = () => tela(256, 1024, (x, w, h) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { x.globalAlpha = random() * .22; x.fillStyle = random() > .5 ? '#fff' : '#000'; x.fillRect(random() * w, random() * h, 1, 60 + random() * 320); }
});

const texturaGrade = () => {
  const t = tela(64, 64, (x) => {
    x.fillStyle = '#15160f'; x.fillRect(0, 0, 64, 64);
    x.lineWidth = 13; x.lineCap = 'round';
    for (const [a, b] of [['#8d918a', 0], ['#e9ece4', -3]]) {
      x.strokeStyle = a;
      for (const d of [-64, 0, 64]) { x.beginPath(); x.moveTo(d + b, 0); x.lineTo(d + 64 + b, 64); x.stroke(); x.beginPath(); x.moveTo(d + 64 + b, 0); x.lineTo(d + b, 64); x.stroke(); }
      x.lineWidth = 6;
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(30, 7.2); return t;
};

/* ---------- estúdio: caixas de luz que o aço reflete ---------- */
function ambiente(r) {
  const s = new T.Scene(), p = new T.PMREMGenerator(r);
  const luz = (cor, forca, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(forca), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ color: new T.Color('#3c4430').multiplyScalar(.9), side: T.BackSide })));
  luz('#ffffff', 9, 12, 5, 2, 14, 9);
  luz('#fff6e8', 7, 3.2, 16, -13, 3, 9);
  luz('#dfe8ff', 3.2, 2.2, 15, 14, 1, 6);
  luz('#ff8a3c', 2.6, 9, 3, 5, -13, 6);
  luz('#ffffff', 2.2, 1.2, 9, 3, 1, 17);
  const t = p.fromScene(s, .035).texture; p.dispose(); return t;
}

/* ---------- montagem ---------- */
export function criaFaca(canvas) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 90); cam.position.z = 40;
  cena.environment = ambiente(r);

  const sol = new T.DirectionalLight('#fff4e4', 2.5); sol.position.set(-9, 13, 20); sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
  Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 5, far: 50 });
  cena.add(sol, sol.target);
  const chao = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ color: '#0d1106', opacity: .42 }));
  chao.position.z = -1.7; chao.receiveShadow = true; cena.add(chao);

  const escovado = texturaEscovado();
  const aco = new T.MeshStandardMaterial({ color: '#d9ddd4', metalness: 1, roughness: .27, bumpMap: escovado, bumpScale: .6, envMapIntensity: 1.05 });
  const acoLiso = new T.MeshStandardMaterial({ color: '#e6e9e1', metalness: 1, roughness: .16 });
  const preto = new T.MeshStandardMaterial({ color: PRETO, metalness: .25, roughness: .5 });
  const laranja = new T.MeshPhysicalMaterial({ map: null, color: LARANJA, metalness: 0, roughness: .48, clearcoat: .25, clearcoatRoughness: .4, envMapIntensity: .75 });

  const faca = new T.Group(); cena.add(faca);
  const cabo = new T.Group(); faca.add(cabo);

  // cabo
  const talaG = chapa(contornoCabo(), .4, .13, .9);
  const pintura = () => {
    const m = texturaCabo(true); m.colorSpace = T.SRGBColorSpace; laranja.map = m; laranja.color.set('#fff');
    laranja.bumpMap = texturaCabo(false); laranja.bumpScale = 2.2; laranja.needsUpdate = true;
  };
  pintura();
  const lisa = laranja.clone(); lisa.map = null; lisa.bumpMap = null; lisa.color.set(LARANJA);
  const frente = deSombra(new T.Mesh(talaG, laranja)); frente.position.z = .7;
  const fundo = deSombra(new T.Mesh(talaG, lisa)); fundo.position.z = -.7;
  cabo.add(frente, fundo);
  const forroG = chapa(contornoCabo(.045), .07, .015);
  for (const z of [.47, .17, -.17, -.47]) { const m = deSombra(new T.Mesh(forroG, acoLiso)); m.position.z = z; cabo.add(m); }
  const miolo = contornoCabo(-.12); const mioloM = new T.Mesh(chapa(miolo, .84, .01), preto); mioloM.scale.set(.93, .72, 1); mioloM.position.y = -.98; cabo.add(mioloM);

  // parafusos
  const parafuso = (raio, y, x = 0) => {
    const g = new T.Group(), p = [[raio, -.1], [raio, .05], [raio * .84, .1], [0, .1]].map(a => new T.Vector2(...a));
    const cab = new T.Mesh(T.toCreasedNormals(new T.LatheGeometry(p, 40), .5), acoLiso); cab.rotation.x = PI / 2; deSombra(cab);
    const furo = new T.Mesh(new T.CylinderGeometry(raio * .46, raio * .46, .03, 6), preto); furo.rotation.x = PI / 2; furo.position.z = .096;
    g.add(cab, furo); g.position.set(x, y, .93); cabo.add(g); return g;
  };
  const eixo = parafuso(.5, EIXO); parafuso(.19, -3.12);

  // ferramentas
  const ferramenta = (z, sentido, aberto) => { const g = new T.Group(); g.position.set(0, EIXO, z); g.userData = { sentido, aberto }; faca.add(g); return g; };
  const furo = g => { const m = new T.Mesh(new T.TorusGeometry(.42, .07, 10, 36), acoLiso); g.add(m); };

  // 1. microfone (Fala que eu resolvo)
  const mic = ferramenta(0, 1, 0);
  mic.add(deSombra(new T.Mesh(chapa(contornoHaste(3.3, .86, .7), .2), aco))); furo(mic);
  const corpoMic = new T.Group(); corpoMic.position.y = 3.05; corpoMic.scale.z = .72; mic.add(corpoMic);
  const torno = (pts, mat, seg = 48) => {
    const g = new T.LatheGeometry(pts.map(a => new T.Vector2(...a)), seg), n = pts.length, c = [0], u = g.attributes.uv;
    for (let i = 1; i < n; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 0; i < u.count; i++) u.setY(i, c[i % n]);
    return deSombra(new T.Mesh(T.toCreasedNormals(g, .55), mat));
  };
  corpoMic.add(torno([[0, 0], [.4, 0], [.46, .05], [.56, .9], [.6, 1.0], [.6, 1.02]], preto));
  corpoMic.add(torno([[.6, 1.0], [.665, 1.03], [.665, 1.2], [.6, 1.23]], new T.MeshStandardMaterial({ color: LARANJA, roughness: .4, metalness: .1 })));
  const curva = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * PI / 2; curva.push([.665 * cos(a), 2.24 + .66 * sin(a)]); }
  const grade = texturaGrade(); grade.colorSpace = T.SRGBColorSpace;
  corpoMic.add(torno([[.6, 1.22], [.665, 1.3], [.665, 2.24], ...curva], new T.MeshStandardMaterial({ map: grade, bumpMap: grade, bumpScale: 1.6, metalness: .85, roughness: .34 })));
  corpoMic.add(torno([[.66, 1.72], [.695, 1.74], [.695, 1.82], [.66, 1.84]], acoLiso));

  // 2. lupa (É golpe?)
  const lupa = ferramenta(.32, -1, .66);
  lupa.add(deSombra(new T.Mesh(chapa(contornoHaste(4.0, .82, .5), .18), aco))); furo(lupa);
  const aro = deSombra(new T.Mesh(new T.TorusGeometry(.93, .125, 20, 72), acoLiso)); aro.position.y = 4.95; aro.scale.z = 1.15; lupa.add(aro);
  const lente = []; for (let i = 0; i <= 16; i++) { const a = i / 16; lente.push([.9 * a, .13 * (1 - a * a)]); } for (let i = 16; i >= 0; i--) { const a = i / 16; lente.push([.9 * a, -.13 * (1 - a * a)]); }
  const vidro = new T.Mesh(new T.LatheGeometry(lente.map(a => new T.Vector2(...a)), 48), new T.MeshPhysicalMaterial({ color: '#cfe6df', transparent: true, opacity: .3, roughness: .03, metalness: 0, clearcoat: 1, envMapIntensity: 2.2, side: T.DoubleSide, depthWrite: false }));
  vidro.rotation.x = PI / 2; vidro.position.y = 4.95; lupa.add(vidro);

  // 3. garfo (Janta)
  const garfo = ferramenta(-.32, 1, -.66);
  garfo.add(deSombra(new T.Mesh(chapa(contornoGarfo(), .19, .045), aco))); furo(garfo);

  /* ---------- estado, que o Motion anima ---------- */
  const e = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, mic: 0, lupa: 0, garfo: 0, flutua: 1, px: 0, py: 0 };
  const PC = { mic, lupa, garfo };
  let W = 1, H = 1, teto = 2;
  const mede = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    W = w; H = h; r.setPixelRatio(min(devicePixelRatio || 1, teto)); r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  const upp = () => 2 * cam.position.z * Math.tan(cam.fov * PI / 360) / H; // unidades por pixel
  function desenha(t = 0) {
    const f = e.flutua, bal = sin(t * .0011) * f, u = upp();
    faca.position.set((e.x * W) * u, -(e.y * H) * u + bal * .09, 0);
    faca.scale.setScalar(e.s * min(H, W * 1.9) * u / 13.6);
    faca.rotation.set(e.rx + e.py * .22 + bal * .02, e.ry + e.px * .34 + sin(t * .0007) * .05 * f, e.rz);
    for (const k in PC) { const g = PC[k], { sentido: d, aberto: a } = g.userData; g.rotation.z = d * PI * (1 - e[k]) + a * e[k]; }
    eixo.rotation.z = (e.mic + e.lupa + e.garfo) * 1.4;
    // a sombra acompanha o tamanho da peça
    sol.target.position.copy(faca.position); sol.position.set(faca.position.x - 9, faca.position.y + 13, 20);
    const q = faca.scale.x * 9.5; Object.assign(sol.shadow.camera, { left: -q, right: q, top: q, bottom: -q }); sol.shadow.camera.updateProjectionMatrix();
    chao.position.z = -1.35 * faca.scale.x;
    r.render(cena, cam);
  }
  // toque: descobre em qual ferramenta a pessoa encostou
  const raio = new T.Raycaster();
  const toque = (px, py) => {
    raio.setFromCamera(new T.Vector2(px / W * 2 - 1, 1 - py / H * 2), cam);
    for (const { object } of raio.intersectObjects(faca.children, true)) for (let o = object; o; o = o.parent) for (const k in PC) if (o === PC[k]) return k;
    return null;
  };
  // onde fica, na tela, a ponta de cada ferramenta
  const v = new T.Vector3();
  const ponto = (k, y = 5) => { PC[k].updateWorldMatrix(true, false); v.set(0, y, 0).applyMatrix4(PC[k].matrixWorld).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const qualidade = v => { teto = v; mede(); };
  mede();
  return { e, desenha, mede, qualidade, toque, ponto, repinta: pintura, r, cena, cam };
}
