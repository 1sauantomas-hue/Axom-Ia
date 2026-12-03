// Penthouse AXOM IA (Miami al atardecer) — escena 3D estilo videojuego, seria y lujosa.
// Los cristales de los agentes y las pantallas de Tomi y Nico muestran el estado REAL (setEstado).
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export function construirPenthouse(cont, fondo) {

/* ============ FONDO: MIAMI BEACH AL ATARDECER (pintado) ============ */
function pintarFondo() {
  const c = fondo;
  const dpr = Math.min(window.devicePixelRatio, 2);
  const w = c.width = cont.clientWidth * dpr, h = c.height = cont.clientHeight * dpr;
  const g = c.getContext("2d");
  const hz = h * (w < h ? 0.36 : 0.30);                     // horizonte
  // cielo
  let gr = g.createLinearGradient(0, 0, 0, hz);
  gr.addColorStop(0, "#2a1748"); gr.addColorStop(0.35, "#6b2f73"); gr.addColorStop(0.62, "#c2487a");
  gr.addColorStop(0.82, "#f2784b"); gr.addColorStop(1, "#ffc46b");
  g.fillStyle = gr; g.fillRect(0, 0, w, hz);
  // nubes suaves
  g.globalAlpha = 0.25;
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? "#ff9e7a" : "#f6b7c8";
    g.beginPath(); g.ellipse(w * (0.05 + i * 0.12), hz * (0.25 + (i % 3) * 0.12), w * 0.09, h * 0.012, 0, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  // sol
  const sx = w * (w < h ? 0.16 : 0.12), sr = Math.min(w, h) * 0.075;
  const halo = g.createRadialGradient(sx, hz, sr * 0.3, sx, hz, sr * 5);
  halo.addColorStop(0, "rgba(255,226,150,0.95)"); halo.addColorStop(0.25, "rgba(255,170,90,0.45)"); halo.addColorStop(1, "rgba(255,120,80,0)");
  g.fillStyle = halo; g.fillRect(0, 0, w, hz);
  g.save(); g.beginPath(); g.rect(0, 0, w, hz); g.clip();
  g.fillStyle = "#ffe6a3"; g.beginPath(); g.arc(sx, hz + sr * 0.25, sr, 0, Math.PI * 2); g.fill();
  g.restore();
  // edificios de Miami Beach con luces
  const edif = (x0, x1, semilla) => {
    let x = x0, s = semilla;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    while (x < x1) {
      const bw = w * (0.012 + r() * 0.022), bh = h * (0.025 + r() * 0.09);
      g.fillStyle = r() > 0.5 ? "#3a2047" : "#2e1a3c"; g.fillRect(x, hz - bh, bw, bh);
      for (let yy = hz - bh + 4 * dpr; yy < hz - 3 * dpr; yy += 5 * dpr)
        for (let xx = x + 2 * dpr; xx < x + bw - 2 * dpr; xx += 4 * dpr)
          if (r() > 0.55) { g.fillStyle = r() > 0.3 ? "#ffd27a" : "#fff1c4"; g.fillRect(xx, yy, 1.6 * dpr, 2 * dpr); }
      x += bw + w * 0.002;
    }
  };
  edif(w * 0.60, w * 1.0, 7); edif(w * 0.24, w * 0.40, 3);
  // mar turquesa
  gr = g.createLinearGradient(0, hz, 0, h * 0.8);
  gr.addColorStop(0, "#2a9aa5"); gr.addColorStop(0.4, "#1fb5b0"); gr.addColorStop(1, "#5fd6c8");
  g.fillStyle = gr; g.fillRect(0, hz, w, h * 0.8 - hz);
  // reflejo dorado del sol
  for (let i = 0; i < 70; i++) {
    const t = i / 70, y = hz + 3 * dpr + t * (h * 0.38);
    const ancho = sr * (0.4 + t * 2.2) * (0.5 + Math.random() * 0.7);
    g.fillStyle = `rgba(255,${200 + Math.random() * 40 | 0},120,${0.75 - t * 0.55})`;
    g.fillRect(sx - ancho / 2 + (Math.random() - 0.5) * sr * t * 2, y, ancho, 1.6 * dpr);
  }
  // olas
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 1.2 * dpr;
  for (let i = 0; i < 26; i++) {
    const y = hz + (i / 26) ** 1.5 * (h * 0.4); g.beginPath();
    for (let x = 0; x < w; x += 18 * dpr) g.lineTo(x, y + Math.sin(x / (40 * dpr) + i) * 1.5 * dpr);
    g.globalAlpha = 0.25; g.stroke(); g.globalAlpha = 1;
  }
  // arena blanca + orilla
  const ya = h * 0.80;
  g.fillStyle = "rgba(255,255,255,0.7)";
  g.beginPath(); g.moveTo(0, ya); for (let x = 0; x <= w; x += 20 * dpr) g.lineTo(x, ya - 4 * dpr + Math.sin(x / (55 * dpr)) * 3 * dpr); g.lineTo(w, ya + 6 * dpr); g.lineTo(0, ya + 6 * dpr); g.fill();
  gr = g.createLinearGradient(0, ya, 0, h); gr.addColorStop(0, "#f6e7c9"); gr.addColorStop(1, "#e9cfa2");
  g.fillStyle = gr; g.fillRect(0, ya + 2 * dpr, w, h - ya);
  // palmeras en silueta
  const palmera = (x, base, alto, inclin) => {
    g.strokeStyle = "#24132b"; g.lineCap = "round";
    g.lineWidth = alto * 0.035;
    const tx = x + inclin * alto * 0.35, ty = base - alto;
    g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + inclin * alto * 0.05, base - alto * 0.55, tx, ty); g.stroke();
    g.lineWidth = alto * 0.022;
    for (let k = 0; k < 8; k++) {
      const a = -Math.PI / 2 + (k - 3.5) * 0.42, L = alto * (0.32 + (k % 2) * 0.06);
      g.beginPath(); g.moveTo(tx, ty);
      g.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.6 - alto * 0.04, tx + Math.cos(a) * L, ty + Math.sin(a) * L + L * 0.45);
      g.stroke();
    }
  };
  palmera(w * 0.04, h * 0.98, h * 0.30, 0.4); palmera(w * 0.11, h * 1.0, h * 0.22, -0.3);
  palmera(w * 0.90, h * 0.99, h * 0.32, -0.35); palmera(w * 0.96, h * 1.0, h * 0.24, 0.25);
  palmera(w * 0.62, h * 0.86, h * 0.10, 0.2); palmera(w * 0.035, h * 0.84, h * 0.09, -0.2);
}
pintarFondo();

/* ============ UTILIDADES 3D ============ */
const tex = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const marmol = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#f3efe8"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(${150 + (i % 3) * 20},${145 + (i % 3) * 18},${140},${0.10 + (i % 4) * 0.05})`;
    g.lineWidth = 1 + (i % 3); g.beginPath();
    let x = Math.random() * w, y = 0; g.moveTo(x, y);
    while (y < h) { x += (Math.random() - 0.5) * 90; y += 40 + Math.random() * 60; g.lineTo(x, y); }
    g.stroke();
  }
  g.strokeStyle = "rgba(170,150,110,0.35)"; g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * w / 4, 0); g.lineTo(k * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, k * h / 4); g.lineTo(w, k * h / 4); g.stroke(); }
});
marmol.wrapS = marmol.wrapT = THREE.RepeatWrapping;

