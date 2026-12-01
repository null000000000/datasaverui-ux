import React, { useId, useMemo } from 'react';

interface InteractiveChartProps {
  values: number[];
  secondaryValues?: number[];
  stroke: string;
  secondaryStroke?: string;
  min?: number;
  max?: number;
  thresholdValue?: number;
  thresholdColor?: string;
  height?: number;
  hoveredIndex: number | null;
  onHoverIndex: (index: number | null) => void;
  label: string;
}

function computePoints(
  values: number[],
  width: number,
  height: number,
  minVal: number,
  maxVal: number,
  padY = 6
): Array<{ x: number; y: number }> {
  if (values.length === 0) return [];
  const span = Math.max(1, maxVal - minVal);
  const usableH = height - padY * 2;
  const stepX = values.length > 1 ? width / (values.length - 1) : width;

  return values.map((v, i) => {
    const clamped = Math.max(minVal, Math.min(maxVal, v));
    const ratio = (clamped - minVal) / span;
    return {
      x: Number((i * stepX).toFixed(2)),
      y: Number((height - padY - ratio * usableH).toFixed(2)),
    };
  });
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = Number(((prev.x + curr.x) / 2).toFixed(2));
    d += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

export const InteractiveChart: React.FC<InteractiveChartProps> = ({
  values,
  secondaryValues,
  stroke,
  secondaryStroke = '#64748B',
  min,
  max,
  thresholdValue,
  thresholdColor = '#FB7185',
  height = 68,
  hoveredIndex,
  onHoverIndex,
  label,
}) => {
  const gradId = useId();
  const width = 320;
  const padY = 6;

  const { computedMin, computedMax, primaryPts, primaryPath, areaPath, secondaryPts, secondaryPath } =
    useMemo(() => {
      const allVals = secondaryValues ? [...values, ...secondaryValues] : values;
      const cMin = min ?? Math.min(...allVals, 0);
      const rawMax = max ?? Math.max(...allVals, 10);
      const cMax = rawMax <= cMin ? cMin + 10 : rawMax * 1.1;

      const pPts = computePoints(values, width, height, cMin, cMax, padY);
      const pPath = buildSmoothPath(pPts);
      const aPath =
        pPts.length > 1
          ? `${pPath} L ${pPts[pPts.length - 1].x} ${height} L ${pPts[0].x} ${height} Z`
          : '';

      const sPts = secondaryValues
        ? computePoints(secondaryValues, width, height, cMin, cMax, padY)
        : [];
      const sPath = buildSmoothPath(sPts);

      return {
        computedMin: cMin,
        computedMax: cMax,
        primaryPts: pPts,
        primaryPath: pPath,
        areaPath: aPath,
        secondaryPts: sPts,
        secondaryPath: sPath,
      };
    }, [values, secondaryValues, min, max, height]);

  const thresholdY = useMemo(() => {
    if (thresholdValue === undefined) return null;
    if (thresholdValue < computedMin || thresholdValue > computedMax) return null;
    const span = Math.max(1, computedMax - computedMin);
    const ratio = (thresholdValue - computedMin) / span;
    return Number((height - padY - ratio * (height - padY * 2)).toFixed(2));
  }, [thresholdValue, computedMin, computedMax, height]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (values.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (values.length - 1));
    if (idx !== hoveredIndex) {
      onHoverIndex(idx);
    }
  };

  const activeIdx =
    hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < primaryPts.length
      ? hoveredIndex
      : null;
  const activePt = activeIdx !== null ? primaryPts[activeIdx] : primaryPts[primaryPts.length - 1];
  const activeSecondaryPt =
    activeIdx !== null && secondaryPts[activeIdx] ? secondaryPts[activeIdx] : null;

  if (values.length === 0) {
    return (
      <div
        role="img"
        aria-label={label}
        style={{ height }}
        className="flex w-full items-center justify-center border-b border-white/[0.06] text-[10.5px] font-mono text-[#8494AA]"
      >
        Awaiting telemetry samples
      </div>
    );
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => onHoverIndex(null)}
      className="w-full cursor-crosshair select-none touch-none overflow-visible"
      style={{ height }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.16" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
        </linearGradient>
      </defs>

      {/* Subtle mid & base horizontal reference hairlines */}
      <line
        x1={0}
        y1={Math.round(height * 0.5)}
        x2={width}
        y2={Math.round(height * 0.5)}
        stroke="rgba(255,255,255,0.04)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={0}
        y1={height - 1}
        x2={width}
        y2={height - 1}
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
      />

      {/* Threshold reference line (e.g. 80% RAM warning boundary) */}
      {thresholdY !== null && (
        <line
          x1={0}
          y1={thresholdY}
          x2={width}
          y2={thresholdY}
          stroke={thresholdColor}
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="3 4"
          vectorEffect="non-scaling-stroke"
        />
      )}

      {/* Soft area gradient */}
      {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

      {/* Secondary trace (e.g. TX upload) */}
      {secondaryPath && (
        <path
          d={secondaryPath}
          fill="none"
          stroke={secondaryStroke}
          strokeWidth="1.25"
          strokeOpacity="0.7"
          strokeDasharray="2.5 3"
          vectorEffect="non-scaling-stroke"
        />
      )}

      {/* Primary trace */}
      {primaryPath && (
        <path
          d={primaryPath}
          fill="none"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}

      {/* Vertical interactive scrub crosshair */}
      {activeIdx !== null && activePt && (
        <line
          x1={activePt.x}
          y1={0}
          x2={activePt.x}
          y2={height}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      )}

      {/* Secondary hovered point */}
      {activeSecondaryPt && (
        <circle
          cx={activeSecondaryPt.x}
          cy={activeSecondaryPt.y}
          r="2.4"
          fill={secondaryStroke}
          stroke="#07090E"
          strokeWidth="1.2"
        />
      )}

      {/* Primary live or hovered point */}
      {activePt && (
        <>
          {activeIdx !== null && (
            <circle
              cx={activePt.x}
              cy={activePt.y}
              r="5.5"
              fill={stroke}
              fillOpacity="0.18"
            />
          )}
          <circle
            cx={activePt.x}
            cy={activePt.y}
            r={activeIdx !== null ? '3' : '2.2'}
            fill={stroke}
            stroke="#07090E"
            strokeWidth="1.3"
          />
        </>
      )}
    </svg>
  );
};
