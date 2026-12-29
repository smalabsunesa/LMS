import React from 'react';
import {
  Sparkles,
  PlusCircle,
  CheckCircle,
  AlertTriangle,
  GraduationCap,
  ShieldCheck,
  SlidersHorizontal,
  ArrowLeft,
  LayoutDashboard,
  BookOpen,
  UserCheck,
  Library,
} from 'lucide-react';

export default function Navbar({
  currentRole,
  onChangeRole,
  currentTeacher,
  currentView,
  onBackToDashboard,
  onOpenBookDirectory,
  onOpenCreateMaterial,
  healthInfo,
}) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand & Back Button */}
        <div className="flex items-center gap-3">
          {currentView === 'reader' && (
            <button
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-indigo-600 bg-slate-100 hover:bg-indigo-50 border border-slate-200 transition-all cursor-pointer mr-1"
              title="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kembali</span>
            </button>
          )}

          <div
            onClick={onBackToDashboard}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-xs shadow-indigo-200 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight text-base sm:text-lg">
                  BukaTeks LMS
                </span>
                <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200/60 hidden sm:inline">
                  AI Text Leveler
                </span>
              </div>
              <p className="text-[10px] text-slate-400 hidden md:block">
                Diferensiasi Pembelajaran Kurikulum Merdeka
              </p>
            </div>
          </div>
        </div>

        {/* Center: 3-Role Switcher (Admin vs Guru vs Siswa) */}
        <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/80 shadow-2xs">
          {/* Admin Role */}
          <button
            onClick={() => onChangeRole('admin')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              currentRole === 'admin'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
            title="Masuk ke portal Admin (Kelola penugasan guru & seluruh materi)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
            <span>Admin</span>
          </button>

          {/* Teacher Role with Subject indicator */}
          <button
            onClick={() => onChangeRole('guru')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              currentRole === 'guru'
                ? 'bg-white text-indigo-900 shadow-xs border border-slate-200/90'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
            title={`Masuk ke portal Guru (${currentTeacher?.subject || 'Mapel'})`}
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              Guru{' '}
              {currentTeacher?.subject ? (
                <span className="hidden sm:inline font-semibold text-indigo-600">
                  [{currentTeacher.subject}]
                </span>
              ) : (
                'Mapel'
              )}
            </span>
          </button>

          {/* Student Role */}
          <button
            onClick={() => onChangeRole('siswa')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              currentRole === 'siswa'
                ? 'bg-white text-indigo-900 shadow-xs border border-slate-200/90'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
            title="Masuk ke portal Siswa (Katalog perpustakaan materi)"
          >
            <GraduationCap className="w-3.5 h-3.5 text-violet-600" />
            <span>Siswa</span>
          </button>
        </div>

        {/* Right Action & API Status */}
        <div className="flex items-center gap-2">
          {/* Direktori Buku Button */}
          <button
            onClick={onOpenBookDirectory}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap border ${
              currentView === 'books'
                ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
            }`}
            title="Buka Direktori Buku Digital (PDF Reader)"
          >
            <Library className="w-4 h-4" />
            <span className="hidden sm:inline">Direktori Buku</span>
          </button>

          {/* Create Button in Admin or Guru mode */}
          {(currentRole === 'admin' || currentRole === 'guru') && (
            <button
              onClick={() => onOpenCreateMaterial()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-xs shadow-indigo-200 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">
                {currentRole === 'guru' && currentTeacher?.subject
                  ? `Materi ${currentTeacher.subject}`
                  : 'Materi Baru'}
              </span>
            </button>
          )}

          {/* Health status pill */}
          {healthInfo && (
            <div
              className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border ${
                healthInfo.apiKeyConfigured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
              title={
                healthInfo.apiKeyConfigured
                  ? 'Google Gemini API aktif'
                  : 'GEMINI_API_KEY belum terpasang di .env'
              }
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  healthInfo.apiKeyConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                }`}
              ></span>
              <span>{healthInfo.apiKeyConfigured ? 'Gemini 3.8 Ready' : 'No API Key'}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
