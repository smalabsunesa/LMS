import React from 'react';
import { Sparkles, Loader2, CheckCircle2, Info, BookOpen, Layers, GraduationCap, Feather } from 'lucide-react';

export const LEVEL_OPTIONS = [
  {
    id: 'asli',
    label: 'Asli',
    shortLabel: 'Asli',
    subtitle: 'Teks Original Sumber',
    icon: BookOpen,
    badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
    description: 'Teks murni sebagaimana diinput tanpa modifikasi.',
  },
  {
    id: 'level_1',
    label: 'Level 1: Ringkas & Mudah',
    shortLabel: 'L1: Ringkas',
    subtitle: 'Kalimat pendek (≤ 8-10 kata), poin-poin singkat, istilah dalam kurung',
    icon: Feather,
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Struktur ringan, kalimat pendek konkret, poin mudah dipindai, penjelasan istilah instan.',
  },
  {
    id: 'level_2',
    label: 'Level 2: Standar Terpandu',
    shortLabel: 'L2: Standar',
    subtitle: 'Kalimat setara (10-15 kata), kata hubung eksplisit, alur natural',
    icon: Layers,
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Bahasa baku komunikatif, transisi antarparagraf eksplisit, konteks penjelas natural.',
  },
  {
    id: 'level_3',
    label: 'Level 3: Akademis',
    shortLabel: 'L3: Akademis',
    subtitle: 'Tingkat SMA Fase E/F utuh, sintaksis rapi, alur logika jernih',
    icon: GraduationCap,
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Kosakata akademis kaya dipertahankan, sintaksis kompleks dirapikan agar logis.',
  },
];

export default function LevelToolbar({
  currentLevel,
  onSelectLevel,
  onTriggerLeveling,
  isLoading,
  isLeveled,
  isCached,
}) {
  const currentOption = LEVEL_OPTIONS.find((opt) => opt.id === currentLevel) || LEVEL_OPTIONS[0];

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm p-3.5 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Primary Action Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={onTriggerLeveling}
            disabled={isLoading}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all shadow-sm ${
              isLeveled
                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80 cursor-pointer'
                : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-indigo-200 hover:shadow-md cursor-pointer'
            } disabled:opacity-60 disabled:cursor-not-allowed`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyesuaikan Teks dengan AI...</span>
              </>
            ) : isLeveled ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Sesuaikan Ulang AI</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
                <span>✨ Sesuaikan Tingkat Bacaan</span>
              </>
            )}
          </button>

          {isCached && !isLoading && (
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/90 shadow-xs"
              title="Materi ini dimuat dari penyimpanan lokal browser (localStorage). Perpindahan level berlangsung dalam 0 ms tanpa memanggil API ulang."
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              <span>⚡ Dari Cache</span>
            </span>
          )}
        </div>

        {/* Segmented Button Selector with smooth horizontal scroll for mobile & tablet */}
        <div
          className="w-full lg:w-auto flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/70 overflow-x-auto scroll-smooth overscroll-x-contain touch-pan-x gap-1"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {LEVEL_OPTIONS.map((option) => {
            const isSelected = currentLevel === option.id;
            const Icon = option.icon;
            return (
              <button
                key={option.id}
                onClick={() => onSelectLevel(option.id)}
                className={`shrink-0 relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200/80 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
                title={option.subtitle}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isSelected ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                />
                <span className="hidden sm:inline">{option.label}</span>
                <span className="sm:hidden">{option.shortLabel}</span>

                {/* Subtle indicator if this level is not yet generated */}
                {!isLeveled && option.id !== 'asli' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Level Info Banner */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span className="font-medium text-slate-700">{currentOption.label}:</span>
          <span className="text-slate-500">{currentOption.subtitle}</span>
        </div>
        {!isLeveled && currentLevel !== 'asli' && (
          <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60 font-medium text-[11px]">
            Klik tombol sesuaikan untuk menghasilkan level ini
          </span>
        )}
      </div>
    </div>
  );
}

