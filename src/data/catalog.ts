import { AntennaCategory, AntennaModel, MastSpec, TeachingPreset } from '../types';

export const CATEGORY_META: Record<
  AntennaCategory,
  {
    label: string;
    fullName: string;
    color: string;
    badgeBg: string;
    badgeText: string;
    border: string;
    stroke: string;
    recommendedOrder: string;
  }
> = {
  UHF: {
    label: 'UHF (TDT)',
    fullName: 'Televisió Digital Terrestre (470–694 MHz)',
    color: '#38bdf8',
    badgeBg: 'bg-sky-500/15',
    badgeText: 'text-sky-300',
    border: 'border-sky-500/35',
    stroke: '#38bdf8',
    recommendedOrder: 'Part superior del pal (menor obstrucció de senyal)',
  },
  DAB: {
    label: 'DAB',
    fullName: 'Ràdio Digital Terrestre — Banda III (174–230 MHz)',
    color: '#a78bfa',
    badgeBg: 'bg-violet-500/15',
    badgeText: 'text-violet-300',
    border: 'border-violet-500/35',
    stroke: '#a78bfa',
    recommendedOrder: 'Zona mitjana-alta, sota la UHF',
  },
  FM: {
    label: 'FM',
    fullName: 'Ràdio FM — Banda II (87,5–108 MHz)',
    color: '#34d399',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-300',
    border: 'border-emerald-500/35',
    stroke: '#34d399',
    recommendedOrder: 'Zona mitjana-baixa, sota la DAB',
  },
  SAT: {
    label: 'Parabòlica',
    fullName: 'Televisió per Satèl·lit — Banda Ku (10,7–12,75 GHz)',
    color: '#fb923c',
    badgeBg: 'bg-orange-500/15',
    badgeText: 'text-orange-300',
    border: 'border-orange-500/35',
    stroke: '#fb923c',
    recommendedOrder: 'Sempre el més a prop possible del punt d\'anclatge!',
  },
};

