"use client";
// Oficina de AXOM IA: maqueta 3D isométrica (diorama). Se gira con el dedo o el mouse.
// Las pantallas de Tomi y Nico muestran el estado REAL del sistema.
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export const EQUIPO = [
  { id: "jefe", nombre: "JEFE", rol: "DUEÑO", piel: "#e0b48f", pelo: "#2b1d14", traje: "#1b2433", mujer: false },
  { id: "valen", nombre: "VALEN", rol: "GERENTA / SUPERVISORA", piel: "#f0c8a6", pelo: "#6b3e1f", traje: "#2a2f3a", mujer: true },
  { id: "bruno", nombre: "BRUNO", rol: "SECRETARÍA", piel: "#c99872", pelo: "#14100c", traje: "#232a36", mujer: false },
  { id: "franco", nombre: "FRANCO", rol: "FINANZAS", piel: "#e8bf9b", pelo: "#3d2a1a", traje: "#1d1f24", mujer: false },
  { id: "agus", nombre: "AGUS", rol: "MARKETING 1 / EDITORA", piel: "#f2cfb0", pelo: "#c9a060", traje: "#26203a", mujer: true },
  { id: "mili", nombre: "MILI", rol: "MARKETING 2 / EDITORA", piel: "#d9a882", pelo: "#1c120c", traje: "#202838", mujer: true },
  { id: "tomi", nombre: "TOMI", rol: "TÉCNICO", piel: "#e6b994", pelo: "#5a3a22", traje: "#1e2530", mujer: false },
  { id: "nico", nombre: "NICO", rol: "TÉCNICO", piel: "#cf9d78", pelo: "#24180f", traje: "#262b33", mujer: false },
];

// ---------- utilidades ----------
function lienzo(w, h, dibujar) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  dibujar(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function texturaMadera() {
  return lienzo(1024, 1024, (g, w, h) => {
    g.fillStyle = "#d8b48a"; g.fillRect(0, 0, w, h);
    const filas = 16;
    for (let i = 0; i < filas; i++) {
      const y = (i * h) / filas;
      const corte = ((i * 373) % 700) + 100;
      for (const [x0, x1] of [[0, corte], [corte, w]]) {
        const tono = 200 + ((i * 37 + x0) % 28);
        g.fillStyle = `rgb(${tono + 18}, ${tono - 22}, ${tono - 78})`;
        g.fillRect(x0, y, x1 - x0, h / filas);
        g.strokeStyle = "rgba(120,80,40,0.10)";
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          const yy = y + 6 + k * (h / filas / 7);
          g.moveTo(x0, yy);
          g.bezierCurveTo(x0 + 120, yy + 3, x1 - 160, yy - 3, x1, yy + 1);
          g.stroke();
        }
      }
      g.fillStyle = "rgba(90,60,30,0.35)";
      g.fillRect(0, y, w, 2);
      g.fillRect(corte, y, 2, h / filas);
    }
  });
}

function cartel(texto, sub) {
  return lienzo(512, 160, (g, w, h) => {
    g.fillStyle = "#14161c"; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill();
    g.strokeStyle = "#c8a46a"; g.lineWidth = 4; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 16); g.stroke();
    g.fillStyle = "#f4efe6"; g.textAlign = "center";
    g.font = "bold 58px Inter, Arial"; g.fillText(texto, w / 2, 72);
    g.fillStyle = "#c8a46a"; g.font = "600 30px Inter, Arial"; g.fillText(sub, w / 2, 124);
  });
}

