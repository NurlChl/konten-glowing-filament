import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { vert, frag } from "./bentuk.glsl.js";
import untai from "../aset/untai.bin";
import bohlamGlb from "../aset/bohlam.glb";

const REKAM = new URLSearchParams(location.search).has("rekam"); // mode rekam: waktu dimajukan dari luar per bingkai
const TENANG = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const mulus = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

const kanvas = $("#kanvas");
const gl = new THREE.WebGLRenderer({ canvas: kanvas, antialias: false, powerPreference: "high-performance" });
gl.setClearColor(0x000000); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
const adegan = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
adegan.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
adegan.environmentIntensity = 0;

// ---------- untai cahaya
const HP = matchMedia('(pointer: coarse)').matches, S = HP ? 96 : 160, N = 500, // HP dan tablet: untai lebih sedikit
  T = S * N;
let benih = 48; const acak = () => ((benih = (benih * 16807) % 2147483647) / 2147483647);
const aS = new Float32Array(T), aU = new Float32Array(T), aAcak = new Float32Array(T * 3), aB = new Float32Array(T * 3);
const mentah = new Int16Array(untai.buffer.slice(untai.byteOffset, untai.byteOffset + untai.byteLength));
const idx = new Uint32Array(S * (N - 1) * 2);
for (let s = 0, n = 0; s < S; s++) {
  const rs = acak(), asal = Math.floor((s + .5) / S * 160);
  for (let k = 0; k < N; k++) {
    const i = s * N + k; aS[i] = s / (S - 1); aU[i] = k / (N - 1);
    aAcak[i * 3] = rs; aAcak[i * 3 + 1] = acak(); aAcak[i * 3 + 2] = acak();
    for (let c = 0; c < 3; c++) aB[i * 3 + c] = mentah[(asal * N + k) * 3 + c] / 8192;
    if (k) { idx[n++] = i - 1; idx[n++] = i; }
  }
}
const geo = new THREE.BufferGeometry();
geo.setAttribute("position", new THREE.BufferAttribute(aB, 3)); geo.setAttribute("aBohlam", geo.attributes.position);
geo.setAttribute("aS", new THREE.BufferAttribute(aS, 1)); geo.setAttribute("aU", new THREE.BufferAttribute(aU, 1)); geo.setAttribute("aAcak", new THREE.BufferAttribute(aAcak, 3));
const u = { uS: { value: 0 }, uV: { value: 0 }, uT: { value: 0 }, uG: { value: 0 }, uBuka: { value: 0 }, uTerang: { value: 1 }, uPx: { value: 1 } };
const bahan = (titik, kuat) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { ...u, uTitik: { value: titik }, uKuat: { value: kuat } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
const geoGaris = geo.clone(); geoGaris.setIndex(new THREE.BufferAttribute(idx, 1));
const garis = new THREE.LineSegments(geoGaris, bahan(0, 0.15 * 160 / S)), titik = new THREE.Points(geo, bahan(1, 0.34 * 160 / S));
garis.frustumCulled = titik.frustumCulled = false; adegan.add(garis, titik);

// ---------- debu di udara
const D = 900, dP = new Float32Array(D * 3), dA = new Float32Array(D * 2);
for (let i = 0; i < D; i++) { dP[i * 3] = (acak() - .5) * 16; dP[i * 3 + 1] = (acak() - .5) * 10; dP[i * 3 + 2] = -6 + acak() * 9; dA[i * 2] = acak(); dA[i * 2 + 1] = acak(); }
const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dP, 3)); dg.setAttribute("a", new THREE.BufferAttribute(dA, 2));
const uD = { uT: u.uT, uPx: u.uPx, uNaik: { value: 0 } };
const debu = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: uD, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  vertexShader: `attribute vec2 a;uniform float uT,uPx,uNaik;varying vec3 c;varying float k;void main(){vec3 p=position;p.y=mod(p.y+uNaik*(1.+a.x)+uT*.03+5.,10.)-5.;p.x+=sin(uT*.15+a.y*20.)*.15;vec4 m=modelViewMatrix*vec4(p,1.);float b=pow(a.x,14.);gl_PointSize=uPx*(1.4+b*9.)*(5./max(1.,-m.z));k=(.18+b*1.1)*(.6+.4*sin(uT*(.6+a.y)+a.y*50.))*smoothstep(.6,2.,-m.z);c=a.y<.62?vec3(.2,.42,1.):vec3(1.,.5,.18);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec3 c;varying float k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*k*smoothstep(.5,0.,d),1.);}` }));
debu.frustumCulled = false; adegan.add(debu);

