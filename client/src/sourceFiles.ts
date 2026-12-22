// Source code Valdoria Online apa adanya untuk panel 💻 Kode.
// Bun tidak bisa mengimpor file yang sama sebagai kode DAN teks dalam satu
// bundle, jadi client/build.mjs menyalin file asli ke ./source-text/*.txt
// sebelum bundling (digenerate ulang tiap build — selalu sinkron dengan
// kode yang berjalan), lalu di sini salinan itu diimpor sebagai teks.
import appSrc from "./source-text/App.tsx.txt";
import mainSrc from "./source-text/main.tsx.txt";
import apiSrc from "./source-text/api.ts.txt";
import themeSrc from "./source-text/theme.css.txt";
import sourcePanelSrc from "./source-text/SourcePanel.tsx.txt";
import sourceFilesSrc from "./source-text/sourceFiles.ts.txt";
import engineSrc from "./source-text/engine.ts.txt";
import dataSrc from "./source-text/data.ts.txt";
import actionsSrc from "./source-text/actions.ts.txt";
import schemaSrc from "./source-text/schema.ts.txt";
import packageSrc from "./source-text/package.json.txt";

export interface SourceFile {
  path: string;
  desc: string;
  content: string;
}

const README = `# Valdoria Online — Source Code

Sandbox MMORPG fantasi Kristal Bintang ala Albion Online, prototipe
single-player yang bisa dimainkan di HP (landscape) dan desktop.
Keputusan terkunci: cap Lv90, TIDAK ada Healer, pajak market 5%
(guild 3% nanti), no pay-to-win, 2 hidden class terkunci
(Penjaga Kristal & Pemburu Bayangan).

## Stack (full-stack TypeScript)

- **Frontend** — React 19 + TypeScript + Tailwind CSS 4
  - \`client/src/App.tsx\` — semua layar & panel UI (menu, HUD, tas,
    Destiny Board, craft, market, pulau, guild, chat, bantuan, kode)
  - \`client/src/game/engine.ts\` — mesin game: dunia canvas 2D,
    combat, AI musuh/rival, zona biru/kuning/merah, dungeon, mount,
    gathering, market, chat simulasi, render karakter & minimap
  - \`client/src/game/data.ts\` — data game: class, skill, senjata,
    armor, quest, resep crafting, node Destiny Board
  - \`client/src/theme.css\` — tema gelap + panel emas Valdoria
  - \`client/src/assets/\` — portrait class (webp)
- **Backend** — server actions TypeScript + SQLite (Drizzle ORM)
  - \`server/src/actions.ts\` — loadProgress / saveProgress /
    resetProgress (simpan progres karakter, tervalidasi zod)
  - \`server/src/schema.ts\` — tabel saves (satu slot per pemain)

## Cara membuka di VS Code

1. Extract \`valdoria-online-source.zip\` ke folder pilihanmu,
   misalnya \`Documents\\\\valdoria-online\`.
2. VS Code → **File → Open Folder…** → pilih folder hasil extract.
3. File yang paling seru diutak-atik:
   - \`client/src/game/data.ts\` — tambah senjata/quest/class di sini
   - \`client/src/game/engine.ts\` — aturan main & tampilan dunia
   - \`client/src/App.tsx\` — tampilan layar & panel

## Cara naikkan ke GitHub

Di terminal VS Code (Terminal → New Terminal), di dalam folder proyek:

\`\`\`bash
git init
git add .
git commit -m "Valdoria Online - source code awal"
\`\`\`

Lalu buat repo baru bernama \`valdoria-online\` di github.com
(tombol **New repository**, jangan centang README), kemudian:

\`\`\`bash
git remote add origin https://github.com/yudharaga/valdoria-online.git
git branch -M main
git push -u origin main
\`\`\`

## Catatan jujur soal menjalankan di PC

Versi yang berjalan sekarang di-hosting di Muse: backend
\`server/src/actions.ts\` memakai SDK Muse (\`@hatch/space-sdk\`)
untuk menyimpan progres ke SQLite, jadi file itu tidak langsung
jalan di PC tanpa Muse. Frontend + engine game-nya murni
React/TypeScript biasa dan bisa dikembangkan bebas di VS Code.
Kalau nanti mau jalan mandiri di PC/server sendiri, langkah
berikutnya adalah backend sendiri (mis. Express/Fastify + SQLite)
yang menggantikan tiga action simpan/muat/hapus progres itu —
struktur datanya sudah siap di \`server/src/schema.ts\`.

Pemain lain, rival PvP, harga market, dan chat dunia saat ini
masih simulasi single-player. Server multiplayer asli (guild
territory/GvG, raid 10/20, pasar antar pemain) adalah tahap
berikutnya.
`;

export const SOURCE_FILES: SourceFile[] = [
  { path: "README.md", desc: "Panduan: struktur proyek, cara buka di VS Code, cara push ke GitHub", content: README },
  { path: "client/src/game/engine.ts", desc: "Mesin game: dunia, combat, zona, dungeon, market, render canvas", content: engineSrc as string },
  { path: "client/src/App.tsx", desc: "Semua layar & panel UI React (menu, HUD, tas, destiny, market…)", content: appSrc as string },
  { path: "client/src/game/data.ts", desc: "Data game: class, skill, senjata, armor, quest, resep, Destiny Board", content: dataSrc as string },
  { path: "server/src/actions.ts", desc: "Backend: simpan / muat / hapus progres karakter", content: actionsSrc as string },
  { path: "server/src/schema.ts", desc: "Skema database SQLite (tabel saves)", content: schemaSrc as string },
  { path: "client/src/theme.css", desc: "Tema gelap + panel emas Valdoria (Tailwind CSS 4)", content: themeSrc as string },
  { path: "client/src/api.ts", desc: "Klien RPC bertipe dari frontend ke backend actions", content: apiSrc as string },
  { path: "client/src/main.tsx", desc: "Entry point React", content: mainSrc as string },
  { path: "client/src/SourcePanel.tsx", desc: "Panel 💻 Kode ini sendiri (viewer + download ZIP)", content: sourcePanelSrc as string },
  { path: "client/src/sourceFiles.ts", desc: "Daftar file source yang dibundel sebagai teks", content: sourceFilesSrc as string },
  { path: "package.json", desc: "Daftar dependency proyek (React, Tailwind, Drizzle, zod…)", content: packageSrc as unknown as string },
];