function pantalla(tipo, estado) {
  return lienzo(512, 320, (g, w, h) => {
    g.fillStyle = "#0b0e14"; g.fillRect(0, 0, w, h);
    g.textAlign = "left";
    if (tipo === "control") {
      const lineas = estado?.lineas || [["BOT WHATSAPP", null], ["CRM / PANEL", null], ["BASE DE DATOS", null], ["IA (GROQ)", null]];
      const todoOk = estado?.todoOk;
      g.fillStyle = "#9aa3b2"; g.font = "bold 26px monospace"; g.fillText("CONTROL DEL SISTEMA", 24, 44);
      g.fillStyle = todoOk === undefined ? "#9aa3b2" : todoOk ? "#22c55e" : "#f59e0b";
      g.font = "bold 34px monospace";
      g.fillText(todoOk === undefined ? "REVISANDO…" : todoOk ? "TODO EN VERDE" : `${estado.pendientes} PENDIENTE${estado.pendientes > 1 ? "S" : ""}`, 24, 92);
      lineas.forEach(([t, ok], i) => {
        const y = 140 + i * 42;
        g.fillStyle = ok === null ? "#4b5563" : ok ? "#22c55e" : "#ef4444";
        g.beginPath(); g.arc(36, y - 9, 9, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#e5e7eb"; g.font = "24px monospace"; g.fillText(t, 58, y);
        g.fillStyle = ok === null ? "#6b7280" : ok ? "#22c55e" : "#ef4444";
        g.textAlign = "right"; g.fillText(ok === null ? "…" : ok ? "OK" : "FALTA", w - 24, y); g.textAlign = "left";
      });
    } else if (tipo === "instagram") {
      g.fillStyle = "#e5e7eb"; g.font = "bold 26px Arial"; g.fillText("@axom.ia", 24, 42);
      g.fillStyle = "#9aa3b2"; g.font = "18px Arial"; g.fillText("Instagram · publicaciones", 24, 68);
      const tonos = ["#1e3a8a", "#c8a46a", "#3358c4", "#2a2f3a", "#8b9099", "#16255a", "#d8b48a", "#2547a3", "#14161c"];
      for (let i = 0; i < 9; i++) {
        const x = 24 + (i % 3) * 156, y = 86 + Math.floor(i / 3) * 76;
        g.fillStyle = tonos[i]; g.fillRect(x, y, 148, 70);
        g.fillStyle = "rgba(255,255,255,0.85)"; g.font = "bold 16px Arial"; g.fillText(i % 2 ? "▶ Reel" : "AXOM", x + 10, y + 42);
      }
    } else {
      const titulo = { jefe: "PANEL GENERAL", valen: "RESUMEN DEL DÍA", bruno: "AGENDA Y TURNOS", franco: "FINANZAS" }[tipo] || "AXOM";
      g.fillStyle = "#9aa3b2"; g.font = "bold 26px Arial"; g.fillText(titulo, 24, 44);
      if (tipo === "bruno") {
        for (let i = 0; i < 5; i++) {
          g.fillStyle = "#1e3a8a"; g.fillRect(24, 70 + i * 48, 464, 38);
          g.fillStyle = "#e5e7eb"; g.font = "20px Arial"; g.fillText(`${10 + i}:00  ·  Turno confirmado`, 40, 96 + i * 48);
        }
      } else {
        const alturas = [60, 90, 75, 120, 100, 150, 135];
        alturas.forEach((a, i) => { g.fillStyle = i === alturas.length - 1 ? "#c8a46a" : "#3358c4"; g.fillRect(40 + i * 64, 290 - a, 40, a); });
        g.fillStyle = "#22c55e"; g.font = "bold 22px Arial"; g.fillText(tipo === "franco" ? "Ingresos ▲" : "Clientes ▲", 330, 44);
      }
    }
  });
}

// ---------- escena ----------
export default function Oficina3D({ estado }) {
  const caja = useRef(null);
  const pantallasControl = useRef([]);

  useEffect(() => {
    const el = caja.current;
    const W = el.clientWidth, H = el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setClearColor("#000000");
    el.appendChild(renderer.domElement);

    const escena = new THREE.Scene();
    const aspecto = W / H;
    const vista = 17;
    const cam = new THREE.OrthographicCamera(-vista * aspecto, vista * aspecto, vista, -vista, 0.1, 200);
    cam.position.set(26, 24, 26);
    cam.lookAt(0, 0, 0);
    cam.zoom = Math.min(1.25, aspecto * 1.05);
    cam.updateProjectionMatrix();

    const controles = new OrbitControls(cam, renderer.domElement);
    controles.enableDamping = true;
    controles.minPolarAngle = 0.35; controles.maxPolarAngle = 1.15;
    controles.minZoom = 0.5; controles.maxZoom = 3;
    controles.target.set(0, 0, 0);

    // Luces cálidas
    escena.add(new THREE.HemisphereLight("#fff1d6", "#3a2a1a", 1.15));
    escena.add(new THREE.AmbientLight("#ffe7c2", 0.25));
    const sol = new THREE.DirectionalLight("#ffe2b8", 1.1);
    sol.position.set(14, 26, 10);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 });
    sol.shadow.bias = -0.0005;
    escena.add(sol);

    const mats = {};
    const mat = (color, extra = {}) => {
      const k = color + JSON.stringify(extra);
      return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }));
    };
    const box = (w, h, d, color, x, y, z, extra = {}, padre = escena) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === "string" ? mat(color, extra) : color);
      m.position.set(x, y + h / 2, z);
      m.castShadow = true; m.receiveShadow = true;
      padre.add(m);
      return m;
    };
    const cil = (rt, rb, h, color, x, y, z, seg = 20, extra = {}, padre = escena) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
      m.position.set(x, y + h / 2, z);
      m.castShadow = true; m.receiveShadow = true;
      padre.add(m);
      return m;
    };
    const esfera = (r, color, x, y, z, extra = {}, padre = escena) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat(color, extra));
      m.position.set(x, y, z); m.castShadow = true;
      padre.add(m);
      return m;
    };

    // Piso de madera clara + zócalo
    const piso = new THREE.Mesh(new THREE.BoxGeometry(24, 0.4, 18), new THREE.MeshStandardMaterial({ map: texturaMadera(), roughness: 0.6 }));
    piso.material.map.wrapS = piso.material.map.wrapT = THREE.RepeatWrapping;
    piso.material.map.repeat.set(2, 1.5);
    piso.position.set(0, -0.2, 0); piso.receiveShadow = true;
    escena.add(piso);
    box(24.2, 0.6, 18.2, "#3b2b1e", 0, -0.8, 0);

    // Paredes beige cálidas
    const beige = "#e9d8bd";
    box(24, 5, 0.35, beige, 0, 0, -9.17);
    box(0.35, 5, 18, beige, -12.17, 0, 0);
    box(24, 0.18, 0.4, "#cbb898", 0, 0, -8.95);
    box(0.4, 0.18, 18, "#cbb898", -11.95, 0, 0);

    // Logo gigante iluminado
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 1.6),
      new THREE.MeshStandardMaterial({
        map: lienzo(1024, 182, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          g.shadowColor = "#ffd9a0"; g.shadowBlur = 26;
          g.fillStyle = "#fff4e2"; g.textAlign = "center"; g.font = "bold 132px Inter, Arial";
          g.letterSpacing = "18px"; g.fillText("AXOM IA", w / 2, 140);
        }),
        transparent: true, emissive: "#ffd9a0", emissiveIntensity: 0.9, emissiveMap: null,
      })
    );
    logo.material.emissiveMap = logo.material.map;
    logo.position.set(0, 3.95, -8.97);
    escena.add(logo);
    const luzLogo = new THREE.PointLight("#ffcf8a", 6, 8, 2);
    luzLogo.position.set(0, 3.8, -8);
    escena.add(luzLogo);

    // ---------- oficinas de vidrio ----------
    const vidrio = new THREE.MeshStandardMaterial({ color: "#cfe3f2", transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false });
    const marco = "#2a2420";
    const ALTO = 2.6;

    // [id, x0, x1, z0, z1, frente] — frente: "z" (pared de vidrio hacia +z) o "x" (hacia +x)
    const oficinas = [
      ["agus", -12, -7.5, -9, -4.6, "z"],
      ["franco", -7.5, -3.2, -9, -4.6, "z"],
      ["jefe", -3.2, 3.6, -9, -3.6, "z"],
      ["valen", 3.6, 8.4, -9, -4.2, "z"],
      ["bruno", 8.4, 12, -9, -4.6, "z"],
      ["mili", -12, -8, -4.6, -0.8, "x"],
      ["tomi", -12, -8, -0.8, 3, "x"],
      ["nico", -12, -8, 3, 6.8, "x"],
    ];

    for (const [id, x0, x1, z0, z1, frente] of oficinas) {
      const p = EQUIPO.find((e) => e.id === id);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ancho = x1 - x0, fondo = z1 - z0;
      const grupo = new THREE.Group();
      escena.add(grupo);

      // alfombra suave
      box(ancho - 0.5, 0.03, fondo - 0.5, id === "jefe" ? "#3a3f4b" : "#cdbfa8", cx, 0, cz);

      // paredes de vidrio (frente y laterales)
      const panel = (w, d, x, z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, ALTO, d), vidrio);
        m.position.set(x, ALTO / 2, z); grupo.add(m);
      };
      if (frente === "z") {
        const puerta = 1.1;
        panel(ancho - puerta - 0.1, 0.06, x0 + (ancho - puerta) / 2, z1);
        if (x1 < 12) panel(0.06, fondo, x1, cz);
        if (x0 > -12) panel(0.06, fondo, x0, cz);
        box(ancho, 0.08, 0.1, marco, cx, ALTO, z1, {}, grupo);
        box(0.08, ALTO, 0.08, marco, x1 - puerta - 0.1, 0, z1, {}, grupo);
      } else {
        const puerta = 1.1;
        panel(0.06, fondo - puerta - 0.1, x1, z0 + (fondo - puerta) / 2);
        if (z1 < 9) panel(ancho, 0.06, cx, z1);
        box(0.1, 0.08, fondo, marco, x1, ALTO, cz, {}, grupo);
        box(0.08, ALTO, 0.08, marco, x1, 0, z1 - puerta - 0.1, {}, grupo);
      }
      for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0]]) if (Math.abs(x) < 12.01) box(0.1, ALTO, 0.1, marco, x, 0, z, {}, grupo);

      // escritorio, silla, monitor (mirando al frente)
      const haciaZ = frente === "z";
      const dx = haciaZ ? cx : x0 + ancho * 0.42;
      const dz = haciaZ ? z0 + fondo * 0.42 : cz;
      const anchoEsc = id === "jefe" ? 2.6 : id === "valen" ? 2.1 : 1.7;
      const escritorio = haciaZ ? box(anchoEsc, 0.08, 0.95, "#6b4a32", dx, 0.78, dz, {}, grupo) : box(0.95, 0.08, anchoEsc, "#6b4a32", dx, 0.78, dz, {}, grupo);
      for (const s of [-1, 1]) {
        if (haciaZ) box(0.08, 0.78, 0.85, "#2a2420", dx + s * (anchoEsc / 2 - 0.08), 0, dz, {}, grupo);
        else box(0.85, 0.78, 0.08, "#2a2420", dx, 0, dz + s * (anchoEsc / 2 - 0.08), {}, grupo);
      }
      escritorio.userData.id = id;

      const tipoPantalla = id === "tomi" || id === "nico" ? "control" : id === "agus" || id === "mili" ? "instagram" : id;
      const texPantalla = pantalla(tipoPantalla, estado);
      const monitor = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.66), new THREE.MeshStandardMaterial({ map: texPantalla, emissive: "#ffffff", emissiveMap: texPantalla, emissiveIntensity: 0.55 }));
      const carcasa = haciaZ ? box(1.15, 0.74, 0.06, "#111", dx, 0.9, dz - 0.25, {}, grupo) : box(0.06, 0.74, 1.15, "#111", dx - 0.25, 0.9, dz, {}, grupo);
      if (haciaZ) { monitor.position.set(dx, 1.27, dz - 0.21); }
      else { monitor.position.set(dx - 0.21, 1.27, dz); monitor.rotation.y = Math.PI / 2; }
      grupo.add(monitor);
      if (tipoPantalla === "control") pantallasControl.current.push(monitor);
      void carcasa;
      // taza y planta en el escritorio
      cil(0.06, 0.05, 0.12, "#f4efe6", dx + (haciaZ ? anchoEsc / 2 - 0.3 : 0.25), 0.86, dz + (haciaZ ? 0.25 : anchoEsc / 2 - 0.3), 12, {}, grupo);
      // silla
      const sx = haciaZ ? dx : dx - 0.95, sz = haciaZ ? dz - 0.95 : dz;
      cil(0.3, 0.3, 0.1, "#1d1d22", sx, 0.45, sz, 20, {}, grupo);
      cil(0.04, 0.04, 0.45, "#444", sx, 0, sz, 8, {}, grupo);
      if (haciaZ) box(0.6, 0.6, 0.08, "#1d1d22", sx, 0.55, sz - 0.3, {}, grupo); else box(0.08, 0.6, 0.6, "#1d1d22", sx - 0.3, 0.55, sz, {}, grupo);

      // planta en la esquina
      cil(0.22, 0.17, 0.4, "#e8e1d6", x0 + 0.45, 0, z0 + 0.45, 16, {}, grupo);
      esfera(0.42, "#4f7a46", x0 + 0.45, 0.85, z0 + 0.45, {}, grupo);

      // cartel con nombre (sobre el vidrio del frente)
      const c = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.53), new THREE.MeshBasicMaterial({ map: cartel(p.nombre, p.rol.length > 16 ? p.rol.split(" / ")[0] : p.rol), transparent: true }));
      if (haciaZ) { c.position.set(x0 + 1.1, 2.15, z1 + 0.05); }
      else { c.position.set(x1 + 0.05, 2.15, z0 + 1.1); c.rotation.y = Math.PI / 2; }
      grupo.add(c);

      // la persona, de cuerpo entero, parada al lado del escritorio
      const px = haciaZ ? dx + anchoEsc / 2 + 0.45 : dx + 0.55;
      const pz = haciaZ ? dz + 0.55 : dz + anchoEsc / 2 + 0.45;
      persona(p, px, pz, haciaZ ? 0.35 : 1.1, grupo);
    }

    function persona(p, x, z, giro, padre) {
      const g = new THREE.Group();
      g.position.set(x, 0, z); g.rotation.y = giro;
      padre.add(g);
      const pantalon = p.traje;
      // piernas y zapatos
      for (const s of [-0.11, 0.11]) {
        box(0.17, 0.82, 0.2, pantalon, s, 0.06, 0, {}, g);
        box(0.19, 0.07, 0.3, "#0d0d0f", s, 0, 0.04, { roughness: 0.4 }, g);
      }
      // torso (saco), camisa y corbata
      box(0.52, 0.62, 0.28, p.traje, 0, 0.86, 0, {}, g);
      box(0.16, 0.42, 0.02, "#f3f1ec", 0, 1.06, 0.145, {}, g);
      if (!p.mujer) box(0.06, 0.36, 0.025, "#7a1f2b", 0, 1.08, 0.155, {}, g);
      // brazos
      for (const s of [-0.33, 0.33]) {
        box(0.13, 0.56, 0.16, p.traje, s, 0.9, 0, {}, g);
        esfera(0.07, p.piel, s, 0.86, 0.02, {}, g);
      }
      // cuello y cabeza
      cil(0.07, 0.08, 0.1, p.piel, 0, 1.48, 0, 12, {}, g);
      esfera(0.19, p.piel, 0, 1.74, 0, {}, g);
      // pelo
      const pelo = esfera(0.2, p.pelo, 0, 1.79, -0.03, {}, g);
      pelo.scale.set(1.02, 0.85, 1.02);
      if (p.mujer) box(0.38, 0.42, 0.14, p.pelo, 0, 1.36, -0.12, {}, g);
      return g;
    }

    // ---------- mesa de reuniones (centro) con 8 sillas ----------
    const mx = 2.4, mz = 1.6;
    box(5.2, 0.12, 2.1, "#7a5236", mx, 0.74, mz, { roughness: 0.5 });
    for (const [x, z] of [[-2.2, -0.75], [2.2, -0.75], [-2.2, 0.75], [2.2, 0.75]]) box(0.12, 0.74, 0.12, "#3b2b1e", mx + x, 0, mz + z);
    const sillaReunion = (x, z, rot) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; escena.add(g);
      box(0.5, 0.08, 0.5, "#2c2f36", 0, 0.45, 0, {}, g);
      box(0.5, 0.55, 0.07, "#2c2f36", 0, 0.5, -0.24, {}, g);
      cil(0.035, 0.035, 0.45, "#555", 0, 0, 0, 8, {}, g);
    };
    for (const dx of [-1.6, 0, 1.6]) { sillaReunion(mx + dx, mz - 1.4, 0); sillaReunion(mx + dx, mz + 1.4, Math.PI); }
    sillaReunion(mx - 3.0, mz, Math.PI / 2); sillaReunion(mx + 3.0, mz, -Math.PI / 2);
    for (let i = 0; i < 4; i++) cil(0.05, 0.04, 0.11, "#f4efe6", mx - 1.5 + i, 0.86, mz + (i % 2 ? 0.4 : -0.4), 10);

    // ---------- zona lounge ----------
    const lx = -4.6, lz = 5.8;
    box(5.2, 0.03, 3.6, "#b7a58b", lx, 0, lz);
    box(3.2, 0.45, 1.0, "#5b6470", lx, 0, lz + 1.15);
    box(3.2, 0.6, 0.3, "#5b6470", lx, 0.4, lz + 1.6);
    for (const s of [-1.6, 1.6]) box(0.3, 0.75, 1.0, "#5b6470", lx + s, 0, lz + 1.15);
    for (const s of [-0.75, 0.75]) box(1.3, 0.12, 0.85, "#6b7582", lx + s, 0.45, lz + 1.1);
    box(1.0, 0.45, 1.0, "#8a6e52", lx - 2.0, 0, lz - 0.6);
    box(1.0, 0.55, 0.25, "#8a6e52", lx - 2.0, 0.4, lz - 1.0);
    cil(0.4, 0.4, 0.42, "#c8a46a", lx + 1.9, 0, lz - 0.7, 20);
    cil(0.75, 0.75, 0.06, "#6b4a32", lx, 0.4, lz - 0.2, 28);
    cil(0.06, 0.06, 0.4, "#3b2b1e", lx, 0, lz - 0.2, 8);
    cil(0.07, 0.06, 0.12, "#f4efe6", lx + 0.2, 0.46, lz - 0.1, 10);
    for (const [x, z, r] of [[lx - 2.4, lz + 1.5, 0.65], [lx + 2.4, lz + 1.6, 0.55], [-7.4, -0.2, 0.6]]) {
      cil(0.3, 0.24, 0.55, "#e8e1d6", x, 0, z, 16);
      esfera(r, "#3f6b3a", x, 0.55 + r, z);
      esfera(r * 0.7, "#4f7a46", x + 0.2, 0.75 + r * 1.4, z - 0.1);
    }

    // ---------- coffee station ----------
    const cx2 = 10.6, cz2 = 5.4;
    box(1.2, 0.92, 3.6, "#efe6d8", cx2, 0, cz2);
    box(1.3, 0.06, 3.7, "#5a4636", cx2, 0.92, cz2);
    box(0.5, 0.55, 0.45, "#1c1c1f", cx2, 0.98, cz2 - 1.2, { metalness: 0.5, roughness: 0.3 });
    box(0.4, 0.2, 0.3, "#9a9a9e", cx2 + 0.05, 1.3, cz2 - 1.2, { metalness: 0.7, roughness: 0.25 });
    for (let i = 0; i < 6; i++) cil(0.06, 0.05, 0.13, i % 2 ? "#f4efe6" : "#c8a46a", cx2 - 0.3 + (i % 2) * 0.25, 0.98, cz2 - 0.5 + Math.floor(i / 2) * 0.22, 10);
    // medialunas y snacks
    cil(0.32, 0.32, 0.04, "#f4efe6", cx2, 0.98, cz2 + 0.6, 24);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.045, 8, 14, Math.PI * 1.3), mat("#d9963f"));
      m.position.set(cx2 - 0.15 + (i % 3) * 0.15, 1.06, cz2 + 0.5 + Math.floor(i / 3) * 0.18);
      m.rotation.x = -Math.PI / 2; m.castShadow = true; escena.add(m);
    }
    box(0.5, 0.25, 0.3, "#b8452f", cx2, 0.98, cz2 + 1.25);
    // mesita con café
    cil(0.45, 0.45, 0.05, "#6b4a32", 8.6, 0.72, 7.6, 24);
    cil(0.05, 0.05, 0.72, "#3b2b1e", 8.6, 0, 7.6, 8);
    cil(0.06, 0.05, 0.12, "#f4efe6", 8.5, 0.77, 7.5, 10);
    for (const a of [0, Math.PI]) box(0.42, 0.45, 0.42, "#c8a46a", 8.6 + Math.cos(a) * 0.85, 0, 7.6 + Math.sin(a) * 0.85);

    // ---------- librero, pizarra y ping pong ----------
    // librero contra la pared izquierda, mirando a la oficina
    box(0.45, 2.3, 1.9, "#6b4a32", -11.75, 0, 7.85);
    const colores = ["#1e3a8a", "#c8a46a", "#8b4a3a", "#2f5a43", "#d9d2c3", "#3358c4"];
    for (let r = 0; r < 4; r++) {
      box(0.42, 0.04, 1.8, "#5a3d28", -11.7, 0.15 + r * 0.55, 7.85);
      for (let k = 0; k < 7; k++) box(0.3, 0.36 + ((k * 7) % 5) * 0.025, 0.14, colores[(k + r) % colores.length], -11.6, 0.2 + r * 0.55, 7.1 + k * 0.24);
    }
    const pizarra = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), new THREE.MeshStandardMaterial({
      map: lienzo(520, 300, (g, w, h) => {
        g.fillStyle = "#f8f8f6"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#1e3a8a"; g.font = "bold 30px Arial"; g.fillText("IDEAS AXOM", 20, 42);
        g.font = "22px Arial"; g.fillStyle = "#333";
        ["• Bot para cada rubro", "• Más clientes en Mar del Plata", "• Contenido diario en IG", "• Todo gratis y legal"].forEach((t, i) => g.fillText(t, 26, 90 + i * 42));
        const notas = ["#fde68a", "#bfdbfe", "#fecaca"];
        notas.forEach((c, i) => { g.fillStyle = c; g.fillRect(390, 70 + i * 70, 100, 58); });
      }),
    }));
    pizarra.position.set(7.6, 1.7, -3.0); pizarra.rotation.y = -0.15;
    escena.add(pizarra);
    box(2.7, 0.08, 0.1, "#9a9a9e", 7.6, 0.92, -3.0);
    for (const s of [-1.2, 1.2]) box(0.06, 1.85, 0.06, "#9a9a9e", 7.6 + s, 0, -2.95);
    box(2.4, 0.06, 1.35, "#1f5f46", 8.0, 0.74, 2.3);
    box(0.03, 0.15, 1.35, "#f0f0f0", 8.0, 0.8, 2.3);
    box(2.4, 0.02, 0.04, "#ffffff", 8.0, 0.8, 2.3);
    for (const [x, z] of [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]]) box(0.07, 0.74, 0.07, "#222", 8.0 + x, 0, 2.3 + z);
    esfera(0.05, "#ff8a3d", 8.5, 0.86, 2.2);

    // ---------- luces colgantes cálidas ----------
    const colgantes = [[-5, -1.8], [-1, -1.8], [3, -1.8], [7, -1.8], [-5, 3], [0.6, 1.6], [4.2, 1.6], [8, 3], [-4.6, 6.5], [1, 6.5], [10.4, 5.4], [-9.8, -6.8], [0.2, -6.2], [6, -6.6], [-9.8, 1.2]];
    colgantes.forEach(([x, z], i) => {
      cil(0.01, 0.01, 1.3, "#222", x, 3.2, z, 4);
      const pantallaLuz = cil(0.05, 0.28, 0.25, "#2b2420", x, 2.95, z, 20, { roughness: 0.5 });
      void pantallaLuz;
      esfera(0.16, "#ffd27a", x, 2.86, z, { emissive: "#ffc15e", emissiveIntensity: 4 });
      if (i % 2 === 0) {
        const pl = new THREE.PointLight("#ffc56e", 4.5, 7, 2);
        pl.position.set(x, 2.7, z);
        escena.add(pl);
      }
    });

    // Actualizar pantallas de Tomi y Nico con el estado real
    const actualizar = (nuevo) => {
      for (const m of pantallasControl.current) {
        const t = pantalla("control", nuevo);
        m.material.map?.dispose();
        m.material.map = t; m.material.emissiveMap = t; m.material.needsUpdate = true;
      }
    };
    el.__actualizar = actualizar;

    let anim;
    const loop = () => { controles.update(); renderer.render(escena, cam); anim = requestAnimationFrame(loop); };
    loop();

    const alCambiar = () => {
      const w = el.clientWidth, h = el.clientHeight, a = w / h;
      cam.left = -vista * a; cam.right = vista * a; cam.top = vista; cam.bottom = -vista;
      cam.updateProjectionMatrix(); renderer.setSize(w, h);
    };
    window.addEventListener("resize", alCambiar);

    return () => {
      cancelAnimationFrame(anim);
      window.removeEventListener("resize", alCambiar);
      controles.dispose(); renderer.dispose();
      pantallasControl.current = [];
      el.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (estado && caja.current?.__actualizar) caja.current.__actualizar(estado); }, [estado]);

  return <div ref={caja} className="w-full h-full" />;
}
