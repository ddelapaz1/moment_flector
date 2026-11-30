import React from 'react';
import {
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  Info,
  RadioTower,
  ShieldAlert,
  Trash2,
  Wind,
} from 'lucide-react';
import {
  AntennaContribution,
  CalculationResult,
  MastSpec,
  SupportType,
  WindSpeed,
} from '../types';
import { CATEGORY_META, MAST_SPECS } from '../data/catalog';
import {
  MIN_ANTENNA_SEPARATION_M,
  NORMATIVE_MAX_STANDARD_MOMENT_NM,
  SpacingViolation,
  WALL_MAST_TOTAL_LENGTH_M,
  formatNumberCa,
} from '../utils/physics';

interface CalculationPanelProps {
  supportType: SupportType;
  wallAnchorHeightM: number;
  towerUpperMastLengthM: number;
  mastSpec: MastSpec;
  windSpeed: WindSpeed;
  placedCount: number;
  spacingViolations: SpacingViolation[];
  calculation: CalculationResult | null;
  altWindMomentNm: number | null;
  isStale: boolean;
  hoveredInstanceId: string | null;
  onChangeSupportType: (type: SupportType) => void;
  onChangeWallAnchorHeight: (heightM: number) => void;
  onChangeTowerUpperMastLength: (lenM: number) => void;
  onChangeMastSpec: (specId: string) => void;
  onChangeWindSpeed: (speed: WindSpeed) => void;
  onCalculate: () => void;
  onClearAntennas: () => void;
  onHoverInstance: (instanceId: string | null) => void;
}

