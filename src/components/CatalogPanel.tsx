import React, { useState } from 'react';
import {
  ChevronDown,
  GripVertical,
  Plus,
  Radio,
  SatelliteDish,
  Tv,
  Wind,
  X,
} from 'lucide-react';
import { AntennaCategory, AntennaModel, WindSpeed } from '../types';
import { CATEGORY_META } from '../data/catalog';

interface CatalogPanelProps {
  catalog: AntennaModel[];
  windSpeed: WindSpeed;
  onAddAntenna: (antennaId: string) => void;
  onDragStartAntenna: (antennaId: string) => void;
  onDragEndAntenna: () => void;
  onAddCustomAntenna: (antenna: AntennaModel) => void;
}

const SECTION_CONFIG: {
  category: AntennaCategory;
  shortTitle: string;
  subtitle: string;
}[] = [
  { category: 'FM', shortTitle: 'FM', subtitle: 'Ràdio FM · Banda II' },
  { category: 'DAB', shortTitle: 'DAB', subtitle: 'Ràdio Digital · Banda III' },
  { category: 'UHF', shortTitle: 'TDT (UHF)', subtitle: 'Televisió Digital Terrestre' },
  { category: 'SAT', shortTitle: 'SAT (Parabòliques)', subtitle: 'Televisió per Satèl·lit' },
];