const madera = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#dcbc93"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) {
    const y = i * h / 18, corte = (i * 397) % 800 + 100;
    for (const [a, b] of [[0, corte], [corte, w]]) {
      const t = 205 + (i * 31 + a) % 26; g.fillStyle = `rgb(${t + 14},${t - 22},${t - 74})`; g.fillRect(a, y, b - a, h / 18);
    }
    g.fillStyle = "rgba(100,70,40,.3)"; g.fillRect(0, y, w, 2); g.fillRect(corte, y, 2, h / 18);
  }
});
madera.wrapS = madera.wrapT = THREE.RepeatWrapping;

const piedra = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#3b3936"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const t = 54 + ((i * 7 + j * 5) % 9); g.fillStyle = `rgb(${t + 4},${t + 2},${t})`; g.fillRect(i * w / 4 + 3, j * h / 4 + 3, w / 4 - 6, h / 4 - 6); }
  g.strokeStyle = "rgba(212,175,55,0.22)"; g.lineWidth = 2;
  for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * w / 4, 0); g.lineTo(k * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, k * h / 4); g.lineTo(w, k * h / 4); g.stroke(); }
});
piedra.wrapS = piedra.wrapT = THREE.RepeatWrapping;
const maderaOsc = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = "#3a2618"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) { const y = i * h / 18, c = (i * 397) % 800 + 100;
    for (const [a, b] of [[0, c], [c, w]]) { const t = 52 + (i * 13 + a) % 14; g.fillStyle = `rgb(${t + 22},${t + 6},${t - 8})`; g.fillRect(a, y, b - a, h / 18); }
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y, w, 2); g.fillRect(c, y, 2, h / 18); }
});
maderaOsc.wrapS = maderaOsc.wrapT = THREE.RepeatWrapping;
const deck = tex(512, 512, (g, w, h) => {
  g.fillStyle = "#a9774d"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#a06f46" : "#b07f55"; g.fillRect(0, i * h / 16, w, h / 16 - 3); }
});
deck.wrapS = deck.wrapT = THREE.RepeatWrapping;

function cartel(t1, t2) {
  return tex(640, 180, (g, w, h) => {
    g.fillStyle = "#121014"; g.beginPath(); g.roundRect(0, 0, w, h, 20); g.fill();
    g.strokeStyle = "#d4af37"; g.lineWidth = 5; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, 16); g.stroke();
    g.textAlign = "center"; g.fillStyle = "#f8ecd0"; g.font = `bold ${t1.length > 14 ? 46 : 58}px Inter, Arial`; g.fillText(t1, w / 2, 82);
    g.fillStyle = "#d4af37"; g.font = `600 ${t2.length > 20 ? 27 : 32}px Inter, Arial`; g.fillText(t2, w / 2, 140);
  });
}

function pantalla(tipo) {
  return tex(512, 320, (g, w, h) => {
    g.fillStyle = "#0b0e14"; g.fillRect(0, 0, w, h); g.textAlign = "left";
    if (tipo === "control") {
      g.fillStyle = "#9aa3b2"; g.font = "bold 26px monospace"; g.fillText("CONTROL DEL SISTEMA", 24, 44);
      g.fillStyle = "#22c55e"; g.font = "bold 36px monospace"; g.fillText("TODO EN VERDE", 24, 92);
      [["BOT WHATSAPP", "OK"], ["CRM / PANEL", "OK"], ["BASE DE DATOS", "OK"], ["IA", "OK"]].forEach(([t, v], i) => {
        const y = 142 + i * 42; g.fillStyle = "#22c55e"; g.beginPath(); g.arc(36, y - 9, 9, 0, 7); g.fill();
        g.fillStyle = "#e5e7eb"; g.font = "24px monospace"; g.fillText(t, 58, y); g.fillStyle = "#22c55e"; g.textAlign = "right"; g.fillText(v, w - 24, y); g.textAlign = "left";
      });
    } else if (tipo === "instagram") {
      g.fillStyle = "#fff"; g.font = "bold 26px Arial"; g.fillText("@axom.ia", 24, 42);
      g.fillStyle = "#9aa3b2"; g.font = "18px Arial"; g.fillText("Instagram", 24, 68);
      const t = ["#f2784b", "#c2487a", "#1fb5b0", "#d4af37", "#6b2f73", "#ffc46b", "#2a9aa5", "#f6b7c8", "#121014"];
      for (let i = 0; i < 9; i++) { const x = 24 + (i % 3) * 156, y = 86 + (i / 3 | 0) * 76; g.fillStyle = t[i]; g.fillRect(x, y, 148, 70); g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 16px Arial"; g.fillText(i % 2 ? "▶ Reel" : "AXOM", x + 10, y + 42); }
    } else {
      const titulo = { jefe: "PANEL GENERAL", valen: "RESUMEN DEL DÍA", bruno: "AGENDA Y TURNOS", franco: "FINANZAS" }[tipo];
      g.fillStyle = "#d4af37"; g.font = "bold 26px Arial"; g.fillText(titulo, 24, 44);
      if (tipo === "bruno") for (let i = 0; i < 5; i++) { g.fillStyle = "#1e3a8a"; g.fillRect(24, 70 + i * 48, 464, 38); g.fillStyle = "#e5e7eb"; g.font = "20px Arial"; g.fillText(`${10 + i}:00 · Turno confirmado`, 40, 96 + i * 48); }
      else [60, 90, 75, 120, 100, 150, 140].forEach((a, i) => { g.fillStyle = i === 6 ? "#d4af37" : "#3358c4"; g.fillRect(40 + i * 64, 290 - a, 40, a); });
    }
  });
}

// Pantalla de Tomi y Nico: muestra el estado REAL del sistema
function pantallaControl(estado) {
  return tex(512, 320, (g, w, h) => {
    g.fillStyle = "#0b0e14"; g.fillRect(0, 0, w, h); g.textAlign = "left";
    const lineas = estado?.lineas || [["BOT WHATSAPP", null], ["CRM / PANEL", null], ["BASE DE DATOS", null], ["IA", null]];
    g.fillStyle = "#9aa3b2"; g.font = "bold 26px monospace"; g.fillText("CONTROL DEL SISTEMA", 24, 44);
    g.fillStyle = !estado ? "#9aa3b2" : estado.todoOk ? "#22c55e" : "#f59e0b"; g.font = "bold 34px monospace";
    g.fillText(!estado ? "REVISANDO…" : estado.todoOk ? "TODO EN VERDE" : `${estado.pendientes} PENDIENTE${estado.pendientes > 1 ? "S" : ""}`, 24, 92);
    lineas.forEach(([t, ok], i) => {
      const y = 142 + i * 42, col = ok === null ? "#6b7280" : ok ? "#22c55e" : "#ef4444";
      g.fillStyle = col; g.beginPath(); g.arc(36, y - 9, 9, 0, 7); g.fill();
      g.fillStyle = "#e5e7eb"; g.font = "24px monospace"; g.fillText(t, 58, y);
      g.fillStyle = col; g.textAlign = "right"; g.fillText(ok === null ? "…" : ok ? "OK" : "FALTA", w - 24, y); g.textAlign = "left";
    });
  });
}
const PANTALLAS_CONTROL = [];

/* ============ ESCENA ============ */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(cont.clientWidth, cont.clientHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
cont.appendChild(renderer.domElement);

const escena = new THREE.Scene();
const V = 25;
let asp = cont.clientWidth / cont.clientHeight;
const cam = new THREE.OrthographicCamera(-V * asp, V * asp, V, -V, 0.1, 400);
cam.position.set(48, 44, 48);
const OBJ = new THREE.Vector3(1, 0.5, 0);
cam.lookAt(OBJ); cam.zoom = Math.min(1.32, asp * 1.3); cam.updateProjectionMatrix();
const ctl = new OrbitControls(cam, renderer.domElement);
ctl.target.copy(OBJ); ctl.enableDamping = true; ctl.minPolarAngle = 0.35; ctl.maxPolarAngle = 1.2; ctl.minZoom = 0.5; ctl.maxZoom = 4;

// Luz de atardecer (desde el mar, atrás a la izquierda) + relleno cálido
escena.add(new THREE.HemisphereLight("#ffe0bf", "#3a2a2a", 1.05));
const sol = new THREE.DirectionalLight("#ffb070", 1.9);
sol.position.set(-40, 26, -24); sol.castShadow = true;
sol.shadow.mapSize.set(4096, 4096);
Object.assign(sol.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 140 });
sol.shadow.bias = -0.0004;
escena.add(sol);
const relleno = new THREE.DirectionalLight("#ffd9b0", 0.55); relleno.position.set(30, 30, 30); escena.add(relleno);

const cache = {};
const M = (c, e = {}) => { const k = c + JSON.stringify(e); return cache[k] || (cache[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...e })); };
function caja(w, h, d, m, x, y, z, padre = escena) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === "string" ? M(m) : m);
  o.position.set(x, y + h / 2, z); o.castShadow = true; o.receiveShadow = true; padre.add(o); return o;
}
function cil(rt, rb, h, m, x, y, z, s = 20, padre = escena) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), typeof m === "string" ? M(m) : m);
  o.position.set(x, y + h / 2, z); o.castShadow = true; o.receiveShadow = true; padre.add(o); return o;
}
function esf(r, m, x, y, z, padre = escena) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), typeof m === "string" ? M(m) : m);
  o.position.set(x, y, z); o.castShadow = true; padre.add(o); return o;
}
function piso(x0, x1, z0, z1, mapa, rep, y = 0.01, color = "#ffffff") {
  const t = mapa.clone(); t.needsUpdate = true; t.repeat.set((x1 - x0) / rep, (z1 - z0) / rep);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: t, color, roughness: mapa === marmol ? 0.25 : 0.6 }));
  o.rotation.x = -Math.PI / 2; o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.receiveShadow = true; escena.add(o); return o;
}

