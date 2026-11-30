import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { UserRound } from 'lucide-react';
import type { ConnectorMap, Position, Teacher } from './organization-model';

export type OrganizationCardData = {
  title: string;
  name: string;
  detail?: string | null;
  nip?: string | null;
  photoUrl?: string | null;
  accent: 'blue' | 'teal' | 'amber' | 'violet' | 'sky';
};

type ProfileCardProps = {
  data: OrganizationCardData;
  avatarSize: number;
  contentScale: number;
};

export function OrganizationProfileCard({
  data,
  avatarSize,
  contentScale,
}: ProfileCardProps) {
  const palette = {
    blue: {
      panel: 'border-blue-300 bg-blue-50/95 dark:border-blue-800 dark:bg-slate-900',
      bar: 'bg-blue-600',
      text: 'text-blue-700 dark:text-blue-300',
    },
    teal: {
      panel: 'border-teal-300 bg-teal-50/95 dark:border-teal-800 dark:bg-slate-900',
      bar: 'bg-teal-600',
      text: 'text-teal-700 dark:text-teal-300',
    },
    amber: {
      panel: 'border-amber-300 bg-amber-50/95 dark:border-amber-800 dark:bg-slate-900',
      bar: 'bg-amber-600',
      text: 'text-amber-700 dark:text-amber-300',
    },
    violet: {
      panel: 'border-violet-300 bg-violet-50/95 dark:border-violet-800 dark:bg-slate-900',
      bar: 'bg-violet-600',
      text: 'text-violet-700 dark:text-violet-300',
    },
    sky: {
      panel: 'border-sky-300 bg-sky-50/95 dark:border-sky-800 dark:bg-slate-900',
      bar: 'bg-sky-600',
      text: 'text-sky-700 dark:text-sky-300',
    },
  }[data.accent];

  return (
    <div className="relative h-full w-full overflow-visible">
      <div
        data-profile-card-panel="true"
        className={`absolute inset-y-0 overflow-hidden rounded-2xl border shadow-[0_8px_22px_-12px_rgba(15,23,42,0.38)] ${palette.panel}`}
        style={{ left: avatarSize * 0.36, right: 0 }}
      >
        <div className={`h-1.5 w-full ${palette.bar}`} />
        <div
          className="flex h-[calc(100%-6px)] min-w-0 flex-col justify-center text-left"
          style={{ paddingLeft: avatarSize * 0.72 + 12, paddingRight: 14 }}
        >
          <p
            className={`mb-1 line-clamp-2 font-extrabold uppercase leading-tight tracking-[0.09em] ${palette.text}`}
            style={{ fontSize: 8.5 * contentScale }}
          >
            {data.title}
          </p>
          <p
            className="break-words [overflow-wrap:anywhere] font-extrabold leading-tight text-slate-950 dark:text-white"
            style={{ fontSize: 12 * contentScale }}
          >
            {data.name}
          </p>
          {data.detail && (
            <p
              className="mt-0.5 truncate font-bold text-slate-600 dark:text-slate-300"
              style={{ fontSize: 9 * contentScale }}
            >
              {data.detail}
            </p>
          )}
          <p
            className="mt-1 truncate font-medium text-slate-500 dark:text-slate-400"
            style={{ fontSize: 8.5 * contentScale }}
          >
            NIP: {data.nip || '—'}
          </p>
        </div>
      </div>
      <div
        data-profile-avatar="true"
        className="absolute left-0 top-1/2 z-20 grid -translate-y-1/2 place-items-center rounded-full border-[5px] border-white bg-white p-1 shadow-[0_6px_18px_-4px_rgba(15,23,42,0.42)] ring-1 ring-slate-300 dark:border-slate-800 dark:bg-slate-800 dark:ring-slate-600"
        style={{
          width: avatarSize,
          height: avatarSize,
          minWidth: avatarSize,
          minHeight: avatarSize,
        }}
      >
        <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-gradient-to-br from-slate-200 to-slate-400 text-slate-700 dark:from-slate-600 dark:to-slate-800 dark:text-white">
          {data.photoUrl ? (
            <img
              src={data.photoUrl}
              alt={`Foto ${data.name}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <UserRound
              size={avatarSize * 0.48}
              strokeWidth={1.6}
              className="text-slate-500 dark:text-slate-300"
            />
          )}
        </div>
      </div>
    </div>
  );
}

type OrganizationNodeCardProps = {
  item: Position;
  data?: OrganizationCardData;
  children?: ReactNode;
  x: number;
  y: number;
  cardWidth: number;
  cardHeight: number;
  expandedCardHeight?: number;
  expanded?: boolean;
  editing: boolean;
  selected: boolean;
  selectedGroup?: boolean;
  contentScale: number;
  connectorPositions: ConnectorMap;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>, item: Position) => void;
};

export function OrganizationNodeCard({
  item,
  data,
  children,
  x,
  y,
  cardWidth,
  cardHeight,
  expandedCardHeight,
  expanded = false,
  editing,
  selected,
  selectedGroup = false,
  contentScale,
  connectorPositions,
  onPointerDown,
}: OrganizationNodeCardProps) {
  const height = editing && expanded && expandedCardHeight
    ? expandedCardHeight
    : cardHeight;

  return (
    <div
      data-org-card="true"
      data-homeroom-card={item.id.startsWith('homeroom:') ? 'true' : undefined}
      onPointerDown={(event) => onPointerDown(event, item)}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: cardWidth,
        height,
        boxSizing: 'border-box',
        touchAction: 'none',
        cursor: editing ? 'grab' : 'default',
      }}
      className={`org-print-node z-10 overflow-visible transition-shadow ${editing && selected ? 'ring-[3px] ring-blue-500 shadow-xl z-20' : editing ? 'ring-1 ring-dashed ring-slate-300' : 'hover:drop-shadow-lg'}`}
    >
      {(() => {
        // Snap hanya pada tiga sisi lurus panel kartu: atas, kanan, bawah.
        // Titik atas/bawah dihitung dari titik tengah lebar panel, bukan tengah
        // keseluruhan kartu/avatar, agar proporsional terhadap bidang panel.
        const panelLeft = data ? cardHeight * 0.36 : 0;
        const panelCenterX = (panelLeft + cardWidth) / 2;
        const anchors = [
          { id: 'top', x: panelCenterX, y: 0 },
          { id: 'right', x: cardWidth, y: height / 2 },
          { id: 'bottom', x: panelCenterX, y: height },
        ];
        const connected = new Set<string>();
        for (const [key, connector] of Object.entries(connectorPositions)) {
          if (!key.startsWith('shape:')) continue;
          const endpoints = [connector.start, connector.end].filter(
            (point): point is { x: number; y: number } => Boolean(point)
          );
          for (const anchor of anchors) {
            if (
              endpoints.some(
                (point) =>
                  Math.hypot(
                    point.x - (x + anchor.x),
                    point.y - (y + anchor.y)
                  ) < 2
              )
            ) connected.add(anchor.id);
          }
        }
        return anchors
          .filter((anchor) => editing || connected.has(anchor.id))
          .map((anchor) => (
            <span
              key={anchor.id}
              data-connector-port={anchor.id}
              data-canvas-x={x + anchor.x}
              data-canvas-y={y + anchor.y}
              style={{
                left: anchor.x,
                top: anchor.y,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-none absolute z-40 size-3 rounded-full border-2 border-white bg-blue-600 shadow"
            />
          ));
      })()}
      {data ? (
        <OrganizationProfileCard
          data={data}
          avatarSize={cardHeight}
          contentScale={contentScale}
        />
      ) : children}
      {editing && selectedGroup && (
        <span className="absolute right-1 top-0 z-30 rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold text-white shadow">
          Grup
        </span>
      )}
    </div>
  );
}

type CanvasCardProps = {
  item: Position;
  teachers: Teacher[];
  nodePositions: Map<string, { x: number; y: number }>;
  cardWidth: number;
  cardHeight: number;
  expandedCardHeight: number;
  editing: boolean;
  selectedCardId: string | null;
  selectedCardIds: string[];
  contentScale: number;
  connectorPositions: ConnectorMap;
  onCardPointerDown: (
    event: ReactPointerEvent<HTMLDivElement>,
    item: Position
  ) => void;
};

export function OrganizationCanvasCard({
  item,
  teachers,
  nodePositions,
  cardWidth,
  cardHeight,
  expandedCardHeight,
  editing,
  selectedCardId,
  selectedCardIds,
  contentScale,
  connectorPositions,
  onCardPointerDown,
}: CanvasCardProps) {
  const teacher = teachers.find((person) => person.id === item.teacherId);
  const name = item.personName ?? teacher?.name ?? 'Belum ditentukan';
  const point = nodePositions.get(item.id) ?? { x: 80, y: 80 };
  const accent =
    item.id === 'principal'
      ? 'blue'
      : item.category === 'Wakil Kepala Sekolah'
        ? 'teal'
        : item.category === 'Tenaga Kependidikan'
          ? 'amber'
          : item.category === 'Koordinator'
            ? 'violet'
            : 'sky';

  return (
    <OrganizationNodeCard
      item={item}
      data={{
        title: item.title || 'Jabatan belum diisi',
        name,
        nip: item.nip ?? teacher?.nip,
        photoUrl: teacher?.photoUrl ?? item.photoUrl,
        accent,
      }}
      x={950 + (point.x - 950) * (cardWidth / 220)}
      y={point.y}
      cardWidth={cardWidth}
      cardHeight={cardHeight}
      expandedCardHeight={expandedCardHeight}
      expanded={selectedCardId === item.id}
      editing={editing}
      selected={selectedCardIds.includes(item.id)}
      selectedGroup={selectedCardIds.length > 1 && selectedCardIds.includes(item.id)}
      contentScale={contentScale}
      connectorPositions={connectorPositions}
      onPointerDown={onCardPointerDown}
    />
  );
}
