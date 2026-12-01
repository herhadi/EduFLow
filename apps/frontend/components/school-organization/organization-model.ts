export type Teacher = {
  id: string;
  name: string;
  nip?: string | null;
  photoUrl?: string | null;
};
export type Position = {
  id: string;
  title: string;
  personName?: string | null;
  teacherId?: string | null;
  category: string;
  sortOrder: number;
  locked?: boolean;
  nip?: string | null;
  photoUrl?: string | null;
  x?: number;
  y?: number;
};
export type OrganizationClass = {
  id: string;
  name: string;
  grade?: string | null;
  teacherId?: string | null;
  teacherName?: string | null;
  nip?: string | null;
  photoUrl?: string | null;
};
export type OrganizationResponse = {
  positions: Position[];
  defaults: Position[];
  schoolYear?: { id: string; name: string } | null;
  classes?: OrganizationClass[];
};
export type UploadResponse = { data?: Teacher; message?: string };

export type Connector = {
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  points?: Array<{ x: number; y: number }>;
  type?: 'line' | 'rect';
  hidden?: boolean;
};
export type ConnectorMap = Record<string, Connector>;

export function pruneJunctionNodes(connectors: ConnectorMap): ConnectorMap {
  const shapes = Object.entries(connectors).filter(
    ([key, value]) => key.startsWith('shape:') && value.start && value.end
  );
  return Object.fromEntries(
    Object.entries(connectors).filter(([key, node]) => {
      if (!key.startsWith('node:')) return true;
      if (!node.start) return false;
      const connectedShapes = shapes.filter(([, shape]) => {
        const vertices = shape.points?.length
          ? shape.points
          : [shape.start!, shape.end!];
        return vertices.some(
          (point) => Math.hypot(point.x - node.start!.x, point.y - node.start!.y) < 1
        );
      });
      return connectedShapes.length >= 2;
    })
  );
}

export function normalizeConnectors(
  input: Record<string, Connector>
): ConnectorMap {
  const entries = Object.entries(input).filter(
    ([key, value]) =>
      (key.startsWith('shape:') &&
        ((value.start && value.end) || (value.points && value.points.length >= 2))) ||
      key.startsWith('__homeroom_position__:') ||
      key.startsWith('__homeroom_hidden__:')
  );
  const connectedPoints = entries.flatMap(([, value]) =>
    value.points?.length
      ? value.points
      : [value.start, value.end].filter(
          (point): point is { x: number; y: number } => Boolean(point)
        )
  );
  return Object.fromEntries(
    [
      ...entries,
      ...Object.entries(input).filter(
        ([key, value]) =>
          key.startsWith('node:') &&
          Boolean(value.start) &&
          connectedPoints.some(
            (point) =>
              Math.hypot(point.x - value.start!.x, point.y - value.start!.y) < 1
          )
      ),
    ].map(([key, value]) => {
      const cleanKey = key.replace(/^`|`$/g, '');
      const points =
        value.points && value.points.length >= 2 ? value.points : undefined;
      if (
        cleanKey.startsWith('__homeroom_position__:') ||
        cleanKey.startsWith('__homeroom_hidden__:')
      )
        return [cleanKey, value];
      return [
        cleanKey,
        {
          ...value,
          start: value.start ?? points?.[0],
          end: value.end ?? points?.[points.length - 1],
          type: value.type === 'rect' ? 'rect' : 'line',
        },
      ];
    })
  );
}

export type CardMove = {
  from: { x: number; y: number };
  to: { x: number; y: number };
};

export function shiftAttachedConnectors(
  connectors: ConnectorMap,
  moves: CardMove[],
  width: number,
  height: number
): ConnectorMap {
  if (!moves.length) return connectors;
  const findDelta = (point: { x: number; y: number }) => {
    let best: { dx: number; dy: number; distance: number } | null = null;
    for (const move of moves) {
      const sides = [
        {
          old: { x: move.from.x + width / 2, y: move.from.y },
          next: { x: move.to.x + width / 2, y: move.to.y },
        },
        {
          old: { x: move.from.x + width / 2, y: move.from.y + height },
          next: { x: move.to.x + width / 2, y: move.to.y + height },
        },
        {
          old: { x: move.from.x, y: move.from.y + height / 2 },
          next: { x: move.to.x, y: move.to.y + height / 2 },
        },
        {
          old: { x: move.from.x + width, y: move.from.y + height / 2 },
          next: { x: move.to.x + width, y: move.to.y + height / 2 },
        },
      ];
      for (const side of sides) {
        const distance = Math.hypot(side.old.x - point.x, side.old.y - point.y);
        if (distance <= 90 && (!best || distance < best.distance))
          best = {
            dx: side.next.x - point.x,
            dy: side.next.y - point.y,
            distance,
          };
      }
    }
    return best ? { dx: best.dx, dy: best.dy } : null;
  };
  return Object.fromEntries(
    Object.entries(connectors).map(([key, connector]) => {
      if (!key.startsWith('shape:') || connector.type !== 'line')
        return [key, connector];
      let points = connector.points?.length
        ? [...connector.points]
        : [connector.start, connector.end].filter(
            (point): point is { x: number; y: number } => Boolean(point)
          );
      if (points.length < 2) return [key, connector];
      const first = findDelta(points[0]),
        last = findDelta(points[points.length - 1]);
      if (!first && !last) return [key, connector];
      const oldFirst = { ...points[0] },
        oldLast = { ...points[points.length - 1] };
      if (first)
        points[0] = { x: points[0].x + first.dx, y: points[0].y + first.dy };
      if (last)
        points[points.length - 1] = {
          x: points[points.length - 1].x + last.dx,
          y: points[points.length - 1].y + last.dy,
        };
      if (points.length > 2 && first) {
        const next = points[1];
        if (Math.abs(next.x - oldFirst.x) >= Math.abs(next.y - oldFirst.y))
          next.y = points[0].y;
        else next.x = points[0].x;
      }
      if (points.length > 2 && last) {
        const prev = points[points.length - 2];
        if (Math.abs(oldLast.x - prev.x) >= Math.abs(oldLast.y - prev.y))
          prev.y = points[points.length - 1].y;
        else prev.x = points[points.length - 1].x;
      }
      if (
        points.length === 2 &&
        Math.abs(points[0].x - points[1].x) > 1 &&
        Math.abs(points[0].y - points[1].y) > 1
      )
        points = [points[0], { x: points[1].x, y: points[0].y }, points[1]];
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
