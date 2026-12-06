import React, { useState } from 'react';
import {
  PlusCircle,
  Search,
  BookOpen,
  Sparkles,
  Edit,
  Trash2,
  CheckCircle2,
  Clock,
  Layers,
  FileText,
  AlertCircle,
  Filter,
  Check,
  RefreshCw,
  ArrowRight,
  Globe,
  Lock,
  UserCheck,
  GraduationCap,
  ChevronDown,
  Dna,
  Landmark,
  Binary,
  Atom,
  FlaskConical,
  Calculator,
  BookText,
  MessageSquare,
  ClipboardCheck,
  ClipboardList,
  X,
} from 'lucide-react';
import { SUBJECTS, GRADE_LEVELS } from '../data/presets';
import {
  SUBJECT_CONFIG,
  getSubjectColor,
  estimateReadingTime,
} from '../utils/textUtils';

const ICON_MAP = {
  Dna,
  Landmark,
  Binary,
  Atom,
  FlaskConical,
  Calculator,
  BookText,
};

export default function TeacherDashboard({
  materials = [],
  teachers = [],
  currentTeacher = null,
  onSwitchTeacher,
  isLoading,
  onOpenCreateModal,
  onOpenEditModal,
  onOpenReader,
  onTogglePublish,
  onRegenerateAiLevels,
  onDeleteMaterial,
}) {
  // If teacher is assigned, filter mode can be 'mine' (only their subject) or 'all'
  const [scopeMode, setScopeMode] = useState('mine'); // 'mine' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [generatingId, setGeneratingId] = useState(null);
  const [reflectionModalMaterial, setReflectionModalMaterial] = useState(null);
  const [reflectionReport, setReflectionReport] = useState(null);
  const [isLoadingReflections, setIsLoadingReflections] = useState(false);

  // Quiz Grading Modal state
  const [quizModalMaterial, setQuizModalMaterial] = useState(null);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [isLoadingQuizzes, setIsLoadingQuizzes] = useState(false);
  const [gradeDrafts, setGradeDrafts] = useState({}); // { attemptId: { qId: { earned_points, teacher_feedback } } }
  const [savingAttemptId, setSavingAttemptId] = useState(null);

  const handleOpenQuizModal = async (item) => {
    setQuizModalMaterial(item);
    setQuizAttempts([]);
    setIsLoadingQuizzes(true);
    try {
      const res = await fetch(`/api/materials/${item.id}/quizzes`);
      const data = await res.json();
      if (res.ok && data.success) {
        const list = data.data || [];
        setQuizAttempts(list);
        const initialDrafts = {};
        list.forEach((att) => {
          initialDrafts[att.id] = {};
          (att.answers || []).forEach((ans) => {
            if (ans.question_type === 'essay') {
              initialDrafts[att.id][ans.question_id] = {
                earned_points: ans.earned_points || 0,
                teacher_feedback: ans.teacher_feedback || '',
              };
            }
          });
        });
        setGradeDrafts(initialDrafts);
      }
    } catch (err) {
      console.warn('Gagal memuat hasil tes siswa:', err);
    } finally {
      setIsLoadingQuizzes(false);
    }
  };

  const handleSaveAttemptGrade = async (attempt) => {
    const draft = gradeDrafts[attempt.id] || {};
    const grades = Object.entries(draft).map(([question_id, val]) => ({
      question_id,
      earned_points: Number(val.earned_points) || 0,
      teacher_feedback: val.teacher_feedback || '',
    }));

    setSavingAttemptId(attempt.id);
    try {
      const res = await fetch(
        `/api/materials/${quizModalMaterial.id}/quizzes/${attempt.id}/grade`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            grades,
            graded_by: currentTeacher?.name || `Guru ${teacherSubject}`,
          }),
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setQuizAttempts((prev) =>
          prev.map((a) => (a.id === attempt.id ? data.data : a))
        );
      }
    } catch (err) {
      console.warn('Gagal menyimpan nilai:', err);
    } finally {
      setSavingAttemptId(null);
    }
  };

  const handleOpenReflectionModal = async (item) => {
    setReflectionModalMaterial(item);
    setReflectionReport(null);
    setIsLoadingReflections(true);
    try {
      const res = await fetch(`/api/materials/${item.id}/reflections`);
      const data = await res.json();
      if (res.ok && data.success) {
        setReflectionReport(data);
      }
    } catch (err) {
      console.warn('Gagal memuat rekap refleksi:', err);
    } finally {
      setIsLoadingReflections(false);
    }
  };

  const teacherSubject = currentTeacher?.subject || 'Biologi';
  const subConfig = SUBJECT_CONFIG[teacherSubject] || {};
  const SubjectIcon = (subConfig.iconName && ICON_MAP[subConfig.iconName]) || BookOpen;

  // Filtered materials
  const effectiveSubject =
    scopeMode === 'mine' ? teacherSubject : selectedSubject;

  const filteredMaterials = materials.filter((item) => {
    const matchSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase());

    const matchSubject =
      !effectiveSubject ||
      item.subject.toLowerCase() === effectiveSubject.toLowerCase();

    const matchGrade =
      !selectedGrade ||
      (item.grade_level &&
        item.grade_level.toLowerCase().includes(selectedGrade.toLowerCase()));

    return matchSearch && matchSubject && matchGrade;
  });

  // Calculate statistics for the current teacher's subject
  const subjectMaterials = materials.filter(
    (m) => m.subject.toLowerCase() === teacherSubject.toLowerCase()
  );
  const totalCount = subjectMaterials.length;
  const publishedCount = subjectMaterials.filter((m) => m.is_published).length;
  const draftCount = totalCount - publishedCount;
  const aiReadyCount = subjectMaterials.filter((m) => m.has_levels).length;

  const handleGenerateLevels = async (item) => {
    setGeneratingId(item.id);
    try {
      await onRegenerateAiLevels(item.id);
    } finally {
      setGeneratingId(null);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* Top Banner: Specialized for Teacher's Assigned Subject Role */}
      <div
        className={`bg-gradient-to-r ${subConfig.gradient || 'from-indigo-900 to-violet-800'} rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden`}
      >
        <div className="relative z-10 max-w-3xl">
          {/* Role & Profile Badge */}
          <div className="flex items-center gap-2 flex-wrap mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-xs border border-white/20">
              <SubjectIcon className="w-3.5 h-3.5" />
              <span>Role: Guru {teacherSubject}</span>
            </div>

            {currentTeacher?.name && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white/90 backdrop-blur-xs border border-white/15">
                <UserCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>{currentTeacher.name}</span>
                {currentTeacher.nip && (
                  <span className="font-mono opacity-80">(NIP: {currentTeacher.nip})</span>
                )}
              </div>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
            Portal Guru {teacherSubject} • BukaTeks
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-white/90 leading-relaxed max-w-2xl">
            Selamat datang di ruang kerja guru mata pelajaran {teacherSubject}. Setiap bahan ajar yang Anda simpan akan diadaptasikan secara otomatis oleh <strong>Gemini 3.8 Flash</strong> ke dalam 3 tingkatan bacaan bagi siswa SMA.
          </p>

          {/* Action Row & Role Switcher */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onOpenCreateModal({ defaultSubject: teacherSubject })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white text-slate-900 hover:bg-slate-100 shadow-sm transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-indigo-600" />
              <span>+ Buat Materi {teacherSubject} Baru</span>
            </button>

            {/* Quick Switch Teacher Role Selector */}
            {teachers && teachers.length > 0 && (
              <div className="flex items-center gap-1.5 bg-black/20 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20 text-xs">
                <span className="text-white/80 font-medium">Ganti Profil Guru:</span>
                <select
                  value={currentTeacher?.id || ''}
                  onChange={(e) => {
                    const found = teachers.find((t) => t.id === e.target.value);
                    if (found && onSwitchTeacher) onSwitchTeacher(found);
                  }}
                  className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id} className="text-slate-900 font-medium">
                      {t.name} (Guru {t.subject})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-15 pointer-events-none">
          <SubjectIcon className="w-80 h-80 text-white" />
        </div>
      </div>

      {/* Summary Metrics Cards for Teacher's Subject */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Materi {teacherSubject}</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900">{totalCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Dikelola oleh Guru {teacherSubject}</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Tayang untuk Siswa</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Globe className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-600">{publishedCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Tampil di katalog Mode Siswa</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Draf Guru</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-amber-600">{draftCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Belum dipublikasikan</p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">AI Level Siap</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-purple-600">{aiReadyCount}</p>
          <p className="text-[11px] text-slate-400 mt-1">Variasi Level 1, 2, 3 lengkap</p>
        </div>
      </div>

      {/* Scope Selector: Materi Saya (Mapel Ini) vs Semua Mapel */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-1 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setScopeMode('mine');
              setSelectedSubject(teacherSubject);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              scopeMode === 'mine'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            Materi Saya ({teacherSubject})
          </button>

          <button
            onClick={() => {
              setScopeMode('all');
              setSelectedSubject('');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              scopeMode === 'all'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            Lihat Semua Mapel ({materials.length})
          </button>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari materi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {scopeMode === 'all' && (
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Semua Mapel</option>
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Semua Jenjang</option>
            {GRADE_LEVELS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Materials List */}
      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs sm:text-sm text-slate-500">Memuat bahan ajar...</p>
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            {scopeMode === 'mine'
              ? `Belum ada materi untuk mata pelajaran ${teacherSubject}`
              : 'Materi tidak ditemukan'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            {scopeMode === 'mine'
              ? `Klik tombol di bawah untuk membuat bahan ajar ${teacherSubject} pertama Anda.`
              : 'Tidak ada materi yang sesuai dengan pencarian Anda.'}
          </p>
          <button
            onClick={() => onOpenCreateModal({ defaultSubject: teacherSubject })}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Buat Materi {teacherSubject}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMaterials.map((item) => {
            const subjectStyle = getSubjectColor(item.subject);
            const isGenerating = generatingId === item.id;
            const estWords = Math.round((item.text_length || 500) / 6);
            const estTime = estimateReadingTime(estWords);

            return (
              <div
                key={item.id}
                className="group p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-indigo-300 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${subjectStyle.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${subjectStyle.indicator}`}></span>
                      {item.subject}
                    </span>

                    <button
                      onClick={() => onTogglePublish(item.id, !item.is_published)}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full cursor-pointer transition-colors ${
                        item.is_published
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                      }`}
                      title={
                        item.is_published
                          ? 'Klik untuk mengubah status menjadi Draf (Sembunyikan dari Siswa)'
                          : 'Klik untuk mempublikasikan materi ini ke Siswa'
                      }
                    >
                      {item.is_published ? (
                        <>
                          <Globe className="w-3 h-3 text-emerald-600" />
                          <span>Terpublikasi</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3 text-amber-600" />
                          <span>Draf Guru</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Title */}
                  <h3
                    onClick={() => onOpenReader(item.id)}
                    className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug cursor-pointer mb-2"
                  >
                    {item.title}
                  </h3>

                  {/* Excerpt / Meta */}
                  <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400 mb-3">
                    <span className="font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md text-[11px]">
                      {item.grade_level || 'Kelas XI'}
                    </span>
                    <span className="flex items-center gap-1 text-[11px]">
                      <Clock className="w-3 h-3" />
                      {estTime}
                    </span>
                    <span
                      className="flex items-center gap-1 text-[11px] text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md font-semibold"
                      title="Jumlah tanggapan diskusi"
                    >
                      <MessageSquare className="w-3 h-3" />
                      {item.discussions_count || 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenReflectionModal(item)}
                      className="flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md font-semibold border border-emerald-200/70 transition-colors cursor-pointer"
                      title="Lihat rekap refleksi pemahaman siswa"
                    >
                      <ClipboardCheck className="w-3 h-3" />
                      <span>{item.reflections_count || 0} Refleksi</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenQuizModal(item)}
                      className={`flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border transition-colors cursor-pointer ${
                        item.needs_grading_count > 0
                          ? 'text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-300'
                          : 'text-purple-700 bg-purple-50 hover:bg-purple-100 border-purple-200/70'
                      }`}
                      title="Lihat & nilai Pre-Test / Post-Test siswa"
                    >
                      <ClipboardList className="w-3 h-3" />
                      <span>
                        {item.quiz_attempts_count || 0} Tes
                        {item.needs_grading_count > 0 ? ` (${item.needs_grading_count} perlu nilai)` : ''}
                      </span>
                    </button>
                    {item.subchapters_count > 0 && (
                      <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        {item.subchapters_count} Sub-bab
                      </span>
                    )}
                  </div>

                  {/* AI Status Pill */}
                  <div className="mb-4">
                    {item.has_levels ? (
                      <div className="p-2 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-indigo-900 font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          3 Level AI Siap
                        </span>
                        <button
                          onClick={() => handleGenerateLevels(item)}
                          disabled={isGenerating}
                          className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          title="Generate ulang variasi level dengan Gemini AI"
                        >
                          <RefreshCw
                            className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`}
                          />
                          <span>Ulang</span>
                        </button>
                      </div>
                    ) : (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
                        <span className="text-[11px] text-amber-800 font-medium flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                          Level Belum Ada
                        </span>
                        <button
                          onClick={() => handleGenerateLevels(item)}
                          disabled={isGenerating}
                          className="px-2 py-0.5 rounded-lg bg-amber-600 text-white text-[10px] font-bold hover:bg-amber-700 cursor-pointer flex items-center gap-1 disabled:opacity-50"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>{isGenerating ? 'Memproses...' : 'Buat AI Level'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => onOpenReader(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    <span>Buka Teks</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onOpenEditModal(item)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      title="Edit Judul, Mapel, atau Teks Asli"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteMaterial(item.id, item.title)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Hapus Materi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Rekap Refleksi Siswa */}
      {reflectionModalMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1.5">
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Rekap Refleksi Siswa</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {reflectionModalMaterial.title}
                </h3>
              </div>
              <button
                onClick={() => setReflectionModalMaterial(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              {isLoadingReflections ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Memuat rekap refleksi siswa...
                </div>
              ) : !reflectionReport || reflectionReport.summary.total === 0 ? (
                <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                  <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">
                    Belum ada refleksi siswa
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Refleksi yang diisi siswa setelah membaca materi akan muncul di sini.
                  </p>
                </div>
              ) : (
                <>
                  {/* Summary Metrics */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                      <span className="text-[11px] font-semibold text-emerald-800 block">
                        Rata-rata Pemahaman
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-emerald-700">
                        {reflectionReport.summary.avg_score} / 5
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-100">
                      <span className="text-[11px] font-semibold text-indigo-800 block">
                        Total Responden
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-indigo-700">
                        {reflectionReport.summary.total} Siswa
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Level Terpopuler
                      </span>
                      <div className="text-[11px] font-semibold text-slate-700 space-y-0.5">
                        <div>L1: {reflectionReport.summary.level_distribution.level_1 || 0} • L2: {reflectionReport.summary.level_distribution.level_2 || 0}</div>
                        <div>L3: {reflectionReport.summary.level_distribution.level_3 || 0} • Asli: {reflectionReport.summary.level_distribution.asli || 0}</div>
                      </div>
                    </div>
                  </div>

                  {/* Individual Entries */}
                  <div className="space-y-3">
                    {reflectionReport.data.map((r) => (
                      <div
                        key={r.id}
                        className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{r.student_name}</span>
                            {r.student_class && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[10px]">
                                {r.student_class}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                              {r.used_level}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              Skor: {r.understanding_score}/5
                            </span>
                          </div>
                        </div>

                        <p className="text-slate-700 leading-relaxed">
                          <strong className="text-slate-500">Intisari:</strong> {r.learned_summary}
                        </p>

                        {r.confusion_note && (
                          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                            <strong>Masih dibingungkan:</strong> {r.confusion_note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Penilaian Pre-Test & Post-Test Siswa */}
      {quizModalMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 mb-1.5">
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Hasil & Penilaian Pre-Test / Post-Test</span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {quizModalMaterial.title}
                </h3>
              </div>
              <button
                onClick={() => setQuizModalMaterial(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              {isLoadingQuizzes ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Memuat hasil tes siswa...
                </div>
              ) : quizAttempts.length === 0 ? (
                <div className="py-10 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                  <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">
                    Belum ada siswa yang mengerjakan tes
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Jawaban Pre-Test dan Post-Test siswa akan tampil di sini untuk dinilai.
                  </p>
                </div>
              ) : (
                quizAttempts.map((att) => {
                  const hasEssay = (att.answers || []).some(
                    (a) => a.question_type === 'essay'
                  );
                  return (
                    <div
                      key={att.id}
                      className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3 text-xs"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">
                            {att.student_name}
                          </span>
                          {att.student_class && (
                            <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 font-semibold text-[10px]">
                              {att.student_class}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              att.quiz_type === 'pretest'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {att.quiz_type}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                              att.grading_status === 'needs_review'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {att.grading_status === 'needs_review'
                              ? 'Perlu Nilai Isian'
                              : `Dinilai (${att.graded_by || 'Sistem'})`}
                          </span>
                          <span className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white font-black text-xs">
                            Skor: {att.total_score}/100
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {(att.answers || []).map((ans, idx) => (
                          <div
                            key={ans.question_id || idx}
                            className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-800">
                                {idx + 1}. {ans.question_text}
                              </span>
                              <span className="text-[10px] font-bold text-slate-500 shrink-0">
                                Maks: {ans.max_points} Poin
                              </span>
                            </div>

                            <p className="text-slate-700">
                              Jawaban Siswa:{' '}
                              <strong className="text-slate-900">
                                {ans.student_answer || '(Kosong)'}
                              </strong>
                            </p>

                            {ans.question_type === 'essay' ? (
                              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2">
                                <label className="flex items-center gap-1.5 font-semibold text-indigo-800">
                                  Beri Poin (0-{ans.max_points}):
                                  <input
                                    type="number"
                                    min={0}
                                    max={ans.max_points}
                                    value={
                                      gradeDrafts[att.id]?.[ans.question_id]?.earned_points ??
                                      ans.earned_points ??
                                      0
                                    }
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setGradeDrafts((prev) => ({
                                        ...prev,
                                        [att.id]: {
                                          ...(prev[att.id] || {}),
                                          [ans.question_id]: {
                                            ...(prev[att.id]?.[ans.question_id] || {}),
                                            earned_points: val,
                                          },
                                        },
                                      }));
                                    }}
                                    className="w-16 px-2 py-1 rounded-lg border border-indigo-200 text-center font-bold bg-indigo-50/40"
                                  />
                                </label>
                                <input
                                  type="text"
                                  placeholder="Catatan umpan balik guru (opsional)..."
                                  value={
                                    gradeDrafts[att.id]?.[ans.question_id]?.teacher_feedback ??
                                    ans.teacher_feedback ??
                                    ''
                                  }
                                  onChange={(e) => {
                                    const txt = e.target.value;
                                    setGradeDrafts((prev) => ({
                                      ...prev,
                                      [att.id]: {
                                        ...(prev[att.id] || {}),
                                        [ans.question_id]: {
                                          ...(prev[att.id]?.[ans.question_id] || {}),
                                          teacher_feedback: txt,
                                        },
                                      },
                                    }));
                                  }}
                                  className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                                />
                              </div>
                            ) : (
                              <p
                                className={`text-[11px] font-semibold ${
                                  ans.is_correct ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                              >
                                {ans.is_correct
                                  ? `✓ Benar (+${ans.earned_points} poin)`
                                  : `✗ Salah (Kunci: ${ans.correct_answer})`}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {hasEssay && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={savingAttemptId === att.id}
                            onClick={() => handleSaveAttemptGrade(att)}
                            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50"
                          >
                            {savingAttemptId === att.id
                              ? 'Menyimpan Nilai...'
                              : 'Simpan Nilai Guru'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