const ORO = M("#d4af37", { metalness: 0.85, roughness: 0.25 });
const BEIGE = "#ecdcc0";
const VIDRIO = new THREE.MeshStandardMaterial({ color: "#d7ecf5", transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.2, depthWrite: false });
const ALTO = 4.6;      // techos altos (ventanales)
const TABIQUE = 1.35;  // paredes cortadas estilo videojuego

/* ---- torre y losa ---- */
const vent = tex(256, 512, (g, w, h) => { g.fillStyle = "#1c1426"; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 14) { g.fillStyle = Math.random() > 0.55 ? "#ffcf7a" : "#2a2036"; g.fillRect(x, y, 8, 9); } });
vent.wrapS = vent.wrapT = THREE.RepeatWrapping; vent.repeat.set(6, 6);
const torre = new THREE.Mesh(new THREE.BoxGeometry(38.4, 60, 26.4), new THREE.MeshStandardMaterial({ map: vent, emissive: "#ffffff", emissiveMap: vent, emissiveIntensity: 0.35, roughness: 0.4 }));
torre.position.set(1, -30.8, 0); escena.add(torre);
caja(38.6, 0.8, 26.6, "#efe6d8", 1, -0.8, 0);

/* ---- PLANO (x: -18..20, z: -13..13) ----
   Terraza x -18..-9 · Interior x -9..20
   Pasillo L: H z -6..-3 (x -9..20)  +  V x 11..14 (z -3..13)
   Oficinas atrás (puerta a H): Jefe -9..2 · Valen 2..9 · Bruno 9..14.5 · Franco 14.5..20  (z -13..-6)
   Oficinas derecha (puerta a V): Agus/Mili/Tomi/Nico x 14..20, z -3..13
   Living x -9..6 z -3..6 + zona billar/bar x -9..0 z 6..13
   Cocina x 0..11 z 6..13 (puerta al living z=6 y al pasillo x=11)
   Cine x 6..11 z 1..6 · Baños x 6..11 z -3..1 (puertas al pasillo x=11) */
piso(-9, 20, -13, 13, piedra, 4);                     // piedra gris oscura con grilla (estilo juego)
piso(-18, -9, -13, 13, deck, 2.2);                    // deck de la terraza
// pasillo L destacado (mármol más claro con filete dorado)
piso(-9, 20, -6, -3, marmol, 3, 0.02, "#fffaf0");
piso(11, 14, -3, 13, marmol, 3, 0.02, "#fffaf0");
for (const [w, d, x, z] of [[29, 0.06, 5.5, -6], [26, 0.06, 7, -3], [0.06, 16, 11, 5], [0.06, 19, 14, 3.5]]) caja(w, 0.025, d, ORO, x, 0.02, z);

/* ---- ventanales de piso a techo en todo el contorno ---- */
function ventanal(x0, z0, x1, z1, H = ALTO) {
  const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
  const p = new THREE.Mesh(new THREE.BoxGeometry(L, H, 0.08), VIDRIO);
  p.position.set((x0 + x1) / 2, H / 2, (z0 + z1) / 2); p.rotation.y = -ang; escena.add(p);
  const n = Math.round(L / 2.4);
  for (let i = 0; i <= n; i++) { const t = i / n; caja(0.12, H, 0.12, "#1a1816", x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t); }
  const viga = caja(L, 0.16, 0.22, ORO, (x0 + x1) / 2, H, (z0 + z1) / 2); viga.rotation.y = -ang;
}
ventanal(-9, -13, 20, -13); ventanal(20, -13, 20, 13, 1.25); ventanal(-9, 13, 20, 13, 1.25); // paredes del frente cortadas, como en el juego
// baranda de vidrio de la terraza (el borde de la pileta queda libre: borde infinito)
function baranda(x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
  const p = new THREE.Mesh(new THREE.BoxGeometry(L, 1.1, 0.06), VIDRIO); p.position.set((x0 + x1) / 2, 0.55, (z0 + z1) / 2); p.rotation.y = -ang; escena.add(p);
  const r = caja(L, 0.06, 0.1, ORO, (x0 + x1) / 2, 1.1, (z0 + z1) / 2); r.rotation.y = -ang;
}
baranda(-18, -13, -9, -13); baranda(-18, 13, -9, 13); baranda(-18, -13, -18, -6.4); baranda(-18, 7.4, -18, 13);

