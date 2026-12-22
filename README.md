# Valdoria Online — Source Code

Sandbox MMORPG fantasi Kristal Bintang ala Albion Online, prototipe
single-player yang bisa dimainkan di HP (landscape) dan desktop.
Keputusan terkunci: cap Lv90, TIDAK ada Healer, pajak market 5%
(guild 3% nanti), no pay-to-win, 2 hidden class terkunci
(Penjaga Kristal & Pemburu Bayangan).

## Stack (full-stack TypeScript)

- **Frontend** — React 19 + TypeScript + Tailwind CSS 4
  - `client/src/App.tsx` — semua layar & panel UI (menu, HUD, tas,
    Destiny Board, craft, market, pulau, guild, chat, bantuan, kode)
  - `client/src/game/engine.ts` — mesin game: dunia canvas 2D,
    combat, AI musuh/rival, zona biru/kuning/merah, dungeon, mount,
    gathering, market, chat simulasi, render karakter & minimap
  - `client/src/game/data.ts` — data game: class, skill, senjata,
    armor, quest, resep crafting, node Destiny Board
  - `client/src/theme.css` — tema gelap + panel emas Valdoria
  - `client/src/assets/` — portrait class (webp)
- **Backend** — server actions TypeScript + SQLite (Drizzle ORM)
  - `server/src/actions.ts` — loadProgress / saveProgress /
    resetProgress (simpan progres karakter, tervalidasi zod)
  - `server/src/schema.ts` — tabel saves (satu slot per pemain)

## Cara membuka di VS Code

1. Extract `valdoria-online-source.zip` ke folder pilihanmu,
   misalnya `Documents\\valdoria-online`.
2. VS Code → **File → Open Folder…** → pilih folder hasil extract.
3. File yang paling seru diutak-atik:
   - `client/src/game/data.ts` — tambah senjata/quest/class di sini
   - `client/src/game/engine.ts` — aturan main & tampilan dunia
   - `client/src/App.tsx` — tampilan layar & panel

## Cara naikkan ke GitHub

Di terminal VS Code (Terminal → New Terminal), di dalam folder proyek:

```bash
git init
git add .
git commit -m "Valdoria Online - source code awal"
```

Lalu buat repo baru bernama `valdoria-online` di github.com
(tombol **New repository**, jangan centang README), kemudian:

```bash
git remote add origin https://github.com/yudharaga/valdoria-online.git
git branch -M main
git push -u origin main
```

## Catatan jujur soal menjalankan di PC

Versi yang berjalan sekarang di-hosting di Muse: backend
`server/src/actions.ts` memakai SDK Muse (`@hatch/space-sdk`)
untuk menyimpan progres ke SQLite, jadi file itu tidak langsung
jalan di PC tanpa Muse. Frontend + engine game-nya murni
React/TypeScript biasa dan bisa dikembangkan bebas di VS Code.
Kalau nanti mau jalan mandiri di PC/server sendiri, langkah
berikutnya adalah backend sendiri (mis. Express/Fastify + SQLite)
yang menggantikan tiga action simpan/muat/hapus progres itu —
struktur datanya sudah siap di `server/src/schema.ts`.

Pemain lain, rival PvP, harga market, dan chat dunia saat ini
masih simulasi single-player. Server multiplayer asli (guild
territory/GvG, raid 10/20, pasar antar pemain) adalah tahap
berikutnya.
