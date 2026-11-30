import {
  AntennaContribution,
  AntennaModel,
  CalculationResult,
  MastSpec,
  PlacedAntenna,
  SupportType,
  WindSpeed,
} from '../types';

export const WALL_MAST_TOTAL_LENGTH_M = 6.0;
export const MIN_ANTENNA_SEPARATION_M = 1.0; // Separació mínima normativa entre antenes en el mateix pal (1 m)
export const NORMATIVE_MAX_STANDARD_MOMENT_NM = 1650; // Límit UNE-EN 60728-11 sense càlcul estructural especial

export function getAntennaWindLoad(antenna: AntennaModel, windSpeed: WindSpeed): number {
  return windSpeed === 130 ? antenna.windLoad130 : antenna.windLoad150;
}

export function getStatusFromUtilization(utilizationPercent: number): 'safe' | 'warning' | 'fail' {
  if (utilizationPercent > 100) return 'fail';
  if (utilizationPercent >= 80) return 'warning';
  return 'safe';
}

/**
 * Càlcul del moment flector total amb la fórmula:
 *   M = Q_1·d_1 + Q_2·d_2 + ... + Q_n·d_n
 * on Q_i és la càrrega al vent de l'antena i (en N) i d_i és la distància al punt d'anclatge (en m).
 */
export function calculateBendingMoment(params: {
  placedAntennas: PlacedAntenna[];
  catalog: AntennaModel[];
  mastSpec: MastSpec;
  supportType: SupportType;
  freeMastLengthM: number;
  windSpeed: WindSpeed;
}): CalculationResult {
  const {
    placedAntennas,
    catalog,
    mastSpec,
    supportType,
    freeMastLengthM,
    windSpeed,
  } = params;

  // Ordenem les antenes de dalt a baix perquè Q_1·d_1 sigui la més alta, Q_2·d_2 la següent, etc.
  const rawItems = placedAntennas
    .map((placed) => {
      const antenna = catalog.find((a) => a.id === placed.antennaId);
      if (!antenna) return null;
      const windLoadN = getAntennaWindLoad(antenna, windSpeed);
      const momentNm = windLoadN * placed.distanceFromAnchorM;
      return {
        placed,
        antenna,
        windLoadN,
        momentNm,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.placed.distanceFromAnchorM - a.placed.distanceFromAnchorM);

  const totalWindLoadN = rawItems.reduce((acc, item) => acc + item.windLoadN, 0);
  const totalMomentNm = rawItems.reduce((acc, item) => acc + item.momentNm, 0);
  const maxAllowedMomentNm = mastSpec.maxBendingMomentNm;

  const utilizationPercent =
    maxAllowedMomentNm > 0 ? (totalMomentNm / maxAllowedMomentNm) * 100 : 0;
  const safetyFactor = totalMomentNm > 0 ? maxAllowedMomentNm / totalMomentNm : Infinity;
  const status = getStatusFromUtilization(utilizationPercent);

  const contributions: AntennaContribution[] = rawItems.map(
    ({ placed, antenna, windLoadN, momentNm }, idx) => {
      const shareOfTotalPercent = totalMomentNm > 0 ? (momentNm / totalMomentNm) * 100 : 0;
      const totalWithoutThisNm = Math.max(0, totalMomentNm - momentNm);
      const utilizationWithoutThisPercent =
        maxAllowedMomentNm > 0 ? (totalWithoutThisNm / maxAllowedMomentNm) * 100 : 0;

      return {
        index: idx + 1,
        instanceId: placed.instanceId,
        antenna,
        distanceFromAnchorM: placed.distanceFromAnchorM,
        windLoadN,
        momentNm,
        shareOfTotalPercent,
        totalWithoutThisNm,
        utilizationWithoutThisPercent,
        statusWithoutThis: getStatusFromUtilization(utilizationWithoutThisPercent),
      };
    }
  );

  // Diagrama de moment flector M(z) = Σ_{d_i > z} Q_i · (d_i - z)
  const steps = 48;
  const momentDiagram: { z: number; momentNm: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const z = (freeMastLengthM * i) / steps;
    let mZ = 0;
    for (const item of rawItems) {
      if (item.placed.distanceFromAnchorM > z) {
        mZ += item.windLoadN * (item.placed.distanceFromAnchorM - z);
      }
    }
    momentDiagram.push({ z, momentNm: mZ });
  }

  return {
    windSpeed,
    mastSpec,
    supportType,
    freeMastLengthM,
    totalWindLoadN,
    totalMomentNm,
    maxAllowedMomentNm,
    utilizationPercent,
    safetyFactor,
    status,
    exceedsNormative1650: totalMomentNm > NORMATIVE_MAX_STANDARD_MOMENT_NM,
    contributions,
    momentDiagram,
  };
}

/**
 * Troba l'antena més propera verticalment respecte a una distància d.
 */
export function findNearestAntenna(
  targetDistanceM: number,
  placedAntennas: PlacedAntenna[],
  excludeInstanceId?: string
): { neighbor: PlacedAntenna; gapM: number } | null {
  let nearest: PlacedAntenna | null = null;
  let minGap = Infinity;

  for (const item of placedAntennas) {
    if (excludeInstanceId && item.instanceId === excludeInstanceId) continue;
    const gap = Math.abs(item.distanceFromAnchorM - targetDistanceM);
    if (gap < minGap) {
      minGap = gap;
      nearest = item;
    }
  }

  if (!nearest) return null;
  return { neighbor: nearest, gapM: minGap };
}

export interface SpacingViolation {
  upperInstanceId: string;
  lowerInstanceId: string;
  gapM: number;
}

/**
 * Detecta parells d'antenes consecutives amb una separació inferior al mínim normatiu (1,00 m).
 */
export function findSpacingViolations(
  placedAntennas: PlacedAntenna[]
): SpacingViolation[] {
  if (placedAntennas.length < 2) return [];
  const sorted = [...placedAntennas].sort(
    (a, b) => b.distanceFromAnchorM - a.distanceFromAnchorM
  );
  const violations: SpacingViolation[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const upper = sorted[i];
    const lower = sorted[i + 1];
    const gapM = Math.abs(upper.distanceFromAnchorM - lower.distanceFromAnchorM);
    if (gapM < MIN_ANTENNA_SEPARATION_M - 0.001) {
      violations.push({
        upperInstanceId: upper.instanceId,
        lowerInstanceId: lower.instanceId,
        gapM,
      });
    }
  }
  return violations;
}

export function formatNumberCa(value: number, decimals = 1): string {
  return value.toLocaleString('ca-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