/* ---- paredes interiores (beige, en corte) ---- */
function pared(x0, z0, x1, z1, h = TABIQUE, m = BEIGE) {
  const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) return;
  const o = caja(L, h, 0.18, m, (x0 + x1) / 2, 0, (z0 + z1) / 2); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  const z = caja(L, 0.1, 0.24, "#1a1816", (x0 + x1) / 2, h, (z0 + z1) / 2); z.rotation.y = o.rotation.y;
}
function tabiqueVidrio(x0, z0, x1, z1) {
  const L = Math.hypot(x1 - x0, z1 - z0), ang = -Math.atan2(z1 - z0, x1 - x0);
  const v = new THREE.Mesh(new THREE.BoxGeometry(L, TABIQUE, 0.06), new THREE.MeshStandardMaterial({ color: "#e6f1f6", transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }));
  v.position.set((x0 + x1) / 2, TABIQUE / 2, (z0 + z1) / 2); v.rotation.y = ang; escena.add(v);
  const t = caja(L, 0.08, 0.1, ORO, (x0 + x1) / 2, TABIQUE, (z0 + z1) / 2); t.rotation.y = ang;
  const b = caja(L, 0.12, 0.1, ORO, (x0 + x1) / 2, 0, (z0 + z1) / 2); b.rotation.y = ang;
}
function frenteVidrio(x0, z0, x1, z1, puertaEn) {
  // frente de vidrio con puerta de vidrio (marco dorado, hoja entreabierta)
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, ang = -Math.atan2(z1 - z0, x1 - x0);
  const p0 = puertaEn, p1 = puertaEn + 1.4;
  for (const [a, b] of [[0, p0], [p1, L]]) if (b - a > 0.05) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(b - a, TABIQUE, 0.06), VIDRIO);
    v.position.set(x0 + ux * (a + b) / 2, TABIQUE / 2, z0 + uz * (a + b) / 2); v.rotation.y = ang; escena.add(v);
  }
  const tope = caja(L, 0.1, 0.12, "#2b2622", (x0 + x1) / 2, TABIQUE, (z0 + z1) / 2); tope.rotation.y = ang;
  for (const t of [p0, p1]) caja(0.1, TABIQUE, 0.1, ORO, x0 + ux * t, 0, z0 + uz * t);
  // hoja de la puerta entreabierta
  const hoja = new THREE.Mesh(new THREE.BoxGeometry(1.35, TABIQUE - 0.15, 0.05), new THREE.MeshStandardMaterial({ color: "#cfe6f2", transparent: true, opacity: 0.3, depthWrite: false }));
  const piv = new THREE.Group(); piv.position.set(x0 + ux * p0, 0, z0 + uz * p0); piv.rotation.y = ang - 0.55; escena.add(piv);
  hoja.position.set(0.68, (TABIQUE - 0.15) / 2, 0); piv.add(hoja);
  caja(0.05, 0.4, 0.08, ORO, 1.25, 1.0, 0.05, piv);
}

/* ---- personas de traje de lujo ---- */
const ANIMADOS = [];
const POS_AGENTES = {};
function cap(r, l, m, x, y, z, padre) { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 14), typeof m === "string" ? M(m) : m); o.position.set(x, y, z); o.castShadow = true; padre.add(o); return o; }
function persona(p, x, z, giro, id) {
  const idAgente = id;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = giro; escena.add(g);
  for (const s of [-0.12, 0.12]) { cap(0.095, 0.62, p.traje, s, 0.45, 0, g); caja(0.19, 0.08, 0.32, M("#0a0a0c", { roughness: 0.25 }), s, 0, 0.05, g); }
  const torso = cap(0.21, 0.34, p.traje, 0, 1.2, 0, g); torso.scale.set(1.3, 1, 0.78);
  caja(0.16, 0.42, 0.02, "#f5f3ee", 0, 1.08, 0.165, g);
  if (!p.mujer) caja(0.06, 0.36, 0.025, p.corbata || "#111", 0, 1.1, 0.175, g); else caja(0.18, 0.05, 0.02, "#d4af37", 0, 1.46, 0.17, g);
  for (const s of [-0.37, 0.37]) { cap(0.07, 0.42, p.traje, s, 1.13, 0, g); esf(0.075, p.piel, s, 0.83, 0.02, g); }
  cil(0.075, 0.085, 0.1, p.piel, 0, 1.55, 0, 12, g);
  const cabeza = esf(0.23, p.piel, 0, 1.84, 0, g); cabeza.scale.set(1, 1.06, 1);
  for (const s of [-0.075, 0.075]) esf(0.025, "#1a1410", s, 1.86, 0.205, g);
  const pelo = esf(0.24, p.pelo, 0, 1.9, -0.035, g); pelo.scale.set(1.03, 0.82, 1.03);
  if (p.mujer) cap(0.17, 0.3, p.pelo, 0, 1.6, -0.13, g).scale.set(1.25, 1, 0.6);
  if (p.agente) {
    // indicador propio de AXOM: cristal verde dentro de un aro dorado (verde = funcionando bien)
    const m = new THREE.Group(); m.position.set(0, 2.6, 0); g.add(m);
    const gema = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), new THREE.MeshStandardMaterial({ color: "#3ee07a", emissive: "#22c55e", emissiveIntensity: 1.6, roughness: 0.2, flatShading: true }));
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 48), ORO); aro.rotation.x = Math.PI / 2;
    m.add(gema); m.add(aro);
    ANIMADOS.push({ id: idAgente, m, gema, aro, fase: Math.random() * 6 });
  }
  if (id) POS_AGENTES[id] = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld).set(x, 1, z);
}

const EQUIPO = {
  jefe:   { cartel: ["JEFE - AXOM IA", "DUEÑO"], piel: "#e0b48f", pelo: "#2b1d14", traje: "#111318", corbata: "#d4af37" },
  valen:  { agente: true, cartel: ["GERENTA VALEN", "AGENTE IA · SUPERVISORA"], piel: "#f0c8a6", pelo: "#6b3e1f", traje: "#1d1b22", mujer: true },
  bruno:  { agente: true, cartel: ["BRUNO", "AGENTE IA · SECRETARÍA"], piel: "#c99872", pelo: "#14100c", traje: "#1b2230", corbata: "#7a1f2b" },
  franco: { agente: true, cartel: ["FRANCO", "AGENTE IA · FINANZAS"], piel: "#e8bf9b", pelo: "#3d2a1a", traje: "#16181d", corbata: "#1e3a8a" },
  agus:   { agente: true, cartel: ["AGUS", "AGENTE IA · MARKETING 1"], piel: "#f2cfb0", pelo: "#c9a060", traje: "#22202e", mujer: true },
  mili:   { agente: true, cartel: ["MILI", "AGENTE IA · MARKETING 2"], piel: "#d9a882", pelo: "#1c120c", traje: "#1b2030", mujer: true },
  tomi:   { agente: true, cartel: ["TOMI", "AGENTE IA · TÉCNICO"], piel: "#e6b994", pelo: "#5a3a22", traje: "#1a2029", corbata: "#2f5a43" },
  nico:   { agente: true, cartel: ["NICO", "AGENTE IA · TÉCNICO"], piel: "#cf9d78", pelo: "#24180f", traje: "#20242c", corbata: "#5a2f73" },
};

/* ---- oficinas: [id, x0, x1, z0, z1, lado de la puerta] ---- */
const OFICINAS = [
  ["jefe", -9, 2, -13, -6, "frente"], ["valen", 2, 9, -13, -6, "frente"], ["bruno", 9, 14.5, -13, -6, "frente"], ["franco", 14.5, 20, -13, -6, "frente"],
  ["agus", 14, 20, -3, 1, "izq"], ["mili", 14, 20, 1, 5, "izq"], ["tomi", 14, 20, 5, 9, "izq"], ["nico", 14, 20, 9, 13, "izq"],
];

