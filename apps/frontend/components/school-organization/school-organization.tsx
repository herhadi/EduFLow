'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  ChevronDown,
  Check,
  ImagePlus,
  Users,
  X,
  Printer,
  FileDown,
  Save,
  UserRound,
} from 'lucide-react';
import { request, upload } from '../../lib/api-client';
import { getCurrentSessionUser } from '../../lib/session';
import { prepareProfilePhotoForUpload } from '../../lib/image-compression';
import { PrintPreview } from '../print/print-preview';
import { HomeroomCardEditor } from './homeroom-card-editor';
import { getOrganizationCardLayout, snapCardPosition } from './card-layout';
import { OrganizationCardEditor } from './organization-card-editor';
import { OrganizationConnectorLayer } from './organization-connector-layer';
import { OrganizationClassSection } from './organization-class-section';
import { OrganizationCanvasControls } from './organization-canvas-controls';
import { OrganizationCanvasToolPalette } from './organization-canvas-tool-palette';
import { buildOrganizationPrintMarkup } from './organization-print';
import { OrganizationCanvasCard } from './organization-cards';

import {
  normalizeConnectors,
  pruneJunctionNodes,
  shiftAttachedConnectors,
  type CardMove,
  type Connector,
  type ConnectorMap,
  type OrganizationClass,
  type OrganizationResponse,
  type Position,
  type Teacher,
  type UploadResponse,
} from './organization-model';

