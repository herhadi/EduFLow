'use client';

import type { Dispatch, SetStateAction } from 'react';
import { Hand, Maximize2, Save, ZoomIn, ZoomOut } from 'lucide-react';

type OrganizationCanvasControlsProps = {
  editing: boolean;
  cardWidth: number;
  setCardWidth: Dispatch<SetStateAction<number>>;
  cardHeight: number;
  setCardHeight: Dispatch<SetStateAction<number>>;
  rowGap: number;
  setRowGap: Dispatch<SetStateAction<number>>;
  columnGap: number;
  setColumnGap: Dispatch<SetStateAction<number>>;
  zoom: number;
  setZoom: Dispatch<SetStateAction<number>>;
  setPan: Dispatch<SetStateAction<{ x: number; y: number }>>;
  onSave?: () => void;
  saving?: boolean;
};

export function OrganizationCanvasControls({
  editing,
  cardWidth,
  setCardWidth,
  cardHeight,
  setCardHeight,
  rowGap,
  setRowGap,
  columnGap,
  setColumnGap,
  zoom,
  setZoom,
  setPan,
  onSave,
  saving = false,
}: OrganizationCanvasControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card px-3 py-2">
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Hand size={14} />
        {editing
          ? 'Mode tangan: geser kanvas · scroll untuk pan, Ctrl/⌘ + scroll untuk zoom · pilih kartu untuk mengedit · alat kotak untuk menambah jabatan · alat garis: klik kartu asal, klik titik sudut bila perlu, lalu klik kartu tujuan.'
          : 'Geser kanvas dan gunakan zoom untuk melihat bagan. Garis wali kelas menampilkan seluruh rombel tahun ajaran aktif.'}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {editing && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            <label className="flex items-center gap-2">
              Lebar{' '}
              <input
                aria-label="Lebar kartu"
                type="range"
                min="260"
                max="440"
                step="10"
                value={cardWidth}
                onChange={(event) => setCardWidth(Number(event.target.value))}
                className="w-20"
              />
              <span className="w-7 tabular-nums">{cardWidth}</span>
            </label>
            <label className="flex items-center gap-2">
              Tinggi{' '}
              <input
                aria-label="Tinggi kartu"
                type="range"
                min="90"
                max="180"
                step="5"
                value={cardHeight}
                onChange={(event) => setCardHeight(Number(event.target.value))}
                className="w-20"
              />
              <span className="w-7 tabular-nums">{cardHeight}</span>
            </label>
            <label className="flex items-center gap-2">
              Jarak baris{' '}
              <input
                aria-label="Jarak vertikal antarbaris"
                type="range"
                min="140"
                max="500"
                step="10"
                value={rowGap}
                onChange={(event) => setRowGap(Number(event.target.value))}
                className="w-20"
              />
              <span className="w-7 tabular-nums">{rowGap}</span>
            </label>
            <label className="flex items-center gap-2">
              Jarak kolom{' '}
              <input
                aria-label="Jarak horizontal antarkolom"
                type="range"
                min="20"
                max="160"
                step="4"
                value={columnGap}
                onChange={(event) => setColumnGap(Number(event.target.value))}
                className="w-20"
              />
              <span className="w-7 tabular-nums">{columnGap}</span>
            </label>
          </div>
        )}
        {editing && onSave && (
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            title="Simpan tanpa keluar dari mode edit"
            aria-label="Simpan perubahan dan tetap dalam mode edit"
          >
            <Save size={15} />
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        )}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((v) => Math.min(1.5, v + 0.1))}
            className="rounded-lg border p-2 hover:bg-muted"
            title="Perbesar"
          >
            <ZoomIn size={16} />
          </button>
          <span className="min-w-12 text-center text-xs tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((v) => Math.max(0.35, v - 0.1))}
            className="rounded-lg border p-2 hover:bg-muted"
            title="Perkecil"
          >
            <ZoomOut size={16} />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 24 });
            }}
            className="rounded-lg border p-2 hover:bg-muted"
            title="Atur ulang tampilan"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