// ---------- bohlam dari Blender
const bohlam = new THREE.Group(); bohlam.position.set(1.15, .55, 0); bohlam.scale.setScalar(1.02); adegan.add(bohlam);
const cahayaFil = new THREE.PointLight(0xff9a4a, 0, 12, 1.6); cahayaFil.position.set(0, .1, .25); bohlam.add(cahayaFil);
const uK = { uAda: { value: 0 }, uTerang: u.uTerang };
const kaca = new THREE.ShaderMaterial({ uniforms: uK, transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 n,v,o;void main(){o=position;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform float uAda,uTerang;varying vec3 n,v,o;
  float kotak(vec2 p,vec2 c,vec2 s){vec2 d=abs(p-c)-s;return smoothstep(.05,-.02,max(d.x,d.y));}
  void main(){vec3 N=normalize(n);float f=pow(1.-abs(dot(N,normalize(v))),3.2);
  vec3 c=mix(vec3(.10,.26,.75),vec3(1.,.42,.12),smoothstep(-.7,.7,N.x))*f*(.55+.5*uTerang);
  vec2 q=N.xy; float s=kotak(vec2(q.x-q.y*q.y*.25,q.y),vec2(-.62,.38),vec2(.055,.26)); s*=1.-.8*smoothstep(.02,.0,abs(q.y-.38)); c+=vec3(.45,.6,1.)*s*.42;
  c+=vec3(1.,.5,.2)*.045*uTerang*(1.-f); gl_FragColor=vec4(c*uAda,1.);}` });
const fil = new THREE.MeshBasicMaterial({ color: 0 }); const logam = [];
new GLTFLoader().parse(bohlamGlb.buffer.slice(bohlamGlb.byteOffset, bohlamGlb.byteOffset + bohlamGlb.byteLength), "", (g) => {
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material.name;
    if (m === "Kaca") { o.material = kaca; o.renderOrder = 5; }
    else if (m === "Filamen") o.material = fil;
    else { o.material.transparent = true; if (m === "KacaTiang") { o.material.depthWrite = false; o.material.userData.maks = .28; } logam.push(o.material); }
  });
  bohlam.add(g.scene); window.__siap = true;
});

// ---------- pasca
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const komposer = new EffectComposer(gl, rt); komposer.addPass(new RenderPass(adegan, kamera));
const mekar = new UnrealBloomPass(new THREE.Vector2(4, 4), .62, .72, .12); komposer.addPass(mekar); komposer.addPass(new OutputPass());
let mutu = 1;
function ukur() {
  const w = kanvas.clientWidth, h = kanvas.clientHeight;
  const d = REKAM ? devicePixelRatio : Math.min(devicePixelRatio, Math.sqrt((HP ? 1.3e6 : 3.2e6) / (w * h))) * mutu;
  gl.setPixelRatio(d); gl.setSize(w, h, false); komposer.setPixelRatio(d); komposer.setSize(w, h);
  kamera.aspect = w / h; kamera.updateProjectionMatrix(); u.uPx.value = d * h / 900;
}
new ResizeObserver(ukur).observe(kanvas); ukur(); // ukuran 100lvh, jadi bilah alamat HP yang naik-turun tidak memicu ukur ulang

// ---------- naskah gulir: g = bentuk ke berapa, lalu kamera [x, y, z, lihat x, lihat y, putar]
const G = [[0, 0], [.07, 0], [.25, 1], [.45, 1], [.56, 2], [.69, 2], [.79, 3], [.875, 3], [.985, 4], [1, 4]];
const K = [[0, 0, .06, 5.75, 0, .06, 0], [.08, 0, 0, 5.4, 0, 0, 0], [.18, 0, -.6, 3.6, 0, -.3, .0], [.27, 0, .25, 4.7, 0, .15, 0], [.45, 0, -.25, 4.4, 0, -.15, 0], [.52, .9, .5, 2.6, .9, .5, 0], [.58, .3, -.2, 6.5, .3, -.27, 0], [.69, .4, -.15, 5.9, .4, -.25, 0], [.79, 0, .35, 5.2, 0, .1, 0], [.875, .2, .3, 4.7, 0, .05, 0], [.985, 0, 0, 2.5, 0, 0, 0], [1, 0, 0, 2.1, 0, 0, 0]];
// layar berdiri: [p, x, y, lebar minimal, tinggi minimal yang harus terlihat, lihat x, lihat y]
const B = [[0, 0, .06, 3.95, 0, 0, .06], [.08, 0, 0, 3.8, 0, 0, 0], [.18, 0, -.8, 2.7, 0, 0, -.7], [.27, 0, .2, 2.2, 4.4, 0, 0], [.45, 0, -1, 2.1, 4.2, 0, -1.1], [.52, 1, -.3, 2.2, 0, 1, -.3], [.58, 1.17, -1.4, 2.7, 7.3, 1.17, -1.5], [.69, 1.17, -1.4, 2.6, 7, 1.17, -1.5], [.79, .5, .3, 2.7, 4.2, .5, -.1], [.875, .6, .25, 2.5, 4, .5, -.1], [.985, 0, 0, 1.65, 0, 0, 0], [1, 0, 0, 1.45, 0, 0, 0]];
const kunci = (tab, p, c = 1) => { let i = 0; while (i < tab.length - 2 && p > tab[i + 1][0]) i++; const k = mulus(tab[i][0], tab[i + 1][0], p); return lerp(tab[i][c], tab[i + 1][c], k); };

// ---------- teks: tiap kata menyala bergiliran
$$("h1,h2").forEach((h) => { const t = h.textContent.trim().split(/\s+/); h.setAttribute("aria-label", t.join(" ")); h.innerHTML = t.map((w) => `<span class="kata" aria-hidden="true">${w}</span>`).join(" "); });
const babak = $$(".babak").map((el) => ({ el, dari: +el.dataset.dari, sampai: +el.dataset.sampai, tengah: +el.dataset.tengah, k: 0, isi: [...el.querySelectorAll(".kata"), ...el.querySelectorAll("p,.tombol,.redup")] }));
const fakta = $$(".fakta").map((el, i) => ({ el, p: +el.dataset.p, arah: i % 2 ? -1 : 1 }));
$$("[data-ke]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: +a.dataset.ke * (document.documentElement.scrollHeight - innerHeight), behavior: TENANG ? "auto" : "smooth" }); }));
const geser = $("#terang"); let terangT = 1;
const pasangTerang = () => { terangT = geser.value / 100; geser.style.setProperty("--isi", geser.value + "%"); geser.style.setProperty("--isi-n", terangT); };
geser.addEventListener("input", pasangTerang); pasangTerang();
let mx = 0, my = 0, hx = 0, hy = 0; addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });

const tirai = $("#tirai"), jempol = $("#jempol"); let t = 0, p = 0, buka = 0, laju = 0;
function langkah(dt) {
  t += TENANG ? 0 : dt; buka += dt;
  const H = document.documentElement.scrollHeight - innerHeight, target = H > 0 ? scrollY / H : 0;
  const p0 = p; p = lerp(p, target, 1 - Math.exp(-dt * 10)); if (Math.abs(p - target) < 1e-5) p = target;
  laju = lerp(laju, dt > 0 ? (p - p0) / dt : 0, 1 - Math.exp(-dt * 8)); // kecepatan gulir, dipakai pilinan dan kamera
  u.uS.value = p; u.uV.value = TENANG ? 0 : clamp(Math.abs(laju) * 5); jempol.style.transform = `translateY(${(p * (innerHeight - 24 - jempol.offsetHeight)).toFixed(1)}px)`;
  hx = lerp(hx, mx, 1 - Math.exp(-dt * 3)); hy = lerp(hy, my, 1 - Math.exp(-dt * 3));
  const g = kunci(G, p), berdiri = kamera.aspect < 1, T = berdiri ? B : K, tj = 2 * Math.tan(Math.PI / 9);
  const z = berdiri ? Math.max(kunci(B, p, 3) / (tj * kamera.aspect), kunci(B, p, 4) / tj) : kunci(K, p, 3);
  u.uT.value = t; u.uG.value = g; u.uBuka.value = clamp(buka / 1.1); uD.uNaik.value = p * 34;
  u.uTerang.value = lerp(u.uTerang.value, terangT, 1 - Math.exp(-dt * 9));
  kamera.position.set(kunci(T, p, 1) + hx * .35, kunci(T, p, 2) - hy * .25, z);
  kamera.lookAt(kunci(T, p, berdiri ? 5 : 4), kunci(T, p, berdiri ? 6 : 5), 0); if (!TENANG) kamera.rotateZ(clamp(laju * .22, -.05, .05));
  // bohlam: muncul sesudah untai mengendap, hilang sebelum pecah jadi ufuk
  const ada = mulus(1.72, 1.98, g) * (1 - mulus(2.04, 2.3, g)), tr = u.uTerang.value, kedip = 1 + .02 * Math.sin(t * 31) + .015 * Math.sin(t * 47);
  bohlam.visible = ada > .002; uK.uAda.value = ada; adegan.environmentIntensity = .055 * ada;
  logam.forEach((m) => (m.opacity = ada * (m.userData.maks ?? 1)));
  const n = ada * kedip; fil.color.setRGB(7.5 * tr ** 1.1 * n + .03 * ada, 3.1 * tr ** 1.8 * n + .02 * ada, .95 * tr ** 2.6 * n + .02 * ada); cahayaFil.intensity = 5 * tr ** 1.6 * n;
  bohlam.rotation.y = hx * .5 + Math.sin(t * .25) * .12 + (p - .62) * 9;
  mekar.strength = lerp(.62, .5, ada) * clamp(gl.domElement.height / 1000, .55, 1);
  // teks
  $("header").style.setProperty("--buka", mulus(1.1, 1.9, buka));
  for (const b of babak) {
    const aktif = p >= b.dari && p <= b.sampai && buka > .9; b.k = clamp(b.k + (aktif ? dt / 1.1 : -dt / .28));
    const jauh = p - b.tengah, geserY = Math.sign(jauh) * Math.max(0, Math.abs(jauh) - .008); b.el.style.translate = `0 ${(-geserY * H * (berdiri ? .3 : .6)).toFixed(1)}px`; // judul ikut naik bersama halaman
    const naikPx = geserY * H * (berdiri ? .3 : .6); b.el.style.opacity = 1 - mulus(innerHeight * .15, innerHeight * .28, naikPx); // habis sebelum menyentuh menu
    b.el.style.visibility = b.k > .001 ? "visible" : "hidden"; b.el.style.pointerEvents = b.k > .6 ? "auto" : "none";
    const m = b.isi.length; b.isi.forEach((e, i) => { const q = clamp((b.k * (1 + .9) - (i / m) * .9) / 1); const s = 1 - (1 - q) ** 3; e.style.opacity = s; e.style.filter = s < .995 ? `blur(${((1 - s) * 9).toFixed(2)}px)` : "none"; });
  }
  let gelap = 0;
  for (const f of fakta) {
    const d = (p - f.p) / .062, el = f.el, ok = Math.abs(d) < 1; el.style.visibility = ok ? "visible" : "hidden"; if (!ok) continue;
    if (berdiri) { // teks lewat di bawah untai
      const o = mulus(.62, .3, Math.abs(d)); el.style.opacity = o; gelap = Math.max(gelap, mulus(1, .5, Math.abs(d)));
      el.style.visibility = o > .01 ? "visible" : "hidden"; el.style.transform = `translate(${Math.max(20, innerWidth * .05)}px,${(innerHeight * (.68 - d * .16)).toFixed(1)}px)`; continue;
    }
    const a = d * 1.15, x = Math.cos(a) * f.arah * innerWidth * .285, z = 1 - Math.abs(d) * .45, w = el.offsetWidth, h = el.offsetHeight;
    el.style.opacity = mulus(1, .45, Math.abs(d)); el.style.transform = `translate(${(innerWidth / 2 + x - w / 2).toFixed(1)}px,${(innerHeight * (.5 - d * .47) - h / 2).toFixed(1)}px) perspective(900px) rotateY(${(-f.arah * (14 + d * 26)).toFixed(1)}deg) scale(${z.toFixed(3)})`;
  }
  tirai.style.opacity = gelap; komposer.render(dt);
}
window.__langkah = langkah; window.__geser = (v) => { geser.value = v; pasangTerang(); };
if (REKAM) window.__p = () => p;
else { let l = performance.now(); let lama = 0, hit = 0; const putar = (n) => { lama += n - l; if (++hit === 45) { if (lama / hit > 26 && mutu > .5) { mutu *= .82; ukur(); } lama = hit = 0; } langkah(Math.min(.05, (n - l) / 1000)); l = n; requestAnimationFrame(putar); }; requestAnimationFrame(putar); }