export const CatalogPanel: React.FC<CatalogPanelProps> = ({
  catalog,
  windSpeed,
  onAddAntenna,
  onDragStartAntenna,
  onDragEndAntenna,
  onAddCustomAntenna,
}) => {
  // Accordion state: TDT (UHF) expanded initially so all 4 types are visible at a glance
  const [openCategories, setOpenCategories] = useState<Record<AntennaCategory, boolean>>({
    FM: false,
    DAB: false,
    UHF: true,
    SAT: false,
  });

  const [showCustomForm, setShowCustomForm] = useState(false);

  // Custom antenna form state
  const [customCategory, setCustomCategory] = useState<AntennaCategory>('UHF');
  const [customManufacturer, setCustomManufacturer] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [customRef, setCustomRef] = useState('');
  const [customLoad130, setCustomLoad130] = useState('110');
  const [customLoad150, setCustomLoad150] = useState('151');

  const allOpen = SECTION_CONFIG.every((s) => openCategories[s.category]);

  const toggleCategory = (cat: AntennaCategory) => {
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const toggleAllCategories = () => {
    const nextVal = !allOpen;
    setOpenCategories({
      FM: nextVal,
      DAB: nextVal,
      UHF: nextVal,
      SAT: nextVal,
    });
  };

  const handleLoad130Change = (val: string) => {
    setCustomLoad130(val);
    const num = Number(val);
    if (!Number.isNaN(num) && num > 0) {
      // Relació normativa RD 346/2011: 1100 / 800 = 1,375
      setCustomLoad150(String(Math.round(num * 1.375)));
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const load130 = Math.max(10, Number(customLoad130) || 100);
    const load150 = Math.max(load130, Number(customLoad150) || Math.round(load130 * 1.375));
    const visualMap: Record<AntennaCategory, AntennaModel['visualType']> = {
      UHF: 'uhf-boss',
      DAB: 'dab-yagi',
      FM: 'fm-circular',
      SAT: 'sat-80',
    };

    const newAntenna: AntennaModel = {
      id: `custom-${Date.now()}`,
      category: customCategory,
      manufacturer: customManufacturer.trim() || 'Fabricant personalitzat',
      model: customModel.trim() || `Antena ${customCategory}`,
      reference: customRef.trim() || 'Ref. personalitzada',
      windLoad130: load130,
      windLoad150: load150,
      visualType: visualMap[customCategory],
      gainDb: '—',
      minClearanceM: 1.0,
      description: 'Antena afegida manualment al catàleg per a la simulació.',
      isCustom: true,
    };

    onAddCustomAntenna(newAntenna);
    setOpenCategories((prev) => ({ ...prev, [customCategory]: true }));
    setShowCustomForm(false);
    setCustomManufacturer('');
    setCustomModel('');
    setCustomRef('');
  };

  const getCategoryIcon = (cat: AntennaCategory) => {
    switch (cat) {
      case 'UHF':
        return <Tv className="w-3.5 h-3.5" />;
      case 'DAB':
      case 'FM':
        return <Radio className="w-3.5 h-3.5" />;
      case 'SAT':
        return <SatelliteDish className="w-3.5 h-3.5" />;
    }
  };

  return (
    <aside className="flex flex-col h-full rounded-2xl border border-slate-800 bg-slate-900/75 backdrop-blur overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h2 className="text-sm font-bold text-white tracking-tight">
            Catàleg d&apos;antenes ICT
          </h2>
          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700/80 px-2 py-1 text-[11px] font-medium text-sky-300 transition cursor-pointer"
          >
            {showCustomForm ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
            {showCustomForm ? 'Tancar' : 'Personalitzada'}
          </button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Desplega un tipus i arrossega l&apos;antena al pal.
          </p>
          <button
            type="button"
            onClick={toggleAllCategories}
            className="shrink-0 text-[10.5px] font-semibold text-sky-400 hover:text-sky-300 transition cursor-pointer"
          >
            {allOpen ? 'Plegar tot' : 'Desplegar tot'}
          </button>
        </div>
      </div>

      {/* Optional Custom Antenna Form */}
      {showCustomForm && (
        <form
          onSubmit={handleCreateCustom}
          className="p-3.5 border-b border-slate-800 bg-slate-950/70 space-y-2.5"
        >
          <div className="text-xs font-bold text-sky-300">
            Afegir antena del teu catàleg / fitxa tècnica
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Tipus</label>
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value as AntennaCategory)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-slate-100"
              >
                <option value="FM">FM</option>
                <option value="DAB">DAB</option>
                <option value="UHF">TDT (UHF)</option>
                <option value="SAT">SAT (Parabòlica)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Fabricant</label>
              <input
                type="text"
                value={customManufacturer}
                onChange={(e) => setCustomManufacturer(e.target.value)}
                placeholder="Ex. Televés"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Model</label>
              <input
                type="text"
                required
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                placeholder="Ex. Ellipse UHF"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Referència</label>
              <input
                type="text"
                value={customRef}
                onChange={(e) => setCustomRef(e.target.value)}
                placeholder="Ex. Ref. 148922"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Q a 130 km/h (N)
              </label>
              <input
                type="number"
                min={10}
                max={2000}
                required
                value={customLoad130}
                onChange={(e) => handleLoad130Change(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs font-mono text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">
                Q a 150 km/h (N)
              </label>
              <input
                type="number"
                min={10}
                max={3000}
                required
                value={customLoad150}
                onChange={(e) => setCustomLoad150(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1.5 text-xs font-mono text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs py-1.5 transition cursor-pointer"
          >
            Desar al catàleg
          </button>
        </form>
      )}

      {/* Collapsible Accordion by Antenna Type (FM / DAB / TDT / SAT) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {SECTION_CONFIG.map(({ category, shortTitle, subtitle }) => {
          const items = catalog.filter((a) => a.category === category);
          const meta = CATEGORY_META[category];
          const isOpen = openCategories[category];

          return (
            <div
              key={category}
              className="rounded-xl border border-slate-800 bg-slate-950/50 overflow-hidden"
            >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => toggleCategory(category)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-900/80 hover:bg-slate-800/80 transition cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border shrink-0 ${meta.badgeBg} ${meta.badgeText} ${meta.border}`}
                  >
                    {getCategoryIcon(category)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-white">
                        {shortTitle}
                      </span>
                      <span className="rounded-full bg-slate-800 border border-slate-700 px-1.5 py-0.2 text-[10px] font-mono text-slate-300">
                        {items.length}
                      </span>
                    </div>
                    <div className="text-[10.5px] text-slate-400 truncate">
                      {subtitle}
                    </div>
                  </div>
                </div>

                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-sky-300' : ''
                  }`}
                />
              </button>

              {/* Accordion Body */}
              {isOpen && (
                <div className="p-2 space-y-2 border-t border-slate-800/80">
                  {items.map((antenna) => (
                    <div
                      key={antenna.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', antenna.id);
                        e.dataTransfer.effectAllowed = 'copy';
                        onDragStartAntenna(antenna.id);
                      }}
                      onDragEnd={onDragEndAntenna}
                      className="group rounded-xl border border-slate-800 hover:border-slate-600 bg-slate-950/80 hover:bg-slate-900 p-2.5 transition cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-1.5 min-w-0">
                          <GripVertical className="w-4 h-4 text-slate-600 group-hover:text-slate-400 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[10.5px] font-semibold text-slate-400">
                              {antenna.manufacturer}
                            </div>
                            <div className="text-xs font-bold text-slate-100 leading-snug">
                              {antenna.model}
                            </div>
                            <div className="text-[10.5px] font-mono text-slate-400">
                              {antenna.reference}
                              {antenna.gainDb !== '—' && (
                                <span className="text-slate-500"> · G: {antenna.gainDb}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onAddAntenna(antenna.id)}
                          title="Col·locar aquesta antena al pal"
                          className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-slate-950 border border-sky-500/35 transition cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Wind Load Specs (130 km/h & 150 km/h) */}
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <div
                          className={`rounded-lg px-2 py-1 border text-center transition ${
                            windSpeed === 130
                              ? 'bg-sky-500/12 border-sky-500/45 text-sky-200'
                              : 'bg-slate-900/70 border-slate-800 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1 text-[9.5px] uppercase tracking-wider opacity-80">
                            <Wind className="w-2.5 h-2.5" />
                            Q (130 km/h)
                          </div>
                          <div className="font-mono text-xs font-bold">
                            {antenna.windLoad130} N
                          </div>
                        </div>

                        <div
                          className={`rounded-lg px-2 py-1 border text-center transition ${
                            windSpeed === 150
                              ? 'bg-orange-500/12 border-orange-500/45 text-orange-200'
                              : 'bg-slate-900/70 border-slate-800 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1 text-[9.5px] uppercase tracking-wider opacity-80">
                            <Wind className="w-2.5 h-2.5" />
                            Q (150 km/h)
                          </div>
                          <div className="font-mono text-xs font-bold">
                            {antenna.windLoad150} N
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
