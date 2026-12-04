import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Clock,
  GraduationCap,
  Layers,
  Compass,
  Dna,
  Landmark,
  Binary,
  Atom,
  FlaskConical,
  Calculator,
  Users,
  Globe,
  TrendingUp,
  BookText,
  FolderOpen,
  CheckCircle2,
} from 'lucide-react';
import { SUBJECTS, GRADE_LEVELS } from '../data/presets';
import {
  SUBJECT_CONFIG,
  getSubjectColor,
  estimateReadingTime,
} from '../utils/textUtils';

// Mapping icon component based on iconName string
const ICON_COMPONENTS = {
  Dna,
  Landmark,
  Binary,
  Atom,
  FlaskConical,
  Calculator,
  Users,
  Globe,
  TrendingUp,
  BookText,
};

export default function StudentDashboard({
  materials = [],
  isLoading,
  onSelectMaterial,
}) {
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');
  const [gradeFilter, setGradeFilter] = useState('');

  // Only published materials are available for students
  const publishedMaterials = materials.filter((m) => m.is_published);

  // Group published materials by subject (case-insensitive key)
  const materialsBySubject = publishedMaterials.reduce((acc, item) => {
    const key = item.subject.trim();
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  // List of all available subjects (combining presets with any custom subjects from database)
  const allSubjectNames = Array.from(
    new Set([...SUBJECTS, ...Object.keys(materialsBySubject)])
  );

  // Build subject items with counts and materials
  const subjectCards = allSubjectNames.map((name) => {
    const config = SUBJECT_CONFIG[name] || {
      name,
      description: 'Materi kurikulum merdeka adaptif dengan 3 level pemahaman.',
      iconName: 'BookOpen',
      gradient: 'from-slate-600 to-indigo-600',
      lightBg: 'bg-slate-50',
      border: 'border-slate-200',
      hoverBorder: 'hover:border-indigo-400',
      badge: 'bg-slate-100 text-slate-800 border-slate-200',
      accentText: 'text-indigo-700',
      indicator: 'bg-indigo-500',
      category: 'Lainnya',
    };

    const items = materialsBySubject[name] || [];
    return {
      ...config,
      materials: items,
      count: items.length,
    };
  });

  // Filter subject cards based on search query and category
  const filteredSubjectCards = subjectCards.filter((sub) => {
    const matchCategory =
      categoryFilter === 'Semua' ||
      (categoryFilter === 'Aktif' && sub.count > 0) ||
      sub.category === categoryFilter;

    const matchSearch =
      !searchQuery.trim() ||
      sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sub.materials.some((m) =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase())
      );

    return matchCategory && matchSearch;
  });

  // Direct matching materials for search (when user searches for specific keywords)
  const directMatchingMaterials = searchQuery.trim()
    ? publishedMaterials.filter(
        (m) =>
          m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (m.original_text &&
            m.original_text.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : [];

  // Helper to render icon component dynamically
  const renderSubjectIcon = (iconName, className = 'w-6 h-6 text-white') => {
    const Comp = ICON_COMPONENTS[iconName] || BookOpen;
    return <Comp className={className} />;
  };

  // -------------------------------------------------------------
  // VIEW 2: DRILL-DOWN INTO SPECIFIC SUBJECT MATERIALS
  // -------------------------------------------------------------
  if (selectedSubject) {
    const currentSubjectMeta =
      SUBJECT_CONFIG[selectedSubject] ||
      subjectCards.find((s) => s.name === selectedSubject) || {
        name: selectedSubject,
        description: 'Materi pembelajaran Kurikulum Merdeka.',
        iconName: 'BookOpen',
        gradient: 'from-indigo-600 to-violet-700',
        lightBg: 'bg-indigo-50',
        badge: 'bg-indigo-100 text-indigo-800',
        accentText: 'text-indigo-700',
      };

    const subjectMaterials = (materialsBySubject[selectedSubject] || []).filter(
      (item) => {
        const matchGrade =
          !gradeFilter ||
          (item.grade_level &&
            item.grade_level.toLowerCase().includes(gradeFilter.toLowerCase()));
        return matchGrade;
      }
    );

    return (
      <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
        {/* Navigation Breadcrumb / Back button */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setSelectedSubject(null);
              setGradeFilter('');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:text-indigo-600 bg-white border border-slate-200/90 hover:border-indigo-300 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Kembali ke Semua Mata Pelajaran</span>
          </button>

          <span className="text-xs text-slate-400 font-medium">
            Mata Pelajaran &gt; <strong className="text-slate-700">{selectedSubject}</strong>
          </span>
        </div>

        {/* Subject Header Banner */}
        <div
          className={`bg-gradient-to-br ${currentSubjectMeta.gradient || 'from-indigo-600 to-violet-700'} rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden`}
        >
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs text-white border border-white/20 mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>{currentSubjectMeta.category || 'Mata Pelajaran SMA'}</span>
            </div>

            <div className="flex items-center gap-3 mt-1">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center border border-white/30 shrink-0">
                {renderSubjectIcon(currentSubjectMeta.iconName, 'w-7 h-7 text-white')}
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {currentSubjectMeta.name}
                </h1>
                <p className="text-xs sm:text-sm text-white/90 mt-0.5 line-clamp-2">
                  {currentSubjectMeta.description}
                </p>
              </div>
            </div>
          </div>

          <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-10 pointer-events-none">
            {renderSubjectIcon(currentSubjectMeta.iconName, 'w-72 h-72 text-white')}
          </div>
        </div>

        {/* Grade Filter Bar */}
        <div className="flex items-center justify-between flex-wrap gap-3 pb-1 border-b border-slate-200">
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="font-semibold text-slate-700 mr-1">Filter Jenjang:</span>
            <button
              onClick={() => setGradeFilter('')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                gradeFilter === ''
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
              }`}
            >
              Semua Jenjang ({materialsBySubject[selectedSubject]?.length || 0})
            </button>
            {GRADE_LEVELS.map((g) => {
              const countInGrade = (materialsBySubject[selectedSubject] || []).filter(
                (m) => m.grade_level && m.grade_level.includes(g)
              ).length;
              return (
                <button
                  key={g}
                  onClick={() => setGradeFilter(gradeFilter === g ? '' : g)}
                  className={`px-3 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                    gradeFilter === g
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                  }`}
                >
                  {g} ({countInGrade})
                </button>
              );
            })}
          </div>

          <span className="text-xs text-slate-500">
            Ditemukan <strong>{subjectMaterials.length}</strong> materi siap dibaca
          </span>
        </div>

        {/* Materials List Grid */}
        {subjectMaterials.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200">
            <FolderOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              Belum ada materi untuk mata pelajaran ini
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              Guru belum menerbitkan materi untuk mata pelajaran {selectedSubject} pada jenjang yang dipilih.
            </p>
            <button
              onClick={() => {
                setGradeFilter('');
                setSelectedSubject(null);
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Lihat Mata Pelajaran Lain</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {subjectMaterials.map((item) => {
              const subjectStyle = getSubjectColor(item.subject);
              const estWords = Math.round((item.text_length || 500) / 6);
              const estTime = estimateReadingTime(estWords);

              return (
                <div
                  key={item.id}
                  onClick={() => onSelectMaterial(item.id)}
                  className="group p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-indigo-400 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    {/* Header Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200">
                        {item.grade_level || 'SMA'}
                      </span>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="w-3 h-3" />
                        <span>{estTime}</span>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug mb-2">
                      {item.title}
                    </h3>

                    {/* Excerpt */}
                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed mb-4">
                      {item.excerpt ||
                        item.level_1 ||
                        item.level_2 ||
                        item.original_text ||
                        'Materi pembelajaran siap dibaca dengan tingkat pemahaman adaptif.'}
                    </p>

                    {/* AI Levels Tag */}
                    <div className="p-2.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 mb-4 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span className="text-[11px] text-indigo-950 font-medium">
                        3 Tingkat: <strong>L1 Ringkas</strong> • <strong>L2 Standar</strong> • <strong>L3 Akademis</strong>
                      </span>
                    </div>
                  </div>

                  {/* Footer Action */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-emerald-600 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Siap Dibaca
                    </span>

                    <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                      <span>Mulai Membaca</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 1: GRID OF MATA PELAJARAN (SUBJECT) CARDS
  // -------------------------------------------------------------
  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* Student Welcoming Hero Banner */}
      <div className="bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 rounded-3xl p-6 sm:p-10 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-indigo-100 backdrop-blur-xs border border-white/20 mb-3.5">
            <GraduationCap className="w-4 h-4 text-amber-300" />
            <span>Portal Siswa • Kurikulum Merdeka SMA</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug">
            Pilih Mata Pelajaran
          </h1>
          <p className="mt-2.5 text-xs sm:text-sm text-indigo-100/90 leading-relaxed max-w-xl">
            Jelajahi materi pelajaran berdasarkan rumpun mata pelajaranmu. Setiap materi dilengkapi dengan <strong>3 Level Teks Adaptif</strong> (Ringkas, Standar, Akademis) serta <strong>Audio Pembaca (TTS)</strong> dan Glosarium istilah interaktif!
          </p>

          {/* Search bar inside hero banner */}
          <div className="mt-6 max-w-md relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari mata pelajaran atau topik materi (misal: Biologi, Sintesis Protein)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs sm:text-sm bg-white text-slate-800 rounded-2xl pl-10 pr-4 py-2.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-white/40 placeholder:text-slate-400 font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 opacity-10 pointer-events-none">
          <BookOpen className="w-96 h-96 text-white" />
        </div>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scroll-smooth no-scrollbar">
          {['Semua', 'Aktif', 'MIPA', 'Sosial', 'Teknologi', 'Bahasa'].map((cat) => {
            const isSelected = categoryFilter === cat;
            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/90 hover:bg-slate-50'
                }`}
              >
                {cat === 'Aktif' ? '🔥 Ada Materi Aktif' : cat}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-slate-500 font-medium">
          Menampilkan <strong>{filteredSubjectCards.length}</strong> mata pelajaran
        </span>
      </div>

      {/* Direct Material Search Quick Results (if search keyword matches specific titles) */}
      {searchQuery.trim() && directMatchingMaterials.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <h4 className="text-xs sm:text-sm font-bold text-indigo-950">
              Hasil Pencarian Materi Langsung ({directMatchingMaterials.length}):
            </h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {directMatchingMaterials.map((m) => (
              <button
                key={m.id}
                onClick={() => onSelectMaterial(m.id)}
                className="text-left p-3 rounded-xl bg-white border border-indigo-100 hover:border-indigo-300 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full inline-block mb-1">
                    {m.subject} • {m.grade_level || 'SMA'}
                  </span>
                  <p className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 line-clamp-1">
                    {m.title}
                  </p>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-indigo-600 font-semibold pt-1 border-t border-slate-100">
                  <span>Buka Langsung</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grid of Mata Pelajaran Cards */}
      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs sm:text-sm text-slate-500">Memuat daftar mata pelajaran...</p>
        </div>
      ) : filteredSubjectCards.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200">
          <Compass className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            Mata pelajaran tidak ditemukan
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            Tidak ada mata pelajaran yang cocok dengan kata kunci &quot;{searchQuery}&quot;.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('Semua');
            }}
            className="mt-3 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            Reset pencarian & filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSubjectCards.map((sub) => {
            const hasMaterials = sub.count > 0;

            return (
              <div
                key={sub.name}
                onClick={() => setSelectedSubject(sub.name)}
                className={`group p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/90 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer ${
                  hasMaterials ? sub.hoverBorder : 'hover:border-slate-300 opacity-90'
                }`}
              >
                <div>
                  {/* Card Header: Subject Icon & Status Badge */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${sub.gradient} flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-200 shrink-0`}
                    >
                      {renderSubjectIcon(sub.iconName, 'w-6 h-6 text-white')}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {hasMaterials ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                          <span>{sub.count} Materi Aktif</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500 border border-slate-200">
                          Segera Hadir
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-medium">
                        {sub.category}
                      </span>
                    </div>
                  </div>

                  {/* Subject Name */}
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors leading-tight mb-2">
                    {sub.name}
                  </h3>

                  {/* Curriculum Description */}
                  <p className="text-xs text-slate-500 leading-relaxed mb-4 line-clamp-2">
                    {sub.description}
                  </p>

                  {/* Available Topics/Materials Preview */}
                  {hasMaterials ? (
                    <div className="space-y-1.5 mb-4 p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        Materi Tersedia:
                      </p>
                      {sub.materials.slice(0, 2).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-1.5 text-xs text-slate-700 font-medium truncate"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                          <span className="truncate">{item.title}</span>
                        </div>
                      ))}
                      {sub.materials.length > 2 && (
                        <p className="text-[10px] text-slate-400 font-medium pt-0.5">
                          +{sub.materials.length - 2} materi lainnya...
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mb-4 p-2.5 rounded-2xl bg-slate-50/60 border border-slate-100 text-[11px] text-slate-400 italic">
                      Materi untuk mapel ini sedang disiapkan oleh guru.
                    </div>
                  )}
                </div>

                {/* Footer Action Button */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-800 transition-colors">
                    {hasMaterials ? 'Jelajahi Materi' : 'Lihat Detail Mapel'}
                  </span>
                  <div className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-indigo-600 group-hover:text-white flex items-center justify-center text-slate-600 transition-colors">
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