export const INITIAL_ANTENNA_CATALOG: AntennaModel[] = [
  // UHF (TDT)
  {
    id: 'televes-dat-boss',
    category: 'UHF',
    manufacturer: 'Televés',
    model: 'DAT BOSS UHF TForce',
    reference: 'Ref. 149922',
    windLoad130: 120,
    windLoad150: 165,
    visualType: 'uhf-boss',
    gainDb: '19 dBi (actiu 42 dBi)',
    minClearanceM: 0.6,
    description:
      'Antena triple graella de gran directiva per a TDT (canals 21–48). Alta resistència mecànica però càrrega al vent superior a una Yagi convencional.',
  },
  {
    id: 'televes-v-zenit',
    category: 'UHF',
    manufacturer: 'Televés',
    model: 'V Zenit UHF',
    reference: 'Ref. 149222',
    windLoad130: 96,
    windLoad150: 132,
    visualType: 'uhf-yagi',
    gainDb: '15 dBi',
    minClearanceM: 0.55,
    description:
      'Antena UHF en V compacta i lleugera, molt habitual en sistemes ICT urbans gràcies a la seva càrrega al vent continguda.',
  },
  {
    id: 'ikusi-flashd',
    category: 'UHF',
    manufacturer: 'Ikusi',
    model: 'FLASHD Compact UHF',
    reference: 'Ref. 1791',
    windLoad130: 108,
    windLoad150: 149,
    visualType: 'uhf-boss',
    gainDb: '16,5 dBi',
    minClearanceM: 0.55,
    description:
      'Antena UHF plegable de doble reflector amb filtre LTE/5G integrat per a sistemes de captació ICT.',
  },

  // DAB
  {
    id: 'televes-dab-105001',
    category: 'DAB',
    manufacturer: 'Televés',
    model: 'Antena DAB BIII',
    reference: 'Ref. 105001',
    windLoad130: 66,
    windLoad150: 91,
    visualType: 'dab-yagi',
    gainDb: '9 dBi',
    minClearanceM: 0.65,
    description:
      'Antena Yagi de 4 elements per a ràdio digital DAB en Banda III (polarització vertical). Baixa oposició al vent.',
  },
  {
    id: 'ikusi-dab-400',
    category: 'DAB',
    manufacturer: 'Ikusi',
    model: 'DAB-400 BIII',
    reference: 'Ref. 1412',
    windLoad130: 58,
    windLoad150: 80,
    visualType: 'dab-yagi',
    gainDb: '8 dBi',
    minClearanceM: 0.6,
    description:
      'Antena directiva compacta per a DAB amb dipol plegat i baixa càrrega aerodinàmica.',
  },

  // FM
  {
    id: 'televes-fm-1201',
    category: 'FM',
    manufacturer: 'Televés',
    model: 'FM Circular Omnidireccional',
    reference: 'Ref. 1201',
    windLoad130: 48,
    windLoad150: 66,
    visualType: 'fm-circular',
    gainDb: '1 dBi',
    minClearanceM: 0.65,
    description:
      'Antena omnidireccional circular per a banda de FM (87,5–108 MHz). Obligatòria en sistemes de captació ICT.',
  },
  {
    id: 'alcad-fm-200',
    category: 'FM',
    manufacturer: 'Alcad',
    model: 'FM-200 Dipol en S',
    reference: 'Ref. 9010002',
    windLoad130: 38,
    windLoad150: 52,
    visualType: 'fm-dipole',
    gainDb: '0,5 dBi',
    minClearanceM: 0.6,
    description:
      'Dipol plegat en forma de S omnidireccional per a ràdio FM, amb perfil tubular molt reduït davant el vent.',
  },

  // Parabòliques (SAT)
  {
    id: 'televes-qsd-60',
    category: 'SAT',
    manufacturer: 'Televés',
    model: 'Parabòlica QSD 60 (Ø 60 cm)',
    reference: 'Ref. 790101',
    windLoad130: 320,
    windLoad150: 440,
    visualType: 'sat-60',
    diameterCm: 60,
    gainDb: '36,0 dBi',
    minClearanceM: 0.75,
    description:
      'Reflector offset d\'alumini de 60 cm. Tot i ser compacta, genera quasi 3 vegades més càrrega al vent que una UHF.',
  },
  {
    id: 'televes-qsd-85',
    category: 'SAT',
    manufacturer: 'Televés',
    model: 'Parabòlica QSD 85 (Ø 80 cm)',
    reference: 'Ref. 790301',
    windLoad130: 580,
    windLoad150: 798,
    visualType: 'sat-80',
    diameterCm: 80,
    gainDb: '38,8 dBi',
    minClearanceM: 0.9,
    description:
      'Reflector offset de 80–85 cm estàndard en ICT (Astra / Hispasat). Molt alta càrrega al vent: col·locar sempre a la base del pal!',
  },
  {
    id: 'fagor-sat-100',
    category: 'SAT',
    manufacturer: 'Fagor',
    model: 'Parabòlica Offset 100 (Ø 100 cm)',
    reference: 'Ref. 84305',
    windLoad130: 840,
    windLoad150: 1155,
    visualType: 'sat-100',
    diameterCm: 100,
    gainDb: '40,5 dBi',
    minClearanceM: 1.05,
    description:
      'Reflector de gran diàmetre (100 cm) per a zones de baixa PIRE. Exerceix un esforç extrem sobre el pal; sovint requereix suport independent o base directa.',
  },
];

/**
 * Standard galvanized steel ICT masts.
 * Allowable bending moments follow structural hollow-section mechanics
 * W = pi*(D^4 - d^4)/(32*D), using EN 60728-11 / ICT galvanized steel ratings.
 */
export const MAST_SPECS: MastSpec[] = [
  {
    id: 'mast-40-15',
    name: 'Pal Ø 40 × 1,5 mm',
    manufacturer: 'Televés',
    reference: 'Ref. 3007',
    diameterMm: 40,
    thicknessMm: 1.5,
    material: 'Acer galvanitzat S235',
    maxBendingMomentNm: 340,
    recommendedFor: 'Càrregues lleugeres (només TDT/DAB/FM)',
  },
  {
    id: 'mast-45-20',
    name: 'Pal Ø 45 × 2,0 mm',
    manufacturer: 'Televés',
    reference: 'Ref. 3010',
    diameterMm: 45,
    thicknessMm: 2.0,
    material: 'Acer galvanitzat S235',
    maxBendingMomentNm: 540,
    recommendedFor: 'Captació terrestre + parabòlica petita a base',
  },
  {
    id: 'mast-50-20',
    name: 'Pal Ø 50 × 2,0 mm',
    manufacturer: 'Televés',
    reference: 'Ref. 3015',
    diameterMm: 50,
    thicknessMm: 2.0,
    material: 'Acer galvanitzat S275',
    maxBendingMomentNm: 760,
    recommendedFor: 'Ús general ICT (6 m paret o torreta)',
  },
  {
    id: 'mast-50-25',
    name: 'Pal Ø 50 × 2,5 mm',
    manufacturer: 'Televés',
    reference: 'Ref. 3020',
    diameterMm: 50,
    thicknessMm: 2.5,
    material: 'Acer galvanitzat S275',
    maxBendingMomentNm: 980,
    recommendedFor: 'ICT completa amb parabòlica de 80 cm',
  },
  {
    id: 'mast-60-30',
    name: 'Pal reforçat Ø 60 × 3,0 mm',
    manufacturer: 'Televés',
    reference: 'Ref. 3060',
    diameterMm: 60,
    thicknessMm: 3.0,
    material: 'Acer galvanitzat S355',
    maxBendingMomentNm: 1650,
    recommendedFor: 'Màxima capacitat normativa sense càlcul especial (1650 N·m)',
  },
];

