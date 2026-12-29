import React, { useState, useEffect } from 'react';
import {
  Library,
  BookOpen,
  Search,
  PlusCircle,
  FileText,
  Trash2,
  ArrowLeft,
  ExternalLink,
  Download,
  Upload,
  Link2,
  X,
  Loader2,
  AlertCircle,
  User,
} from 'lucide-react';
import { SUBJECTS, GRADE_LEVELS } from '../data/presets';
import { getSubjectColor } from '../utils/textUtils';

const BOOK_CATEGORIES = ['Buku Umum', ...SUBJECTS];
const BOOK_GRADE_LEVELS = ['Umum', ...GRADE_LEVELS];

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getReadablePdfUrl(rawUrl) {
  if (!rawUrl) return { embedUrl: '', rawUrl: '', isGoogleDrive: false };
  const trimmed = rawUrl.trim();
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  const openMatch = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  const fileId = fileMatch?.[1] || openMatch?.[1];
  if (fileId) {
    return {
      embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      rawUrl: `https://drive.google.com/file/d/${fileId}/view`,
      isGoogleDrive: true,
    };
  }
  return {
    embedUrl: trimmed,
    rawUrl: trimmed,
    isGoogleDrive: false,
  };
}

export default function BookDirectory({
  userRole = 'siswa',
  currentTeacher = null,
}) {
  const [books, setBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeBook, setActiveBook] = useState(null); // If set, shows PDF Reader

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');

  // Upload Modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState('file'); // 'file' | 'url'
  const [bookTitle, setBookTitle] = useState('');
  const [bookSubject, setBookSubject] = useState(currentTeacher?.subject || 'Biologi');
  const [bookGrade, setBookGrade] = useState('Kelas XI / Fase F');
  const [bookDesc, setBookDesc] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canManage = userRole === 'guru' || userRole === 'admin';

  const fetchBooks = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/ebooks');
      const data = await res.json();
      if (res.ok && data.success) {
        setBooks(data.data || []);
      }
    } catch (err) {
      console.warn('Gagal memuat direktori buku:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  useEffect(() => {
    if (currentTeacher?.subject) {
      setBookSubject(currentTeacher.subject);
    }
  }, [currentTeacher]);

  const handleOpenUploadModal = () => {
    setBookTitle('');
    setBookSubject(currentTeacher?.subject || 'Biologi');
    setBookGrade('Kelas XI / Fase F');
    setBookDesc('');
    setSelectedFile(null);
    setExternalUrl('');
    setUploadMode('file');
    setUploadStatus('');
    setErrorMsg('');
    setIsUploadOpen(true);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!bookTitle.trim()) {
      setErrorMsg('Judul buku wajib diisi.');
      return;
    }

    if (uploadMode === 'file' && !selectedFile) {
      setErrorMsg('Silakan pilih file PDF buku terlebih dahulu.');
      return;
    }
    if (uploadMode === 'url' && !externalUrl.trim()) {
      setErrorMsg('Silakan masukkan tautan PDF atau Google Drive.');
      return;
    }

    setIsSubmitting(true);
    try {
      let finalFileUrl = externalUrl.trim();
      let storagePath = null;
      let fileSize = null;

      if (uploadMode === 'file' && selectedFile) {
        setUploadStatus('Menyiapkan penyimpanan Supabase...');
        const urlRes = await fetch('/api/ebooks/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: selectedFile.name }),
        });
        const urlData = await urlRes.json();
        if (!urlRes.ok || !urlData.success) {
          throw new Error(urlData.error || 'Gagal menyiapkan URL unggah.');
        }

        setUploadStatus('Mengunggah file PDF...');
        const putRes = await fetch(urlData.data.signedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': selectedFile.type || 'application/pdf' },
          body: selectedFile,
        });
        if (!putRes.ok) {
          throw new Error('Gagal mengunggah file PDF ke penyimpanan.');
        }

        finalFileUrl = urlData.data.publicUrl;
        storagePath = urlData.data.storagePath;
        fileSize = selectedFile.size;
      }

      setUploadStatus('Menyimpan info buku...');
      const saveRes = await fetch('/api/ebooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: bookTitle.trim(),
          subject: bookSubject,
          grade_level: bookGrade,
          description: bookDesc.trim(),
          file_url: finalFileUrl,
          storage_path: storagePath,
          file_size: fileSize,
          uploaded_by:
            userRole === 'guru'
              ? currentTeacher?.name || `Guru ${bookSubject}`
              : 'Admin Kurikulum',
        }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok || !saveData.success) {
        throw new Error(saveData.error || 'Gagal menyimpan data buku.');
      }

      setBooks((prev) => [saveData.data, ...prev]);
      setIsUploadOpen(false);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengunggah buku.');
    } finally {
      setIsSubmitting(false);
      setUploadStatus('');
    }
  };

  const handleDeleteBook = async (e, book) => {
    e.stopPropagation();
    if (!window.confirm(`Hapus buku "${book.title}" dari Direktori Buku?`)) return;
    try {
      const res = await fetch(`/api/ebooks/${book.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        setBooks((prev) => prev.filter((b) => b.id !== book.id));
        if (activeBook?.id === book.id) setActiveBook(null);
      }
    } catch (err) {
      console.warn('Gagal menghapus buku:', err);
    }
  };

  const filteredBooks = books.filter((b) => {
    const matchSearch =
      !searchQuery.trim() ||
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.description && b.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchSubject =
      !selectedSubject || b.subject.toLowerCase() === selectedSubject.toLowerCase();
    const matchGrade =
      !selectedGrade ||
      (b.grade_level && b.grade_level.toLowerCase().includes(selectedGrade.toLowerCase()));
    return matchSearch && matchSubject && matchGrade;
  });

  // -----------------------------------------------------------------------
  // PDF READER VIEW (when a book is selected)
  // -----------------------------------------------------------------------
  if (activeBook) {
    const subStyle = getSubjectColor(activeBook.subject);
    const { embedUrl, rawUrl } = getReadablePdfUrl(activeBook.file_url);

    return (
      <div className="space-y-4 animate-in fade-in duration-150">
        {/* PDF Reader Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveBook(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-indigo-600 bg-slate-100 hover:bg-indigo-50 border border-slate-200 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Direktori</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${subStyle.badge}`}
                >
                  {activeBook.subject}
                </span>
                {activeBook.grade_level && (
                  <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                    {activeBook.grade_level}
                  </span>
                )}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
                {activeBook.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={rawUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Buka Layar Penuh</span>
            </a>

            <a
              href={rawUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh PDF</span>
            </a>
          </div>
        </div>

        {/* Embedded PDF Reader */}
        <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm">
          <div className="w-full h-[78vh] bg-slate-100">
            <iframe
              src={embedUrl}
              title={`PDF Reader - ${activeBook.title}`}
              className="w-full h-full border-0"
              allow="autoplay"
            />
          </div>
        </div>
      </div>
    );
  }

  // -----------------------------------------------------------------------
  // BOOK DIRECTORY GRID VIEW
  // -----------------------------------------------------------------------
  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-sky-700 via-indigo-700 to-violet-800 rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-sky-100 backdrop-blur-xs border border-white/20 mb-3">
            <Library className="w-3.5 h-3.5 text-amber-300" />
            <span>Direktori Buku Digital • PDF Reader</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
            Perpustakaan E-Book Sekolah
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-sky-100/90 leading-relaxed">
            Kumpulan e-book, modul ajar, dan buku paket PDF dari guru mata pelajaran. Klik buku mana saja untuk langsung membacanya di <strong>PDF Reader</strong>.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {canManage && (
              <button
                type="button"
                onClick={handleOpenUploadModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white text-indigo-900 hover:bg-indigo-50 shadow-sm transition-all cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-indigo-600" />
                <span>+ Upload E-Book PDF</span>
              </button>
            )}

            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari judul buku atau mapel..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs sm:text-sm bg-white text-slate-800 rounded-xl pl-9 pr-3 py-2 shadow-sm focus:outline-none placeholder:text-slate-400 font-medium"
              />
            </div>
          </div>
        </div>

        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-10 pointer-events-none">
          <Library className="w-80 h-80 text-white" />
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedSubject('')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition-all ${
              selectedSubject === ''
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Semua Mapel ({books.length})
          </button>
          {BOOK_CATEGORIES.map((sub) => {
            const cnt = books.filter(
              (b) => b.subject.toLowerCase() === sub.toLowerCase()
            ).length;
            if (cnt === 0) return null;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubject(selectedSubject === sub ? '' : sub)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer transition-all ${
                  selectedSubject === sub
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {sub} ({cnt})
              </button>
            );
          })}
        </div>

        <select
          value={selectedGrade}
          onChange={(e) => setSelectedGrade(e.target.value)}
          className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700"
        >
          <option value="">Semua Jenjang</option>
          {BOOK_GRADE_LEVELS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      {/* Books Grid */}
      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs sm:text-sm text-slate-500">Memuat direktori buku...</p>
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-200">
          <Library className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            Belum ada e-book di direktori
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
            {canManage
              ? 'Klik tombol "+ Upload E-Book PDF" di atas untuk menambahkan buku paket atau modul PDF bagi siswa.'
              : 'Guru belum mengunggah buku digital untuk kriteria pencarian ini.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBooks.map((book) => {
            const subStyle = getSubjectColor(book.subject);
            return (
              <div
                key={book.id}
                onClick={() => setActiveBook(book)}
                className="group p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-indigo-400 hover:shadow-md transition-all duration-200 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${subStyle.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${subStyle.indicator}`}></span>
                        {book.subject}
                      </span>
                      {book.grade_level && (
                        <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                          {book.grade_level}
                        </span>
                      )}
                    </div>

                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => handleDeleteBook(e, book)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Hapus buku"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-start gap-3 mb-2">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${subStyle.gradient || 'from-indigo-500 to-violet-600'} text-white flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      <FileText className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">
                      {book.title}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
                    {book.description || 'Buku referensi digital siap dibaca melalui PDF Reader.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-slate-400 truncate max-w-[180px]">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {book.uploaded_by || 'Guru'}
                      {book.file_size ? ` • ${formatFileSize(book.file_size)}` : ''}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform shrink-0">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Baca PDF</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload E-Book Modal */}
      {isUploadOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) setIsUploadOpen(false);
          }}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Upload E-Book ke Direktori</h3>
                <p className="text-xs text-slate-500">
                  Unggah file PDF langsung atau tempel tautan PDF untuk dibaca siswa.
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsUploadOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Judul Buku *
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Buku Paket Bahasa Indonesia Kelas XI"
                  value={bookTitle}
                  disabled={isSubmitting}
                  onChange={(e) => setBookTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kategori / Mapel *
                  </label>
                  <select
                    value={bookSubject}
                    disabled={isSubmitting}
                    onChange={(e) => setBookSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {BOOK_CATEGORIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Jenjang</label>
                  <select
                    value={bookGrade}
                    disabled={isSubmitting}
                    onChange={(e) => setBookGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    {BOOK_GRADE_LEVELS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Deskripsi Singkat (Opsional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Catatan singkat isi buku..."
                  value={bookDesc}
                  disabled={isSubmitting}
                  onChange={(e) => setBookDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Source Mode Tabs */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
                  <button
                    type="button"
                    onClick={() => setUploadMode('file')}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      uploadMode === 'file' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Upload File PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setUploadMode('url')}
                    className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
                      uploadMode === 'url' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Tautan URL / Drive
                  </button>
                </div>

                {uploadMode === 'file' ? (
                  <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50 cursor-pointer transition-colors">
                    <Upload className="w-6 h-6 text-indigo-600 mb-1.5" />
                    <span className="font-bold text-indigo-900">
                      {selectedFile
                        ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
                        : 'Klik untuk memilih file E-Book (.pdf)'}
                    </span>
                    <span className="text-[11px] text-slate-500 mt-0.5">
                      File diunggah langsung ke penyimpanan Supabase
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      disabled={isSubmitting}
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="url"
                      placeholder="https://...pdf atau link Google Drive"
                      value={externalUrl}
                      disabled={isSubmitting}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmitting ? uploadStatus || 'Mengunggah...' : 'Simpan ke Direktori'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

