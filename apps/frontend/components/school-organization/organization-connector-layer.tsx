'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { ConnectorMap } from './organization-model';

type DragState = {
  id: string | null;
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  panX: number;
  panY: number;
};

type OrganizationConnectorLayerProps = {
  canvasWidth: number;
  canvasHeight: number;
  connectorPositions: ConnectorMap;
  selectedShapeId: string | null;
  editing: boolean;
  drawTool: 'pan' | 'select' | 'line' | 'rect' | 'node';
  setSelectedShapeId: Dispatch<SetStateAction<string | null>>;
  setSelectedCardId: Dispatch<SetStateAction<string | null>>;
  rememberChange: () => void;
  dragRef: MutableRefObject<DragState | null>;
  pan: { x: number; y: number };
  canvasRef: MutableRefObject<HTMLDivElement | null>;
  linePointsRef: MutableRefObject<Array<{ x: number; y: number }>>;
  linePreview: { x: number; y: number } | null;
  lineSnapActive: boolean;
  connectorMoveOriginRef: MutableRefObject<{
    key: string;
    points: Array<{ x: number; y: number }>;
    junctions: Array<{ key: string; point: { x: number; y: number } }>;
    connectors: ConnectorMap;
  } | null>;
};

export function OrganizationConnectorLayer({
  canvasWidth,
  canvasHeight,
  connectorPositions,
  selectedShapeId,
  editing,
  drawTool,
  setSelectedShapeId,
  setSelectedCardId,
  rememberChange,
  dragRef,
  pan,
  canvasRef,
  linePointsRef,
  linePreview,
  lineSnapActive,
  connectorMoveOriginRef,
}: OrganizationConnectorLayerProps) {
  return (
    <svg
      width={canvasWidth}
      height={canvasHeight}
      className="pointer-events-none absolute inset-0 z-30 overflow-visible"
      style={{ overflow: 'visible' }}
    >
      {Object.entries(connectorPositions)
        .filter(([key, value]) => key.startsWith('node:') && value.start)
        .map(([key, value]) => (
          <g key={key}>
            <circle
              cx={value.start!.x}
              cy={value.start!.y}
              r="7"
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth="2"
            />
            <circle
              cx={value.start!.x}
              cy={value.start!.y}
              r="3.5"
              fill="#2563eb"
            />
          </g>
        ))}
      {Object.entries(connectorPositions)
        .filter(
          ([key, value]) => key.startsWith('shape:') && value.start && value.end
        )
        .map(([key, value]) => {
          const start = value.start!;
          const end = value.end!;
          const points = value.points?.length ? value.points : [start, end];
          const pathData = points
            .map(
              (point, index) => (index ? 'L ' : 'M ') + point.x + ' ' + point.y
            )
            .join(' ');
          const selected = selectedShapeId === key;
          return (
            <g
              key={key}
              onPointerDown={(event) => {
                if (!editing || drawTool !== 'select') return;
                event.stopPropagation();
                setSelectedShapeId(key);
                setSelectedCardId(null);
              }}
              style={{
                pointerEvents: 'none',
                cursor: editing ? 'pointer' : 'default',
              }}
            >
              {value.type === 'rect' ? (
                <>
                  <rect
                    x={Math.min(start.x, end.x)}
                    y={Math.min(start.y, end.y)}
                    width={Math.max(1, Math.abs(end.x - start.x))}
                    height={Math.max(1, Math.abs(end.y - start.y))}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="18"
                    style={{
                      pointerEvents:
                        editing && drawTool === 'select' ? 'stroke' : 'none',
                    }}
                    onPointerDown={(event) => {
                      if (!editing || drawTool !== 'select') return;
                      event.stopPropagation();
                      setSelectedShapeId(key);
                      setSelectedCardId(null);
                    }}
                  />
                  <rect
                    x={Math.min(start.x, end.x)}
                    y={Math.min(start.y, end.y)}
                    width={Math.max(1, Math.abs(end.x - start.x))}
                    height={Math.max(1, Math.abs(end.y - start.y))}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : (
                <>
                  <path
                    d={pathData}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="20"
                    style={{
                      pointerEvents:
                        editing && drawTool === 'select' ? 'stroke' : 'none',
                    }}
                    onPointerDown={(event) => {
                      if (!editing || drawTool !== 'select') return;
                      event.stopPropagation();
                      setSelectedShapeId(key);
                      setSelectedCardId(null);
                      rememberChange();
                      connectorMoveOriginRef.current = {
                        key,
                        points: points.map((point) => ({ ...point })),
                        junctions: Object.entries(connectorPositions)
                          .filter(([nodeKey, node]) =>
                            nodeKey.startsWith('node:') &&
                            Boolean(node.start) &&
                            points.slice(1, -1).some((point) =>
                              Math.hypot(point.x - node.start!.x, point.y - node.start!.y) < 1
                            )
                          )
                          .map(([nodeKey, node]) => ({
                            key: nodeKey,
                            point: { ...node.start! },
                          })),
                        connectors: Object.fromEntries(
                          Object.entries(connectorPositions).map(([shapeKey, shape]) => [
                            shapeKey,
                            {
                              ...shape,
                              start: shape.start ? { ...shape.start } : undefined,
                              end: shape.end ? { ...shape.end } : undefined,
                              points: shape.points?.map((point) => ({ ...point })),
                            },
                          ])
                        ),
                      };
                      dragRef.current = {
                        id: `connector:${key}:move`,
                        pointerId: event.pointerId,
                        startX: event.clientX,
                        startY: event.clientY,
                        originX: 0,
                        originY: 0,
                        panX: pan.x,
                        panY: pan.y,
                      };
                      canvasRef.current?.setPointerCapture(event.pointerId);
                    }}
                  />
                  <path
                    d={pathData}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              )}
              {editing && selected && (
                <>
                  <circle
                    cx={start.x}
                    cy={start.y}
                    r="10"
                    fill="white"
                    stroke="#64748b"
                    strokeWidth="2"
                  />
                  <circle cx={start.x} cy={start.y} r="5.5" fill="#2563eb" />
                  <circle
                    cx={end.x}
                    cy={end.y}
                    r="10"
                    fill="white"
                    stroke="#64748b"
                    strokeWidth="2"
                  />
                  <circle cx={end.x} cy={end.y} r="5.5" fill="#2563eb" />
                  <circle
                    cx={start.x}
                    cy={start.y}
                    r="18"
                    fill="transparent"
                    style={{ cursor: 'grab', pointerEvents: 'all' }}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      rememberChange();
                      dragRef.current = {
                        id: `connector:${key}:start`,
                        pointerId: event.pointerId,
                        startX: event.clientX,
                        startY: event.clientY,
                        originX: 0,
                        originY: 0,
                        panX: pan.x,
                        panY: pan.y,
                      };
                      canvasRef.current?.setPointerCapture(event.pointerId);
                    }}
                  />
                  <circle
                    cx={end.x}
                    cy={end.y}
                    r="18"
                    fill="transparent"
                    style={{ cursor: 'grab', pointerEvents: 'all' }}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      rememberChange();
                      dragRef.current = {
                        id: `connector:${key}:end`,
                        pointerId: event.pointerId,
                        startX: event.clientX,
                        startY: event.clientY,
                        originX: 0,
                        originY: 0,
                        panX: pan.x,
                        panY: pan.y,
                      };
                      canvasRef.current?.setPointerCapture(event.pointerId);
                    }}
                  />
                </>
              )}
            </g>
          );
        })}
      {editing &&
        drawTool === 'line' &&
        linePointsRef.current.length > 0 &&
        linePreview && (
          <>
            <polyline
              points={[...linePointsRef.current, linePreview]
                .map((point) => point.x + ',' + point.y)
                .join(' ')}
              fill="none"
              stroke="#2563eb"
              strokeWidth="3"
              strokeDasharray="7 5"
              pointerEvents="none"
            />
            <circle
              cx={linePointsRef.current[0].x}
              cy={linePointsRef.current[0].y}
              r="8"
              fill="#2563eb"
              stroke="white"
              strokeWidth="2"
              pointerEvents="none"
            />
            {lineSnapActive && (
              <circle
                cx={linePreview.x}
                cy={linePreview.y}
                r="15"
                fill="#60a5fa"
                opacity="0.25"
                pointerEvents="none"
              >
                <animate
                  attributeName="r"
                  values="9;18;9"
                  dur="0.8s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
            <circle
              cx={linePreview.x}
              cy={linePreview.y}
              r={lineSnapActive ? 8 : 5}
              fill={lineSnapActive ? '#16a34a' : '#2563eb'}
              stroke="white"
              strokeWidth="2.5"
              pointerEvents="none"
            />
          </>
        )}
    </svg>
  );
}