for (const [id, x0, x1, z0, z1, lado] of OFICINAS) {
  const p = EQUIPO[id], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, an = x1 - x0, fo = z1 - z0;
  piso(x0, x1, z0, z1, maderaOsc, 3, 0.03);
  const grande = id === "jefe" || id === "valen";
  // alfombra
  caja(an * 0.62 + 0.1, 0.02, fo * 0.55 + 0.1, ORO, cx, 0.03, cz); caja(an * 0.62, 0.025, fo * 0.55, grande ? "#151417" : "#24211f", cx, 0.035, cz);
  // tabiques laterales beige + frente de vidrio con puerta al pasillo
  if (lado === "frente") {
    if (x0 > -9) tabiqueVidrio(x0, z0, x0, z1); else pared(x0, z0, x0, z1, ALTO); // la del jefe linda con la terraza
    frenteVidrio(x0, z1, x1, z1, an / 2 - 0.7);
  } else {
    tabiqueVidrio(x0, z0, x1, z0);
    frenteVidrio(x0, z0, x0, z1, fo / 2 - 0.7);
  }
  // escritorio de nogal con patas doradas
  const frente = lado === "frente";
  const ew = id === "jefe" ? 3.4 : id === "valen" ? 2.6 : 1.9;
  const dx = frente ? cx : x0 + an * 0.55, dz = frente ? z0 + fo * 0.42 : cz;
  if (frente) { caja(ew, 0.7, 1.0, "#2a1a12", dx, 0.1, dz); caja(ew + 0.1, 0.06, 1.15, M("#0e0e10", { roughness: 0.12, metalness: 0.3 }), dx, 0.8, dz); }
  else { caja(1.0, 0.7, ew, "#2a1a12", dx, 0.1, dz); caja(1.15, 0.06, ew + 0.1, M("#0e0e10", { roughness: 0.12, metalness: 0.3 }), dx, 0.8, dz); }
  // lámpara de escritorio dorada
  { const lx = frente ? dx - ew / 2 + 0.3 : dx - 0.3, lz = frente ? dz - 0.25 : dz - ew / 2 + 0.3; cil(0.1, 0.12, 0.04, ORO, lx, 0.86, lz, 16); cil(0.015, 0.015, 0.45, ORO, lx, 0.9, lz, 6); cil(0.06, 0.16, 0.16, "#111", lx, 1.33, lz, 16); esf(0.05, M("#ffe0a0", { emissive: "#ffc56e", emissiveIntensity: 2.5 }), lx, 1.34, lz); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) caja(0.07, 0.8, 0.07, ORO, dx + (frente ? s * (ew / 2 - 0.12) : t * 0.45), 0, dz + (frente ? t * 0.45 : s * (ew / 2 - 0.12)));
  // monitor
  const tipo = id === "tomi" || id === "nico" ? "control" : id === "agus" || id === "mili" ? "instagram" : id;
  const tp = tipo === "control" ? pantallaControl(null) : pantalla(tipo);
  const mon = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72), new THREE.MeshStandardMaterial({ map: tp, emissive: "#fff", emissiveMap: tp, emissiveIntensity: 0.6 }));
  if (frente) { caja(1.25, 0.8, 0.06, "#0d0d0f", dx, 0.95, dz - 0.3); mon.position.set(dx, 1.35, dz - 0.26); }
  else { caja(0.06, 0.8, 1.25, "#0d0d0f", dx + 0.3, 0.95, dz); mon.position.set(dx + 0.34, 1.35, dz); mon.rotation.y = Math.PI / 2; }
  escena.add(mon);
  if (tipo === "control") PANTALLAS_CONTROL.push(mon);
  // sillón ejecutivo de cuero
  const sx = frente ? dx : dx + 1.0, sz = frente ? dz + 1.0 : dz;
  caja(0.75, 0.16, 0.75, M("#141416", { roughness: 0.35 }), sx, 0.45, sz); caja(0.75, 0.05, 0.75, ORO, sx, 0.43, sz); cil(0.05, 0.05, 0.45, "#666", sx, 0, sz, 8);
  if (frente) caja(0.7, 0.85, 0.12, "#1a1a1d", sx, 0.55, sz + 0.34); else caja(0.12, 0.85, 0.7, "#1a1a1d", sx + 0.34, 0.55, sz);
  // planta y detalle
  cil(0.26, 0.2, 0.5, "#efe7da", x0 + 0.6, 0, z0 + 0.6, 16); esf(0.5, "#3f6b3a", x0 + 0.6, 1.05, z0 + 0.6);
  if (grande) { // living privado en las suites
    const lx = frente ? x0 + 1.6 : cx, lz = frente ? z1 - 1.6 : cz;
    caja(2.4, 0.42, 0.9, "#1c1c1f", lx + 0.6, 0, lz); caja(2.4, 0.5, 0.25, "#1c1c1f", lx + 0.6, 0.35, lz - 0.35);
    cil(0.4, 0.4, 0.05, "#e8e2d6", lx + 0.6, 0.42, lz + 1.1, 24); cil(0.05, 0.05, 0.42, ORO, lx + 0.6, 0, lz + 1.1, 8);
  }
  // cartel sobre la puerta
  const c = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.65), new THREE.MeshBasicMaterial({ map: cartel(...p.cartel), transparent: true }));
  if (frente) c.position.set(cx, TABIQUE + 0.5, z1 + 0.06); else { c.position.set(x0 - 0.06, TABIQUE + 0.5, cz); c.rotation.y = -Math.PI / 2; }
  // los carteles miran al pasillo (y a la cámara)
  if (!frente) c.rotation.y = Math.PI / 2;
  escena.add(c);
  // persona de cuerpo entero junto al escritorio, mirando al pasillo
  if (frente) persona(p, dx + ew / 2 + 0.55, dz + 0.7, 0.3, id);
  else persona(p, dx + 0.4, dz - ew / 2 - 0.45, 0.6, id);
}

