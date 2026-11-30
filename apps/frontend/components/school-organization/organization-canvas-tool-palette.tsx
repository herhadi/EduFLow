'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import {
  CircleDot,
  Hand,
  Minus,
  MousePointer2,
  Redo2,
  Save,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { ConnectorMap, Position } from './organization-model';

type Point = { x: number; y: number };
type OrganizationCanvasToolPaletteProps = {
  editing: boolean;
  drawTool: 'pan' | 'select' | 'line' | 'rect' | 'node';
  setDrawTool: Dispatch<SetStateAction<'pan' | 'select' | 'line' | 'rect' | 'node'>>;
  lineStartRef: MutableRefObject<Point | null>;
  linePointsRef: MutableRefObject<Point[]>;
  setLinePreview: Dispatch<SetStateAction<Point | null>>;
  setSelectedShapeId: Dispatch<SetStateAction<string | null>>;
  setSelectedCardId: Dispatch<SetStateAction<string | null>>;
  historyLength: number;
  futureLength: number;
  undoChange: () => void;
  redoChange: () => void;
  selectedShapeId: string | null;
  selectedCardId: string | null;
  rememberChange: () => void;
  connectorPositions: ConnectorMap;
  setConnectorPositions: Dispatch<SetStateAction<ConnectorMap>>;
  positions: Position[];
  setPositions: Dispatch<SetStateAction<Position[]>>;
  setNotice: Dispatch<SetStateAction<string>>;
  onSave: () => void;
  saving: boolean;
};

export function OrganizationCanvasToolPalette({
  editing,
  drawTool,
  setDrawTool,
  lineStartRef,
  linePointsRef,
  setLinePreview,
  setSelectedShapeId,
  setSelectedCardId,
  historyLength,
  futureLength,
  undoChange,
  redoChange,
  selectedShapeId,
  selectedCardId,
  rememberChange,
  connectorPositions,
  setConnectorPositions,
  positions,
  setPositions,
  setNotice,
  onSave,
  saving,
}: OrganizationCanvasToolPaletteProps) {
  if (!editing) return null;
  return (
    <div
      className="absolute right-3 top-3 z-40 flex flex-col items-center gap-1 rounded-xl border bg-card/95 p-1.5 shadow-lg backdrop-blur"
      onPointerDown={(event) => event.stopPropagation()}
      aria-label="Alat bagan"
    >
      <button
        type="button"
        onClick={() => {
          setDrawTool('pan');
          lineStartRef.current = null;
          linePointsRef.current = [];
          setLinePreview(null);
        }}
        title="Geser bagan"
        aria-pressed={drawTool === 'pan'}
        className={`rounded-lg p-2 ${drawTool === 'pan' ? 'bg-blue-600 text-white' : 'hover:bg-muted'}`}
      >
        <Hand size={18} />
      </button>
      <button
        type="button"
        onClick={() => {
          setDrawTool('select');
          lineStartRef.current = null;
          linePointsRef.current = [];
          setLinePreview(null);
        }}
        title="Pilih kartu"
        aria-pressed={drawTool === 'select'}
        className={`rounded-lg p-2 ${drawTool === 'select' ? 'bg-blue-600 text-white' : 'hover:bg-muted'}`}
      >
        <MousePointer2 size={18} />
      </button>
      <button
        type="button"
        onClick={() => {
          setDrawTool('line');
          lineStartRef.current = null;
          linePointsRef.current = [];
          setLinePreview(null);
          setSelectedShapeId(null);
          setSelectedCardId(null);
        }}
        title="Gambar konektor"
        aria-pressed={drawTool === 'line'}
        className={`rounded-lg p-2 ${drawTool === 'line' ? 'bg-blue-600 text-white' : 'hover:bg-muted'}`}
      >
        <Minus size={18} />
      </button>
      <button
        type="button"
        onClick={() => {
          setDrawTool('node');
          lineStartRef.current = null;
          linePointsRef.current = [];
          setLinePreview(null);
          setSelectedShapeId(null);
          setSelectedCardId(null);
        }}
        title="Buat node pada persilangan garis"
        aria-pressed={drawTool === 'node'}
        className={`rounded-lg p-2 ${drawTool === 'node' ? 'bg-blue-600 text-white' : 'hover:bg-muted'}`}
      >
        <CircleDot size={18} />
      </button>
      <button
        type="button"
        onClick={() => {
          setDrawTool('rect');
          lineStartRef.current = null;
          linePointsRef.current = [];
          setLinePreview(null);
        }}
        title="Tambah kartu jabatan"
        aria-pressed={drawTool === 'rect'}
        className={`rounded-lg p-2 ${drawTool === 'rect' ? 'bg-blue-600 text-white' : 'hover:bg-muted'}`}
      >
        <Square size={18} />
      </button>
      <span className="my-1 h-px w-7 bg-border" />
      <button
        type="button"
        disabled={!historyLength}
        onClick={undoChange}
        title="Undo"
        className="rounded-lg p-2 hover:bg-muted disabled:opacity-30"
      >
        <Undo2 size={18} />
      </button>
      <button
        type="button"
        disabled={!futureLength}
        onClick={redoChange}
        title="Redo"
        className="rounded-lg p-2 hover:bg-muted disabled:opacity-30"
      >
        <Redo2 size={18} />
      </button>
      <button
        type="button"
        disabled={!selectedShapeId && !selectedCardId}
        onClick={() => {
          if (selectedShapeId) {
            rememberChange();
            setConnectorPositions((items) => {
              const next = { ...items };
              delete next[selectedShapeId];
              // Junction dots are stored separately from their line. Keep a dot
              // only while at least one remaining line still uses that junction.
              for (const [nodeKey, node] of Object.entries(next)) {
                if (!nodeKey.startsWith('node:') || !node.start) continue;
                const stillConnected = Object.entries(next).some(
                  ([shapeKey, shape]) => {
                    if (
                      !shapeKey.startsWith('shape:') ||
                      !shape.start ||
                      !shape.end
                    )
                      return false;
                    const vertices = shape.points?.length
                      ? shape.points
                      : [shape.start, shape.end];
                    return vertices.some(
                      (point) =>
                        Math.hypot(
                          point.x - node.start!.x,
                          point.y - node.start!.y
                        ) < 1
                    );
                  }
                );
                if (!stillConnected) delete next[nodeKey];
              }
              return next;
            });
            setSelectedShapeId(null);
            setNotice(
              'Garis dan titik sambungan yang tidak lagi digunakan berhasil dihapus.'
            );
          } else if (selectedCardId?.startsWith('homeroom:')) {
            const id = selectedCardId.slice('homeroom:'.length);
            rememberChange();
            setConnectorPositions((items) => ({
              ...items,
              ['__homeroom_hidden__:' + id]: {
                ...items['__homeroom_hidden__:' + id],
                hidden: true,
              },
            }));
            setSelectedCardId(null);
          } else if (selectedCardId) {
            const target = positions.find((item) => item.id === selectedCardId);
            if (target && !target.locked) {
              rememberChange();
              setPositions((items) =>
                items.filter((item) => item.id !== target.id)
              );
              setSelectedCardId(null);
            }
          }
        }}
        title="Hapus pilihan"
        className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-30"
      >
        <Trash2 size={18} />
      </button>
      <span className="my-1 h-px w-7 bg-border" />
      <button
        type="button"
        onClick={onSave}
        disabled={saving}
        title={saving ? 'Menyimpan...' : 'Simpan tanpa keluar dari mode edit'}
        aria-label="Simpan perubahan dan tetap dalam mode edit"
        className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Save size={18} />
      </button>
    </div>
  );
}
