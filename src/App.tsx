import React, { useMemo, useState } from 'react';
import { BookOpen, Compass, Lightbulb, Sparkles, X } from 'lucide-react';
import {
  AntennaModel,
  CalculationResult,
  PlacedAntenna,
  SupportType,
  TeachingPreset,
  WindSpeed,
} from './types';
import {
  INITIAL_ANTENNA_CATALOG,
  MAST_SPECS,
  TEACHING_PRESETS,
} from './data/catalog';
import {
  MIN_ANTENNA_SEPARATION_M,
  WALL_MAST_TOTAL_LENGTH_M,
  calculateBendingMoment,
  findSpacingViolations,
} from './utils/physics';
import { CatalogPanel } from './components/CatalogPanel';
import { StructureCanvas } from './components/StructureCanvas';
import { CalculationPanel } from './components/CalculationPanel';
import { TheoryView } from './components/TheoryView';

let nextInstanceSeq = 1;
const makeInstanceId = () => `ant-${nextInstanceSeq++}`;

function buildPresetAntennas(preset: TeachingPreset): PlacedAntenna[] {
  return preset.antennas.map((item) => ({
    instanceId: makeInstanceId(),
    antennaId: item.antennaId,
    distanceFromAnchorM: item.distanceFromAnchorM,
    side: item.side,
  }));
}