/* ---- LIVING ---- */
// pared principal del living con LOGO DORADO iluminado (mira al living y a la cámara)
caja(0.4, ALTO, 5.5, M("#121214", { roughness: 0.2, metalness: 0.2 }), -9.1, 0, -0.25); caja(0.45, 0.12, 5.6, ORO, -9.1, ALTO, -0.25); caja(0.45, 0.12, 5.6, ORO, -9.1, 0, -0.25);
const logo = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.15), new THREE.MeshStandardMaterial({
  map: tex(1024, 236, (g, w, h) => { g.shadowColor = "#ffcf6a"; g.shadowBlur = 30; const gr = g.createLinearGradient(0, 40, 0, 200); gr.addColorStop(0, "#fff1b8"); gr.addColorStop(0.5, "#d4af37"); gr.addColorStop(1, "#a67c1f"); g.fillStyle = gr; g.textAlign = "center"; g.font = "bold 170px Inter, Arial"; g.fillText("AXOM IA", w / 2, 182); }),
  transparent: true, emissive: "#ffcf6a", emissiveIntensity: 0.75, metalness: 0.4, roughness: 0.3,
}));
logo.material.emissiveMap = logo.material.map;
logo.position.set(-8.88, 3.0, -0.25); logo.rotation.y = Math.PI / 2; escena.add(logo);
const luzLogo = new THREE.PointLight("#ffcf6a", 10, 9, 2); luzLogo.position.set(-7.5, 3, -0.25); escena.add(luzLogo);
// puerta corrediza de vidrio living → terraza (z 2.5..13)
const corr = new THREE.Mesh(new THREE.BoxGeometry(0.08, ALTO, 10.5), VIDRIO); corr.position.set(-9, ALTO / 2, 7.75); escena.add(corr);
for (let z = 2.5; z <= 13; z += 2.1) caja(0.1, ALTO, 0.1, "#2b2622", -9, 0, z);
caja(0.12, 0.12, 10.5, ORO, -9, ALTO, 7.75); caja(0.12, 0.04, 10.5, ORO, -9, 0.02, 7.75);
// columnas de mármol
for (const [x, z] of [[-6, -3], [2, -3], [-6, 6], [6, 6]]) { cil(0.38, 0.38, ALTO, "#f1ece4", x, 0, z, 24); cil(0.48, 0.48, 0.2, ORO, x, 0, z, 24); cil(0.48, 0.48, 0.2, ORO, x, ALTO - 0.2, z, 24); }
// mesa de reuniones de mármol con 8 sillas
const MX = -1, MZ = 1.6;
caja(5.4, 0.16, 2.2, M("#0e0e10", { roughness: 0.12, metalness: 0.3 }), MX, 0.76, MZ); caja(5.5, 0.04, 2.3, ORO, MX, 0.74, MZ);
for (const s of [-1.8, 1.8]) caja(0.3, 0.76, 1.4, ORO, MX + s, 0, MZ);
const silla = (x, z, r) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = r; escena.add(g); caja(0.58, 0.14, 0.58, "#151517", 0, 0.45, 0, g); caja(0.58, 0.75, 0.12, "#151517", 0, 0.5, -0.26, g); cil(0.04, 0.04, 0.45, ORO, 0, 0, 0, 8, g); };
for (const dx of [-1.7, 0, 1.7]) { silla(MX + dx, MZ - 1.5, 0); silla(MX + dx, MZ + 1.5, Math.PI); }
silla(MX - 3.2, MZ, Math.PI / 2); silla(MX + 3.2, MZ, -Math.PI / 2);
// sillones de cuero blanco + mesa ratona
const SX = -5.6, SZ = 3.6;
caja(4.2, 0.28, 0.08, "#c9b89a", SX + 0.3, 0.01, SZ - 0.7); // alfombra borde
caja(4.7, 0.02, 3.7, ORO, SX + 0.3, 0.02, SZ - 0.5); caja(4.6, 0.025, 3.6, "#1d1b1a", SX + 0.3, 0.025, SZ - 0.5);
caja(3.6, 0.5, 1.05, "#2a2a2d", SX + 0.3, 0, SZ + 0.6); caja(3.6, 0.6, 0.3, "#2a2a2d", SX + 0.3, 0.45, SZ + 1.05);
caja(1.05, 0.5, 2.4, "#2a2a2d", SX - 1.6, 0, SZ - 0.6); caja(0.3, 0.6, 2.4, "#2a2a2d", SX - 2.0, 0.45, SZ - 0.6);
cil(0.7, 0.7, 0.08, M("#0e0e10", { roughness: 0.12, metalness: 0.3 }), SX + 0.4, 0.4, SZ - 0.9, 28); cil(0.1, 0.25, 0.4, ORO, SX + 0.4, 0, SZ - 0.9, 16);
cil(0.07, 0.06, 0.13, "#fffdf8", SX + 0.6, 0.48, SZ - 0.8, 10);
// pizarra con ideas
const piz = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.6), new THREE.MeshStandardMaterial({ map: tex(560, 320, (g, w, h) => { g.fillStyle = "#fbfaf7"; g.fillRect(0, 0, w, h); g.fillStyle = "#a67c1f"; g.font = "bold 32px Arial"; g.fillText("IDEAS AXOM IA", 22, 46); g.fillStyle = "#333"; g.font = "23px Arial"; ["• Bot para cada rubro", "• Clientes en Mar del Plata", "• Contenido diario en IG", "• Todo gratis y legal"].forEach((t, i) => g.fillText(t, 26, 96 + i * 46)); ["#fde68a", "#bfdbfe", "#fecaca"].forEach((c, i) => { g.fillStyle = c; g.fillRect(420, 74 + i * 76, 112, 62); }); }) }));
piz.position.set(3.4, 1.75, -2.2); piz.rotation.y = -0.2; escena.add(piz);
for (const s of [-1.3, 1.3]) caja(0.06, 1.95, 0.06, ORO, 3.4 + s * 0.98, 0, -2.2 + s * 0.27);
// mesa de billar
const BX = -4.8, BZ = 9.6;
caja(3.4, 0.22, 1.9, "#4a2f1e", BX, 0.72, BZ); caja(3.0, 0.03, 1.5, "#1f6b4a", BX, 0.94, BZ);
for (const [x, z] of [[-1.4, -0.7], [1.4, -0.7], [-1.4, 0.7], [1.4, 0.7]]) caja(0.2, 0.72, 0.2, "#3a2416", BX + x, 0, BZ + z);
["#f4f1ea", "#d62d2d", "#e8c23a", "#1e3a8a", "#2f5a43", "#111"].forEach((c, i) => esf(0.06, c, BX - 0.6 + (i % 3) * 0.18, 1.03, BZ - 0.15 + (i / 3 | 0) * 0.2));
caja(2.6, 0.04, 0.04, "#c9a46a", BX + 0.5, 1.0, BZ + 0.5).rotation.y = 0.3;
// barra de bar (contra la pared de la cocina) con banquetas y botellas
caja(0.8, 1.05, 4.6, "#3a2416", -1.2, 0, 9.6); caja(1.0, 0.07, 4.8, M("#0e0e10", { roughness: 0.12, metalness: 0.3 }), -1.2, 1.05, 9.6);
for (let k = 0; k < 4; k++) { cil(0.22, 0.22, 0.07, "#151517", -2.2, 0.75, 7.9 + k * 1.15, 16); cil(0.04, 0.04, 0.75, ORO, -2.2, 0, 7.9 + k * 1.15, 8); }
for (let k = 0; k < 14; k++) cil(0.05, 0.06, 0.32, ["#5a2f1a", "#2f5a43", "#d4af37", "#7a1f2b"][k % 4], -0.35, 1.2 + (k % 2) * 0.55, 7.6 + (k / 2 | 0) * 0.62, 8);
caja(0.3, 0.05, 4.4, "#3a2416", -0.3, 1.17, 9.6); caja(0.3, 0.05, 4.4, "#3a2416", -0.3, 1.72, 9.6);
// plantas grandes en el living
for (const [x, z] of [[-8.2, 5.6], [5.2, -2.4], [-8.2, -2.5]]) { cil(0.35, 0.28, 0.7, "#efe7da", x, 0, z, 16); esf(0.75, "#3f6b3a", x, 1.4, z); esf(0.5, "#4f7a46", x + 0.25, 1.95, z - 0.15); }

