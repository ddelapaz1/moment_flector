export type AntennaCategory = 'UHF' | 'DAB' | 'FM' | 'SAT';

export type AntennaVisualType =
  | 'uhf-boss'
  | 'uhf-yagi'
  | 'dab-yagi'
  | 'fm-circular'
  | 'fm-dipole'
  | 'sat-60'
  | 'sat-80'
  | 'sat-100';

export interface AntennaModel {
  id: string;
  category: AntennaCategory;
  manufacturer: string;
  model: string;
  reference: string;
  windLoad130: number; // Q (N) a 130 km/h
  windLoad150: number; // Q (N) a 150 km/h
  visualType: AntennaVisualType;
  diameterCm?: number;
  gainDb: string;
  minClearanceM: number; // Separació vertical recomanada (m)
  description: string;
  isCustom?: boolean;
}

export type SupportType = 'wall-mast' | 'tower-mast';

export type WindSpeed = 130 | 150;

export interface MastSpec {
  id: string;
  name: string;
  manufacturer: string;
  reference: string;
  diameterMm: number;
  thicknessMm: number;
  material: string;
  maxBendingMomentNm: number; // M_max admissible (N·m)
  recommendedFor: string;
}

export interface PlacedAntenna {
  instanceId: string;
  antennaId: string;
  /**
   * Distància en metres fins al punt d'anclatge superior (d = 0 a la grapa superior o collar de la torreta).
   */
  distanceFromAnchorM: number;
  /**
   * Costat visual al pla 2D ('right' | 'left').
   */
  side: 'right' | 'left';
}

export interface AntennaContribution {
  index: number; // 1..n (per mostrar Q_1·d_1, Q_2·d_2...)
  instanceId: string;
  antenna: AntennaModel;
  distanceFromAnchorM: number; // d_i (m)
  windLoadN: number; // Q_i (N)
  momentNm: number; // M_i = Q_i · d_i (N·m)
  shareOfTotalPercent: number;
  totalWithoutThisNm: number;
  utilizationWithoutThisPercent: number;
  statusWithoutThis: 'safe' | 'warning' | 'fail';
}

export interface CalculationResult {
  windSpeed: WindSpeed;
  mastSpec: MastSpec;
  supportType: SupportType;
  freeMastLengthM: number;
  totalWindLoadN: number; // Σ Q_i
  totalMomentNm: number; // M = Q_1·d_1 + Q_2·d_2 + ... + Q_n·d_n
  maxAllowedMomentNm: number;
  utilizationPercent: number;
  safetyFactor: number;
  status: 'safe' | 'warning' | 'fail';
  exceedsNormative1650: boolean;
  contributions: AntennaContribution[];
  /**
   * Distribució del moment flector M(z) al llarg del pal lliure z ∈ [0, freeMastLengthM].
   */
  momentDiagram: { z: number; momentNm: number }[];
}

export interface TeachingPreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeTone: 'emerald' | 'rose' | 'amber' | 'sky';
  supportType: SupportType;
  windSpeed: WindSpeed;
  mastSpecId: string;
  wallAnchorHeightM: number;
  towerUpperMastLengthM: number;
  antennas: {
    antennaId: string;
    distanceFromAnchorM: number;
    side: 'right' | 'left';
  }[];
  lessonNote: string;
}