export function SchoolOrganization() {
  const [roles, setRoles] = useState<string[]>([]);
  useEffect(() => {
    setRoles(getCurrentSessionUser()?.roles ?? []);
  }, []);
  const canManage =
    (roles.includes('operator_sekolah') || roles.includes('super_admin')) &&
    !roles.includes('root');
  const [positions, setPositions] = useState<Position[]>([]);
  const [classCards, setClassCards] = useState<OrganizationClass[]>([]);
  const [schoolYearName, setSchoolYearName] = useState('');
  const [printMarkup, setPrintMarkup] = useState<string | null>(null);
  const [studentPosition, setStudentPosition] = useState<{
    x?: number;
    y?: number;
  }>({});
  const [connectorPositions, setConnectorPositions] = useState<ConnectorMap>(
    {}
  );
  const [drawTool, setDrawTool] = useState<'pan' | 'select' | 'line' | 'rect' | 'node'>(
    'pan'
  );
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const [history, setHistory] = useState<
    { positions: Position[]; connectors: typeof connectorPositions }[]
  >([]);
  const [future, setFuture] = useState<
    { positions: Position[]; connectors: typeof connectorPositions }[]
  >([]);
  const lineStartRef = useRef<{ x: number; y: number } | null>(null);
  const linePointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const [linePreview, setLinePreview] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [lineSnapActive, setLineSnapActive] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1200);
  const [canEditViewport, setCanEditViewport] = useState(true);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const canvasRef = useRef<HTMLDivElement | null>(null);

  // React may register wheel listeners as passive in some browser versions.
  // A native non-passive listener is required so canvas panning never scrolls the page.
  useEffect(() => {
    if (loading) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.ctrlKey || event.metaKey) {
        setZoom((value) =>
          Math.max(0.35, Math.min(1.5, value + (event.deltaY < 0 ? 0.05 : -0.05)))
        );
      } else {
        setPan((value) => ({
          x: value.x - event.deltaX,
          y: value.y - event.deltaY,
        }));
      }
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [loading]);
  const dragRef = useRef<{
    id: string | null;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const connectorMoveOriginRef = useRef<{
    key: string;
    points: Array<{ x: number; y: number }>;
    junctions: Array<{ key: string; point: { x: number; y: number } }>;
    connectors: ConnectorMap;
  } | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [cardWidth, setCardWidth] = useState(320);
  const [cardHeight, setCardHeight] = useState(100);
  const [rowGap, setRowGap] = useState(210);
  const [columnGap, setColumnGap] = useState(56);
  const previousRowGapRef = useRef(rowGap);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const pressRef = useRef<{
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    groupOrigins: Array<{ id: string; x: number; y: number }>;
    dragging: boolean;
  } | null>(null);
  const canvasWidth = 1900;
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 24 });
  const fitScale = Math.min(
    1,
    Math.max(0.12, (viewportWidth - 24) / canvasWidth)
  );
  const effectiveScale = fitScale * zoom;
  const printSourceRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await request<OrganizationResponse>('/school-organization');
      const connectorNode = data.positions.find(
        (item) => item.id === '__connectors__'
      );
      let parsedConnectors: ConnectorMap = {};
      try {
        const storedConnectors = connectorNode?.personName
          ? (JSON.parse(connectorNode.personName) as ConnectorMap)
          : {};
        parsedConnectors = normalizeConnectors(storedConnectors);
      } catch {
        parsedConnectors = {};
      }
      setConnectorPositions(parsedConnectors);
      const gradeOrder: Record<string, number> = {
        VII: 7,
        VIII: 8,
        IX: 9,
      };
      setClassCards(
        [...(data.classes ?? [])].sort((a, b) => {
          const gradeA = String(a.grade ?? a.name.match(/^(VII|VIII|IX)\b/i)?.[1] ?? '')
            .trim()
            .toUpperCase();
          const gradeB = String(b.grade ?? b.name.match(/^(VII|VIII|IX)\b/i)?.[1] ?? '')
            .trim()
            .toUpperCase();
          const rankA = gradeOrder[gradeA] ?? (Number(gradeA) || 99);
          const rankB = gradeOrder[gradeB] ?? (Number(gradeB) || 99);
          return rankA - rankB || a.name.localeCompare(b.name, 'id', { numeric: true });
        })
      );
      setSchoolYearName(data.schoolYear?.name ?? '');
      const studentNode = data.positions.find(
        (item) => item.id === '__students__'
      );
      setStudentPosition(
        studentNode ? { x: studentNode.x, y: studentNode.y } : {}
      );
      setPositions(
        data.positions.filter(
          (item) => item.id !== '__students__' && item.id !== '__connectors__'
        )
      );
      if (canManage)
        setTeachers(await request<Teacher[]>('/school-organization/teachers'));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat struktur organisasi.'
      );
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!editing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        lineStartRef.current = null;
        linePointsRef.current = [];
        setLinePreview(null);
        setLineSnapActive(false);
        setDrawTool('pan');
        setSelectedShapeId(null);
        setNotice('Aksi dibatalkan. Mode edit tetap aktif.');
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        selectedShapeId &&
        !target?.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        event.preventDefault();
        rememberChange();
        setConnectorPositions((items) => {
          const next = { ...items };
          delete next[selectedShapeId];
          return pruneJunctionNodes(next);
        });
        setSelectedShapeId(null);
        setNotice('Garis dan node yang tidak lagi menjadi persilangan telah dihapus.');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editing, load, selectedShapeId]);

  const previousGeometryRef = useRef({
    rowGap,
    columnGap,
    cardWidth,
    cardHeight,
  });
  useEffect(() => {
    const previous = previousGeometryRef.current;
    if (!editing) {
      previousGeometryRef.current = {
        rowGap,
        columnGap,
        cardWidth,
        cardHeight,
      };
      return;
    }
    if (
      previous.rowGap === rowGap &&
      previous.columnGap === columnGap &&
      previous.cardWidth === cardWidth &&
      previous.cardHeight === cardHeight
    )
      return;
    // Reflow by current visual rows/columns, never by sortOrder.
    const visual = positions.map((item) => ({
      item,
      point: nodePositions.get(item.id) ?? { x: item.x ?? 0, y: item.y ?? 0 },
    }));
    const rows: (typeof visual)[] = [];
    for (const entry of [...visual].sort((a, b) => a.point.y - b.point.y)) {
      let row = rows.find(
        (items) =>
          Math.abs(items[0].point.y - entry.point.y) <=
          Math.max(24, previous.cardHeight * 0.45)
      );
      if (!row) {
        row = [];
        rows.push(row);
      }
      row.push(entry);
    }
    rows.sort(
      (a, b) =>
        Math.min(...a.map((v) => v.point.y)) -
        Math.min(...b.map((v) => v.point.y))
    );
    const moves: CardMove[] = [];
    const nextPositions = positions.map((item) => {
      const entry = visual.find((value) => value.item.id === item.id)!;
      const rowIndex = rows.findIndex((row) =>
        row.some((value) => value.item.id === item.id)
      );
      const row = rows[rowIndex] ?? [entry];
      const sortedRow = [...row].sort((a, b) => a.point.x - b.point.x);
      const columnIndex = sortedRow.findIndex(
        (value) => value.item.id === item.id
      );
      const oldCenter = (sortedRow.length - 1) / 2;
      const nextPoint = {
        x:
          entry.point.x +
          (columnGap - previous.columnGap) * (columnIndex - oldCenter),
        y: entry.point.y + (rowGap - previous.rowGap) * rowIndex,
      };
      if (entry.point.x !== nextPoint.x || entry.point.y !== nextPoint.y) {
        moves.push({
          from: {
            x: 950 + (entry.point.x - 950) * (previous.cardWidth / 220),
            y: entry.point.y,
          },
          to: {
            x: 950 + (nextPoint.x - 950) * (cardWidth / 220),
            y: nextPoint.y,
          },
        });
      }
      return { ...item, x: nextPoint.x, y: nextPoint.y };
    });
    const oldWidth = previous.cardWidth,
      oldHeight = previous.cardHeight;
    const nextWidth = cardWidth,
      nextHeight = cardHeight;
    setConnectorPositions((items) => {
      let next = shiftAttachedConnectors(items, moves, oldWidth, oldHeight);
      // Scale connector geometry around each card's visual centre when card dimensions change.
      if (oldWidth !== nextWidth || oldHeight !== nextHeight) {
        const oldAnchors = positions.map((item) => {
          const p = nodePositions.get(item.id) ?? {
            x: item.x ?? 0,
            y: item.y ?? 0,
          };
          const oldLeft = 950 + (p.x - 950) * (oldWidth / 220);
          const nextLeft = 950 + (p.x - 950) * (nextWidth / 220);
          // Ikuti titik bantu yang sama dengan kartu: tengah panel (atas/bawah)
          // dan tengah sisi kanan. Jangan gunakan tengah seluruh kartu/avatar.
          const oldPanelCenterX = oldLeft + (oldHeight * 0.36 + oldWidth) / 2;
          const nextPanelCenterX =
            nextLeft + (nextHeight * 0.36 + nextWidth) / 2;
          return {
            old: [
              { x: oldPanelCenterX, y: p.y },
              { x: oldPanelCenterX, y: p.y + oldHeight },
              { x: oldLeft + oldWidth, y: p.y + oldHeight / 2 },
            ],
            next: [
              { x: nextPanelCenterX, y: p.y },
              { x: nextPanelCenterX, y: p.y + nextHeight },
              { x: nextLeft + nextWidth, y: p.y + nextHeight / 2 },
            ],
          };
        });
        next = Object.fromEntries(
          Object.entries(next).map(([key, connector]) => {
            if (!key.startsWith('shape:') || connector.type !== 'line')
              return [key, connector];
            const points = (
              connector.points?.length
                ? connector.points
                : [connector.start, connector.end].filter(
                    (p): p is { x: number; y: number } => Boolean(p)
                  )
            ).map((point) => {
              const candidates = oldAnchors.flatMap((card) =>
                card.old.map((anchor, index) => ({
                  old: anchor,
                  next: card.next[index],
                  distance: Math.hypot(anchor.x - point.x, anchor.y - point.y),
                }))
              );
              const best = candidates
                .filter((candidate) => candidate.distance < 35)
                .sort((a, b) => a.distance - b.distance)[0];
              return best
                ? {
                    x: point.x + best.next.x - best.old.x,
                    y: point.y + best.next.y - best.old.y,
                  }
                : point;
            });
            return [
              key,
              {
                ...connector,
                start: points[0],
                end: points[points.length - 1],
                points,
              },
            ];
          })
        );
      }
      return next;
    });
    if (moves.length) setPositions(nextPositions);
    previousGeometryRef.current = { rowGap, columnGap, cardWidth, cardHeight };
  }, [editing, rowGap, columnGap, cardWidth, cardHeight]);

  useEffect(() => {
    canvasRef.current?.style.setProperty('--org-card-width', `${cardWidth}px`);
    canvasRef.current?.style.setProperty(
      '--org-card-height',
      `${cardHeight}px`
    );
  }, [cardWidth, cardHeight]);

  useEffect(() => {
    if (loading) return;
    const updateViewport = () => {
      const width = canvasRef.current?.clientWidth ?? window.innerWidth;
      setViewportWidth(width);
      setCanEditViewport(window.innerWidth >= 768);
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    const observer =
      typeof ResizeObserver !== 'undefined' && canvasRef.current
        ? new ResizeObserver(updateViewport)
        : null;
    if (observer && canvasRef.current) observer.observe(canvasRef.current);
    return () => {
      window.removeEventListener('resize', updateViewport);
      observer?.disconnect();
    };
  }, [loading]);

  function rememberChange() {
    setHistory((items) => [
      ...items.slice(-49),
      {
        positions: structuredClone(positions),
        connectors: structuredClone(connectorPositions),
      },
    ]);
    setFuture([]);
  }

  function undoChange() {
    setHistory((items) => {
      if (!items.length) return items;
      const previous = items[items.length - 1];
      setFuture((next) =>
        [
          {
            positions: structuredClone(positions),
            connectors: structuredClone(connectorPositions),
          },
          ...next,
        ].slice(0, 50)
      );
      setPositions(previous.positions);
      setConnectorPositions(previous.connectors);
      setSelectedCardId(null);
      setSelectedShapeId(null);
      return items.slice(0, -1);
    });
  }

  function redoChange() {
    setFuture((items) => {
      if (!items.length) return items;
      const next = items[0];
      setHistory((past) =>
        [
          ...past,
          {
            positions: structuredClone(positions),
            connectors: structuredClone(connectorPositions),
          },
        ].slice(-50)
      );
      setPositions(next.positions);
      setConnectorPositions(next.connectors);
      setSelectedCardId(null);
      setSelectedShapeId(null);
      return items.slice(1);
    });
  }

  function addOrganizationCard() {
    rememberChange();
    const id = `custom-${crypto.randomUUID()}`;
    const occupied = new Set(
      positions.map((item) => {
        const point = nodePositions.get(item.id) ?? {
          x: item.x ?? 0,
          y: item.y ?? 0,
        };
        return `${Math.round((point.x - (canvasWidth - (4 * cardWidth + 3 * columnGap)) / 2) / (cardWidth + columnGap))}:${Math.round((point.y - 70) / rowGap)}`;
      })
    );
    let cell = 0;
    while (occupied.has(`${cell % 4}:${Math.floor(cell / 4)}`)) cell++;
    const x =
      (canvasWidth - (4 * cardWidth + 3 * columnGap)) / 2 +
      (cell % 4) * (cardWidth + columnGap);
    const y = 70 + Math.floor(cell / 4) * rowGap;
    setPositions((items) => [
      ...items,
      {
        id,
        title: 'Jabatan Baru',
        category: 'Jabatan Lainnya',
        sortOrder: items.length + 1,
        x,
        y,
      },
    ]);
    setSelectedCardId(id);
    setSelectedCardIds([id]);
    setSelectedShapeId(null);
    setDrawTool('select');
  }

  function update(id: string, patch: Partial<Position>) {
    rememberChange();
    setPositions((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  async function save(options: { keepEditing?: boolean } = {}) {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      // Persist the currently rendered coordinates for every card, including cards
      // that have never been dragged. This prevents the view-mode layout from
      // recalculating their positions with a different row gap after save.
      const persistedPositions = positions.map((item) => {
        const point = nodePositions.get(item.id);
        return { ...item, ...(point ? { x: point.x, y: point.y } : {}) };
      });
      const deepestOrgBottom = Math.max(
        0,
        ...positions.map((item) => {
          const point = nodePositions.get(item.id);
          return point ? point.y + cardHeight : 0;
        })
      );
      const classRows = Math.ceil(classCards.length / 4);
      const classSectionBottom = classCards.length
        ? deepestOrgBottom +
          rowGap -
          cardHeight +
          Math.max(0, classRows - 1) * rowGap +
          cardHeight
        : deepestOrgBottom;
      const defaultStudentY = Math.max(
        900,
        classSectionBottom + (classCards.length ? 100 : 150)
      );
      const studentNode: Position = {
        id: '__students__',
        title: 'Peserta Didik',
        category: 'Peserta Didik',
        sortOrder: 9999,
        locked: true,
        x: studentPosition.x ?? 840,
        y: studentPosition.y ?? defaultStudentY,
      };
      const connectorNode: Position = {
        id: '__connectors__',
        title: 'Pengaturan Konektor',
        category: 'Pengaturan',
        sortOrder: 10000,
        personName: JSON.stringify(connectorPositions),
        locked: true,
      };
      const result = await request<OrganizationResponse>(
        '/school-organization',
        {
          method: 'PUT',
          body: JSON.stringify({
            positions: [...persistedPositions, studentNode, connectorNode],
          }),
        }
      );
      const savedStudentNode = result.positions.find(
        (item) => item.id === '__students__'
      );
      const savedConnectorNode = result.positions.find(
        (item) => item.id === '__connectors__'
      );
      setConnectorPositions(
        savedConnectorNode?.personName
          ? normalizeConnectors(
              JSON.parse(savedConnectorNode.personName) as ConnectorMap
            )
          : {}
      );
      setStudentPosition(
        savedStudentNode ? { x: savedStudentNode.x, y: savedStudentNode.y } : {}
      );
      setPositions(
        result.positions.filter(
          (item) => item.id !== '__students__' && item.id !== '__connectors__'
        )
      );
      lineStartRef.current = null;
      linePointsRef.current = [];
      setLinePreview(null);
      if (!options.keepEditing) setEditing(false);
      setNotice(
        options.keepEditing
          ? 'Perubahan berhasil disimpan. Mode edit tetap aktif.'
          : 'Struktur organisasi berhasil disimpan.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan struktur organisasi.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function changePhoto(position: Position, file?: File) {
    if (!position.teacherId || !file) return;
    setUploadingId(position.id);
    setError('');
    setNotice('');
    try {
      const prepared = await prepareProfilePhotoForUpload(file);
      const response = await upload<UploadResponse>(
        `/school-organization/teachers/${position.teacherId}/photo`,
        prepared
      );
      const teacher = response.data;
      if (teacher) {
        setTeachers((items) =>
          items.map((item) =>
            item.id === teacher.id ? { ...item, ...teacher } : item
          )
        );
        setPositions((items) =>
          items.map((item) =>
            item.teacherId === teacher.id
              ? { ...item, photoUrl: teacher.photoUrl ?? null }
              : item
          )
        );
      }
      setNotice('Foto bagan dan foto profil akun berhasil diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui foto.');
    } finally {
      setUploadingId(null);
    }
  }

  async function updateHomeroomTeacher(classId: string, teacherId: string) {
    setError('');
    setNotice('');
    try {
      const response = await request<{
        data?: OrganizationClass;
        message?: string;
      }>(`/academic/classes/${classId}/homeroom-teacher`, {
        method: 'PATCH',
        body: JSON.stringify({ teacherId: teacherId || null }),
      });
      const teacher = teachers.find((item) => item.id === teacherId);
      setClassCards((items) =>
        items.map((item) =>
          item.id === classId
            ? {
                ...item,
                teacherId: teacher?.id ?? null,
                teacherName: teacher?.name ?? null,
                nip: teacher?.nip ?? null,
                photoUrl: teacher?.photoUrl ?? null,
              }
            : item
        )
      );
      setNotice(response.message ?? 'Wali kelas berhasil diperbarui.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui wali kelas.'
      );
    }
  }

  const expandedCardHeight = cardHeight;
  const contentScale = Math.max(
    0.65,
    Math.min(1.8, Math.min(cardWidth / 220, cardHeight / 100))
  );
  const photoHeight = Math.max(32, 78 * contentScale);
  const photoWidth = (photoHeight * 2) / 3;
  const contentGap = Math.max(6, 12 * contentScale);
  const contentPadding = Math.max(4, 10 * contentScale);
  const [cardEditorId, setCardEditorId] = useState<string | null>(null);
  const [homeroomEditorId, setHomeroomEditorId] = useState<string | null>(null);

  const nodePositions = useMemo(() => {
    const layout = getOrganizationCardLayout(positions, {
      canvasWidth,
      cardWidth,
      cardHeight,
      rowGap,
      columnGap,
      editing,
    });
    return layout.positions;
  }, [
    positions,
    editing,
    rowGap,
    columnGap,
    cardWidth,
    cardHeight,
    canvasWidth,
  ]);

  const canvasHeight = useMemo(() => {
    const deepestOrgBottom = Math.max(
      0,
      ...positions.map((item) => {
        const point = nodePositions.get(item.id);
        return point
          ? point.y +
              (editing && selectedCardId === item.id
                ? expandedCardHeight
                : cardHeight)
          : 0;
      })
    );
    const classRows = Math.ceil(classCards.length / 4);
    const classSectionBottom = classCards.length
      ? deepestOrgBottom +
        rowGap -
        cardHeight +
        Math.max(0, classRows - 1) * rowGap +
        cardHeight +
        100
      : deepestOrgBottom;
    const studentBottom =
      Math.max(
        studentPosition.y ?? 0,
        classSectionBottom + (classCards.length ? 100 : 0)
      ) + cardHeight;
    return Math.max(
      900,
      Math.ceil(Math.max(classSectionBottom, studentBottom) + 260)
    );
  }, [
    positions,
    nodePositions,
    editing,
    selectedCardId,
    expandedCardHeight,
    cardHeight,
    classCards.length,
    studentPosition.y,
  ]);

  function movePosition(id: string, x: number, y: number) {
    const next = { x: Math.max(0, x), y: Math.max(0, y) };
    const previous = id.startsWith('homeroom:')
      ? cardPoint(id)
      : id === '__students__'
        ? { x: studentPosition.x ?? 840, y: studentPosition.y ?? 900 }
        : nodePositions.get(id);
    if (previous) {
      const toCanvas = (point: { x: number; y: number }) => ({
        x: 950 + (point.x - 950) * (cardWidth / 220),
        y: point.y,
      });
      setConnectorPositions((items) =>
        shiftAttachedConnectors(
          items,
          [{ from: toCanvas(previous), to: toCanvas(next) }],
          cardWidth,
          cardHeight
        )
      );
    }
    if (id.startsWith('homeroom:')) {
      const key = '__homeroom_position__:' + id.slice('homeroom:'.length);
      setConnectorPositions((items) => ({
        ...items,
        [key]: { ...items[key], start: next },
      }));
    } else if (id === '__students__') setStudentPosition(next);
    else
      setPositions((items) =>
        items.map((item) => (item.id === id ? { ...item, ...next } : item))
      );
  }

  function onCanvasPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (
      editing &&
      drawTool === 'rect' &&
      !target.closest('button,[data-org-card],[data-connector-handle]')
    ) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        const point = {
          x: Math.max(0, (event.clientX - rect.left - pan.x) / effectiveScale),
          y: Math.max(0, (event.clientY - rect.top - pan.y) / effectiveScale),
        };
        addOrganizationCard();
      }
      return;
    }
    if (
      editing &&
      drawTool === 'node' &&
      !target.closest('button,[data-connector-handle]')
    ) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const click = {
        x: (event.clientX - rect.left - pan.x) / effectiveScale,
        y: (event.clientY - rect.top - pan.y) / effectiveScale,
      };
      const segments: Array<{
        key: string;
        index: number;
        a: { x: number; y: number };
        b: { x: number; y: number };
      }> = [];
      for (const [key, connector] of Object.entries(connectorPositions)) {
        if (!key.startsWith('shape:') || connector.type !== 'line') continue;
        const vertices = connector.points?.length
          ? connector.points
          : [connector.start, connector.end].filter(
              (value): value is { x: number; y: number } => Boolean(value)
            );
        for (let index = 0; index < vertices.length - 1; index++)
          segments.push({ key, index, a: vertices[index], b: vertices[index + 1] });
      }
      const intersections: Array<{
        point: { x: number; y: number };
        first: typeof segments[number];
        second: typeof segments[number];
      }> = [];
      for (let i = 0; i < segments.length; i++) {
        for (let j = i + 1; j < segments.length; j++) {
          const a = segments[i], b = segments[j];
          if (a.key === b.key) continue;
          const aVertical = Math.abs(a.a.x - a.b.x) < 1;
          const bVertical = Math.abs(b.a.x - b.b.x) < 1;
          if (aVertical === bVertical) continue;
          const vertical = aVertical ? a : b;
          const horizontal = aVertical ? b : a;
          const point = { x: vertical.a.x, y: horizontal.a.y };
          const withinV =
            point.y >= Math.min(vertical.a.y, vertical.b.y) - 1 &&
            point.y <= Math.max(vertical.a.y, vertical.b.y) + 1;
          const withinH =
            point.x >= Math.min(horizontal.a.x, horizontal.b.x) - 1 &&
            point.x <= Math.max(horizontal.a.x, horizontal.b.x) + 1;
          if (withinV && withinH && Math.hypot(point.x-click.x, point.y-click.y) <= 22)
            intersections.push({ point, first: a, second: b });
        }
      }
      const hit = intersections.sort(
        (a,b) => Math.hypot(a.point.x-click.x,a.point.y-click.y) -
                 Math.hypot(b.point.x-click.x,b.point.y-click.y)
      )[0];
      if (!hit) {
        setNotice('Tidak ada persilangan garis di dekat klik. Node hanya dapat dibuat pada pertemuan dua garis.');
        return;
      }
      rememberChange();
      setConnectorPositions((items) => {
        const next = { ...items };
        for (const segment of [hit.first, hit.second]) {
          const shape = next[segment.key];
          if (!shape) continue;
          const vertices = shape.points?.length
            ? [...shape.points]
            : [shape.start, shape.end].filter(
                (value): value is { x: number; y: number } => Boolean(value)
              );
          if (!vertices.some((value) => Math.hypot(value.x-hit.point.x,value.y-hit.point.y)<1))
            vertices.splice(segment.index + 1, 0, hit.point);
          next[segment.key] = {
            ...shape,
            start: vertices[0],
            end: vertices[vertices.length - 1],
            points: vertices,
          };
        }
        next['node:' + Math.round(hit.point.x) + ':' + Math.round(hit.point.y)] = {
          type: 'line', start: hit.point, end: hit.point, points: [hit.point, hit.point],
        };
        return next;
      });
      setDrawTool('select');
      setNotice('Node persilangan berhasil dibuat dan menghubungkan kedua garis.');
      return;
    }
    if (
      editing &&
      drawTool === 'line' &&
      !target.closest('button,[data-connector-handle]')
    ) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      let point = {
        x: Math.max(0, (event.clientX - rect.left - pan.x) / effectiveScale),
        y: Math.max(0, (event.clientY - rect.top - pan.y) / effectiveScale),
      };
      const cardElement = target.closest<HTMLElement>(
        '[data-org-card],[data-homeroom-card]'
      );
      // Gunakan koordinat titik bantu yang benar-benar dirender kartu.
      // Jangan hitung ulang dari batas seluruh kartu karena panel bergeser
      // akibat avatar dan titik tengahnya tidak sama dengan tengah kartu.
      const cardSnap = cardElement
        ? Array.from(
            cardElement.querySelectorAll<HTMLElement>('[data-connector-port]')
          )
            .map((port) => ({
              x: Number(port.dataset.canvasX),
              y: Number(port.dataset.canvasY),
            }))
            .filter((anchor) => Number.isFinite(anchor.x) && Number.isFinite(anchor.y))
            .sort(
              (a, b) =>
                Math.hypot(a.x - point.x, a.y - point.y) -
                Math.hypot(b.x - point.x, b.y - point.y)
            )[0] ?? null
        : null;
      let lineSnap: {
        point: { x: number; y: number };
        distance: number;
        key: string;
        segment: number;
        matches: Array<{ key: string; segment: number }>;
      } | null = null;
      const snapCandidates: Array<{
        point: { x: number; y: number };
        distance: number;
        key: string;
        segment: number;
      }> = [];
      const lineSegments: Array<{
        a: { x: number; y: number };
        b: { x: number; y: number };
        key: string;
        segment: number;
      }> = [];
      if (!cardSnap) {
        for (const [key, connector] of Object.entries(connectorPositions)) {
          if (!key.startsWith('shape:') || connector.type !== 'line') continue;
          const vertices = connector.points?.length
            ? connector.points
            : [connector.start, connector.end].filter(
                (value): value is { x: number; y: number } => Boolean(value)
              );
          for (let index = 0; index < vertices.length - 1; index++) {
            const a = vertices[index];
            const b = vertices[index + 1];
            lineSegments.push({ a, b, key, segment: index });
            const vx = b.x - a.x;
            const vy = b.y - a.y;
            const lengthSquared = vx * vx + vy * vy;
            const ratio = lengthSquared
              ? Math.max(
                  0,
                  Math.min(
                    1,
                    ((point.x - a.x) * vx + (point.y - a.y) * vy) /
                      lengthSquared
                  )
                )
              : 0;
            const projected = { x: a.x + ratio * vx, y: a.y + ratio * vy };
            const distance = Math.hypot(
              projected.x - point.x,
              projected.y - point.y
            );
            if (distance <= 16)
              snapCandidates.push({
                point: projected,
                distance,
                key,
                segment: index,
              });
          }
        }
        // A click near a geometric crossing should snap to the crossing itself,
        // not merely to whichever of the two lines happens to be closer.
        for (let first = 0; first < lineSegments.length; first++) {
          const a = lineSegments[first];
          for (let second = first + 1; second < lineSegments.length; second++) {
            const b = lineSegments[second];
            const aVertical = Math.abs(a.a.x - a.b.x) < 1;
            const bVertical = Math.abs(b.a.x - b.b.x) < 1;
            if (aVertical === bVertical) continue;
            const vertical = aVertical ? a : b;
            const horizontal = aVertical ? b : a;
            const intersection = {
              x: vertical.a.x,
              y: horizontal.a.y,
            };
            const withinVertical =
              intersection.y >= Math.min(vertical.a.y, vertical.b.y) - 1 &&
              intersection.y <= Math.max(vertical.a.y, vertical.b.y) + 1;
            const withinHorizontal =
              intersection.x >= Math.min(horizontal.a.x, horizontal.b.x) - 1 &&
              intersection.x <= Math.max(horizontal.a.x, horizontal.b.x) + 1;
            if (withinVertical && withinHorizontal) {
              const distance = Math.hypot(
                intersection.x - point.x,
                intersection.y - point.y
              );
              if (distance <= 16)
                snapCandidates.push({
                  point: intersection,
                  distance,
                  key: vertical.key,
                  segment: vertical.segment,
                });
            }
          }
        }
        snapCandidates.sort((a, b) => a.distance - b.distance);
        const closest = snapCandidates[0];
        if (closest) {
          const matches = lineSegments
            .filter((segment) => {
              const vx = segment.b.x - segment.a.x;
              const vy = segment.b.y - segment.a.y;
              const lengthSquared = vx * vx + vy * vy;
              const ratio = lengthSquared
                ? Math.max(
                    0,
                    Math.min(
                      1,
                      ((closest.point.x - segment.a.x) * vx +
                        (closest.point.y - segment.a.y) * vy) /
                        lengthSquared
                    )
                  )
                : 0;
              const projected = {
                x: segment.a.x + ratio * vx,
                y: segment.a.y + ratio * vy,
              };
              return (
                Math.hypot(
                  projected.x - closest.point.x,
                  projected.y - closest.point.y
                ) < 1
              );
            })
            .map(({ key, segment }) => ({ key, segment }))
            .sort((a, b) =>
              a.key === b.key ? b.segment - a.segment : a.key.localeCompare(b.key)
            );
          lineSnap = { ...closest, matches };
        }
      }
      if (cardSnap) {
        point = cardSnap;
      } else if (lineSnap) {
        point = {
          x: Math.round(lineSnap.point.x / 5) * 5,
          y: Math.round(lineSnap.point.y / 5) * 5,
        };
      }
      if (cardSnap || lineSnap) {
        if (!linePointsRef.current.length) {
          linePointsRef.current = [point];
          lineStartRef.current = point;
          setLinePreview(point);
          setNotice(
            lineSnap
              ? 'Titik awal menempel pada garis yang sudah ada. Klik titik sudut, lalu klik kartu atau garis tujuan.'
              : 'Titik awal terpasang pada titik bantu kartu. Klik titik sudut, lalu klik kartu atau garis tujuan.'
          );
        } else {
          const aligned = [...linePointsRef.current];
          const last = aligned[aligned.length - 1];
          const dx = Math.abs(point.x - last.x);
          const dy = Math.abs(point.y - last.y);
          // Correct small auto-alignment offsets by moving the last corner onto
          // the exact destination axis instead of leaving a short overshooting stub.
          if (dx <= 16 && dy > 5) last.x = point.x;
          else if (dy <= 16 && dx > 5) last.y = point.y;
          else if (dx > 5 && dy > 5) {
            const beforeLast =
              aligned.length > 1 ? aligned[aligned.length - 2] : null;
            const previousWasHorizontal = beforeLast
              ? Math.abs(last.x - beforeLast.x) >=
                Math.abs(last.y - beforeLast.y)
              : true;
            aligned.push(
              previousWasHorizontal
                ? { x: point.x, y: last.y }
                : { x: last.x, y: point.y }
            );
          }
          // Remove duplicate and redundant collinear vertices for a clean path.
          const points = [...aligned, point]
            .filter(
              (vertex, index, list) =>
                index === 0 ||
                Math.hypot(
                  vertex.x - list[index - 1].x,
                  vertex.y - list[index - 1].y
                ) > 1
            )
            .filter((vertex, index, list) => {
              if (index === 0 || index === list.length - 1) return true;
              const before = list[index - 1];
              const after = list[index + 1];
              return (
                Math.abs(
                  (vertex.x - before.x) * (after.y - vertex.y) -
                    (vertex.y - before.y) * (after.x - vertex.x)
                ) > 1
              );
            });
          rememberChange();
          const key = 'shape:' + crypto.randomUUID();
          setConnectorPositions((items) => {
            const next = { ...items };
            if (lineSnap) {
              const junction = {
                x: lineSnap.point.x,
                y: lineSnap.point.y,
              };
              for (const match of lineSnap.matches) {
                const existing = next[match.key];
                if (!existing) continue;
                const vertices = existing.points?.length
                  ? [...existing.points]
                  : [existing.start, existing.end].filter(
                      (p): p is { x: number; y: number } => Boolean(p)
                    );
                if (
                  !vertices.some(
                    (p) => Math.hypot(p.x - junction.x, p.y - junction.y) < 1
                  )
                )
                  vertices.splice(match.segment + 1, 0, junction);
                next[match.key] = {
                  ...existing,
                  start: vertices[0],
                  end: vertices[vertices.length - 1],
                  points: vertices,
                };
              }
              next[
                'node:' +
                  Math.round(junction.x) +
                  ':' +
                  Math.round(junction.y)
              ] = {
                type: 'line',
                start: junction,
                end: junction,
                points: [junction, junction],
              };
            }
            next[key] = { type: 'line', start: points[0], end: point, points };
            return next;
          });
          setSelectedShapeId(key);
          setSelectedCardId(null);
          linePointsRef.current = [];
          lineStartRef.current = null;
          setLinePreview(null);
          setDrawTool('select');
          setNotice(
            lineSnap
              ? 'Garis berhasil menempel pada garis yang sudah ada.'
              : 'Garis berhasil terhubung dengan auto alignment.'
          );
        }
      } else if (!linePointsRef.current.length) {
        setNotice('Mulai garis dengan mengeklik sisi kartu asal.');
      } else {
        const previous =
          linePointsRef.current[linePointsRef.current.length - 1];
        const dx = Math.abs(point.x - previous.x);
        const dy = Math.abs(point.y - previous.y);
        if (dx <= 24) point.x = previous.x;
        else if (dy <= 24) point.y = previous.y;
        else {
          const beforePrevious =
            linePointsRef.current.length > 1
              ? linePointsRef.current[linePointsRef.current.length - 2]
              : null;
          const horizontal = beforePrevious
            ? Math.abs(previous.x - beforePrevious.x) >=
              Math.abs(previous.y - beforePrevious.y)
            : true;
          if (horizontal) point.y = previous.y;
          else point.x = previous.x;
        }
        point = {
          x: Math.round(point.x / 5) * 5,
          y: Math.round(point.y / 5) * 5,
        };
        linePointsRef.current = [...linePointsRef.current, point];
        lineStartRef.current = point;
        setLinePreview(point);
      }
      return;
    }
    if (
      editing &&
      drawTool === 'pan' &&
      !target.closest('button,[data-connector-handle]')
    ) {
      dragRef.current = {
        id: null,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: 0,
        originY: 0,
        panX: pan.x,
        panY: pan.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    const endpoint = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-connector-handle]'
    );
    if (endpoint) {
      const key = endpoint.dataset.connectorKey!;
      const end = endpoint.dataset.connectorEnd as 'start' | 'end';
      rememberChange();
      dragRef.current = {
        id: `connector:${key}:${end}`,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: 0,
        originY: 0,
        panX: pan.x,
        panY: pan.y,
      };
      (event.target as Element).setPointerCapture(event.pointerId);
      event.stopPropagation();
      return;
    }
    if (
      (event.target as HTMLElement).closest(
        '[data-org-card],[data-homeroom-card]'
      )
    )
      return;
    dragRef.current = {
      id: null,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: 0,
      originY: 0,
      panX: pan.x,
      panY: pan.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onCanvasPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.id?.startsWith('connector:')) {
      const separator = drag.id.lastIndexOf(':');
      const key = drag.id.slice('connector:'.length, separator);
      const end = drag.id.slice(separator + 1);
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (end === 'move') {
        const origin = connectorMoveOriginRef.current;
        if (!origin || origin.key !== key) return;
        const dx = (event.clientX - drag.startX) / effectiveScale;
        const dy = (event.clientY - drag.startY) / effectiveScale;
        const movedJunctions = origin.junctions.map((junction) => ({
          key: junction.key,
          old: junction.point,
          next: { x: junction.point.x + dx, y: junction.point.y + dy },
        }));
        setConnectorPositions(() => {
          const next: ConnectorMap = { ...origin.connectors };
          for (const [shapeKey, shape] of Object.entries(origin.connectors)) {
            if (!shapeKey.startsWith('shape:') || shape.type !== 'line') continue;
            const original = shapeKey === key
              ? origin.points
              : (shape.points?.length ? shape.points : [shape.start, shape.end].filter(
                  (point): point is { x: number; y: number } => Boolean(point)
                ));
            const points =
              shapeKey === key && original.length === 2
                ? [
                    { ...original[0] },
                    { x: original[0].x + dx, y: original[0].y + dy },
                    { x: original[1].x + dx, y: original[1].y + dy },
                    { ...original[1] },
                  ]
                : original.map((point, index) => {
                    if (shapeKey === key)
                      return index === 0 || index === original.length - 1
                        ? { ...point }
                        : { x: point.x + dx, y: point.y + dy };
                    const junction = movedJunctions.find((item) =>
                      Math.hypot(point.x - item.old.x, point.y - item.old.y) < 1
                    );
                    return junction ? { ...junction.next } : { ...point };
                  });
            if (shapeKey === key || movedJunctions.some((junction) =>
              original.some((point) =>
                Math.hypot(point.x - junction.old.x, point.y - junction.old.y) < 1
              )
            )) {
              next[shapeKey] = {
                ...shape,
                start: points[0],
                end: points[points.length - 1],
                points,
              };
            }
          }
          for (const junction of movedJunctions)
            next[junction.key] = {
              ...origin.connectors[junction.key],
              start: junction.next,
              end: junction.next,
              points: [junction.next, junction.next],
            };
          return next;
        });
        return;
      }
      const endpoint = end as 'start' | 'end';
      let x = Math.max(0, (event.clientX - rect.left - pan.x) / effectiveScale);
      let y = Math.max(0, (event.clientY - rect.top - pan.y) / effectiveScale);
      const anchors = Array.from(
        canvasRef.current?.querySelectorAll<HTMLElement>('[data-connector-port]') ?? []
      ).map((port) => ({
        x: Number(port.dataset.canvasX),
        y: Number(port.dataset.canvasY),
      })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
      const nearest = anchors
        .map((point) => ({
          point,
          distance: Math.hypot(point.x - x, point.y - y),
        }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (nearest && nearest.distance <= 34) ({ x, y } = nearest.point);
      setConnectorPositions((items) => {
        const connector = items[key];
        if (!connector) return items;
        const points = connector.points
          ? [...connector.points]
          : [connector.start ?? { x, y }, connector.end ?? { x, y }];
        const index = endpoint === 'start' ? 0 : points.length - 1;
        const oldPoint = points[index];
        points[index] = { x, y };
        const linkedNode = Object.entries(items).find(
          ([nodeKey, node]) =>
            nodeKey.startsWith('node:') &&
            node.start &&
            Math.hypot(node.start.x - oldPoint.x, node.start.y - oldPoint.y) < 1
        );
        const next: ConnectorMap = {
          ...items,
          [key]: {
            ...connector,
            [endpoint]: { x, y },
            ...(connector.points ? { points } : {}),
          },
        };
        if (linkedNode) {
          const [nodeKey] = linkedNode;
          for (const [shapeKey, shape] of Object.entries(items)) {
            if (!shapeKey.startsWith('shape:') || shapeKey === key || shape.type !== 'line') continue;
            const vertices = shape.points?.length
              ? [...shape.points]
              : [shape.start, shape.end].filter(
                  (point): point is { x: number; y: number } => Boolean(point)
                );
            let changed = false;
            const updated = vertices.map((point) => {
              if (Math.hypot(point.x - oldPoint.x, point.y - oldPoint.y) >= 1)
                return point;
              changed = true;
              return { x, y };
            });
            if (changed)
              next[shapeKey] = {
                ...shape,
                start: updated[0],
                end: updated[updated.length - 1],
                points: updated,
              };
          }
          next[nodeKey] = {
            ...items[nodeKey],
            start: { x, y },
            end: { x, y },
            points: [{ x, y }, { x, y }],
          };
        }
        return next;
      });
    } else if (drag.id) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      movePosition(
        drag.id,
        drag.originX + (event.clientX - drag.startX) / effectiveScale,
        drag.originY + (event.clientY - drag.startY) / effectiveScale
      );
    } else
      setPan({
        x: drag.panX + event.clientX - drag.startX,
        y: drag.panY + event.clientY - drag.startY,
      });
  }

  function cardPoint(id: string) {
    if (id.startsWith('homeroom:')) {
      const classId = id.slice('homeroom:'.length);
      const saved =
        connectorPositions['__homeroom_position__:' + classId]?.start;
      if (saved) return saved;
      const visible = classCards.filter(
        (item) => !connectorPositions['__homeroom_hidden__:' + item.id]?.hidden
      );
      const index = visible.findIndex((item) => item.id === classId);
      const columns = Math.min(4, Math.max(1, visible.length));
      const row = Math.floor(index / columns),
        col = index % columns;
      const count = Math.min(columns, visible.length - row * columns);
      const rowWidth = count * 220 + Math.max(0, count - 1) * columnGap;
      const deepestBottom = Math.max(
        0,
        ...positions.map(
          (item) => (nodePositions.get(item.id)?.y ?? 0) + cardHeight
        )
      );
      return {
        x: (canvasWidth - rowWidth) / 2 + col * (220 + columnGap),
        y: deepestBottom + rowGap - cardHeight + row * rowGap,
      };
    }
    if (id === '__students__')
      return { x: studentPosition.x ?? 840, y: studentPosition.y ?? 900 };
    return nodePositions.get(id) ?? { x: 80, y: 80 };
  }
  function beginCardPress(
    event: ReactPointerEvent<HTMLElement>,
    item: Position
  ) {
    if (
      !editing ||
      drawTool === 'pan' ||
      drawTool === 'line' ||
      drawTool === 'rect' ||
      drawTool === 'node' ||
      (event.target as HTMLElement).closest('button,input,select')
    )
      return;
    event.stopPropagation();
    event.preventDefault();
    let group = selectedCardIds.includes(item.id) ? selectedCardIds : [item.id];
    if (event.shiftKey) {
      pressRef.current = null;
      setCardEditorId(null);
      setHomeroomEditorId(null);
      group = selectedCardIds.includes(item.id)
        ? selectedCardIds.filter((id) => id !== item.id)
        : [...selectedCardIds, item.id];
      setSelectedCardIds(group);
      setSelectedCardId(group[group.length - 1] ?? null);
      return;
    }
    if (!selectedCardIds.includes(item.id)) {
      group = [item.id];
      setSelectedCardIds(group);
    }
    const groupOrigins = group.map((id) => ({ id, ...cardPoint(id) }));
    const point = cardPoint(item.id);
    pressRef.current = {
      id: item.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: point.x,
      originY: point.y,
      groupOrigins,
      dragging: false,
    };
    canvasRef.current?.setPointerCapture(event.pointerId);
  }
  function moveCardPress(event: ReactPointerEvent<HTMLDivElement>) {
    const press = pressRef.current;
    if (!press || press.pointerId !== event.pointerId) return;
    const dx = event.clientX - press.startX,
      dy = event.clientY - press.startY;
    if (!press.dragging && Math.hypot(dx, dy) > 5) {
      press.dragging = true;
      rememberChange();
      setSelectedCardId(null);
    }
    if (!press.dragging) return;
    let targetX = press.originX + dx / (effectiveScale * (cardWidth / 220));
    let targetY = press.originY + dy / effectiveScale;
    const movingIds = new Set(press.groupOrigins.map((item) => item.id));
    const candidates = [
      ...positions
        .filter((item) => !movingIds.has(item.id))
        .map((item) => ({ ...cardPoint(item.id) })),
      ...classCards
        .filter((item) => !movingIds.has('homeroom:' + item.id))
        .map((item) => cardPoint('homeroom:' + item.id)),
    ];
    const nearestDelta = (values: number[], anchors: number[]) => {
      let best = 0,
        distance = 13;
      for (const value of values)
        for (const anchor of anchors) {
          const delta = anchor - value;
          if (Math.abs(delta) < distance) {
            best = delta;
            distance = Math.abs(delta);
          }
        }
      return best;
    };
    targetX += nearestDelta(
      [targetX, targetX + 110, targetX + 220],
      candidates.flatMap((item) => [item.x, item.x + 110, item.x + 220])
    );
    targetY += nearestDelta(
      [targetY, targetY + cardHeight / 2, targetY + cardHeight],
      candidates.flatMap((item) => [
        item.y,
        item.y + cardHeight / 2,
        item.y + cardHeight,
      ])
    );
    const deltaX = targetX - press.originX,
      deltaY = targetY - press.originY;
    press.groupOrigins.forEach((origin) =>
      movePosition(origin.id, origin.x + deltaX, origin.y + deltaY)
    );
  }
  function endCardPress(event: ReactPointerEvent<HTMLDivElement>) {
    const press = pressRef.current;
    if (!press || press.pointerId !== event.pointerId) return;
    if (!press.dragging) {
      setSelectedCardId(press.id);
      if (press.id.startsWith('homeroom:')) {
        setCardEditorId(null);
        setHomeroomEditorId(press.id.slice('homeroom:'.length));
      } else {
        setHomeroomEditorId(null);
        setCardEditorId(press.id !== '__students__' ? press.id : null);
      }
      setSelectedShapeId(null);
    }
    pressRef.current = null;
  }

  const openPrintView = () => {
    const source = printSourceRef.current;
    if (source)
      setPrintMarkup(buildOrganizationPrintMarkup(source, canvasHeight));
  };

  const printOrganization = () => openPrintView();
  const downloadOrganizationPdf = () => openPrintView();

  if (loading)
    return (
      <div className="rounded-2xl border p-6 text-sm text-muted-foreground">
        Memuat bagan organisasi...
      </div>
    );

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
            <Users size={22} />
          </div>
          <div>
            <h2 className="font-bold">Bagan Struktur Organisasi Sekolah</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tata letak organisasi sekolah · visualisasi hierarki dan garis
              koordinasi
              {schoolYearName ? ` · Tahun ajaran ${schoolYearName}` : ''}
            </p>
          </div>
        </div>
        {!editing && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={printOrganization}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold hover:bg-muted"
            >
              <Printer size={16} /> Preview Cetak
            </button>
            <button
              type="button"
              onClick={downloadOrganizationPdf}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold hover:bg-muted"
            >
              <FileDown size={16} /> Unduh PDF
            </button>
          </div>
        )}
        {canManage && !editing && canEditViewport && (
          <button
            type="button"
            onClick={() => {
              previousRowGapRef.current = -1;
              setEditing(true);
              setSelectedCardId(null);
              setSelectedShapeId(null);
              setHistory([]);
              setFuture([]);
              lineStartRef.current = null;
              linePointsRef.current = [];
              setLinePreview(null);
              setDrawTool('pan');
              setNotice('');
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
          >
            <Users size={17} /> Kelola Struktur <ChevronDown size={16} />
          </button>
        )}
        {canManage && editing && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                void load();
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold hover:bg-muted"
            >
              <X size={16} /> Batal
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void save()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={17} />
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'} <Check size={16} />
            </button>
          </div>
        )}
      </header>
      {canManage && !canEditViewport && !editing && (
        <div className="rounded-xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          Pengelolaan bagan tersedia melalui desktop atau tablet. Pada perangkat
          mobile, bagan dapat dilihat dengan zoom dan geser.
        </div>
      )}
      {editing && (
        <details className="group rounded-xl border border-blue-200 bg-blue-50 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <ImagePlus size={18} />
              Cara Mengelola Bagan
            </span>
            <ChevronDown size={16} className="shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-blue-200/70 px-4 py-3 dark:border-blue-900">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Klik satu kartu jabatan untuk mengubah jabatan, guru/pegawai, identitas, atau foto melalui modal.</li>
              <li>Shift + klik beberapa kartu untuk memilih lebih dari satu kartu. Cara ini tidak membuka modal.</li>
              <li>Klik dan geser kartu untuk memindahkan posisi. Jika beberapa kartu dipilih, semuanya ikut berpindah.</li>
              <li>Gunakan alat Garis, Kotak, dan Node untuk mengatur garis koordinasi serta persilangannya.</li>
              <li>Atur ukuran kartu, jarak baris/kolom, dan zoom melalui panel pengaturan kanvas.</li>
              <li>Tekan Simpan Perubahan untuk menyimpan tata letak dan pengaturan bagan.</li>
            </ul>
            <p className="mt-2 text-xs text-blue-800 dark:text-blue-300">
              Foto dan identitas mengikuti data profil guru/pegawai. Foto yang diunggah dari kartu jabatan juga memperbarui foto profil akun guru terkait.
            </p>
          </div>
        </details>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          {notice}
        </div>
      )}
      <div className="rounded-2xl border bg-muted/20">
        <div className="sticky top-14 z-[110] rounded-t-2xl border-b border-slate-300/70 bg-slate-100/95 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-800/95">
          <OrganizationCanvasControls
            editing={editing}
            cardWidth={cardWidth}
            setCardWidth={setCardWidth}
            cardHeight={cardHeight}
            setCardHeight={setCardHeight}
            rowGap={rowGap}
            setRowGap={setRowGap}
            columnGap={columnGap}
            setColumnGap={setColumnGap}
            zoom={zoom}
            setZoom={setZoom}
            setPan={setPan}
          />
        </div>
        <div
          ref={canvasRef}
          className="org-print-canvas relative min-h-[680px] w-full overflow-hidden rounded-b-2xl bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-50/70 via-background to-slate-100/70 dark:from-blue-950/20 dark:via-background dark:to-slate-950/30"
          onPointerDown={onCanvasPointerDown}
          onPointerMove={(event) => {
            moveCardPress(event);
            onCanvasPointerMove(event);
            if (editing && drawTool === 'line' && lineStartRef.current) {
              const bounds = canvasRef.current?.getBoundingClientRect();
              if (bounds) {
                const raw = {
                  x: Math.max(
                    0,
                    (event.clientX - bounds.left - pan.x) / effectiveScale
                  ),
                  y: Math.max(
                    0,
                    (event.clientY - bounds.top - pan.y) / effectiveScale
                  ),
                };
                const anchors = Array.from(
                  canvasRef.current?.querySelectorAll<HTMLElement>('[data-connector-port]') ?? []
                ).map((port) => ({
                  x: Number(port.dataset.canvasX),
                  y: Number(port.dataset.canvasY),
                })).filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
                const near = anchors
                  .map((point) => ({
                    point,
                    distance: Math.hypot(point.x - raw.x, point.y - raw.y),
                  }))
                  .filter((item) => item.distance < 34)
                  .sort((a, b) => a.distance - b.distance)[0];
                setLineSnapActive(Boolean(near));
                setLinePreview(near ? near.point : raw);
              }
            }
          }}
          onPointerUp={(event) => {
            endCardPress(event);
            if (dragRef.current?.pointerId === event.pointerId) {
              dragRef.current = null;
              connectorMoveOriginRef.current = null;
            }
          }}
          onPointerCancel={() => {
            pressRef.current = null;
            dragRef.current = null;
            connectorMoveOriginRef.current = null;
          }}
          style={{
            touchAction: 'none',
            overscrollBehavior: 'contain',
            height: Math.max(
              680,
              Math.ceil(canvasHeight * effectiveScale + 48)
            ),
            cursor: editing
              ? drawTool === 'pan'
                ? 'grab'
                : drawTool === 'line'
                  ? 'crosshair'
                  : 'copy'
              : undefined,
          }}
        >
          {editing && drawTool === 'line' && (
            <div className="absolute left-3 top-3 z-40 rounded-lg border border-blue-300 bg-blue-50/95 px-3 py-2 text-xs font-semibold text-blue-900 shadow dark:border-blue-800 dark:bg-blue-950/95 dark:text-blue-100">
              Gambar garis: klik sisi kartu asal, klik titik sudut bila perlu,
              lalu klik sisi kartu tujuan. Tekan Esc untuk membatalkan.
            </div>
          )}
          <OrganizationCanvasToolPalette
            editing={editing}
            drawTool={drawTool}
            setDrawTool={setDrawTool}
            lineStartRef={lineStartRef}
            linePointsRef={linePointsRef}
            setLinePreview={setLinePreview}
            setSelectedShapeId={setSelectedShapeId}
            setSelectedCardId={setSelectedCardId}
            historyLength={history.length}
            futureLength={future.length}
            undoChange={undoChange}
            redoChange={redoChange}
            selectedShapeId={selectedShapeId}
            selectedCardId={selectedCardId}
            rememberChange={rememberChange}
            connectorPositions={connectorPositions}
            setConnectorPositions={setConnectorPositions}
            positions={positions}
            setPositions={setPositions}
            setNotice={setNotice}
            onSave={() => void save({ keepEditing: true })}
            saving={saving}
          />
          <div
            ref={printSourceRef}
            className="org-print-source"
            style={{
              position: 'relative',
              width: canvasWidth,
              height: canvasHeight,
              transform: 'none',
            }}
          >
            <div
              className="absolute inset-0 origin-top-left"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${effectiveScale})`,
                width: canvasWidth,
                height: canvasHeight,
              }}
            >
              <div
                className={`absolute inset-0 ${editing ? 'opacity-100' : 'opacity-0'}`}
                style={{
                  backgroundImage:
                    'radial-gradient(#94a3b8 0.8px, transparent 0.8px)',
                  backgroundSize: '20px 20px',
                }}
              />
              <OrganizationConnectorLayer
                canvasWidth={canvasWidth}
                canvasHeight={canvasHeight}
                connectorPositions={connectorPositions}
                selectedShapeId={selectedShapeId}
                editing={editing}
                drawTool={drawTool}
                setSelectedShapeId={setSelectedShapeId}
                setSelectedCardId={setSelectedCardId}
                rememberChange={rememberChange}
                dragRef={dragRef}
                pan={pan}
                canvasRef={canvasRef}
                linePointsRef={linePointsRef}
                linePreview={linePreview}
                lineSnapActive={lineSnapActive}
                connectorMoveOriginRef={connectorMoveOriginRef}
              />

              {positions.map((item) => (
                <OrganizationCanvasCard
                  key={item.id}
                  item={item}
                  teachers={teachers}
                  nodePositions={nodePositions}
                  cardWidth={cardWidth}
                  cardHeight={cardHeight}
                  expandedCardHeight={expandedCardHeight}
                  editing={editing}
                  selectedCardId={selectedCardId}
                  selectedCardIds={selectedCardIds}
                  contentScale={contentScale}
                  connectorPositions={connectorPositions}
                  onCardPointerDown={beginCardPress}
                />
              ))}
              <OrganizationClassSection
                classCards={classCards}
                connectorPositions={connectorPositions}
                positions={positions}
                nodePositions={nodePositions}
                editing={editing}
                selectedCardId={selectedCardId}
                selectedCardIds={selectedCardIds}
                expandedCardHeight={expandedCardHeight}
                cardHeight={cardHeight}
                rowGap={rowGap}
                columnGap={columnGap}
                canvasWidth={canvasWidth}
                cardWidth={cardWidth}
                studentPosition={studentPosition}
                contentScale={contentScale}
                beginCardPress={beginCardPress}
              />
            </div>
          </div>
        </div>
      </div>
      {editing &&
        canManage &&
        cardEditorId &&
        (() => {
          const item = positions.find(
            (candidate) => candidate.id === cardEditorId
          );
          if (!item) return null;
          const teacher = teachers.find(
            (person) => person.id === item.teacherId
          );
          return (
            <OrganizationCardEditor
              item={item}
              teacher={teacher}
              teachers={teachers}
              positions={positions}
              uploading={uploadingId === item.id}
              onChange={(patch) => update(item.id, patch)}
              onPhoto={(file) => void changePhoto(item, file)}
              onDelete={() => {
                if (!window.confirm('Hapus kartu jabatan ini?')) return;
                rememberChange();
                setPositions((items) =>
                  items.filter((candidate) => candidate.id !== item.id)
                );
                setCardEditorId(null);
                setSelectedCardId(null);
              }}
              onClose={() => setCardEditorId(null)}
            />
          );
        })()}
      {editing &&
        homeroomEditorId &&
        (() => {
          const selectedClass = classCards.find(
            (item) => item.id === homeroomEditorId
          );
          return selectedClass ? (
            <HomeroomCardEditor
              selectedClass={selectedClass}
              classes={classCards.filter(
                (item) =>
                  !connectorPositions['__homeroom_hidden__:' + item.id]?.hidden
              )}
              teachers={teachers}
              onChange={(classId, teacherId) =>
                void updateHomeroomTeacher(classId, teacherId)
              }
              onClose={() => setHomeroomEditorId(null)}
            />
          ) : null;
        })()}
      <style>{`.org-print-source svg[style*="display: none"] { display: none !important; } .org-print-source svg.z-20 { display: none !important; } `}</style>
      <p className="text-center text-xs text-muted-foreground">
        Foto dan identitas mengikuti data profil guru/pegawai. NIP ditampilkan
        jika tersedia. Penetapan jabatan tidak mengubah role akun EduFlow.
      </p>
      {printMarkup !== null && (
        <PrintPreview
          title="Bagan Struktur Organisasi Sekolah"
          paperSize="A4"
          paperId="school-organization-print"
          footerText="Bagan Struktur Organisasi Sekolah"
          onClose={() => setPrintMarkup(null)}
          pages={[
            <div
              key="organization-chart"
              className="relative mx-auto"
              style={{
                width: `${1900 * Math.min(696 / 1900, 1024 / canvasHeight)}px`,
                height: `${canvasHeight * Math.min(696 / 1900, 1024 / canvasHeight)}px`,
              }}
            >
              <div
                style={{
                  width: 1900,
                  height: canvasHeight,
                  transform: `scale(${Math.min(696 / 1900, 1024 / canvasHeight)})`,
                  transformOrigin: 'top left',
                }}
                dangerouslySetInnerHTML={{ __html: printMarkup }}
              />
            </div>,
          ]}
        />
      )}
    </section>
  );
}
