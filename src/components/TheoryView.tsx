import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Layers,
  RadioTower,
  Scale,
  Wind,
} from 'lucide-react';
import { TEACHING_PRESETS } from '../data/catalog';
import { TeachingPreset } from '../types';

interface TheoryViewProps {
  onLoadPreset: (preset: TeachingPreset) => void;
  onGoToSimulator: () => void;
}

export const TheoryView: React.FC<TheoryViewProps> = ({
  onLoadPreset,
  onGoToSimulator,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Intro Hero */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/50 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/15 border border-sky-500/35 px-3 py-1 text-xs font-semibold text-sky-300 mb-3">
              <BookOpen className="w-3.5 h-3.5" />
              Guia didàctica · ICT (RD 346/2011 · UNE-EN 60728-11)
            </div>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Com es calcula el moment flector en un sistema de captació ICT?
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Quan el vent bufa contra les antenes d&apos;un edifici, cada antena exerceix una
              força horitzontal que intenta doblegar el pal sobre el seu punt d&apos;anclatge
              superior. Aquest esforç de palanca s&apos;anomena{' '}
              <strong className="text-white">moment flector (M<sub>f</sub>)</strong> i determina si
              l&apos;estructura aguantarà un temporal sense doblegar-se ni trencar-se.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSimulator}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm px-4 py-2.5 shadow-lg shadow-sky-500/20 transition cursor-pointer"
          >
            Anar al simulador
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Formula & Wind Normative 2-col */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* Formula Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center text-sky-400">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">1. La fórmula del moment flector</h3>
              <p className="text-xs text-slate-400">Principi de la palanca aplicat al pal</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-center space-y-2">
            <div className="font-mono text-lg sm:text-xl font-extrabold text-sky-300">
              M = Q<sub>1</sub>·d<sub>1</sub> + Q<sub>2</sub>·d<sub>2</sub> + … + Q<sub>n</sub>·d<sub>n</sub>
            </div>
            <div className="text-xs text-slate-400 font-mono">
              [N·m] = [N]·[m] + [N]·[m] + …
            </div>
          </div>

          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-start gap-2">
              <span className="font-mono font-bold text-sky-300 shrink-0">Q<sub>i</sub> (N):</span>
              <span>
                Càrrega al vent de cada antena (donada pel fabricant a 130 km/h i 150 km/h).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono font-bold text-amber-300 shrink-0">d<sub>i</sub> (m):</span>
              <span>
                Distància vertical des del{' '}
                <strong className="text-white">punt d&apos;anclatge superior</strong> fins a
                l&apos;antena.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono font-bold text-emerald-300 shrink-0">M (N·m):</span>
              <span>
                Moment flector total que suporta el pal al punt d&apos;anclatge; ha de complir{' '}
                <code className="text-emerald-200">M ≤ M_max</code>.
              </span>
            </li>
          </ul>

          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200 leading-relaxed">
            <strong>Exemple clau:</strong> Una parabòlica de 80 cm (Q = 580 N a 130 km/h) posada a{' '}
            <strong className="font-mono">d = 0,40 m</strong> de l&apos;anclatge genera només{' '}
            <strong className="font-mono">232 N·m</strong>. Si la puges a{' '}
            <strong className="font-mono">d = 3,80 m</strong>, genera{' '}
            <strong className="font-mono">2.204 N·m</strong> (gairebé 10 vegades més!).
          </div>
        </div>

        {/* Wind Speeds & Limits */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/35 flex items-center justify-center text-orange-400">
              <Wind className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">2. Velocitats de vent (Normativa ICT)</h3>
              <p className="text-xs text-slate-400">RD 346/2011 · Annex I (Sistema de captació)</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-sky-950/40 border border-sky-500/35 p-3.5">
              <div className="text-xs font-bold text-sky-300 uppercase">Alçada &lt; 20 m</div>
              <div className="font-mono text-2xl font-extrabold text-white mt-1">130 km/h</div>
              <div className="text-[11px] font-mono text-slate-300 mt-1">q = 800 N/m²</div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
                Edificis d&apos;alçada baixa o mitjana fins a 20 m sobre el nivell del terra.
              </p>
            </div>

            <div className="rounded-xl bg-orange-950/40 border border-orange-500/35 p-3.5">
              <div className="text-xs font-bold text-orange-300 uppercase">Alçada ≥ 20 m</div>
              <div className="font-mono text-2xl font-extrabold text-white mt-1">150 km/h</div>
              <div className="text-[11px] font-mono text-slate-300 mt-1">q = 1100 N/m²</div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
                Captació a 20 m o més d&apos;alçada: augmenta la càrrega un <strong>+37,5%</strong>.
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>Condició d&apos;aguant del pal:</strong>{' '}
                <code className="font-mono text-emerald-300">M_total ≤ M_max</code> (el moment
                admissible del pal segons el seu diàmetre, gruix i qualitat de l&apos;acer).
              </span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                <strong>Límit estàndard UNE-EN 60728-11 (1.650 N·m):</strong> Si el moment supera
                1.650 N·m, cal un estudi estructural específic, vents (tirants) o dividir les
                antenes en diversos suports.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mounting Order & Supports */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                3. Ordre recomanat de muntatge al pal
              </h3>
              <p className="text-xs text-slate-400">
                De dalt a baix, equilibrant recepció i mecànica
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3 text-xs text-sky-200 leading-relaxed">
            <strong>Separació mínima normativa:</strong> Entre dues antenes consecutives muntades al
            mateix pal s&apos;ha de mantenir una distància mínima de{' '}
            <strong className="font-mono text-white">1,00 m</strong> per evitar interferències i
            interaccions electromagnètiques.
          </div>

          <ol className="space-y-2 text-xs">
            <li className="rounded-xl bg-slate-950/70 border border-sky-500/30 p-2.5 flex items-center justify-between gap-2">
              <div>
                <span className="font-bold text-sky-300">1. UHF (TDT)</span>
                <p className="text-[11px] text-slate-400">
                  Dalt de tot: necessita línia de visió lliure i té càrrega moderada (90–125 N).
                </p>
              </div>
              <span className="font-mono text-[10px] text-sky-300 shrink-0">Dalt</span>
            </li>
            <li className="rounded-xl bg-slate-950/70 border border-violet-500/30 p-2.5 flex items-center justify-between gap-2">
              <div>
                <span className="font-bold text-violet-300">2. DAB (Banda III)</span>
                <p className="text-[11px] text-slate-400">
                  Sota la UHF (mínim 1,00 m de separació). Càrrega al vent baixa (~66 N).
                </p>
              </div>
              <span className="font-mono text-[10px] text-violet-300 shrink-0">Mig-alt</span>
            </li>
            <li className="rounded-xl bg-slate-950/70 border border-emerald-500/30 p-2.5 flex items-center justify-between gap-2">
              <div>
                <span className="font-bold text-emerald-300">3. FM (Banda II)</span>
                <p className="text-[11px] text-slate-400">
                  Omnidireccional, poca càrrega al vent (38–48 N).
                </p>
              </div>
              <span className="font-mono text-[10px] text-emerald-300 shrink-0">Mig-baix</span>
            </li>
            <li className="rounded-xl bg-slate-950/70 border border-orange-500/40 p-2.5 flex items-center justify-between gap-2">
              <div>
                <span className="font-bold text-orange-300">4. Parabòlica (SAT)</span>
                <p className="text-[11px] text-slate-400">
                  <strong>Sempre el més avall possible</strong> (prop de l&apos;anclatge) o en suport
                  independent, perquè la seva força al vent (320–840 N) és enorme!
                </p>
              </div>
              <span className="font-mono text-[10px] text-orange-300 shrink-0">Base!</span>
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
              <RadioTower className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">4. Tipus de suports i punt crític</h3>
              <p className="text-xs text-slate-400">
                On es mesura la distància d = 0,00 m?
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-300">
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-white">
                <Building2 className="w-4 h-4 text-sky-400" />
                Pal de 6 m anclat a paret / cassetó
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Es fixa mitjançant dues grapes (urpes) separades almenys{' '}
                <strong className="text-slate-200">1/6 de la longitud total del pal</strong> (mínim
                1,0 m per a un pal de 6 m). El moment flector màxim es produeix exactament a la{' '}
                <strong className="text-amber-300">grapa superior d&apos;anclatge</strong>.
              </p>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-white">
                <RadioTower className="w-4 h-4 text-amber-400" />
                Pal muntat sobre torreta triangulada
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                La torreta de gelosia absorbeix els esforços fins al seu tram superior cònic. El pal
                superior queda encastat al collar de la puntera: aquest{' '}
                <strong className="text-amber-300">collar superior</strong> és el punt crític{' '}
                <code className="font-mono text-amber-200">d = 0,00 m</code> des d&apos;on es mesuren
                els braços de palanca de les antenes del pal.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Teaching Presets */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
        <h3 className="text-base font-bold text-white mb-1">
          5. Casos pràctics guiats — Prova&apos;ls al simulador!
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Fes clic en qualsevol escenari per carregar-lo directament al simulador interactiu i
          experimentar movent les antenes.
        </p>

        <div className="grid md:grid-cols-3 gap-3">
          {TEACHING_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onLoadPreset(preset)}
              className="group rounded-xl border border-slate-800 hover:border-sky-500/60 bg-slate-950/70 hover:bg-slate-900 p-4 text-left transition cursor-pointer flex flex-col justify-between gap-3"
            >
              <div>
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-2 ${
                    preset.badgeTone === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                      : preset.badgeTone === 'rose'
                        ? 'bg-rose-500/15 text-rose-300 border border-rose-500/35'
                        : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                  }`}
                >
                  {preset.badge}
                </span>
                <div className="text-sm font-bold text-white group-hover:text-sky-300 transition">
                  {preset.title}
                </div>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  {preset.subtitle}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 group-hover:translate-x-0.5 transition">
                Carregar escenari
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
