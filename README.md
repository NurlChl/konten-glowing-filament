# Glowing Filament (lampu Pijar)

Website toko bohlam (contoh, tidak ada yang dijual): satu untai cahaya yang berubah bentuk saat digulir, dari cincin, pilinan mirip DNA, bohlam, sampai garis teras. Dibuat dengan Three.js dan Blender, kodenya ditulis bareng Claude.

## Menjalankan

Butuh Node.js.

```
npm install
npm run dev
```

Buka http://localhost:5248. `npm run build` membuat folder `situs/` yang bisa dibuka langsung atau diunggah ke hosting statis.

## Isi

- `situs/index.html`: halaman dan teksnya
- `src/pijar.js`: adegan, kamera, gulir, teks
- `src/bentuk.glsl.js`: shader lima bentuk cahaya
- `src/pijar.css`: tampilan desktop, tablet, HP
- `aset/`: bohlam (GLB), titik untai, font
- `blender/bohlam.py`: membuat ulang bohlam dan untainya

```
blender -b --python blender/bohlam.py
```

## Catatan

- Sudah dicek di emulasi ukuran HP dan tablet, belum di perangkat asli.
- Merek Pijar rekaan.
- Lisensi kode: MIT. Font Familjen Grotesk memakai SIL Open Font License.