export const CalculationPanel: React.FC<CalculationPanelProps> = ({
  supportType,
  wallAnchorHeightM,
  towerUpperMastLengthM,
  mastSpec,
  windSpeed,
  placedCount,
  spacingViolations,
  calculation,
  altWindMomentNm,
  isStale,
  hoveredInstanceId,
  onChangeSupportType,
  onChangeWallAnchorHeight,
  onChangeTowerUpperMastLength,
  onChangeMastSpec,
  onChangeWindSpeed,
  onCalculate,
  onClearAntennas,
  onHoverInstance,
}) => {
  const showResults = calculation !== null && !isStale;
  const hoveredContribution: AntennaContribution | null =
    showResults && hoveredInstanceId
      ? calculation.contributions.find((c) => c.instanceId === hoveredInstanceId) ?? null
      : null;

  const freeWallLength = WALL_MAST_TOTAL_LENGTH_M - wallAnchorHeightM;

  return (
    <aside className="flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-900/75 backdrop-blur overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 1. Support Type Selector */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              1. Tipus de suport i pal
            </h2>
            {placedCount > 0 && (
              <button
                type="button"
                onClick={onClearAntennas}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 transition cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                Buidar pal
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeSupportType('wall-mast')}
              className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                supportType === 'wall-mast'
                  ? 'bg-sky-500/15 border-sky-400 text-white shadow-sm'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <Building2 className="w-4 h-4 text-sky-400" />
              <div className="text-xs font-bold leading-tight">Pal 6 m a paret</div>
              <div className="text-[10px] opacity-80">Anclat amb 2 grapes</div>
            </button>

            <button
              type="button"
              onClick={() => onChangeSupportType('tower-mast')}
              className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                supportType === 'tower-mast'
                  ? 'bg-sky-500/15 border-sky-400 text-white shadow-sm'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <RadioTower className="w-4 h-4 text-amber-400" />
              <div className="text-xs font-bold leading-tight">Pal sobre torreta</div>
              <div className="text-[10px] opacity-80">Tram cònic superior</div>
            </button>
          </div>

          {/* Geometry control specific to support */}
          <div className="mt-3 rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-2.5">
            {supportType === 'wall-mast' ? (
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-300 font-medium">
                    Alçada grapa superior (empotrament)
                  </span>
                  <span className="font-mono font-bold text-amber-300">
                    {formatNumberCa(wallAnchorHeightM, 2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={2.4}
                  step={0.1}
                  value={wallAnchorHeightM}
                  onChange={(e) => onChangeWallAnchorHeight(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Mín. ICT (1/6 = 1,0 m)</span>
                  <span className="font-mono text-sky-300">
                    Voladís lliure: {formatNumberCa(freeWallLength, 2)} m
                  </span>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-300 font-medium">
                    Pal lliure sobre collar torreta
                  </span>
                  <span className="font-mono font-bold text-sky-300">
                    {formatNumberCa(towerUpperMastLengthM, 1)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={2.0}
                  max={6.0}
                  step={0.5}
                  value={towerUpperMastLengthM}
                  onChange={(e) => onChangeTowerUpperMastLength(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>2,0 m</span>
                  <span>3,0 m (estàndard)</span>
                  <span>6,0 m</span>
                </div>
              </div>
            )}

            {/* Mast Spec Selector */}
            <div className="pt-1 border-t border-slate-800/80">
              <label className="block text-[11px] text-slate-300 font-medium mb-1">
                Especificació del pal (resistència M<sub>max</sub>)
              </label>
              <select
                value={mastSpec.id}
                onChange={(e) => onChangeMastSpec(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
              >
                {MAST_SPECS.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.name} — M_max {spec.maxBendingMomentNm} N·m
                  </option>
                ))}
              </select>
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                <span>
                  {mastSpec.manufacturer} {mastSpec.reference} · {mastSpec.material}
                </span>
                <span className="font-mono text-slate-200 font-semibold">
                  {mastSpec.maxBendingMomentNm} N·m
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Wind Conditions */}
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            2. Condicions extremes de vent (RD 346/2011)
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChangeWindSpeed(130)}
              className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                windSpeed === 130
                  ? 'bg-sky-500/15 border-sky-400 text-white'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Wind className="w-3.5 h-3.5 text-sky-400" />
                130 km/h
              </div>
              <div className="text-[10px] opacity-80 mt-0.5">
                Alçada &lt; 20 m
              </div>
            </button>

            <button
              type="button"
              onClick={() => onChangeWindSpeed(150)}
              className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                windSpeed === 150
                  ? 'bg-orange-500/15 border-orange-400 text-white'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <Wind className="w-3.5 h-3.5 text-orange-400" />
                150 km/h
              </div>
              <div className="text-[10px] opacity-80 mt-0.5">
                Alçada ≥ 20 m
              </div>
            </button>
          </div>
        </section>

        {/* 3. Normative Spacing Alert (if any pair < 1,00 m) & Calculate CTA Button */}
        <section className="space-y-2.5">
          {spacingViolations.length > 0 && (
            <div className="rounded-xl border border-amber-500/50 bg-amber-950/45 p-3 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="leading-snug">
                <div className="font-bold">
                  Avís normatiu: separació &lt; {formatNumberCa(MIN_ANTENNA_SEPARATION_M, 2)} m
                </div>
                <p className="text-[11px] text-amber-200/85 mt-0.5">
                  Hi ha {spacingViolations.length}{' '}
                  {spacingViolations.length === 1
                    ? 'parell d’antenes separat'
                    : 'parells d’antenes separats'}{' '}
                  per menys d&apos;1,00 m (mínim:{' '}
                  <strong className="font-mono text-white">
                    {formatNumberCa(
                      Math.min(...spacingViolations.map((v) => v.gapM)),
                      2
                    )}{' '}
                    m
                  </strong>
                  ). Separa-les arrossegant-les pel pal.
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={placedCount === 0}
            onClick={onCalculate}
            className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 px-4 font-bold text-sm transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isStale || !calculation
                ? 'bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 shadow-lg shadow-sky-500/25'
                : 'bg-slate-800 hover:bg-slate-700 text-sky-200 border border-sky-500/40'
            }`}
          >
            <Calculator className="w-4 h-4" />
            {isStale
              ? 'Recalcular moment flector'
              : calculation
                ? 'Tornar a simular vent extrem'
                : 'Calcular moment flector'}
          </button>
        </section>

        {/* 4. Calculation Results */}
        {showResults && (
          <section className="space-y-3 pt-1">
            {/* Verdict Banner */}
            <div
              className={`rounded-xl border p-3.5 ${
                calculation.status === 'fail'
                  ? 'bg-rose-950/60 border-rose-500/60'
                  : calculation.status === 'warning'
                    ? 'bg-amber-950/55 border-amber-500/60'
                    : 'bg-emerald-950/50 border-emerald-500/55'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {calculation.status === 'fail' ? (
                  <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                ) : calculation.status === 'warning' ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                )}

                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-extrabold ${
                      calculation.status === 'fail'
                        ? 'text-rose-200'
                        : calculation.status === 'warning'
                          ? 'text-amber-200'
                          : 'text-emerald-200'
                    }`}
                  >
                    {calculation.status === 'fail'
                      ? 'El pal NO aguanta!'
                      : calculation.status === 'warning'
                        ? 'Aguanta, però al límit!'
                        : 'El pal aguanta perfectament'}
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                    {calculation.status === 'fail'
                      ? 'El moment flector supera la resistència del pal. Baixa les antenes amb més càrrega Q cap a l’anclatge o tria un pal reforçat.'
                      : calculation.status === 'warning'
                        ? 'Supera el 80% de la capacitat del pal. Convé revisar l’ordenació o incrementar el diàmetre per tenir més marge de seguretat.'
                        : `Compleix sota vent extrem de ${windSpeed} km/h amb un factor de seguretat de ${formatNumberCa(calculation.safetyFactor, 2)}×.`}
                  </p>
                </div>
              </div>

              {/* Numeric summary & progress bar */}
              <div className="mt-3 pt-2.5 border-t border-white/10">
                <div className="flex items-baseline justify-between mb-1.5">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Moment flector total (M)
                    </span>
                    <span className="font-mono text-xl font-extrabold text-white">
                      {formatNumberCa(calculation.totalMomentNm, 1)}{' '}
                      <span className="text-xs font-semibold text-slate-300">N·m</span>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      Límit del pal
                    </span>
                    <span className="font-mono text-sm font-bold text-slate-200">
                      {calculation.maxAllowedMomentNm} N·m (
                      {formatNumberCa(calculation.utilizationPercent, 1)}%)
                    </span>
                  </div>
                </div>

                {/* Progress Gauge */}
                <div className="h-2.5 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      calculation.status === 'fail'
                        ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                        : calculation.status === 'warning'
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                          : 'bg-gradient-to-r from-sky-400 to-emerald-400'
                    }`}
                    style={{
                      width: `${Math.min(100, calculation.utilizationPercent)}%`,
                    }}
                  />
                </div>

                {/* Alt wind comparison & 1650 N·m normative notice */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10.5px] text-slate-300">
                  <span>
                    Suma càrregues (ΣQ):{' '}
                    <strong className="font-mono text-white">
                      {formatNumberCa(calculation.totalWindLoadN, 0)} N
                    </strong>
                  </span>
                  {altWindMomentNm !== null && (
                    <span className="text-slate-400">
                      A {windSpeed === 130 ? '150' : '130'} km/h:{' '}
                      <strong className="font-mono text-slate-200">
                        {formatNumberCa(altWindMomentNm, 1)} N·m
                      </strong>
                    </span>
                  )}
                </div>

                {calculation.exceedsNormative1650 && (
                  <div className="mt-2 rounded-lg bg-rose-500/20 border border-rose-500/40 px-2.5 py-1.5 text-[10.5px] text-rose-200">
                    Supera els <strong>{NORMATIVE_MAX_STANDARD_MOMENT_NM} N·m</strong> de
                    la norma UNE-EN 60728-11: caldria càlcul estructural específic,
                    instal·lar vents (tirants) o repartir en un altre suport.
                  </div>
                )}
              </div>
            </div>

            {/* Live Expanded Formula Box: M = Q_1·d_1 + Q_2·d_2 + ... */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Fórmula aplicada
              </div>
              <div className="font-mono text-[11px] text-sky-300 leading-relaxed flex flex-wrap items-center gap-x-1 gap-y-0.5">
                <span className="font-bold text-white">M =</span>
                {calculation.contributions.map((item, idx) => {
                  const isHov = hoveredInstanceId === item.instanceId;
                  return (
                    <React.Fragment key={item.instanceId}>
                      {idx > 0 && <span className="text-slate-500">+</span>}
                      <span
                        onMouseEnter={() => onHoverInstance(item.instanceId)}
                        onMouseLeave={() => onHoverInstance(null)}
                        className={`rounded px-1 font-semibold transition cursor-pointer ${
                          isHov
                            ? 'bg-sky-500/25 text-white'
                            : 'hover:bg-slate-800'
                        }`}
                      >
                        Q<sub>{item.index}</sub>·d<sub>{item.index}</sub>
                      </span>
                    </React.Fragment>
                  );
                })}
              </div>
              <div className="font-mono text-[11px] text-slate-300 leading-relaxed flex flex-wrap items-center gap-x-1 gap-y-0.5 pt-1 border-t border-slate-800/80">
                <span className="text-slate-400">M =</span>
                {calculation.contributions.map((item, idx) => {
                  const isHov = hoveredInstanceId === item.instanceId;
                  const color = CATEGORY_META[item.antenna.category].color;
                  return (
                    <React.Fragment key={item.instanceId}>
                      {idx > 0 && <span className="text-slate-500">+</span>}
                      <span
                        onMouseEnter={() => onHoverInstance(item.instanceId)}
                        onMouseLeave={() => onHoverInstance(null)}
                        style={isHov ? { borderColor: color, color: '#ffffff' } : undefined}
                        className={`rounded px-1 font-semibold border transition cursor-pointer ${
                          isHov
                            ? 'bg-slate-800'
                            : 'border-transparent hover:bg-slate-900'
                        }`}
                      >
                        {item.windLoadN}·{formatNumberCa(item.distanceFromAnchorM, 2)}
                      </span>
                    </React.Fragment>
                  );
                })}
                <span className="font-bold text-amber-300">
                  = {formatNumberCa(calculation.totalMomentNm, 1)} N·m
                </span>
              </div>
            </div>

            {/* Stacked Share Bar & Breakdown List */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300 mb-2">
                <span>Efecte de cada antena (passa el cursor!)</span>
                <span className="font-mono text-[10px] text-slate-400">Q·d</span>
              </div>

              {/* Multi-segment bar */}
              <div className="flex h-3 w-full rounded-full overflow-hidden bg-slate-800 mb-3">
                {calculation.contributions.map((item) => {
                  const isHov = hoveredInstanceId === item.instanceId;
                  return (
                    <div
                      key={item.instanceId}
                      onMouseEnter={() => onHoverInstance(item.instanceId)}
                      onMouseLeave={() => onHoverInstance(null)}
                      style={{
                        width: `${item.shareOfTotalPercent}%`,
                        backgroundColor: CATEGORY_META[item.antenna.category].color,
                        opacity: hoveredInstanceId && !isHov ? 0.35 : 1,
                      }}
                      className="h-full transition-opacity cursor-pointer border-r border-slate-950/60 last:border-r-0"
                      title={`${item.antenna.model}: ${formatNumberCa(item.momentNm, 1)} N·m (${formatNumberCa(item.shareOfTotalPercent, 1)}%)`}
                    />
                  );
                })}
              </div>

              {/* Per-antenna interactive rows */}
              <div className="space-y-1.5">
                {calculation.contributions.map((item) => {
                  const meta = CATEGORY_META[item.antenna.category];
                  const isHov = hoveredInstanceId === item.instanceId;
                  return (
                    <div
                      key={item.instanceId}
                      onMouseEnter={() => onHoverInstance(item.instanceId)}
                      onMouseLeave={() => onHoverInstance(null)}
                      className={`rounded-lg border px-2.5 py-2 transition cursor-pointer ${
                        isHov
                          ? 'bg-slate-800/95 border-sky-400/70 shadow-sm'
                          : 'bg-slate-900/60 border-slate-800/90 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          <span className="font-mono text-[10px] font-bold text-slate-400 shrink-0">
                            #{item.index}
                          </span>
                          <span className="text-xs font-semibold text-slate-100 truncate">
                            {item.antenna.model}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-bold text-white shrink-0">
                          {formatNumberCa(item.momentNm, 1)} N·m
                        </span>
                      </div>

                      <div className="mt-1 flex items-center justify-between text-[10.5px] font-mono text-slate-400">
                        <span>
                          Q<sub>{item.index}</sub>={item.windLoadN} N · d<sub>{item.index}</sub>=
                          {formatNumberCa(item.distanceFromAnchorM, 2)} m
                        </span>
                        <span
                          className="font-bold"
                          style={{ color: meta.color }}
                        >
                          {formatNumberCa(item.shareOfTotalPercent, 1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Hover Inspector Summary (fixed min-height so panel never jumps) */}
            {hoveredContribution ? (
              <div className="min-h-[112px] rounded-xl border border-sky-500/45 bg-sky-950/35 p-3 text-xs space-y-1.5">
                <div className="font-bold text-sky-200 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="truncate">
                    Impacte concret: {hoveredContribution.antenna.model}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Aquesta antena aporta{' '}
                  <strong className="font-mono text-white">
                    Q<sub>{hoveredContribution.index}</sub>·d<sub>{hoveredContribution.index}</sub> ={' '}
                    {formatNumberCa(hoveredContribution.momentNm, 1)} N·m
                  </strong>{' '}
                  (un{' '}
                  <strong className="text-sky-300">
                    {formatNumberCa(hoveredContribution.shareOfTotalPercent, 1)}%
                  </strong>{' '}
                  del moment flector total).
                  {hoveredContribution.distanceFromAnchorM > 2 &&
                  hoveredContribution.windLoadN >= 250
                    ? ' Càrrega Q molt alta i massa amunt: baixa-la cap a l’anclatge!'
                    : ' Si la mous més avall, reduiràs d i el seu moment.'}
                </p>
              </div>
            ) : (
              <div className="min-h-[112px] rounded-xl border border-slate-800/80 bg-slate-950/50 p-3 text-[11px] text-slate-400 flex items-center gap-2">
                <Info className="w-4 h-4 text-sky-400 shrink-0" />
                <span>
                  Passa el cursor sobre qualsevol antena del dibuix o de la llista per
                  inspeccionar-ne la contribució exacta sobre el moment flector total.
                </span>
              </div>
            )}
          </section>
        )}

        {/* Helpful placeholder before calculation */}
        {!showResults && (
          <div className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/45 p-4 text-center space-y-1.5">
            <Calculator className="w-6 h-6 text-slate-500 mx-auto" />
            <div className="text-xs font-semibold text-slate-300">
              {placedCount === 0
                ? 'Col·loca almenys una antena al pal'
                : isStale
                  ? 'Has modificat la instal·lació'
                  : 'Llest per fer la simulació'}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {placedCount === 0
                ? 'Selecciona antenes de FM, DAB, UHF o parabòliques del catàleg de l’esquerra.'
                : 'Prem «Calcular moment flector» per aplicar M = Q₁·d₁ + Q₂·d₂ + … i comprovar si el pal aguantarà.'}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
