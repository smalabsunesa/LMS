import React, { useState } from 'react';
import {
  Users,
  BookOpen,
  Sparkles,
  ShieldCheck,
  PlusCircle,
  Search,
  Edit,
  Trash2,
  CheckCircle2,
  Clock,
  Layers,
  ArrowRight,
  Filter,
  Check,
  Globe,
  Lock,
  RefreshCw,
  Mail,
  UserCheck,
  GraduationCap,
  AlertCircle,
  Database,
  Cpu,
  Dna,
  Landmark,
  Binary,
  Atom,
  FlaskConical,
  Calculator,
  BookText,
} from 'lucide-react';
import { SUBJECTS, GRADE_LEVELS } from '../data/presets';
import {
  SUBJECT_CONFIG,
  getSubjectColor,
  estimateReadingTime,
} from '../utils/textUtils';

// Icon mapping helper
const ICON_MAP = {
  Dna,
  Landmark,
  Binary,
  Atom,
  FlaskConical,
  Calculator,
  BookText,
};

export default function AdminDashboard({
  materials = [],
  teachers = [],
  isLoading,
  healthInfo,
  onOpenCreateMaterial,
  onOpenEditMaterial,
  onOpenReader,
  onTogglePublish,
  onRegenerateAiLevels,
  onDeleteMaterial,
  onSaveTeacher,
  onDeleteTeacher,
  onSelectTeacherRole, // Allows admin to jump directly into teacher mode as a specific teacher
}) {
  const [activeTab, setActiveTab] = useState('teachers'); // 'teachers' | 'materials' | 'system'
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherSubjectFilter, setTeacherSubjectFilter] = useState('');

  const [materialSearch, setMaterialSearch] = useState('');
  const [materialSubjectFilter, setMaterialSubjectFilter] = useState('');
  const [materialGradeFilter, setMaterialGradeFilter] = useState('');

  // State for Teacher Modal (Create / Edit)
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [teacherFormName, setTeacherFormName] = useState('');
  const [teacherFormNip, setTeacherFormNip] = useState('');
  const [teacherFormSubject, setTeacherFormSubject] = useState('Biologi');
  const [teacherFormEmail, setTeacherFormEmail] = useState('');
  const [teacherFormError, setTeacherFormError] = useState('');
  const [isSubmittingTeacher, setIsSubmittingTeacher] = useState(false);

  // Material statistics
  const totalMaterials = materials.length;
  const publishedMaterials = materials.filter((m) => m.is_published).length;
  const draftMaterials = totalMaterials - publishedMaterials;
  const aiReadyMaterials = materials.filter((m) => m.has_levels).length;

  // Distinct subjects with materials
  const activeSubjectsSet = new Set(materials.map((m) => m.subject.trim()));

  // Filtered teachers
  const filteredTeachers = teachers.filter((t) => {
    const matchSearch =
      !teacherSearch.trim() ||
      t.name.toLowerCase().includes(teacherSearch.toLowerCase()) ||
      (t.nip && t.nip.includes(teacherSearch)) ||
      t.subject.toLowerCase().includes(teacherSearch.toLowerCase());
    const matchSubject =
      !teacherSubjectFilter ||
      t.subject.toLowerCase() === teacherSubjectFilter.toLowerCase();
    return matchSearch && matchSubject;
  });

  // Filtered materials
  const filteredMaterials = materials.filter((m) => {
    const matchSearch =
      !materialSearch.trim() ||
      m.title.toLowerCase().includes(materialSearch.toLowerCase()) ||
      m.subject.toLowerCase().includes(materialSearch.toLowerCase()) ||
      (m.teacher_name &&
        m.teacher_name.toLowerCase().includes(materialSearch.toLowerCase()));
    const matchSubject =
      !materialSubjectFilter ||
      m.subject.toLowerCase() === materialSubjectFilter.toLowerCase();
    const matchGrade =
      !materialGradeFilter ||
      (m.grade_level &&
        m.grade_level.toLowerCase().includes(materialGradeFilter.toLowerCase()));
    return matchSearch && matchSubject && matchGrade;
  });

  // Open modal to add or edit teacher
  const handleOpenTeacherModal = (teacher = null) => {
    if (teacher) {
      setEditingTeacher(teacher);
      setTeacherFormName(teacher.name || '');
      setTeacherFormNip(teacher.nip || '');
      setTeacherFormSubject(teacher.subject || 'Biologi');
      setTeacherFormEmail(teacher.email || '');
    } else {
      setEditingTeacher(null);
      setTeacherFormName('');
      setTeacherFormNip('');
      setTeacherFormSubject('Biologi');
      setTeacherFormEmail('');
    }
    setTeacherFormError('');
    setIsTeacherModalOpen(true);
  };

  const handleSaveTeacherSubmit = async (e) => {
    e.preventDefault();
    if (!teacherFormName.trim()) {
      setTeacherFormError('Nama lengkap guru wajib diisi.');
      return;
    }
    if (!teacherFormSubject.trim()) {
      setTeacherFormError('Mata pelajaran yang diampu wajib dipilih.');
      return;
    }

    setIsSubmittingTeacher(true);
    setTeacherFormError('');
    try {
      await onSaveTeacher({
        id: editingTeacher?.id,
        name: teacherFormName.trim(),
        nip: teacherFormNip.trim(),
        subject: teacherFormSubject.trim(),
        email: teacherFormEmail.trim(),
        status: 'Aktif',
      });
      setIsTeacherModalOpen(false);
    } catch (err) {
      setTeacherFormError(err.message || 'Gagal menyimpan data guru.');
    } finally {
      setIsSubmittingTeacher(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* Executive Admin Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-indigo-200 backdrop-blur-xs border border-white/20 mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Dashboard Administrator & Tim Kurikulum</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
            Pusat Kendali LMS & Peran Guru Mata Pelajaran
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
            Kelola penugasan guru sesuai mata pelajaran kurikulum merdeka, pantau ketersediaan bahan ajar seluruh sekolah, serta verifikasi kesiapan sistem diferensiasi teks <strong>Gemini 3.8 Flash</strong>.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleOpenTeacherModal()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition-all cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span>+ Daftarkan Guru Mapel</span>
            </button>
            <button
              onClick={onOpenCreateMaterial}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-xs shadow-xs transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-emerald-400" />
              <span>+ Buat Materi Baru</span>
            </button>
          </div>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-8 translate-y-8 opacity-10 pointer-events-none">
          <ShieldCheck className="w-80 h-80 text-white" />
        </div>
      </div>

      {/* 4 Executive Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Materials */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Materi Sekolah</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{totalMaterials}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            <strong className="text-emerald-600">{publishedMaterials}</strong> Terbit •{' '}
            <strong className="text-amber-600">{draftMaterials}</strong> Draf
          </div>
        </div>

        {/* Metric 2: Registered Teachers */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Guru Terdaftar</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{teachers.length}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            Terspesialisasi per rumpun mapel
          </div>
        </div>

        {/* Metric 3: Active Subjects */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Mapel Aktif Materi</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{activeSubjectsSet.size}</div>
          <div className="mt-1 text-[11px] text-slate-400">
            Dari {SUBJECTS.length} mapel kurikulum
          </div>
        </div>

        {/* Metric 4: AI Leveling Ready */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Kesiapan AI Leveling</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            {totalMaterials > 0 ? Math.round((aiReadyMaterials / totalMaterials) * 100) : 100}%
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            {aiReadyMaterials}/{totalMaterials} materi lengkap 3 level
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('teachers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'teachers'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Peran Guru & Mapel ({teachers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('materials')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'materials'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Seluruh Materi Sekolah ({totalMaterials})</span>
        </button>

        <button
          onClick={() => setActiveTab('system')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'system'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
          }`}
        >
          <Cpu className="w-4 h-4" />
          <span>Status Sistem & AI</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: MANAJEMEN GURU & PENUGASAN MATA PELAJARAN               */}
      {/* ============================================================== */}
      {activeTab === 'teachers' && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama guru, NIP, atau mata pelajaran..."
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={teacherSubjectFilter}
                onChange={(e) => setTeacherSubjectFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Semua Mata Pelajaran</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <button
                onClick={() => handleOpenTeacherModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-2xs cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Tambah Guru</span>
              </button>
            </div>
          </div>

          {/* Teacher Cards Grid */}
          {filteredTeachers.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-base font-bold text-slate-800">Tidak ada guru yang ditemukan</h3>
              <p className="text-xs text-slate-500 mt-1">
                Silakan sesuaikan filter pencarian atau daftarkan guru mata pelajaran baru.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTeachers.map((teacher) => {
                const subColor = getSubjectColor(teacher.subject);
                const subConfig = SUBJECT_CONFIG[teacher.subject];
                const IconComponent =
                  (subConfig?.iconName && ICON_MAP[subConfig.iconName]) || BookOpen;

                return (
                  <div
                    key={teacher.id}
                    className="p-5 rounded-3xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Bar: Subject Badge & Status */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${subColor.badge}`}
                        >
                          <IconComponent className="w-3.5 h-3.5" />
                          <span>Guru {teacher.subject}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          {teacher.status || 'Aktif'}
                        </span>
                      </div>

                      {/* Teacher Name & NIP */}
                      <h3 className="text-base font-bold text-slate-900 leading-tight">
                        {teacher.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 font-mono">
                        NIP: {teacher.nip || 'Belum diisi'}
                      </p>

                      {/* Email if available */}
                      {teacher.email && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2 truncate">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{teacher.email}</span>
                        </div>
                      )}

                      {/* Assigned Subject & Materials Summary */}
                      <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">Bahan Ajar di Database:</span>
                        <span className="font-bold text-slate-800">
                          {teacher.materials_count || 0} Materi
                        </span>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onSelectTeacherRole && onSelectTeacherRole(teacher)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        title="Masuk ke portal Guru dengan profil guru ini"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Buka Portal Guru</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenTeacherModal(teacher)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          title="Ubah Penugasan / Data Guru"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteTeacher && onDeleteTeacher(teacher.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Data Guru"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: PENGAWASAN SELURUH MATERI SEKOLAH                        */}
      {/* ============================================================== */}
      {activeTab === 'materials' && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari materi, guru pengampu, atau mapel..."
                value={materialSearch}
                onChange={(e) => setMaterialSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={materialSubjectFilter}
                onChange={(e) => setMaterialSubjectFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Semua Mapel</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={materialGradeFilter}
                onChange={(e) => setMaterialGradeFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Semua Jenjang</option>
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <button
                onClick={onOpenCreateMaterial}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-2xs cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Materi Baru</span>
              </button>
            </div>
          </div>

          {/* Materials Table / List */}
          {filteredMaterials.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h3 className="text-base font-bold text-slate-800">Materi belum ditemukan</h3>
              <p className="text-xs text-slate-500 mt-1">
                Tidak ada materi yang sesuai dengan kriteria filter admin.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Judul Materi & Mapel</th>
                      <th className="py-3.5 px-4">Guru Pengampu</th>
                      <th className="py-3.5 px-4">Jenjang</th>
                      <th className="py-3.5 px-4">Status AI</th>
                      <th className="py-3.5 px-4">Publikasi</th>
                      <th className="py-3.5 px-4 text-right">Aksi Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredMaterials.map((item) => {
                      const subStyle = getSubjectColor(item.subject);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* Title & Subject */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 text-sm hover:text-indigo-600 cursor-pointer line-clamp-1" onClick={() => onOpenReader(item.id)}>
                              {item.title}
                            </div>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border mt-1 ${subStyle.badge}`}>
                              {item.subject}
                            </span>
                          </td>

                          {/* Teacher Name */}
                          <td className="py-3.5 px-4 text-slate-700">
                            {item.teacher_name || (
                              <span className="text-slate-400 italic">Guru {item.subject}</span>
                            )}
                          </td>

                          {/* Grade Level */}
                          <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                            {item.grade_level || 'Kelas XI'}
                          </td>

                          {/* AI Levels Status */}
                          <td className="py-3.5 px-4">
                            {item.has_levels ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                <Sparkles className="w-3 h-3 text-emerald-600" />
                                3 Level Siap
                              </span>
                            ) : (
                              <button
                                onClick={() => onRegenerateAiLevels(item.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Generate AI
                              </button>
                            )}
                          </td>

                          {/* Publication Toggle */}
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => onTogglePublish(item.id, !item.is_published)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                                item.is_published
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {item.is_published ? (
                                <>
                                  <Globe className="w-3 h-3 text-emerald-600" />
                                  <span>Terpublikasi</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3 text-amber-600" />
                                  <span>Draf</span>
                                </>
                              )}
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => onOpenReader(item.id)}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-colors cursor-pointer"
                              >
                                Baca
                              </button>
                              <button
                                onClick={() => onOpenEditMaterial(item)}
                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Materi"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => onDeleteMaterial(item.id, item.title)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Hapus Materi"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: STATUS SISTEM & AI GEMINI                               */}
      {/* ============================================================== */}
      {activeTab === 'system' && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* AI Service Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Google Gemini AI Leveling
                  </h3>
                  <p className="text-xs text-slate-500">
                    Model: <strong>{healthInfo?.model || 'gemini-3.8-flash'}</strong>
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-600">Status API Key:</span>
                  <span className="font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {healthInfo?.apiKeyConfigured ? 'Terhubung & Siap' : 'Belum Terpasang'}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-600">Temperature Model:</span>
                  <span className="font-mono font-bold text-slate-800">0.25 (Faktual & Konsisten)</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-600">Maksimum Karakter Input:</span>
                  <span className="font-mono font-bold text-slate-800">15.000 Karakter</span>
                </div>
              </div>
            </div>

            {/* Database Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Database SQLite Lokal
                  </h3>
                  <p className="text-xs text-slate-500">
                    File: <strong>data/bukateks.db</strong> (WAL Mode)
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-600">Total Baris Materi:</span>
                  <span className="font-mono font-bold text-slate-800">{totalMaterials} Baris</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-600">Total Baris Guru:</span>
                  <span className="font-mono font-bold text-slate-800">{teachers.length} Guru</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-slate-600">Mode Penyimpanan:</span>
                  <span className="font-mono font-bold text-emerald-600">Write-Ahead Logging (WAL)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: DAFTARKAN / EDIT GURU MATA PELAJARAN                    */}
      {/* ============================================================== */}
      {isTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {editingTeacher ? 'Ubah Penugasan Guru' : 'Daftarkan Guru Mata Pelajaran'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Tentukan identitas dan mata pelajaran spesifik yang diampu guru.
            </p>

            {teacherFormError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-2 border border-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{teacherFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveTeacherSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nama Lengkap & Gelar Guru:
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Siti Aminah, M.Pd."
                  value={teacherFormName}
                  onChange={(e) => setTeacherFormName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nomor Induk Pegawai (NIP):
                </label>
                <input
                  type="text"
                  placeholder="Contoh: 198503122010012015"
                  value={teacherFormNip}
                  onChange={(e) => setTeacherFormNip(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mata Pelajaran yang Diampu (Role Guru):
                </label>
                <select
                  value={teacherFormSubject}
                  onChange={(e) => setTeacherFormSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-800 bg-white"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      Guru {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Email Institusi / Sekolah (Opsional):
                </label>
                <input
                  type="email"
                  placeholder="Contoh: guru@sma.merdeka.sch.id"
                  value={teacherFormEmail}
                  onChange={(e) => setTeacherFormEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsTeacherModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTeacher}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingTeacher ? 'Menyimpan...' : 'Simpan Data Guru'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

