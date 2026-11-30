import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Trash2 } from 'lucide-react';
import {
  AntennaContribution,
  AntennaModel,
  CalculationResult,
  MastSpec,
  PlacedAntenna,
  SupportType,
  WindSpeed,
} from '../types';
import { CATEGORY_META } from '../data/catalog';
import {
  MIN_ANTENNA_SEPARATION_M,
  WALL_MAST_TOTAL_LENGTH_M,
  findNearestAntenna,
  formatNumberCa,
  getAntennaWindLoad,
} from '../utils/physics';
import { AntennaGraphic } from './AntennaGraphic';

interface StructureCanvasProps {
  supportType: SupportType;
  wallAnchorHeightM: number;
  towerUpperMastLengthM: number;
  mastSpec: MastSpec;
  windSpeed: WindSpeed;
  catalog: AntennaModel[];
  placedAntennas: PlacedAntenna[];
  calculation: CalculationResult | null;
  isStale: boolean;
  hoveredInstanceId: string | null;
  draggingCatalogAntennaId: string | null;
  onHoverInstance: (instanceId: string | null) => void;
  onMoveAntenna: (instanceId: string, newDistanceM: number) => void;
  onDropCatalogAntenna: (antennaId: string, distanceM: number) => void;
  onFlipAntenna: (instanceId: string) => void;
  onRemoveAntenna: (instanceId: string) => void;
}

const SVG_W = 820;
const SVG_H = 660;
const MAST_X = 335;
const TOP_Y = 58;
const GROUND_Y = 610;
const MIN_DISTANCE_M = 0.2;

