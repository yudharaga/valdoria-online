import { useMemo, useState } from "react";
import { SOURCE_FILES } from "./sourceFiles";

// Panel 💻 Kode: lihat, salin, dan unduh source code Valdoria apa adanya
// (file yang sama persis dengan yang sedang berjalan), termasuk ZIP siap
// extract lalu dibuka sebagai folder di VS Code.

export interface AssetFile {
  path: string;
  url: string;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---- ZIP sederhana (metode store, tanpa kompresi) ----
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = (CRC_TABLE[(crc ^ (data[i] ?? 0)) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeZip(entries: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((now.getFullYear() - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const crc = crc32(entry.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // nama file UTF-8
    local.setUint16(8, 0, true); // store
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, entry.data.length, true);
    local.setUint32(22, entry.data.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, entry.data);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, dosTime, true);
    cen.setUint16(14, dosDate, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, entry.data.length, true);
    cen.setUint32(24, entry.data.length, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);

    offset += 30 + nameBytes.length + entry.data.length;
  }

  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)] as BlobPart[], {
    type: "application/zip",
  });
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

export function SourcePanel({ assets }: { assets: AssetFile[] }) {
  const [selectedPath, setSelectedPath] = useState("README.md");
  const [status, setStatus] = useState<string | null>(null);
  const [zipping, setZipping] = useState(false);

  const selected = SOURCE_FILES.find((f) => f.path === selectedPath) ?? SOURCE_FILES[0];
  const totalLines = useMemo(
    () => SOURCE_FILES.reduce((sum, f) => sum + f.content.split("\n").length, 0),
    [],
  );

  if (!selected) return null;

  const downloadZip = async () => {
    setZipping(true);
    setStatus("Menyiapkan ZIP…");
    try {
      const enc = new TextEncoder();
      const entries = SOURCE_FILES.map((f) => ({
        name: `valdoria-online/${f.path}`,
        data: enc.encode(f.content),
      }));
      let assetCount = 0;
      for (const asset of assets) {
        try {
          const res = await fetch(asset.url);
          if (!res.ok) continue;
          const buf = new Uint8Array(await res.arrayBuffer());
          entries.push({ name: `valdoria-online/${asset.path}`, data: buf });
          assetCount++;
        } catch {
          // gambar gagal diambil: ZIP tetap jalan tanpa gambar itu
        }
      }
      downloadBlob(makeZip(entries), "valdoria-online-source.zip");
      setStatus(
        `✅ valdoria-online-source.zip terunduh (${entries.length} file, termasuk ${assetCount} portrait class). Extract, lalu VS Code → File → Open Folder.`,
      );
    } catch {
      setStatus("❌ Gagal membuat ZIP. Coba unduh file satu per satu dari daftar di bawah.");
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-[var(--dim)]">
        Ini source code Valdoria yang <strong className="text-[var(--text)]">sedang berjalan sekarang</strong> —
        frontend React + engine game + backend simpan progres, total ±{totalLines.toLocaleString("id-ID")} baris
        di {SOURCE_FILES.length} file. Unduh ZIP-nya, extract di PC, lalu buka foldernya di VS Code.
      </p>

      <button
        type="button"
        aria-label="Download semua source code Valdoria sebagai ZIP"
        disabled={zipping}
        onClick={() => void downloadZip()}
        className="w-full rounded-2xl bg-gradient-to-b from-sky-400 to-sky-600 py-3.5 text-base font-black text-white shadow-lg shadow-sky-950/50 active:scale-[0.98] disabled:opacity-60"
      >
        {zipping ? "⏳ Menyiapkan ZIP…" : "⬇️ Download Semua Source Code (.zip)"}
      </button>
      {status && (
        <p className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2.5 text-sm leading-relaxed" role="status">
          {status}
        </p>
      )}

      <ol className="space-y-1.5 rounded-xl bg-black/30 px-4 py-3 text-sm leading-relaxed text-[var(--dim)]">
        <li><strong className="text-[var(--text)]">1.</strong> Extract <code className="text-sky-300">valdoria-online-source.zip</code> di PC (mis. Documents).</li>
        <li><strong className="text-[var(--text)]">2.</strong> VS Code → <strong className="text-[var(--text)]">File → Open Folder…</strong> → pilih folder <code className="text-sky-300">valdoria-online</code>.</li>
        <li><strong className="text-[var(--text)]">3.</strong> Mulai utak-atik dari <code className="text-sky-300">client/src/game/data.ts</code> (senjata/quest) atau <code className="text-sky-300">engine.ts</code> (aturan main).</li>
        <li><strong className="text-[var(--text)]">4.</strong> Naikkan ke GitHub: langkah perintah Git lengkap ada di <code className="text-sky-300">README.md</code>.</li>
      </ol>

      <h3 className="text-xs font-black uppercase tracking-wider text-[var(--dim)]">File proyek — ketuk untuk lihat isinya</h3>
      <div className="space-y-1.5">
        {SOURCE_FILES.map((f) => {
          const lines = f.content.split("\n").length;
          const kb = Math.max(1, Math.round(new Blob([f.content]).size / 1024));
          const active = f.path === selected.path;
          return (
            <button
              key={f.path}
              type="button"
              aria-label={`Lihat source ${f.path}`}
              aria-pressed={active}
              onClick={() => setSelectedPath(f.path)}
              className={`w-full rounded-xl px-3 py-2.5 text-left active:scale-[0.99] ${
                active ? "border border-sky-400/70 bg-sky-500/15" : "bg-black/30"
              }`}
            >
              <span className="flex items-baseline justify-between gap-2">
                <code className="min-w-0 truncate text-[13px] font-bold text-sky-200">{f.path}</code>
                <span className="shrink-0 text-[11px] font-semibold text-[var(--dim)]">
                  {lines.toLocaleString("id-ID")} baris · {kb} KB
                </span>
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-[var(--dim)]">{f.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[#0a0f1e]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] px-3 py-2">
          <code className="min-w-0 flex-1 truncate text-[13px] font-bold text-amber-200">{selected.path}</code>
          <button
            type="button"
            aria-label={`Salin isi ${selected.path}`}
            onClick={async () => {
              const ok = await copyText(selected.content);
              setStatus(ok ? `✅ Isi ${selected.path} tersalin — tempel di VS Code.` : "❌ Gagal menyalin, pakai tombol Download file ini.");
            }}
            className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-black active:scale-95"
          >
            📋 Salin
          </button>
          <button
            type="button"
            aria-label={`Download file ${selected.path}`}
            onClick={() => {
              downloadBlob(
                new Blob([selected.content], { type: "text/plain;charset=utf-8" }),
                selected.path.split("/").pop() ?? "file.txt",
              );
              setStatus(`✅ ${selected.path} terunduh.`);
            }}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-black text-amber-950 active:scale-95"
          >
            ⬇️ Download file ini
          </button>
        </div>
        <pre className="max-h-80 overflow-auto p-3 text-[11px] leading-relaxed text-slate-200">
          <code>{selected.content}</code>
        </pre>
      </div>

      <p className="text-xs leading-relaxed text-[var(--dim)]">
        Catatan: backend <code className="text-sky-300">server/src/actions.ts</code> memakai SDK Muse untuk
        simpan progres ke SQLite, jadi versi jalan penuhnya di Muse. Di PC, frontend + engine-nya bebas
        dikembangkan di VS Code; backend mandiri (Express/Fastify + SQLite) adalah langkah berikutnya —
        rinciannya di README.md.
      </p>
    </div>
  );
}