export const App: React.FC = () => {
  const defaultPreset = TEACHING_PRESETS[0];

  const [activeTab, setActiveTab] = useState<'simulator' | 'theory'>('simulator');
  const [catalog, setCatalog] = useState<AntennaModel[]>(INITIAL_ANTENNA_CATALOG);

  const [supportType, setSupportType] = useState<SupportType>(defaultPreset.supportType);
  const [wallAnchorHeightM, setWallAnchorHeightM] = useState<number>(
    defaultPreset.wallAnchorHeightM
  );
  const [towerUpperMastLengthM, setTowerUpperMastLengthM] = useState<number>(
    defaultPreset.towerUpperMastLengthM
  );
  const [mastSpecId, setMastSpecId] = useState<string>(defaultPreset.mastSpecId);
  const [windSpeed, setWindSpeed] = useState<WindSpeed>(defaultPreset.windSpeed);

  const [placedAntennas, setPlacedAntennas] = useState<PlacedAntenna[]>(() =>
    buildPresetAntennas(defaultPreset)
  );

  const [calculation, setCalculation] = useState<CalculationResult | null>(null);
  const [isStale, setIsStale] = useState<boolean>(false);
  const [hoveredInstanceId, setHoveredInstanceId] = useState<string | null>(null);
  const [draggingCatalogAntennaId, setDraggingCatalogAntennaId] = useState<string | null>(null);
  const [lessonBanner, setLessonBanner] = useState<string | null>(defaultPreset.lessonNote);

  const mastSpec = useMemo(
    () => MAST_SPECS.find((m) => m.id === mastSpecId) ?? MAST_SPECS[3],
    [mastSpecId]
  );

  const freeMastLengthM =
    supportType === 'wall-mast'
      ? Math.max(1.5, WALL_MAST_TOTAL_LENGTH_M - wallAnchorHeightM)
      : towerUpperMastLengthM;

  const markModified = () => {
    if (calculation !== null) {
      setIsStale(true);
    }
  };

  // Clamp existing antennas if the free mast height shrinks
  const clampAntennasToHeight = (maxFreeM: number) => {
    const maxAllowedD = Math.max(0.4, Number((maxFreeM - 0.1).toFixed(2)));
    setPlacedAntennas((prev) =>
      prev.map((a) => ({
        ...a,
        distanceFromAnchorM: Math.min(a.distanceFromAnchorM, maxAllowedD),
      }))
    );
  };

  const handleSupportTypeChange = (nextType: SupportType) => {
    setSupportType(nextType);
    const nextFree =
      nextType === 'wall-mast'
        ? Math.max(1.5, WALL_MAST_TOTAL_LENGTH_M - wallAnchorHeightM)
        : towerUpperMastLengthM;
    clampAntennasToHeight(nextFree);
    markModified();
  };

  const handleWallAnchorHeightChange = (h: number) => {
    setWallAnchorHeightM(h);
    clampAntennasToHeight(Math.max(1.5, WALL_MAST_TOTAL_LENGTH_M - h));
    markModified();
  };

  const handleTowerUpperMastLengthChange = (len: number) => {
    setTowerUpperMastLengthM(len);
    clampAntennasToHeight(len);
    markModified();
  };

  const handleMastSpecChange = (specId: string) => {
    setMastSpecId(specId);
    markModified();
  };

  const handleWindSpeedChange = (speed: WindSpeed) => {
    setWindSpeed(speed);
    markModified();
  };

  const spacingViolations = useMemo(
    () => findSpacingViolations(placedAntennas),
    [placedAntennas]
  );

  // Pick a smart non-overlapping default vertical position respecting >= 1,00 m separation
  const findSmartSlot = (antenna: AntennaModel): number => {
    const maxD = Math.max(0.5, freeMastLengthM - 0.15);
    const preferredOrder: number[] =
      antenna.category === 'SAT'
        ? [0.45, 1.45, 2.45, 3.45]
        : antenna.category === 'FM'
          ? [1.6, 2.6, 0.6, 3.6]
          : antenna.category === 'DAB'
            ? [maxD - 1.0, maxD - 2.0, maxD, 1.5]
            : [maxD, maxD - 1.0, maxD - 2.0, 2.5];

    for (const rawCandidate of preferredOrder) {
      const candidate = Math.round(Math.max(0.25, Math.min(maxD, rawCandidate)) * 20) / 20;
      const tooClose = placedAntennas.some(
        (p) => Math.abs(p.distanceFromAnchorM - candidate) < MIN_ANTENNA_SEPARATION_M - 0.001
      );
      if (!tooClose) return candidate;
    }

    // Fallback: scan evenly across mast for the largest gap
    let bestD = Math.round(maxD * 0.5 * 20) / 20;
    let bestMinGap = -1;
    for (let d = 0.25; d <= maxD; d += 0.1) {
      const minGap =
        placedAntennas.length === 0
          ? 10
          : Math.min(...placedAntennas.map((p) => Math.abs(p.distanceFromAnchorM - d)));
      if (minGap > bestMinGap) {
        bestMinGap = minGap;
        bestD = Math.round(d * 20) / 20;
      }
    }
    return bestD;
  };

  const handleAddAntenna = (antennaId: string, explicitDistanceM?: number) => {
    const model = catalog.find((c) => c.id === antennaId);
    if (!model) return;
    const distance = explicitDistanceM ?? findSmartSlot(model);
    const nextSide: 'right' | 'left' = placedAntennas.length % 2 === 0 ? 'right' : 'left';

    setPlacedAntennas((prev) => [
      ...prev,
      {
        instanceId: makeInstanceId(),
        antennaId,
        distanceFromAnchorM: distance,
        side: nextSide,
      },
    ]);
    markModified();
  };

  const handleMoveAntenna = (instanceId: string, newDistanceM: number) => {
    setPlacedAntennas((prev) =>
      prev.map((a) =>
        a.instanceId === instanceId
          ? { ...a, distanceFromAnchorM: newDistanceM }
          : a
      )
    );
    markModified();
  };

  const handleFlipAntenna = (instanceId: string) => {
    setPlacedAntennas((prev) =>
      prev.map((a) =>
        a.instanceId === instanceId
          ? { ...a, side: a.side === 'right' ? 'left' : 'right' }
          : a
      )
    );
  };

  const handleRemoveAntenna = (instanceId: string) => {
    setPlacedAntennas((prev) => prev.filter((a) => a.instanceId !== instanceId));
    if (hoveredInstanceId === instanceId) setHoveredInstanceId(null);
    markModified();
  };

  const handleClearAntennas = () => {
    setPlacedAntennas([]);
    setCalculation(null);
    setIsStale(false);
    setHoveredInstanceId(null);
    setLessonBanner(null);
  };

  const handleAddCustomAntenna = (newAntenna: AntennaModel) => {
    setCatalog((prev) => [newAntenna, ...prev]);
  };

  const handleCalculate = () => {
    const res = calculateBendingMoment({
      placedAntennas,
      catalog,
      mastSpec,
      supportType,
      freeMastLengthM,
      windSpeed,
    });
    setCalculation(res);
    setIsStale(false);
  };

  const handleLoadPreset = (preset: TeachingPreset) => {
    setSupportType(preset.supportType);
    setWallAnchorHeightM(preset.wallAnchorHeightM);
    setTowerUpperMastLengthM(preset.towerUpperMastLengthM);
    setMastSpecId(preset.mastSpecId);
    setWindSpeed(preset.windSpeed);
    const nextAntennas = buildPresetAntennas(preset);
    setPlacedAntennas(nextAntennas);
    setHoveredInstanceId(null);
    setLessonBanner(preset.lessonNote);
    setActiveTab('simulator');

    // Compute immediately so the student sees the result of the preset right away
    const spec = MAST_SPECS.find((m) => m.id === preset.mastSpecId) ?? MAST_SPECS[3];
    const freeM =
      preset.supportType === 'wall-mast'
        ? WALL_MAST_TOTAL_LENGTH_M - preset.wallAnchorHeightM
        : preset.towerUpperMastLengthM;
    const res = calculateBendingMoment({
      placedAntennas: nextAntennas,
      catalog,
      mastSpec: spec,
      supportType: preset.supportType,
      freeMastLengthM: freeM,
      windSpeed: preset.windSpeed,
    });
    setCalculation(res);
    setIsStale(false);
  };

  // Compute comparison moment at the opposite wind speed when calculated
  const altWindMomentNm = useMemo(() => {
    if (!calculation || isStale) return null;
    const otherSpeed: WindSpeed = windSpeed === 130 ? 150 : 130;
    const alt = calculateBendingMoment({
      placedAntennas,
      catalog,
      mastSpec,
      supportType,
      freeMastLengthM,
      windSpeed: otherSpeed,
    });
    return alt.totalMomentNm;
  }, [
    calculation,
    isStale,
    windSpeed,
    placedAntennas,
    catalog,
    mastSpec,
    supportType,
    freeMastLengthM,
  ]);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-slate-950 text-slate-100">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-[1680px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-400 flex items-center justify-center text-slate-950 font-black shadow-md shadow-sky-500/20">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight leading-tight">
                Moment Flector ICT — Simulador de Captació
              </h1>
              <p className="text-[11px] text-slate-400">
                Càlcul interactiu d&apos;esforços al vent (130 / 150 km/h) sobre pals i torretes
              </p>
            </div>
          </div>

          {/* Navigation Tabs + Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Preset Buttons */}
            <div className="hidden xl:flex items-center gap-1.5 mr-2 pr-3 border-r border-slate-800">
              <span className="text-[10.5px] font-semibold text-slate-500 uppercase tracking-wider mr-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-sky-400" />
                Exemples:
              </span>
              {TEACHING_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleLoadPreset(preset)}
                  className="rounded-lg border border-slate-800 hover:border-slate-600 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition cursor-pointer flex items-center gap-1.5"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      preset.badgeTone === 'emerald'
                        ? 'bg-emerald-400'
                        : preset.badgeTone === 'rose'
                          ? 'bg-rose-400'
                          : 'bg-amber-400'
                    }`}
                  />
                  {preset.title.split('(')[0].trim()}
                </button>
              ))}
            </div>

            {/* Simulator / Theory Tabs */}
            <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('simulator')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeTab === 'simulator'
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Simulador 2.5D
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('theory')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeTab === 'theory'
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Teoria i Normativa ICT
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {activeTab === 'theory' ? (
        <main className="flex-1 overflow-y-auto">
          <TheoryView
            onLoadPreset={handleLoadPreset}
            onGoToSimulator={() => setActiveTab('simulator')}
          />
        </main>
      ) : (
        <main className="flex-1 min-h-0 max-w-[1680px] w-full mx-auto px-3 sm:px-4 py-3 flex flex-col gap-3">
          {/* Compact Lesson Banner (if preset loaded) */}
          {lessonBanner && (
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/35 px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-sky-100">
              <div className="flex items-center gap-2 min-w-0">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate sm:whitespace-normal">{lessonBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setLessonBanner(null)}
                className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                aria-label="Tancar nota"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Mobile/Tablet Preset Strip */}
          <div className="flex xl:hidden items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-[10.5px] font-semibold text-slate-500 uppercase tracking-wider shrink-0">
              Exemples:
            </span>
            {TEACHING_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset)}
                className="shrink-0 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 cursor-pointer flex items-center gap-1.5"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    preset.badgeTone === 'emerald'
                      ? 'bg-emerald-400'
                      : preset.badgeTone === 'rose'
                        ? 'bg-rose-400'
                        : 'bg-amber-400'
                  }`}
                />
                {preset.title}
              </button>
            ))}
          </div>

          {/* 3-Column Interactive Workspace */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-1 gap-3.5 lg:overflow-hidden">
            {/* Left: Antenna Catalog */}
            <div className="lg:col-span-3 h-[440px] lg:h-full lg:min-h-0 lg:overflow-hidden">
              <CatalogPanel
                catalog={catalog}
                windSpeed={windSpeed}
                onAddAntenna={(id) => handleAddAntenna(id)}
                onDragStartAntenna={(id) => setDraggingCatalogAntennaId(id)}
                onDragEndAntenna={() => setDraggingCatalogAntennaId(null)}
                onAddCustomAntenna={handleAddCustomAntenna}
              />
            </div>

            {/* Center: Interactive 2.5D Mast/Tower Canvas */}
            <div className="lg:col-span-6 h-[560px] lg:h-full lg:min-h-0 lg:overflow-hidden">
              <StructureCanvas
                supportType={supportType}
                wallAnchorHeightM={wallAnchorHeightM}
                towerUpperMastLengthM={towerUpperMastLengthM}
                mastSpec={mastSpec}
                windSpeed={windSpeed}
                catalog={catalog}
                placedAntennas={placedAntennas}
                calculation={calculation}
                isStale={isStale}
                hoveredInstanceId={hoveredInstanceId}
                draggingCatalogAntennaId={draggingCatalogAntennaId}
                onHoverInstance={setHoveredInstanceId}
                onMoveAntenna={handleMoveAntenna}
                onDropCatalogAntenna={(id, d) => {
                  handleAddAntenna(id, d);
                  setDraggingCatalogAntennaId(null);
                }}
                onFlipAntenna={handleFlipAntenna}
                onRemoveAntenna={handleRemoveAntenna}
              />
            </div>

            {/* Right: Structure Controls, Calculate CTA & Impact Breakdown */}
            <div className="lg:col-span-3 h-[560px] lg:h-full lg:min-h-0 lg:overflow-hidden">
              <CalculationPanel
                supportType={supportType}
                wallAnchorHeightM={wallAnchorHeightM}
                towerUpperMastLengthM={towerUpperMastLengthM}
                mastSpec={mastSpec}
                windSpeed={windSpeed}
                placedCount={placedAntennas.length}
                spacingViolations={spacingViolations}
                calculation={calculation}
                altWindMomentNm={altWindMomentNm}
                isStale={isStale}
                hoveredInstanceId={hoveredInstanceId}
                onChangeSupportType={handleSupportTypeChange}
                onChangeWallAnchorHeight={handleWallAnchorHeightChange}
                onChangeTowerUpperMastLength={handleTowerUpperMastLengthChange}
                onChangeMastSpec={handleMastSpecChange}
                onChangeWindSpeed={handleWindSpeedChange}
                onCalculate={handleCalculate}
                onClearAntennas={handleClearAntennas}
                onHoverInstance={setHoveredInstanceId}
              />
            </div>
          </div>
        </main>
      )}
    </div>
  );
};

export default App;