export const StructureCanvas: React.FC<StructureCanvasProps> = ({
  supportType,
  wallAnchorHeightM,
  towerUpperMastLengthM,
  mastSpec,
  windSpeed,
  catalog,
  placedAntennas,
  calculation,
  isStale,
  hoveredInstanceId,
  draggingCatalogAntennaId,
  onHoverInstance,
  onMoveAntenna,
  onDropCatalogAntenna,
  onFlipAntenna,
  onRemoveAntenna,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [draggingInstanceId, setDraggingInstanceId] = useState<string | null>(null);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    instanceId: string;
    x: number;
    y: number;
  } | null>(null);
  const [catalogDragDistanceM, setCatalogDragDistanceM] = useState<number | null>(null);
  const dragGrabOffsetSvgYRef = useRef<number>(0);

  // Clear selection/context menu if the referenced antenna no longer exists
  useEffect(() => {
    if (
      selectedInstanceId &&
      !placedAntennas.some((p) => p.instanceId === selectedInstanceId)
    ) {
      setSelectedInstanceId(null);
    }
    if (
      contextMenu &&
      !placedAntennas.some((p) => p.instanceId === contextMenu.instanceId)
    ) {
      setContextMenu(null);
    }
  }, [placedAntennas, selectedInstanceId, contextMenu]);

  // Keyboard shortcuts: Delete / Backspace removes selected antenna, Escape closes menu/deselects
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setContextMenu(null);
        setSelectedInstanceId(null);
        return;
      }

      if (isEditingInput) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedInstanceId) {
        e.preventDefault();
        onRemoveAntenna(selectedInstanceId);
        setSelectedInstanceId(null);
        setContextMenu(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedInstanceId, onRemoveAntenna]);

  // Close context menu on any outside click
  useEffect(() => {
    if (!contextMenu) return;
    const handleGlobalClick = () => setContextMenu(null);
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu]);

  // Geometry layout mapping (meters -> SVG pixels)
  const freeMastLengthM =
    supportType === 'wall-mast'
      ? Math.max(1.5, WALL_MAST_TOTAL_LENGTH_M - wallAnchorHeightM)
      : towerUpperMastLengthM;

  // Vertical anchor line Y coordinate (d = 0)
  // For wall-mast: total mast is 6m from bottom of mast (y = GROUND_Y - 14) to top of mast (TOP_Y + 12)
  // For tower-mast: tower occupies lower section up to anchor collar (y = 435), free mast rises from 435 to TOP_Y + 14
  const mastTopY = TOP_Y + 14;
  const wallBaseY = GROUND_Y - 12;

  const pxPerMeter =
    supportType === 'wall-mast'
      ? (wallBaseY - mastTopY) / WALL_MAST_TOTAL_LENGTH_M
      : (432 - mastTopY) / freeMastLengthM;

  const anchorY =
    supportType === 'wall-mast'
      ? wallBaseY - wallAnchorHeightM * pxPerMeter
      : 432;

  const maxPlaceableDistanceM = Math.max(0.5, Number((freeMastLengthM - 0.1).toFixed(2)));

  const distanceToY = (dMeters: number) => anchorY - dMeters * pxPerMeter;

  // Accurate screen-to-SVG Y conversion accounting for viewBox & preserveAspectRatio letterboxing
  const clientToSvgY = (clientX: number, clientY: number): number => {
    const svg = svgRef.current;
    if (!svg) return anchorY;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
      return pt.y;
    }
    const rect = svg.getBoundingClientRect();
    return ((clientY - rect.top) / rect.height) * SVG_H;
  };

  const svgYToDistanceM = (svgY: number): number => {
    const rawD = (anchorY - svgY) / pxPerMeter;
    const clamped = Math.max(MIN_DISTANCE_M, Math.min(maxPlaceableDistanceM, rawD));
    return Math.round(clamped * 20) / 20; // 5 cm snap
  };

  // Elastic visual deflection when calculation is active and fresh
  const showActiveSimulation = calculation !== null && !isStale;
  const utilization = showActiveSimulation ? calculation.utilizationPercent : 0;
  // Max tip horizontal deflection in SVG pixels (exaggerated subtly for clarity)
  const maxTipDeflectionPx = showActiveSimulation
    ? Math.min(54, Math.max(0, (utilization / 100) * 26))
    : 0;

  // Cantilever beam elastic curve shape: delta(z) = maxTip * (z/L)^2 * (3 - z/L) / 2
  const getDeflectionAtDistance = (dMeters: number): number => {
    if (!showActiveSimulation || dMeters <= 0 || freeMastLengthM <= 0) return 0;
    const xi = Math.max(0, Math.min(1, dMeters / freeMastLengthM));
    return maxTipDeflectionPx * ((xi * xi * (3 - xi)) / 2);
  };

  // Pointer drag handlers for placed antennas
  const handleAntennaPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    instanceId: string
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const placed = placedAntennas.find((p) => p.instanceId === instanceId);
    if (placed) {
      const pointerSvgY = clientToSvgY(e.clientX, e.clientY);
      const antennaSvgY = distanceToY(placed.distanceFromAnchorM);
      // Keep exact grabbed point under the cursor so the antenna never jumps
      dragGrabOffsetSvgYRef.current = antennaSvgY - pointerSvgY;
    } else {
      dragGrabOffsetSvgYRef.current = 0;
    }
    (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
    setDraggingInstanceId(instanceId);
    setSelectedInstanceId(instanceId);
    setContextMenu(null);
    onHoverInstance(instanceId);
  };

  const handleAntennaContextMenu = (
    e: React.MouseEvent<SVGGElement>,
    instanceId: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const menuW = 224;
    const menuH = 128;
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const clampedX = Math.max(8, Math.min(rect.width - menuW - 8, rawX));
    const clampedY = Math.max(8, Math.min(rect.height - menuH - 8, rawY));

    setSelectedInstanceId(instanceId);
    setContextMenu({ instanceId, x: clampedX, y: clampedY });
  };

  const handleAntennaPointerMove = (
    e: React.PointerEvent<SVGGElement>,
    instanceId: string
  ) => {
    if (draggingInstanceId !== instanceId) return;
    const pointerSvgY = clientToSvgY(e.clientX, e.clientY);
    const nextD = svgYToDistanceM(pointerSvgY + dragGrabOffsetSvgYRef.current);
    onMoveAntenna(instanceId, nextD);
  };

  const handleAntennaPointerUp = (
    e: React.PointerEvent<SVGGElement>,
    instanceId: string
  ) => {
    if (draggingInstanceId !== instanceId) return;
    try {
      (e.currentTarget as SVGGElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    setDraggingInstanceId(null);
  };

  // HTML5 Drag & Drop from Catalog onto SVG canvas
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const d = svgYToDistanceM(clientToSvgY(e.clientX, e.clientY));
    setCatalogDragDistanceM(d);
  };

  const handleDragLeave = () => {
    setCatalogDragDistanceM(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const antennaId =
      e.dataTransfer.getData('text/plain') || draggingCatalogAntennaId;
    if (antennaId) {
      const d = svgYToDistanceM(clientToSvgY(e.clientX, e.clientY));
      onDropCatalogAntenna(antennaId, d);
    }
    setCatalogDragDistanceM(null);
  };

  // Determine active dragging context for live distance callouts
  const activeDraggedPlaced = draggingInstanceId
    ? placedAntennas.find((p) => p.instanceId === draggingInstanceId) ?? null
    : null;
  const activeDraggedCatalogModel =
    catalogDragDistanceM !== null && draggingCatalogAntennaId
      ? catalog.find((c) => c.id === draggingCatalogAntennaId) ?? null
      : null;

  const activeMeasureTarget: {
    distanceM: number;
    excludeInstanceId?: string;
    minClearanceM: number;
    label: string;
  } | null = activeDraggedPlaced
    ? {
        distanceM: activeDraggedPlaced.distanceFromAnchorM,
        excludeInstanceId: activeDraggedPlaced.instanceId,
        minClearanceM:
          catalog.find((c) => c.id === activeDraggedPlaced.antennaId)?.minClearanceM ?? 0.6,
        label:
          catalog.find((c) => c.id === activeDraggedPlaced.antennaId)?.model ?? 'Antena',
      }
    : activeDraggedCatalogModel && catalogDragDistanceM !== null
      ? {
          distanceM: catalogDragDistanceM,
          minClearanceM: activeDraggedCatalogModel.minClearanceM,
          label: activeDraggedCatalogModel.model,
        }
      : null;

  const nearestInfo = activeMeasureTarget
    ? findNearestAntenna(
        activeMeasureTarget.distanceM,
        placedAntennas,
        activeMeasureTarget.excludeInstanceId
      )
    : null;

  const nearestAntennaModel = nearestInfo
    ? catalog.find((a) => a.id === nearestInfo.neighbor.antennaId) ?? null
    : null;

  const requiredGapM = MIN_ANTENNA_SEPARATION_M;
  const isClearanceWarning =
    nearestInfo !== null && nearestInfo.gapM < requiredGapM - 0.001;

  // Hovered contribution details (when simulation is calculated)
  const hoveredContribution: AntennaContribution | null =
    showActiveSimulation && hoveredInstanceId && !draggingInstanceId
      ? calculation.contributions.find((c) => c.instanceId === hoveredInstanceId) ?? null
      : null;

  // Build deflected mast path (free cantilever above anchor)
  const mastHalfWidth = Math.max(5.5, Math.min(9.5, mastSpec.diameterMm / 6.2));
  const buildDeflectedMastPolygon = (): string => {
    const leftPts: string[] = [];
    const rightPts: string[] = [];
    const segs = 24;
    for (let i = 0; i <= segs; i++) {
      const d = (freeMastLengthM * i) / segs;
      const y = distanceToY(d);
      const xCenter = MAST_X + getDeflectionAtDistance(d);
      leftPts.push(`${(xCenter - mastHalfWidth).toFixed(1)},${y.toFixed(1)}`);
      rightPts.unshift(`${(xCenter + mastHalfWidth).toFixed(1)},${y.toFixed(1)}`);
    }
    return [...leftPts, ...rightPts].join(' ');
  };

  // Bending moment diagram geometry (drawn on the right side of the canvas)
  const diagramBaseX = 625;
  const diagramMaxW = 158;
  const diagramMaxValue = showActiveSimulation
    ? Math.max(
        calculation.maxAllowedMomentNm * 1.15,
        calculation.totalMomentNm * 1.08,
        400
      )
    : 1000;

  const momentToDiagramX = (mNm: number) =>
    diagramBaseX + (Math.max(0, mNm) / diagramMaxValue) * diagramMaxW;

  const buildTotalMomentPath = (): string => {
    if (!showActiveSimulation || calculation.momentDiagram.length === 0) return '';
    const pts = calculation.momentDiagram.map(
      (pt) => `${momentToDiagramX(pt.momentNm).toFixed(1)},${distanceToY(pt.z).toFixed(1)}`
    );
    const bottomY = distanceToY(0).toFixed(1);
    const topY = distanceToY(freeMastLengthM).toFixed(1);
    return `M ${diagramBaseX},${bottomY} L ${pts.join(' L ')} L ${diagramBaseX},${topY} Z`;
  };

  // Highlighted triangular contribution slice on the M(z) diagram for hovered antenna
  const buildHoveredContributionPath = (): string => {
    if (!hoveredContribution) return '';
    const dAnt = hoveredContribution.distanceFromAnchorM;
    const qAnt = hoveredContribution.windLoadN;
    const yAnt = distanceToY(dAnt);
    const y0 = distanceToY(0);
    const xBaseAt0 = momentToDiagramX(qAnt * dAnt);
    return `M ${diagramBaseX},${y0.toFixed(1)} L ${xBaseAt0.toFixed(1)},${y0.toFixed(1)} L ${diagramBaseX},${yAnt.toFixed(1)} Z`;
  };

  // Ruler ticks above anchor
  const rulerTicks: number[] = [];
  const tickStep = freeMastLengthM > 3.5 ? 0.5 : 0.5;
  for (let m = 0; m <= freeMastLengthM + 0.001; m += tickStep) {
    rulerTicks.push(Number(m.toFixed(2)));
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full select-none rounded-2xl border border-slate-800 bg-slate-950/90 overflow-hidden shadow-2xl"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Top status bar overlay inside canvas */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 rounded-lg bg-slate-900/85 border border-slate-700/70 backdrop-blur px-3 py-1.5 text-xs text-slate-300 shadow">
          <span className="inline-block w-2 h-2 rounded-full bg-sky-400" />
          <span className="font-medium text-slate-100">
            {supportType === 'wall-mast'
              ? `Pal de 6,0 m anclat a paret (voladís ${formatNumberCa(freeMastLengthM, 2)} m)`
              : `Pal de ${formatNumberCa(freeMastLengthM, 1)} m sobre torreta triangulada`}
          </span>
          <span className="text-slate-500">•</span>
          <span className="font-mono text-sky-300">{mastSpec.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {showActiveSimulation ? (
            <div
              className={`rounded-lg border backdrop-blur px-3 py-1.5 text-xs font-semibold shadow flex items-center gap-2 ${
                calculation.status === 'fail'
                  ? 'bg-rose-950/90 border-rose-500/60 text-rose-200'
                  : calculation.status === 'warning'
                    ? 'bg-amber-950/90 border-amber-500/60 text-amber-200'
                    : 'bg-emerald-950/90 border-emerald-500/60 text-emerald-200'
              }`}
            >
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  calculation.status === 'fail'
                    ? 'bg-rose-400 animate-ping'
                    : calculation.status === 'warning'
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
              />
              <span>
                Vent {windSpeed} km/h —{' '}
                {calculation.status === 'fail'
                  ? 'FALLA ESTRUCTURAL!'
                  : calculation.status === 'warning'
                    ? 'AGUANTA (AL LÍMIT)'
                    : 'EL PAL AGUANTA'}
              </span>
            </div>
          ) : (
            <div className="rounded-lg bg-slate-900/85 border border-slate-700/70 backdrop-blur px-3 py-1.5 text-xs text-slate-400 shadow">
              {isStale
                ? 'Canvis pendents — prem «Calcular moment flector»'
                : 'Arrossega antenes del catàleg o mou-les pel pal'}
            </div>
          )}
        </div>
      </div>

      {/* Main 2.5D Engineering SVG */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="w-full h-full block"
        onClick={() => {
          onHoverInstance(null);
          setSelectedInstanceId(null);
          setContextMenu(null);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setContextMenu(null);
        }}
      >
        <defs>
          {/* Sky / blueprint backdrop gradient */}
          <linearGradient id="skyBackdrop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#081224" />
            <stop offset="68%" stopColor="#0f1d35" />
            <stop offset="100%" stopColor="#132238" />
          </linearGradient>

          {/* Subtle blueprint grid */}
          <pattern id="cadGrid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="0.5"
              opacity="0.08"
            />
          </pattern>

          {/* 3D cylindrical galvanized steel mast lighting */}
          <linearGradient id="mastCylinder" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="26%" stopColor="#cbd5e1" />
            <stop offset="44%" stopColor="#f8fafc" />
            <stop offset="68%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          {/* Overstressed mast gradient */}
          <linearGradient id="mastDanger" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#f43f5e" />
            <stop offset="32%" stopColor="#fb923c" />
            <stop offset="65%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>

          {/* Aluminum tube */}
          <linearGradient id="aluTube" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>

          <linearGradient id="aluLight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>

          {/* Metallic clamp */}
          <linearGradient id="clampMetal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="45%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          {/* FM metallic loop */}
          <linearGradient id="fmRing" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a7f3d0" />
            <stop offset="45%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>

          {/* Concave 3D parabolic dish shading */}
          <radialGradient id="satDishFace" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="42%" stopColor="#e2e8f0" />
            <stop offset="78%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#64748b" />
          </radialGradient>

          {/* Concrete wall texture */}
          <linearGradient id="wallFront" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="75%" stopColor="#334155" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id="wallSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          {/* Tower steel gradient */}
          <linearGradient id="towerTube" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="40%" stopColor="#e2e8f0" />
            <stop offset="75%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          {/* Moment diagram area fill */}
          <linearGradient id="momentFillSafe" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id="momentFillWarn" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="momentFillFail" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.52" />
          </linearGradient>

          {/* Arrowhead markers */}
          <marker
            id="arrowWind"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#38bdf8" />
          </marker>
          <marker
            id="arrowWindHot"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#fb923c" />
          </marker>
          <marker
            id="dimArrowSky"
            viewBox="0 0 8 8"
            refX="4"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 4 L 0 7 z" fill="#38bdf8" />
          </marker>
          <marker
            id="dimArrowOk"
            viewBox="0 0 8 8"
            refX="4"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 4 L 0 7 z" fill="#34d399" />
          </marker>
          <marker
            id="dimArrowWarn"
            viewBox="0 0 8 8"
            refX="4"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 4 L 0 7 z" fill="#f59e0b" />
          </marker>
        </defs>

        {/* Background */}
        <rect x={0} y={0} width={SVG_W} height={SVG_H} fill="url(#skyBackdrop)" />
        <rect x={0} y={0} width={SVG_W} height={SVG_H} fill="url(#cadGrid)" />

        {/* Animated wind streams when calculation is active */}
        {showActiveSimulation && (
          <g pointerEvents="none" opacity={windSpeed === 150 ? 0.55 : 0.35}>
            {[110, 175, 240, 305, 370, 420].map((y, idx) => (
              <g
                key={y}
                className={
                  windSpeed === 150 ? 'animate-wind-fast' : 'animate-wind-med'
                }
                style={{ animationDelay: `${idx * 0.24}s` }}
              >
                <line
                  x1={40}
                  y1={y}
                  x2={145 + (idx % 3) * 35}
                  y2={y}
                  stroke={windSpeed === 150 ? '#fb923c' : '#38bdf8'}
                  strokeWidth={windSpeed === 150 ? 2 : 1.4}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${145 + (idx % 3) * 35} ${y} q 10 -6 18 0`}
                  fill="none"
                  stroke={windSpeed === 150 ? '#fb923c' : '#38bdf8'}
                  strokeWidth={1.2}
                />
              </g>
            ))}
          </g>
        )}

        {/* Roof / Slab Horizon */}
        <rect
          x={0}
          y={GROUND_Y}
          width={SVG_W}
          height={SVG_H - GROUND_Y}
          fill="#0f172a"
        />
        <line
          x1={0}
          y1={GROUND_Y}
          x2={SVG_W}
          y2={GROUND_Y}
          stroke="#475569"
          strokeWidth={2}
        />
        {/* Subtle roof tiles/hatching */}
        {Array.from({ length: 26 }).map((_, idx) => (
          <line
            key={idx}
            x1={idx * 34}
            y1={GROUND_Y}
            x2={idx * 34 - 16}
            y2={SVG_H}
            stroke="#334155"
            strokeWidth={1}
            opacity={0.45}
          />
        ))}

        {/* === SUPPORT STRUCTURE A: 6m WALL-MOUNTED MAST === */}
        {supportType === 'wall-mast' && (
          <g>
            {/* 2.5D Masonry Parapet / Cassetó wall on left */}
            <g>
              {/* Main wall front face */}
              <rect
                x={178}
                y={anchorY - 18}
                width={106}
                height={GROUND_Y - (anchorY - 18)}
                fill="url(#wallFront)"
                stroke="#475569"
                strokeWidth={1.2}
              />
              {/* 2.5D side bevel face facing the mast */}
              <polygon
                points={`284,${anchorY - 18} 296,${anchorY - 10} 296,${GROUND_Y} 284,${GROUND_Y}`}
                fill="url(#wallSide)"
                stroke="#64748b"
                strokeWidth={1}
              />
              {/* Top parapet coping stone */}
              <polygon
                points={`174,${anchorY - 18} 286,${anchorY - 18} 299,${anchorY - 10} 186,${anchorY - 10}`}
                fill="#64748b"
                stroke="#94a3b8"
                strokeWidth={1}
              />
              {/* Subtle concrete courses */}
              {Array.from({ length: 7 }).map((_, i) => {
                const courseY = anchorY + 14 + i * 26;
                if (courseY >= GROUND_Y - 6) return null;
                return (
                  <line
                    key={i}
                    x1={182}
                    y1={courseY}
                    x2={282}
                    y2={courseY}
                    stroke="#1e293b"
                    strokeWidth={1}
                    opacity={0.55}
                  />
                );
              })}
              <text
                x={231}
                y={(anchorY + GROUND_Y) / 2 + 4}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize={11}
                fontWeight={600}
                letterSpacing="0.06em"
              >
                PARET / CASSETÓ
              </text>
            </g>

            {/* Anchored lower section of the 6m mast (below upper bracket — fixed, no bending) */}
            <rect
              x={MAST_X - mastHalfWidth}
              y={anchorY}
              width={mastHalfWidth * 2}
              height={wallBaseY - anchorY}
              fill="url(#mastCylinder)"
              stroke="#334155"
              strokeWidth={1}
            />
            {/* Mast base shoe / plate */}
            <ellipse
              cx={MAST_X}
              cy={wallBaseY}
              rx={mastHalfWidth + 6}
              ry={4}
              fill="#475569"
              stroke="#94a3b8"
              strokeWidth={1}
            />

            {/* Two steel wall brackets (Grapa superior i inferior) */}
            {[anchorY, wallBaseY - 22].map((bY, idx) => (
              <g key={bY}>
                {/* Steel plate bolted to wall */}
                <rect
                  x={286}
                  y={bY - 11}
                  width={8}
                  height={22}
                  rx={1.5}
                  fill="#64748b"
                  stroke="#cbd5e1"
                  strokeWidth={1}
                />
                {/* Twin bracket arms reaching mast */}
                <line
                  x1={294}
                  y1={bY - 5}
                  x2={MAST_X - mastHalfWidth}
                  y2={bY - 4}
                  stroke="#cbd5e1"
                  strokeWidth={3.2}
                />
                <line
                  x1={294}
                  y1={bY + 5}
                  x2={MAST_X - mastHalfWidth}
                  y2={bY + 4}
                  stroke="#94a3b8"
                  strokeWidth={3.2}
                />
                {/* Clamp ring around mast */}
                <rect
                  x={MAST_X - mastHalfWidth - 4}
                  y={bY - 7}
                  width={mastHalfWidth * 2 + 8}
                  height={14}
                  rx={3}
                  fill={idx === 0 ? '#f59e0b' : '#475569'}
                  stroke={idx === 0 ? '#fef3c7' : '#cbd5e1'}
                  strokeWidth={idx === 0 ? 1.5 : 1}
                />
                <circle cx={290} cy={bY - 6} r={1.8} fill="#0f172a" />
                <circle cx={290} cy={bY + 6} r={1.8} fill="#0f172a" />
              </g>
            ))}

            {/* Label showing embedded wall height */}
            <g opacity={0.8}>
              <line
                x1={MAST_X + 26}
                y1={anchorY}
                x2={MAST_X + 26}
                y2={wallBaseY}
                stroke="#94a3b8"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <text
                x={MAST_X + 34}
                y={(anchorY + wallBaseY) / 2 + 4}
                fill="#94a3b8"
                fontSize={10.5}
                className="font-mono"
              >
                Empotrament {formatNumberCa(wallAnchorHeightM, 2)} m
              </text>
            </g>
          </g>
        )}

        {/* === SUPPORT STRUCTURE B: TRIANGULAR LATTICE TOWER (LIKE ATTACHED IMAGE!) === */}
        {supportType === 'tower-mast' && (
          <g>
            {/* Base anchor plates on roof */}
            <ellipse cx={MAST_X} cy={GROUND_Y} rx={44} ry={6} fill="#334155" stroke="#64748b" />

            {/* Lower rectangular-section triangular lattice truss (y = 515 to GROUND_Y) */}
            {/* Back diagonal bracings */}
            <g stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" opacity={0.75}>
              <line x1={MAST_X - 30} y1={520} x2={MAST_X} y2={562} />
              <line x1={MAST_X + 30} y1={520} x2={MAST_X} y2={562} />
              <line x1={MAST_X - 30} y1={562} x2={MAST_X} y2={606} />
              <line x1={MAST_X + 30} y1={562} x2={MAST_X} y2={606} />
            </g>

            {/* Center-back vertical leg */}
            <rect
              x={MAST_X - 4}
              y={516}
              width={8}
              height={GROUND_Y - 516}
              fill="url(#towerTube)"
              stroke="#334155"
              strokeWidth={0.8}
            />

            {/* Front diagonal crisscross lattice bars (matching the uploaded image!) */}
            <g stroke="#cbd5e1" strokeWidth={2.8} strokeLinecap="round">
              <line x1={MAST_X - 30} y1={520} x2={MAST_X + 30} y2={562} />
              <line x1={MAST_X + 30} y1={520} x2={MAST_X - 30} y2={562} />
              <line x1={MAST_X - 30} y1={562} x2={MAST_X + 30} y2={606} />
              <line x1={MAST_X + 30} y1={562} x2={MAST_X - 30} y2={606} />
              {/* Horizontal tie */}
              <line x1={MAST_X - 30} y1={562} x2={MAST_X + 30} y2={562} stroke="#94a3b8" strokeWidth={2.2} />
            </g>

            {/* Left & right vertical main legs */}
            <rect
              x={MAST_X - 34}
              y={516}
              width={8.5}
              height={GROUND_Y - 516}
              fill="url(#towerTube)"
              stroke="#334155"
              strokeWidth={0.9}
            />
            <rect
              x={MAST_X + 25.5}
              y={516}
              width={8.5}
              height={GROUND_Y - 516}
              fill="url(#towerTube)"
              stroke="#334155"
              strokeWidth={0.9}
            />

            {/* Conical / pyramidal top section (Tram superior cònic: y = 438 to 516) */}
            {/* Back center sloping leg */}
            <line
              x1={MAST_X}
              y1={516}
              x2={MAST_X}
              y2={anchorY + 8}
              stroke="url(#towerTube)"
              strokeWidth={7}
            />
            {/* Internal mast tube extending down into tower core */}
            <rect
              x={MAST_X - mastHalfWidth + 1}
              y={anchorY}
              width={(mastHalfWidth - 1) * 2}
              height={84}
              fill="url(#mastCylinder)"
              opacity={0.75}
            />
            {/* Conical horizontal mid-ring & diagonal braces */}
            <ellipse
              cx={MAST_X}
              cy={478}
              rx={21}
              ry={5.5}
              fill="none"
              stroke="#94a3b8"
              strokeWidth={2.4}
            />
            <g stroke="#cbd5e1" strokeWidth={2.4} strokeLinecap="round">
              <line x1={MAST_X - 28} y1={514} x2={MAST_X + 16} y2={478} />
              <line x1={MAST_X + 28} y1={514} x2={MAST_X - 16} y2={478} />
              <line x1={MAST_X - 16} y1={478} x2={MAST_X + 9} y2={446} />
              <line x1={MAST_X + 16} y1={478} x2={MAST_X - 9} y2={446} />
            </g>

            {/* Left & right sloping conical legs converging to top collar */}
            <line
              x1={MAST_X - 30}
              y1={516}
              x2={MAST_X - 8}
              y2={anchorY + 8}
              stroke="url(#towerTube)"
              strokeWidth={7.5}
              strokeLinecap="round"
            />
            <line
              x1={MAST_X + 30}
              y1={516}
              x2={MAST_X + 8}
              y2={anchorY + 8}
              stroke="url(#towerTube)"
              strokeWidth={7.5}
              strokeLinecap="round"
            />

            {/* Circular structural flange ring between straight truss & conical cap (exact feature from uploaded image!) */}
            <ellipse
              cx={MAST_X}
              cy={516}
              rx={38}
              ry={9}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={3.5}
            />
            <ellipse
              cx={MAST_X}
              cy={516}
              rx={38}
              ry={9}
              fill="none"
              stroke="#475569"
              strokeWidth={1.1}
            />

            {/* Top cylindrical mast clamp collar (Punt crític d = 0) */}
            <g>
              <rect
                x={MAST_X - 15}
                y={anchorY - 6}
                width={30}
                height={15}
                rx={4}
                fill="#f59e0b"
                stroke="#fef3c7"
                strokeWidth={1.5}
              />
              <ellipse
                cx={MAST_X}
                cy={anchorY - 5}
                rx={15}
                ry={4}
                fill="#fbbf24"
                stroke="#fef3c7"
                strokeWidth={1}
              />
            </g>

            <text
              x={MAST_X - 54}
              y={565}
              textAnchor="end"
              fill="#94a3b8"
              fontSize={11}
              fontWeight={600}
            >
              TORRETA
            </text>
            <text
              x={MAST_X - 54}
              y={579}
              textAnchor="end"
              fill="#64748b"
              fontSize={10}
            >
              Tram cònic superior
            </text>
          </g>
        )}

        {/* === FREE CANTILEVER MAST (ABOVE CRITICAL ANCHOR POINT) === */}
        <g>
          {/* Ghost undeformed mast reference line when deflected */}
          {showActiveSimulation && maxTipDeflectionPx > 2 && (
            <line
              x1={MAST_X}
              y1={anchorY}
              x2={MAST_X}
              y2={mastTopY}
              stroke="#64748b"
              strokeWidth={1.2}
              strokeDasharray="4 4"
              opacity={0.55}
            />
          )}

          {/* 2.5D cylindrical mast (flexes elastically when calculated) */}
          <polygon
            points={buildDeflectedMastPolygon()}
            fill={
              showActiveSimulation && calculation.status === 'fail'
                ? 'url(#mastDanger)'
                : 'url(#mastCylinder)'
            }
            stroke={
              showActiveSimulation && calculation.status === 'fail'
                ? '#fda4af'
                : '#475569'
            }
            strokeWidth={1.1}
          />

          {/* Top 3D oval cap of the cylindrical mast */}
          <ellipse
            cx={MAST_X + getDeflectionAtDistance(freeMastLengthM)}
            cy={mastTopY}
            rx={mastHalfWidth}
            ry={3}
            fill="#e2e8f0"
            stroke="#475569"
            strokeWidth={1}
          />

          {/* Pulsing structural failure ring at anchor point if mast fails */}
          {showActiveSimulation && calculation.status === 'fail' && (
            <g pointerEvents="none">
              <circle
                cx={MAST_X}
                cy={anchorY}
                r={26}
                fill="none"
                stroke="#f43f5e"
                strokeWidth={2.6}
                className="animate-stress-ring"
              />
              <circle cx={MAST_X} cy={anchorY} r={14} fill="#f43f5e" opacity={0.25} />
            </g>
          )}
        </g>

        {/* === CRITICAL ANCHOR POINT DATUM LINE (d = 0,00 m) === */}
        <g pointerEvents="none">
          <line
            x1={44}
            y1={anchorY}
            x2={SVG_W - 22}
            y2={anchorY}
            stroke="#f59e0b"
            strokeWidth={1.3}
            strokeDasharray="6 4"
            opacity={0.75}
          />
          <rect
            x={46}
            y={anchorY - 22}
            width={176}
            height={19}
            rx={4}
            fill="#451a03"
            fillOpacity={0.9}
            stroke="#f59e0b"
            strokeWidth={1}
          />
          <text
            x={54}
            y={anchorY - 9}
            fill="#fde68a"
            fontSize={10.5}
            fontWeight={700}
          >
            PUNT D'ANCLATGE (d = 0,00 m)
          </text>
        </g>

        {/* === LEFT VERTICAL METER SCALE === */}
        <g pointerEvents="none" opacity={0.8}>
          <line
            x1={66}
            y1={mastTopY}
            x2={66}
            y2={anchorY}
            stroke="#475569"
            strokeWidth={1}
          />
          {rulerTicks.map((m) => {
            const y = distanceToY(m);
            const isWhole = Math.abs(m - Math.round(m)) < 0.01;
            return (
              <g key={m}>
                <line
                  x1={isWhole ? 58 : 62}
                  y1={y}
                  x2={70}
                  y2={y}
                  stroke={isWhole ? '#94a3b8' : '#475569'}
                  strokeWidth={isWhole ? 1.3 : 1}
                />
                {isWhole && (
                  <text
                    x={54}
                    y={y + 3.5}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize={10}
                    className="font-mono"
                  >
                    {m}m
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* === BENDING MOMENT DIAGRAM M(z) ON RIGHT SIDE === */}
        {showActiveSimulation && (
          <g pointerEvents="none">
            {/* Panel title */}
            <text
              x={diagramBaseX + 4}
              y={mastTopY - 14}
              fill="#cbd5e1"
              fontSize={11}
              fontWeight={700}
            >
              DIAGRAMA M(z)
            </text>
            <text
              x={diagramBaseX + 4}
              y={mastTopY - 2}
              fill="#64748b"
              fontSize={9.5}
              className="font-mono"
            >
              Moment flector (N·m)
            </text>

            {/* Diagram axis */}
            <line
              x1={diagramBaseX}
              y1={mastTopY}
              x2={diagramBaseX}
              y2={anchorY}
              stroke="#64748b"
              strokeWidth={1.4}
            />
            <line
              x1={diagramBaseX}
              y1={anchorY}
              x2={diagramBaseX + diagramMaxW + 10}
              y2={anchorY}
              stroke="#64748b"
              strokeWidth={1.2}
            />

            {/* Total bending moment filled polygon */}
            <path
              d={buildTotalMomentPath()}
              fill={
                calculation.status === 'fail'
                  ? 'url(#momentFillFail)'
                  : calculation.status === 'warning'
                    ? 'url(#momentFillWarn)'
                    : 'url(#momentFillSafe)'
              }
              stroke={
                calculation.status === 'fail'
                  ? '#fb7185'
                  : calculation.status === 'warning'
                    ? '#fbbf24'
                    : '#38bdf8'
              }
              strokeWidth={2}
            />

            {/* Highlighted hovered antenna slice on the M(z) diagram */}
            {hoveredContribution && (
              <path
                d={buildHoveredContributionPath()}
                fill={CATEGORY_META[hoveredContribution.antenna.category].color}
                fillOpacity={0.55}
                stroke={CATEGORY_META[hoveredContribution.antenna.category].color}
                strokeWidth={2.2}
              />
            )}

            {/* Vertical M_max limit line of the selected mast */}
            <line
              x1={momentToDiagramX(calculation.maxAllowedMomentNm)}
              y1={mastTopY + 6}
              x2={momentToDiagramX(calculation.maxAllowedMomentNm)}
              y2={anchorY + 6}
              stroke="#f43f5e"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text
              x={momentToDiagramX(calculation.maxAllowedMomentNm)}
              y={anchorY + 20}
              textAnchor="middle"
              fill="#fda4af"
              fontSize={9.5}
              fontWeight={700}
              className="font-mono"
            >
              M_max={calculation.maxAllowedMomentNm}
            </text>

            {/* Total M_f readout at base */}
            <text
              x={momentToDiagramX(calculation.totalMomentNm)}
              y={anchorY + 34}
              textAnchor="middle"
              fill={calculation.status === 'fail' ? '#fb7185' : '#38bdf8'}
              fontSize={10.5}
              fontWeight={700}
              className="font-mono"
            >
              Total: {formatNumberCa(calculation.totalMomentNm, 0)} N·m
            </text>
          </g>
        )}

        {/* === HOVERED ANTENNA LEVER ARM (AFTER CALCULATION) === */}
        {hoveredContribution && (
          <g pointerEvents="none">
            {(() => {
              const antY = distanceToY(hoveredContribution.distanceFromAnchorM);
              const color = CATEGORY_META[hoveredContribution.antenna.category].color;
              const armX = 148;
              return (
                <>
                  {/* Horizontal projection lines */}
                  <line
                    x1={armX - 6}
                    y1={antY}
                    x2={MAST_X + getDeflectionAtDistance(hoveredContribution.distanceFromAnchorM)}
                    y2={antY}
                    stroke={color}
                    strokeWidth={1.2}
                    strokeDasharray="4 3"
                    opacity={0.8}
                  />
                  {/* Lever arm bracket */}
                  <line
                    x1={armX}
                    y1={antY + 4}
                    x2={armX}
                    y2={anchorY - 4}
                    stroke={color}
                    strokeWidth={2.4}
                    markerStart="url(#dimArrowSky)"
                    markerEnd="url(#dimArrowSky)"
                  />
                  <rect
                    x={armX - 54}
                    y={(antY + anchorY) / 2 - 14}
                    width={108}
                    height={28}
                    rx={6}
                    fill="#0f172a"
                    stroke={color}
                    strokeWidth={1.4}
                  />
                  <text
                    x={armX}
                    y={(antY + anchorY) / 2 - 1}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize={10.5}
                    fontWeight={700}
                    className="font-mono"
                  >
                    d{hoveredContribution.index} = {formatNumberCa(hoveredContribution.distanceFromAnchorM, 2)} m
                  </text>
                  <text
                    x={armX}
                    y={(antY + anchorY) / 2 + 10}
                    textAnchor="middle"
                    fill={color}
                    fontSize={9}
                    fontWeight={600}
                  >
                    Distància anclatge
                  </text>
                </>
              );
            })()}
          </g>
        )}

        {/* === PLACED ANTENNAS ON THE MAST === */}
        {placedAntennas.map((placed) => {
          const model = catalog.find((a) => a.id === placed.antennaId);
          if (!model) return null;

          const y = distanceToY(placed.distanceFromAnchorM);
          const x = MAST_X + getDeflectionAtDistance(placed.distanceFromAnchorM);
          const isHovered = hoveredInstanceId === placed.instanceId;
          const isSelected = selectedInstanceId === placed.instanceId;
          const isDragging = draggingInstanceId === placed.instanceId;
          const isDimmed =
            hoveredContribution !== null && !isHovered && !isDragging;
          const windLoadQ = getAntennaWindLoad(model, windSpeed);
          const contribForPlaced = showActiveSimulation
            ? calculation.contributions.find((c) => c.instanceId === placed.instanceId) ?? null
            : null;
          const meta = CATEGORY_META[model.category];

          // Wind force arrow length & horizontal offset so Q_i badge never overlaps antenna geometry
          const arrowLen = Math.max(36, Math.min(92, 28 + windLoadQ * 0.08));
          const arrowEndX =
            placed.side === 'left'
              ? x - (model.category === 'SAT' ? 76 : 80)
              : x - 34;
          const arrowStartX = Math.max(82, arrowEndX - arrowLen);

          return (
            <g key={placed.instanceId}>
              {/* Horizontal wind load vector Q_i pushing the antenna (shown when calculated) */}
              {showActiveSimulation && (
                <g pointerEvents="none" opacity={isDimmed ? 0.25 : 1}>
                  <line
                    x1={arrowStartX}
                    y1={y}
                    x2={arrowEndX}
                    y2={y}
                    stroke={isHovered ? '#fb923c' : '#38bdf8'}
                    strokeWidth={isHovered ? 3.2 : 2}
                    markerEnd={isHovered ? 'url(#arrowWindHot)' : 'url(#arrowWind)'}
                  />
                  <rect
                    x={arrowStartX}
                    y={y - 21}
                    width={72}
                    height={16}
                    rx={4}
                    fill={isHovered ? '#431407' : '#0c4a6e'}
                    fillOpacity={0.94}
                    stroke={isHovered ? '#fb923c' : '#38bdf8'}
                    strokeWidth={0.9}
                  />
                  <text
                    x={arrowStartX + 36}
                    y={y - 10}
                    textAnchor="middle"
                    fill={isHovered ? '#fed7aa' : '#bae6fd'}
                    fontSize={9.5}
                    fontWeight={700}
                    className="font-mono"
                  >
                    Q{contribForPlaced ? contribForPlaced.index : ''} = {windLoadQ} N
                  </text>
                </g>
              )}

              {/* Interactive Draggable Antenna Group */}
              <g
                transform={`translate(${x}, ${y})`}
                className={isDragging ? 'cursor-grabbing' : 'cursor-grab'}
                onPointerDown={(e) => handleAntennaPointerDown(e, placed.instanceId)}
                onPointerMove={(e) => handleAntennaPointerMove(e, placed.instanceId)}
                onPointerUp={(e) => handleAntennaPointerUp(e, placed.instanceId)}
                onPointerCancel={(e) => handleAntennaPointerUp(e, placed.instanceId)}
                onMouseEnter={() => {
                  if (!draggingInstanceId) onHoverInstance(placed.instanceId);
                }}
                onMouseLeave={() => {
                  if (!draggingInstanceId) onHoverInstance(null);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedInstanceId(placed.instanceId);
                  setContextMenu(null);
                  onHoverInstance(placed.instanceId);
                }}
                onContextMenu={(e) => handleAntennaContextMenu(e, placed.instanceId)}
              >
                {/* Invisible generous hit area for effortless hover & dragging */}
                <rect
                  x={placed.side === 'right' ? -30 : -98}
                  y={-26}
                  width={128}
                  height={52}
                  fill="transparent"
                />

                {/* Visible selection outline when antenna is selected */}
                {isSelected && (
                  <rect
                    x={placed.side === 'right' ? -28 : -96}
                    y={-28}
                    width={124}
                    height={56}
                    rx={10}
                    fill="#38bdf8"
                    fillOpacity={0.08}
                    stroke="#38bdf8"
                    strokeWidth={1.6}
                    strokeDasharray="5 3"
                    pointerEvents="none"
                  />
                )}

                <AntennaGraphic
                  antenna={model}
                  side={placed.side}
                  isHovered={isHovered || isSelected || isDragging}
                  isDimmed={isDimmed}
                />

                {/* Compact antenna tag badge & quick actions (kept clear of wind arrows on the left) */}
                <g
                  transform={`translate(${placed.side === 'right' ? 96 : 22}, -13)`}
                  opacity={isDimmed ? 0.35 : 1}
                >
                  <rect
                    x={0}
                    y={0}
                    width={126}
                    height={26}
                    rx={6}
                    fill="#0f172a"
                    fillOpacity={0.94}
                    stroke={
                      isSelected
                        ? '#38bdf8'
                        : isHovered || isDragging
                          ? meta.color
                          : '#334155'
                    }
                    strokeWidth={isSelected ? 2 : isHovered || isDragging ? 1.5 : 1}
                  />
                  <circle cx={9} cy={13} r={3.5} fill={meta.color} />
                  <text
                    x={17}
                    y={11}
                    fill="#f1f5f9"
                    fontSize={9.5}
                    fontWeight={700}
                  >
                    {model.category} · {formatNumberCa(placed.distanceFromAnchorM, 2)}m
                  </text>
                  <text
                    x={17}
                    y={21.5}
                    fill="#94a3b8"
                    fontSize={8.5}
                    className="font-mono"
                  >
                    Q = {windLoadQ} N
                  </text>

                  {/* Flip side button */}
                  <g
                    transform="translate(92, 5)"
                    className="cursor-pointer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onFlipAntenna(placed.instanceId);
                    }}
                  >
                    <title>Canviar de costat</title>
                    <rect
                      x={0}
                      y={0}
                      width={14}
                      height={16}
                      rx={3}
                      fill="#1e293b"
                      stroke="#475569"
                      strokeWidth={0.8}
                    />
                    <text x={7} y={11.5} textAnchor="middle" fill="#cbd5e1" fontSize={9}>
                      ⇄
                    </text>
                  </g>

                  {/* Remove button */}
                  <g
                    transform="translate(108, 5)"
                    className="cursor-pointer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveAntenna(placed.instanceId);
                    }}
                  >
                    <title>Treure antena del pal</title>
                    <rect
                      x={0}
                      y={0}
                      width={14}
                      height={16}
                      rx={3}
                      fill="#4c0519"
                      stroke="#f43f5e"
                      strokeWidth={0.8}
                    />
                    <text x={7} y={11.5} textAnchor="middle" fill="#fda4af" fontSize={9.5}>
                      ×
                    </text>
                  </g>
                </g>
              </g>
            </g>
          );
        })}

        {/* === GHOST PREVIEW WHEN DRAGGING AN ANTENNA FROM CATALOG === */}
        {activeDraggedCatalogModel && catalogDragDistanceM !== null && (
          <g
            transform={`translate(${MAST_X}, ${distanceToY(catalogDragDistanceM)})`}
            pointerEvents="none"
          >
            <AntennaGraphic
              antenna={activeDraggedCatalogModel}
              side="right"
              isHovered
              isPreview
            />
          </g>
        )}

        {/* === LIVE DRAG DIMENSIONS: DISTANCE TO ANCHOR & DISTANCE TO NEAREST ANTENNA === */}
        {activeMeasureTarget && (
          <g pointerEvents="none">
            {(() => {
              const targetY = distanceToY(activeMeasureTarget.distanceM);
              const anchorDimX = 132;
              const nearestDimX = 486;

              return (
                <>
                  {/* 1. Distance to Anchor Point (Punt d'anclatge) */}
                  <line
                    x1={anchorDimX - 6}
                    y1={targetY}
                    x2={MAST_X}
                    y2={targetY}
                    stroke="#38bdf8"
                    strokeWidth={1.2}
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={anchorDimX}
                    y1={targetY + 4}
                    x2={anchorDimX}
                    y2={anchorY - 4}
                    stroke="#38bdf8"
                    strokeWidth={2.2}
                    markerStart="url(#dimArrowSky)"
                    markerEnd="url(#dimArrowSky)"
                  />
                  <rect
                    x={anchorDimX - 64}
                    y={(targetY + anchorY) / 2 - 17}
                    width={128}
                    height={34}
                    rx={7}
                    fill="#082f49"
                    fillOpacity={0.96}
                    stroke="#38bdf8"
                    strokeWidth={1.5}
                  />
                  <text
                    x={anchorDimX}
                    y={(targetY + anchorY) / 2 - 3}
                    textAnchor="middle"
                    fill="#bae6fd"
                    fontSize={9}
                    fontWeight={600}
                  >
                    DISTÀNCIA A L'ANCLATGE
                  </text>
                  <text
                    x={anchorDimX}
                    y={(targetY + anchorY) / 2 + 11}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={12}
                    fontWeight={800}
                    className="font-mono"
                  >
                    d = {formatNumberCa(activeMeasureTarget.distanceM, 2)} m
                  </text>

                  {/* 2. Distance to Nearest Antenna (Antena més propera) */}
                  {nearestInfo && (
                    <>
                      {(() => {
                        const neighY = distanceToY(nearestInfo.neighbor.distanceFromAnchorM);
                        const yMin = Math.min(targetY, neighY);
                        const yMax = Math.max(targetY, neighY);
                        const midY = (yMin + yMax) / 2;
                        const accent = isClearanceWarning ? '#f59e0b' : '#34d399';
                        const bgFill = isClearanceWarning ? '#451a03' : '#022c22';
                        const markerUrl = isClearanceWarning
                          ? 'url(#dimArrowWarn)'
                          : 'url(#dimArrowOk)';

                        return (
                          <>
                            {/* Guide lines to both antennas */}
                            <line
                              x1={MAST_X}
                              y1={targetY}
                              x2={nearestDimX + 6}
                              y2={targetY}
                              stroke={accent}
                              strokeWidth={1.2}
                              strokeDasharray="4 3"
                            />
                            <line
                              x1={MAST_X}
                              y1={neighY}
                              x2={nearestDimX + 6}
                              y2={neighY}
                              stroke={accent}
                              strokeWidth={1.2}
                              strokeDasharray="4 3"
                            />
                            {/* Vertical separation line */}
                            {yMax - yMin > 10 && (
                              <line
                                x1={nearestDimX}
                                y1={yMin + 4}
                                x2={nearestDimX}
                                y2={yMax - 4}
                                stroke={accent}
                                strokeWidth={2.2}
                                markerStart={markerUrl}
                                markerEnd={markerUrl}
                              />
                            )}
                            {/* Callout badge */}
                            <rect
                              x={nearestDimX + 10}
                              y={midY - 21}
                              width={156}
                              height={42}
                              rx={7}
                              fill={bgFill}
                              fillOpacity={0.96}
                              stroke={accent}
                              strokeWidth={1.5}
                            />
                            <text
                              x={nearestDimX + 88}
                              y={midY - 7}
                              textAnchor="middle"
                              fill={isClearanceWarning ? '#fde68a' : '#a7f3d0'}
                              fontSize={8.8}
                              fontWeight={700}
                            >
                              ANTENA MÉS PROPERA
                            </text>
                            <text
                              x={nearestDimX + 88}
                              y={midY + 6}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize={12}
                              fontWeight={800}
                              className="font-mono"
                            >
                              Δh = {formatNumberCa(nearestInfo.gapM, 2)} m
                            </text>
                            <text
                              x={nearestDimX + 88}
                              y={midY + 17}
                              textAnchor="middle"
                              fill={accent}
                              fontSize={8.2}
                              fontWeight={600}
                            >
                              {isClearanceWarning
                                ? `Incompleix normativa (mín. ≥ 1,00 m)`
                                : `Correcte ≥ 1,00 m (${nearestAntennaModel?.category ?? ''})`}
                            </text>
                          </>
                        );
                      })()}
                    </>
                  )}
                </>
              );
            })()}
          </g>
        )}

        {/* Empty state prompt inside canvas */}
        {placedAntennas.length === 0 && !activeDraggedCatalogModel && (
          <g pointerEvents="none">
            <rect
              x={MAST_X + 36}
              y={220}
              width={255}
              height={74}
              rx={12}
              fill="#0f172a"
              fillOpacity={0.9}
              stroke="#334155"
              strokeDasharray="5 4"
            />
            <text x={MAST_X + 52} y={248} fill="#e2e8f0" fontSize={12.5} fontWeight={700}>
              Pal buit — afegeix antenes!
            </text>
            <text x={MAST_X + 52} y={266} fill="#94a3b8" fontSize={10.5}>
              Arrossega qualsevol antena del catàleg
            </text>
            <text x={MAST_X + 52} y={281} fill="#94a3b8" fontSize={10.5}>
              o carrega un exemple guiat a la barra superior.
            </text>
          </g>
        )}
      </svg>

      {/* === FLOATING HOVER IMPACT CARD (SHOWN WHEN HOVERING AN ANTENNA AFTER CALCULATION) === */}
      {hoveredContribution && calculation && (
        <div className="absolute bottom-3 left-3 z-20 max-w-sm rounded-xl border border-slate-700/90 bg-slate-900/95 backdrop-blur-md p-3.5 shadow-2xl pointer-events-none">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    CATEGORY_META[hoveredContribution.antenna.category].color,
                }}
              />
              <span className="text-xs font-bold text-white truncate">
                {hoveredContribution.antenna.manufacturer}{' '}
                {hoveredContribution.antenna.model}
              </span>
            </div>
            <span className="font-mono text-xs font-extrabold text-sky-300 shrink-0">
              {formatNumberCa(hoveredContribution.shareOfTotalPercent, 1)}% del total
            </span>
          </div>

          {/* Visual contribution bar */}
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden mb-2.5">
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${Math.min(100, hoveredContribution.shareOfTotalPercent)}%`,
                backgroundColor:
                  CATEGORY_META[hoveredContribution.antenna.category].color,
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-center mb-2">
            <div className="rounded-lg bg-slate-800/80 px-2 py-1">
              <div className="text-[10px] text-slate-400">
                Càrrega (Q<sub>{hoveredContribution.index}</sub>)
              </div>
              <div className="font-mono text-xs font-bold text-slate-100">
                {hoveredContribution.windLoadN} N
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/80 px-2 py-1">
              <div className="text-[10px] text-slate-400">
                Distància (d<sub>{hoveredContribution.index}</sub>)
              </div>
              <div className="font-mono text-xs font-bold text-slate-100">
                {formatNumberCa(hoveredContribution.distanceFromAnchorM, 2)} m
              </div>
            </div>
            <div className="rounded-lg bg-slate-800/80 px-2 py-1">
              <div className="text-[10px] text-slate-400">
                Moment (Q<sub>{hoveredContribution.index}</sub>·d<sub>{hoveredContribution.index}</sub>)
              </div>
              <div className="font-mono text-xs font-bold text-amber-300">
                {formatNumberCa(hoveredContribution.momentNm, 1)} N·m
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-300 leading-snug border-t border-slate-800 pt-2">
            <span className="text-slate-400">Sense aquesta antena: </span>
            <span className="font-mono font-semibold text-white">
              {formatNumberCa(hoveredContribution.totalWithoutThisNm, 1)} N·m
            </span>{' '}
            ({formatNumberCa(hoveredContribution.utilizationWithoutThisPercent, 0)}%)
            {calculation.status === 'fail' &&
              hoveredContribution.statusWithoutThis !== 'fail' && (
                <span className="ml-1.5 inline-block rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  El pal passaria a AGUANTAR!
                </span>
              )}
          </div>
        </div>
      )}

      {/* Subtle hint at bottom-left when selected or calculated */}
      {!hoveredContribution && selectedInstanceId && (
        <div className="absolute bottom-3 left-3 z-10 rounded-lg bg-slate-900/90 border border-sky-500/45 backdrop-blur px-3 py-1.5 text-[11px] text-sky-200 flex items-center gap-2 pointer-events-none shadow-lg">
          <span>Antena seleccionada · Prem</span>
          <kbd className="rounded bg-slate-800 border border-slate-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
            Supr
          </kbd>
          <span>per eliminar o clic dret per opcions.</span>
        </div>
      )}

      {showActiveSimulation && !hoveredContribution && !selectedInstanceId && placedAntennas.length > 0 && (
        <div className="absolute bottom-3 left-3 z-10 rounded-lg bg-slate-900/80 border border-slate-700/70 backdrop-blur px-3 py-1.5 text-[11px] text-sky-200 pointer-events-none">
          Passa el cursor per sobre de cada antena per veure el seu impacte exacte sobre el moment flector total.
        </div>
      )}

      {/* === RIGHT-CLICK CONTEXT MENU === */}
      {contextMenu &&
        (() => {
          const placed = placedAntennas.find((p) => p.instanceId === contextMenu.instanceId);
          const model = placed ? catalog.find((c) => c.id === placed.antennaId) : null;
          if (!placed || !model) return null;
          const meta = CATEGORY_META[model.category];

          return (
            <div
              style={{ left: contextMenu.x, top: contextMenu.y }}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute z-30 w-56 rounded-xl border border-slate-700 bg-slate-900/95 backdrop-blur-md shadow-2xl overflow-hidden py-1"
            >
              {/* Menu Header */}
              <div className="px-3 py-2 border-b border-slate-800 flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: meta.color }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {model.model}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    d = {formatNumberCa(placed.distanceFromAnchorM, 2)} m · Q ={' '}
                    {getAntennaWindLoad(model, windSpeed)} N
                  </div>
                </div>
              </div>

              {/* Action: Flip side */}
              <button
                type="button"
                onClick={() => {
                  onFlipAntenna(placed.instanceId);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 transition cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />
                <span>Canviar de costat</span>
              </button>

              <div className="my-1 border-t border-slate-800" />

              {/* Action: Delete antenna */}
              <button
                type="button"
                onClick={() => {
                  onRemoveAntenna(placed.instanceId);
                  setSelectedInstanceId(null);
                  setContextMenu(null);
                }}
                className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-300 hover:bg-rose-950/70 hover:text-rose-200 flex items-center justify-between gap-2 transition cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  Eliminar antena
                </span>
                <kbd className="rounded bg-rose-950 border border-rose-500/40 px-1.5 py-0.5 font-mono text-[10px] text-rose-200">
                  Supr
                </kbd>
              </button>
            </div>
          );
        })()}
    </div>
  );
};