/* ---- COCINA GOURMET / COFFEE STATION (x 0..11, z 6..13) ---- */
pared(0, 6, 3, 6); pared(4.4, 6, 6, 6);           // puerta al living (x 3..4.4)
pared(6, 6, 11, 6);                                // contra el cine
pared(11, 6, 11, 8.5); pared(11, 9.9, 11, 13);     // puerta al pasillo (z 8.5..9.9)
pared(0, 6, 0, 13);                                // contra la barra
for (const [x0, z0, x1, z1] of [[3, 6, 4.4, 6], [11, 8.5, 11, 9.9]]) { const o = caja(Math.hypot(x1 - x0, z1 - z0) + 0.2, 0.18, 0.24, ORO, (x0 + x1) / 2, TABIQUE - 0.18, (z0 + z1) / 2); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); }
piso(0, 11, 6, 13, piedra, 2.5, 0.03, "#d8d2c8");
// mesada al fondo + alacenas
caja(9.6, 0.95, 0.75, "#2a1a12", 5.4, 0, 12.45); caja(9.8, 0.06, 0.85, M("#2a2626", { roughness: 0.2 }), 5.4, 0.95, 12.45);
caja(1.0, 2.2, 0.8, M("#c9ccd1", { metalness: 0.6, roughness: 0.3 }), 0.8, 0, 12.4); // heladera
caja(0.55, 0.6, 0.45, M("#1c1c1f", { metalness: 0.5, roughness: 0.3 }), 3.0, 1.01, 12.5); caja(0.42, 0.22, 0.32, M("#a8a8ad", { metalness: 0.8, roughness: 0.2 }), 3.0, 1.35, 12.5); // cafetera
for (let i = 0; i < 6; i++) cil(0.07, 0.06, 0.14, i % 2 ? "#fffdf8" : "#d4af37", 3.8 + (i % 3) * 0.24, 1.01, 12.3 + (i / 3 | 0) * 0.25, 10);
// isla de mármol con banquetas
caja(4.2, 0.95, 1.2, "#3a2416", 5.6, 0, 9.6); caja(4.4, 0.08, 1.4, M("#0e0e10", { roughness: 0.12, metalness: 0.3 }), 5.6, 0.95, 9.6);
for (let k = 0; k < 3; k++) { cil(0.22, 0.22, 0.07, "#151517", 4.2 + k * 1.4, 0.72, 8.55, 16); cil(0.04, 0.04, 0.72, ORO, 4.2 + k * 1.4, 0, 8.55, 8); }
// medialunas y snacks
cil(0.36, 0.36, 0.04, "#fffdf8", 5.0, 1.03, 9.6, 24);
for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.05, 8, 14, Math.PI * 1.3), M("#d9963f")); m.position.set(4.8 + (i % 3) * 0.17, 1.12, 9.45 + (i / 3 | 0) * 0.2); m.rotation.x = -Math.PI / 2; m.castShadow = true; escena.add(m); }
caja(0.5, 0.28, 0.32, "#2a1a12", 6.4, 1.03, 9.6); caja(0.4, 0.22, 0.3, ORO, 7.0, 1.03, 9.6);
// mesa para comer con 4 sillas
cil(0.8, 0.8, 0.07, "#4a2f1e", 2.0, 0.74, 8.6, 28); cil(0.1, 0.3, 0.74, ORO, 2.0, 0, 8.6, 12);
for (let a = 0; a < 4; a++) silla(2.0 + Math.cos(a * Math.PI / 2) * 1.15, 8.6 + Math.sin(a * Math.PI / 2) * 1.15, -a * Math.PI / 2 - Math.PI / 2);

/* ---- CINE PRIVADO (x 6..11, z 1..6) ---- */
pared(6, 1, 6, 6, TABIQUE, "#2a2228"); pared(6, 1, 11, 1, TABIQUE, "#2a2228");
pared(11, 1, 11, 2.6, TABIQUE, "#2a2228"); pared(11, 4.0, 11, 6, TABIQUE, "#2a2228"); // puerta al pasillo
caja(5, 0.02, 5, "#17161a", 8.5, 0.03, 3.5);
const pant = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.0), new THREE.MeshStandardMaterial({ map: tex(420, 200, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#f2784b"); gr.addColorStop(1, "#6b2f73"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#fff3dc"; g.font = "bold 40px Arial"; g.textAlign = "center"; g.fillText("AXOM IA", w / 2, h / 2 + 14); }), emissive: "#fff", emissiveIntensity: 0.35 }));
pant.material.emissiveMap = pant.material.map; pant.position.set(6.12, 1.6, 3.5); pant.rotation.y = Math.PI / 2; escena.add(pant);
for (let f = 0; f < 2; f++) for (let k = 0; k < 3; k++) { const x = 8.4 + f * 1.4, z = 2.2 + k * 1.3; caja(0.9, 0.45, 0.9, "#1c1c1f", x, 0, z); caja(0.25, 0.75, 0.9, "#1c1c1f", x + 0.35, 0.3, z); }

/* ---- BAÑOS (x 6..11, z -3..1) ---- */
pared(6, -3, 6, 1); pared(6, -1, 11, -1);
pared(11, -3, 11, -2.8); pared(11, -1.6, 11, -0.6); pared(11, 0.6, 11, 1); // dos puertas al pasillo
for (const z0 of [-3, -1]) {
  caja(0.6, 0.85, 1.2, M("#f6f2ea", { roughness: 0.2 }), 6.4, 0, z0 + 1); esf(0.2, "#ffffff", 6.5, 0.95, z0 + 1);
  caja(0.05, 0.9, 1.0, M("#e8f2f7", { metalness: 0.9, roughness: 0.05 }), 6.12, 1.2, z0 + 1);
  caja(0.5, 0.45, 0.4, "#ffffff", 8.8, 0, z0 + 0.35); caja(0.5, 0.5, 0.15, "#ffffff", 8.8, 0.4, z0 + 0.2);
}

/* ---- TERRAZA: pileta infinita, jacuzzi, reposeras, palmeras, sombrillas ---- */
// pileta infinita (borde hacia el mar)
caja(5.6, 0.3, 14.4, M("#f6f2ea", { roughness: 0.3 }), -15.2, 0, 0.5);
const agua = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 13.8), new THREE.MeshStandardMaterial({ color: "#28c4c9", emissive: "#0f8f99", emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.92 }));
agua.position.set(-15.4, 0.3, 0.5); escena.add(agua);
caja(0.12, 0.25, 13.8, M("#7fe3e0", { transparent: true, opacity: 0.6 }), -17.95, 0.05, 0.5); // borde infinito
// jacuzzi
cil(1.5, 1.5, 0.5, M("#f6f2ea", { roughness: 0.3 }), -11.5, 0, -10.2, 32);
const jac = cil(1.25, 1.25, 0.06, M("#48d1cc", { emissive: "#18a6a8", emissiveIntensity: 0.5, roughness: 0.05 }), -11.5, 0.46, -10.2, 32); void jac;
// reposeras con sombrillas
for (let k = 0; k < 4; k++) {
  const z = -3.5 + k * 2.3, x = -11.2;
  const g = new THREE.Group(); g.position.set(x, 0, z); escena.add(g);
  caja(1.9, 0.3, 0.75, "#faf8f3", 0, 0.05, 0, g); const resp = caja(0.7, 0.08, 0.75, "#faf8f3", -0.85, 0.45, 0, g); resp.rotation.z = -0.6;
  caja(0.9, 0.04, 0.6, "#c2487a", 0.2, 0.36, 0, g);
  if (k % 2 === 0) { cil(0.04, 0.04, 2.4, "#f4f1ea", 0.9, 0, 1.15, 8); const s = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.55, 16, 1, true), M("#f4efe6", { side: THREE.DoubleSide })); s.position.set(x + 0.9, 2.5, z + 1.15); s.castShadow = true; escena.add(s); }
}
// mesas y sillas mirando al atardecer
for (const [x, z] of [[-13.2, 10.6], [-16.4, 10.6]]) { cil(0.6, 0.6, 0.06, "#faf8f3", x, 0.72, z, 24); cil(0.06, 0.06, 0.72, ORO, x, 0, z, 8); for (const d of [-0.9, 0.9]) silla(x + d, z - 0.2, -Math.PI / 2 + (d > 0 ? Math.PI : 0)); }
// palmeras en macetas
function palmera(x, z, alto) {
  cil(0.55, 0.45, 0.8, "#efe7da", x, 0, z, 16);
  const tronco = cil(0.12, 0.18, alto, "#8a6a4a", x, 0.8, z, 10); tronco.rotation.z = 0.08;
  for (let k = 0; k < 8; k++) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.0, 6), M("#2f6b3a")); const a = k / 8 * Math.PI * 2;
    h.position.set(x + Math.cos(a) * 0.8 + alto * 0.04, 0.8 + alto - 0.15, z + Math.sin(a) * 0.8);
    h.rotation.z = Math.cos(a) * 1.25; h.rotation.x = -Math.sin(a) * 1.25; h.castShadow = true; escena.add(h);
  }
}
palmera(-17, -12, 4.2); palmera(-10, 12, 3.6); palmera(-17, 12.1, 3.8); palmera(-10.2, -12.2, 3.4);
// faroles del deck
for (const [x, z] of [[-12.5, -7], [-12.5, 8.6]]) { cil(0.12, 0.12, 0.8, "#2b2622", x, 0, z, 8); esf(0.14, M("#ffe0a0", { emissive: "#ffc56e", emissiveIntensity: 3 }), x, 0.9, z); }

