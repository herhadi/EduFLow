'use client';

import type { PointerEvent as ReactPointerEvent } from 'react';
import { Users } from 'lucide-react';
import { OrganizationProfileCard } from './organization-cards';
import type {
  ConnectorMap,
  OrganizationClass,
  Position,
} from './organization-model';

type OrganizationClassSectionProps = {
  classCards: OrganizationClass[];
  connectorPositions: ConnectorMap;
  positions: Position[];
  nodePositions: Map<string, { x: number; y: number }>;
  editing: boolean;
  selectedCardId: string | null;
  selectedCardIds: string[];
  expandedCardHeight: number;
  cardHeight: number;
  rowGap: number;
  columnGap: number;
  canvasWidth: number;
  cardWidth: number;
  studentPosition: { x?: number; y?: number };
  contentScale: number;
  beginCardPress: (
    event: ReactPointerEvent<HTMLDivElement>,
    item: Position
  ) => void;
};

export function OrganizationClassSection({
  classCards,
  connectorPositions,
  positions,
  nodePositions,
  editing,
  selectedCardId,
  selectedCardIds,
  expandedCardHeight,
  cardHeight,
  rowGap,
  columnGap,
  canvasWidth,
  cardWidth,
  studentPosition,
  contentScale,
  beginCardPress,
}: OrganizationClassSectionProps) {
  return (() => {
    const columns = Math.min(4, Math.max(1, classCards.length));
    const classRows = Math.ceil(classCards.length / columns);
    const classCardWidth = 220;
    const classCardHeight = cardHeight;
    const classGap = columnGap;
    const classRowGap = rowGap;
    const lastOrgY = Math.max(
      ...positions.map((item) => {
        const point = nodePositions.get(item.id);
        return point
          ? point.y +
              (editing && selectedCardId === item.id
                ? expandedCardHeight
                : cardHeight)
          : 0;
      }),
      0
    );
    const classTop = lastOrgY + rowGap - classCardHeight;
    const classItems = classCards
      .filter(
        (item) => !connectorPositions['__homeroom_hidden__:' + item.id]?.hidden
      )
      .map((item, index) => {
        const row = Math.floor(index / columns);
        const col = index % columns;
        const countInRow = Math.min(columns, classCards.length - row * columns);
        const rowWidth =
          countInRow * classCardWidth + Math.max(0, countInRow - 1) * classGap;
        const saved =
          connectorPositions['__homeroom_position__:' + item.id]?.start;
        const baseX =
          saved?.x ??
          (canvasWidth - rowWidth) / 2 + col * (classCardWidth + classGap);
        return {
          item,
          x: 950 + (baseX - 950) * (cardWidth / 220),
          y: saved?.y ?? classTop + row * classRowGap,
        };
      });
    const classBottom = classCards.length
      ? classTop + (classRows - 1) * classRowGap + classCardHeight
      : lastOrgY;
    const defaultY = Math.max(
      900,
      classBottom + (classCards.length ? 100 : 150)
    );
    const studentX = Number.isFinite(studentPosition.x)
      ? Number(studentPosition.x)
      : 840;
    const studentY = Math.max(
      Number.isFinite(studentPosition.y) ? Number(studentPosition.y) : defaultY,
      classBottom + (classCards.length ? 100 : 0)
    );
    const sx = 950 + (studentX - 950) * (cardWidth / 220);
    return (
      <>
        {classCards.length > 0 && (
          <>
            {classItems.map(({ item, x, y }) => (
              <div
                key={'homeroom-' + item.id}
                data-homeroom-card="true"
                onPointerDown={(event) =>
                  beginCardPress(event, {
                    id: 'homeroom:' + item.id,
                    title: 'Wali Kelas',
                    category: 'Wali Kelas',
                    sortOrder: 9998,
                  })
                }
                className={`absolute z-10 overflow-visible transition-shadow ${editing && selectedCardIds.includes('homeroom:' + item.id) ? 'ring-[3px] ring-blue-500 shadow-xl z-20' : editing ? 'ring-1 ring-dashed ring-slate-300' : 'hover:drop-shadow-lg'}`}
                style={{
                  left: x,
                  top: y,
                  width: cardWidth,
                  height: cardHeight,
                  boxSizing: 'border-box',
                  touchAction: 'none',
                  cursor: editing ? 'grab' : 'default',
                }}
              >
                <OrganizationProfileCard
                  data={{
                    title: 'Wali Kelas',
                    name: item.teacherName ?? 'Belum ditentukan',
                    detail: item.name,
                    nip: item.nip,
                    photoUrl: item.photoUrl,
                    accent: 'amber',
                  }}
                  avatarSize={cardHeight}
                  contentScale={contentScale}
                />
              </div>
            ))}
          </>
        )}
        <div
          data-org-card="true"
          onPointerDown={(event) =>
            beginCardPress(event, {
              id: '__students__',
              title: 'Peserta Didik',
              category: 'Peserta Didik',
              sortOrder: 9999,
              locked: true,
            })
          }
          style={{
            position: 'absolute',
            left: sx,
            top: studentY,
            width: cardWidth,
            height: cardHeight,
            touchAction: 'none',
            cursor: editing ? 'grab' : 'default',
          }}
          className={`z-10 rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-card to-orange-50 px-3 text-center shadow-[0_8px_24px_-12px_rgba(180,83,9,0.45)] dark:from-amber-950/40 dark:to-orange-950/30 ${cardHeight <= 70 ? 'py-1' : 'py-3'} ${editing && selectedCardId === '__students__' ? 'ring-2 ring-blue-500' : ''}`}
        >
          <Users
            size={cardHeight <= 70 ? 14 : 22}
            className="mx-auto mb-1 text-amber-600"
          />
          <p className="text-xs font-bold">PESERTA DIDIK</p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            Seluruh peserta didik
          </p>
          {editing && selectedCardId === '__students__' && (
            <p className="mt-1 text-[9px] font-bold text-blue-700 dark:text-blue-300">
              Hubungkan dengan garis manual
            </p>
          )}
        </div>
      </>
    );
  })();
}