export const TEACHING_PRESETS: TeachingPreset[] = [
  {
    id: 'ict-correcta-paret',
    title: 'ICT Correcta (Pal 6 m a paret)',
    subtitle: 'Ordenació òptima amb separació ≥ 1 m: UHF dalt, DAB, FM i parabòlica a la base',
    badge: 'Aguanta',
    badgeTone: 'emerald',
    supportType: 'wall-mast',
    windSpeed: 130,
    mastSpecId: 'mast-50-25',
    wallAnchorHeightM: 1.5,
    towerUpperMastLengthM: 3.5,
    antennas: [
      { antennaId: 'televes-v-zenit', distanceFromAnchorM: 3.6, side: 'right' },
      { antennaId: 'televes-dab-105001', distanceFromAnchorM: 2.6, side: 'left' },
      { antennaId: 'televes-fm-1201', distanceFromAnchorM: 1.6, side: 'right' },
      { antennaId: 'televes-qsd-60', distanceFromAnchorM: 0.45, side: 'left' },
    ],
    lessonNote:
      'Totes les antenes respecten la separació mínima normativa de 1,00 m. Observa com la parabòlica (Q = 320 N) a d = 0,45 m aporta només 144 N·m, menys que la UHF (345,6 N·m).',
  },
  {
    id: 'error-parabolica-dalt',
    title: 'Error típic: Parabòlica a dalt!',
    subtitle: 'El mateix pal de 6 m (Ø 50×2,5 mm), però amb la parabòlica de 80 cm muntada amunt',
    badge: 'Falla!',
    badgeTone: 'rose',
    supportType: 'wall-mast',
    windSpeed: 130,
    mastSpecId: 'mast-50-25',
    wallAnchorHeightM: 1.5,
    towerUpperMastLengthM: 3.5,
    antennas: [
      { antennaId: 'televes-qsd-85', distanceFromAnchorM: 3.8, side: 'right' },
      { antennaId: 'televes-dat-boss', distanceFromAnchorM: 2.7, side: 'left' },
      { antennaId: 'televes-dab-105001', distanceFromAnchorM: 1.7, side: 'right' },
      { antennaId: 'televes-fm-1201', distanceFromAnchorM: 0.6, side: 'left' },
    ],
    lessonNote:
      'Una parabòlica de 80 cm (Q = 580 N) a d = 3,80 m produeix ella sola Q·d = 2.204 N·m! Passa el cursor per sobre per veure el seu impacte i prova de baixar-la fins a la base.',
  },
  {
    id: 'torreta-vent-150',
    title: 'Torreta a >20 m (Vent 150 km/h)',
    subtitle: 'Pal superior de 3,5 m sobre torreta triangulada (separació ≥ 1 m) al límit a 150 km/h',
    badge: '150 km/h',
    badgeTone: 'amber',
    supportType: 'tower-mast',
    windSpeed: 150,
    mastSpecId: 'mast-50-25',
    wallAnchorHeightM: 1.5,
    towerUpperMastLengthM: 3.5,
    antennas: [
      { antennaId: 'televes-v-zenit', distanceFromAnchorM: 3.35, side: 'right' },
      { antennaId: 'televes-dab-105001', distanceFromAnchorM: 2.35, side: 'left' },
      { antennaId: 'televes-fm-1201', distanceFromAnchorM: 1.35, side: 'right' },
      { antennaId: 'televes-qsd-60', distanceFromAnchorM: 0.35, side: 'left' },
    ],
    lessonNote:
      'A ≥ 20 m d\'alçada, cal calcular amb la càrrega Q a 150 km/h: el moment puja de 653,5 N·m (130 km/h) a 899,2 N·m (91,8% del pal Ø 50×2,5 mm)!',
  },
];