/* ---- ARAÑAS DE CRISTAL y LUCES COLGANTES CÁLIDAS ---- */
function arana(x, z, r = 0.9) {
  cil(0.02, 0.02, ALTO - 3.0, "#8a7a5a", x, 3.0, z, 4);
  cil(r, r * 0.7, 0.08, ORO, x, 3.0, z, 24);
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * Math.PI * 2, rr = r * (k % 2 ? 0.95 : 0.6);
    esf(0.07, M("#fff6dd", { emissive: "#ffd88a", emissiveIntensity: 2.6, transparent: true, opacity: 0.9 }), x + Math.cos(a) * rr, 2.7 - (k % 3) * 0.12, z + Math.sin(a) * rr);
  }
  esf(0.22, M("#fff6dd", { emissive: "#ffd88a", emissiveIntensity: 2.2 }), x, 2.6, z);
  const l = new THREE.PointLight("#ffcf8a", 9, 10, 2); l.position.set(x, 2.4, z); escena.add(l);
}
arana(MX, MZ, 1.1); arana(BX, BZ, 0.8); arana(-3.5, -9.5, 0.9); arana(5.5, -9.5, 0.7);
function colgante(x, z, luz) {
  cil(0.01, 0.01, ALTO - 2.9, "#222", x, 2.9, z, 4); cil(0.06, 0.32, 0.28, "#d4af37", x, 2.62, z, 20);
  esf(0.15, M("#ffe0a0", { emissive: "#ffc56e", emissiveIntensity: 4 }), x, 2.58, z);
  if (luz) { const l = new THREE.PointLight("#ffc56e", 5, 7, 2); l.position.set(x, 2.4, z); escena.add(l); }
}
[[0, -4.5, 1], [6, -4.5, 0], [12.5, -4.5, 1], [17, -4.5, 0], [12.5, 1, 0], [12.5, 6, 1], [12.5, 11, 0], [-5.6, 2.6, 0], [5.6, 10.6, 1], [11.8, -9.5, 0], [17.2, -9.5, 0], [17, -1, 0], [17, 3, 0], [17, 7, 0], [17, 11, 0], [8.5, 3.5, 0]].forEach(([x, z, l]) => colgante(x, z, l));


/* ============ BUCLE Y CONTROL DESDE LA PÁGINA ============ */
let velocidad = 1, ultimo = performance.now(), destino = null, zoomDestino = null, vivo = true;
function animar(t) {
  if (!vivo) return;
  const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
  for (const a of ANIMADOS) { a.m.position.y = 2.6 + Math.sin(t / 500 + a.fase) * 0.05; a.gema.rotation.y += dt * 1.6 * velocidad; a.aro.rotation.z += dt * 0.8 * velocidad; }
  if (destino) {
    const d = cam.position.clone().sub(ctl.target); ctl.target.lerp(destino, 0.08); cam.position.copy(ctl.target).add(d);
    cam.zoom += (zoomDestino - cam.zoom) * 0.08; cam.updateProjectionMatrix();
    if (ctl.target.distanceTo(destino) < 0.02 && Math.abs(cam.zoom - zoomDestino) < 0.01) destino = null;
  }
  ctl.update(); renderer.render(escena, cam); requestAnimationFrame(animar);
}
requestAnimationFrame(animar);
ctl.addEventListener("start", () => { destino = null; });
const zoomInicial = () => Math.min(1.32, asp * 1.3);
const ro = new ResizeObserver(() => {
  if (!cont.clientWidth || !cont.clientHeight) return;
  asp = cont.clientWidth / cont.clientHeight; cam.left = -V * asp; cam.right = V * asp; cam.updateProjectionMatrix();
  renderer.setSize(cont.clientWidth, cont.clientHeight); pintarFondo();
});
ro.observe(cont);

const COLORES = { ok: ["#3ee07a", "#22c55e"], aviso: ["#fcd34d", "#eab308"], error: ["#f87171", "#ef4444"] };
return {
  elegir(id) {
    if (!POS_AGENTES[id]) return;
    const movil = cont.clientWidth < 700;
    zoomDestino = movil ? 2.2 : 3.0;
    const arriba = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), derecha = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    destino = POS_AGENTES[id].clone();
    if (movil) destino.addScaledVector(arriba, -0.28 * V / zoomDestino); else destino.addScaledVector(derecha, 0.22 * V * asp / zoomDestino);
  },
  verTodo() { destino = OBJ.clone(); zoomDestino = zoomInicial(); },
  setVelocidad(v) { velocidad = v; },
  setEstado(estado) {
    for (const a of ANIMADOS) {
      const [c, e] = COLORES[estado?.agentes?.[a.id] || "ok"];
      a.gema.material.color.set(c); a.gema.material.emissive.set(e);
    }
    for (const m of PANTALLAS_CONTROL) {
      const t = pantallaControl(estado?.control || null);
      m.material.map?.dispose(); m.material.map = t; m.material.emissiveMap = t; m.material.needsUpdate = true;
    }
  },
  destruir() {
    vivo = false; ro.disconnect(); ctl.dispose(); renderer.dispose();
    renderer.domElement.remove();
  },
};
}
