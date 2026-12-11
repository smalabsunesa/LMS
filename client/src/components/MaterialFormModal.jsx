import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Sparkles,
  AlertCircle,
  Loader2,
  BookOpen,
  Send,
  Layers,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  FileUp,
  Download,
  Lock,
  Link2,
} from 'lucide-react';
import { SUBJECTS, GRADE_LEVELS, PRESETS } from '../data/presets';
import { countWords } from '../utils/textUtils';
import QuizBuilder from './QuizBuilder';
import {
  downloadMaterialWordTemplate,
  parseMaterialWordFile,
} from '../utils/wordTemplateUtils';
import {
  loadPdfMetadata,
  extractPdfPageRange,
  parseEbookEmbedUrl,
} from '../utils/pdfUtils';

function createEmptySubchapter(index = 0) {
  return {
    id: `sub-${Math.random().toString(36).slice(2, 10)}`,
    title: `Sub-bab ${index + 1}`,
    original_text: '',
    level_1: null,
    level_2: null,
    level_3: null,
    glossary: [],
    activity_config: {
      has_pretest: false,
      has_reading: true,
      has_posttest: false,
      lock_reading_until_pretest: false,
      lock_posttest_until_reading: false,
    },
    pretest_questions: [],
    posttest_questions: [],
  };
}

export default function MaterialFormModal({
  isOpen,
  onClose,
  initialData = null,
  defaultSubject = 'Biologi',
  defaultTeacherName = '',
  onSaved,
}) {
  const isEditing = Boolean(initialData?.id);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(defaultSubject || 'Biologi');
  const [gradeLevel, setGradeLevel] = useState('Kelas XI / Fase F');
  const [useSubchapters, setUseSubchapters] = useState(false);
  const [text, setText] = useState('');
  const [subchapters, setSubchapters] = useState([]);
  const [expandedSubIdx, setExpandedSubIdx] = useState(0);

  const [activityConfig, setActivityConfig] = useState({
    has_discussion: true,
    has_reflection: true,
  });

  const [isPublished, setIsPublished] = useState(true);
  const [autoGenerateLevels, setAutoGenerateLevels] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [discussionPromptsText, setDiscussionPromptsText] = useState('');
  const [ebookUrl, setEbookUrl] = useState('');

  // PDF Local Page-Range Extractor state
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfProxy, setPdfProxy] = useState(null);
  const [pdfTotalPages, setPdfTotalPages] = useState(0);
  const [pdfStartPage, setPdfStartPage] = useState(1);
  const [pdfEndPage, setPdfEndPage] = useState(1);
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);

  const MAX_CHAR_LIMIT = 15000;

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setSubject(initialData.subject || defaultSubject || 'Biologi');
      setGradeLevel(initialData.grade_level || 'Kelas XI / Fase F');
      setText(initialData.original_text || '');
      setEbookUrl(initialData.ebook_url || '');
      const hasSubs = Array.isArray(initialData.subchapters) && initialData.subchapters.length > 0;
      setUseSubchapters(hasSubs);
      setSubchapters(hasSubs ? initialData.subchapters : [createEmptySubchapter(0)]);
      setExpandedSubIdx(0);
      setActivityConfig(
        initialData.activity_config || { has_discussion: true, has_reflection: true }
      );
      setIsPublished(
        initialData.is_published !== undefined ? Boolean(initialData.is_published) : true
      );
      setAutoGenerateLevels(false);
      setDiscussionPromptsText(
        Array.isArray(initialData.discussion_prompts)
          ? initialData.discussion_prompts.join('\n')
          : ''
      );
    } else {
      setTitle('');
      setSubject(defaultSubject || 'Biologi');
      setGradeLevel('Kelas XI / Fase F');
      setUseSubchapters(false);
      setText('');
      setSubchapters([createEmptySubchapter(0)]);
      setExpandedSubIdx(0);
      setActivityConfig({ has_discussion: true, has_reflection: true });
      setIsPublished(true);
      setAutoGenerateLevels(true);
      setSelectedPresetId('');
      setDiscussionPromptsText('');
      setEbookUrl('');
    }
    setPdfFileName('');
    setPdfProxy(null);
    setPdfTotalPages(0);
    setErrorMessage('');
  }, [initialData, isOpen, defaultSubject]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setSubject(preset.subject);
    setGradeLevel(preset.grade_level || 'Kelas XI / Fase F');
    setTitle(preset.title);
    setText(preset.text);
    setUseSubchapters(false);
    setErrorMessage('');
  };

  const handleImportMaterialWord = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    try {
      const parsed = await parseMaterialWordFile(file);
      if (parsed.title) setTitle(parsed.title);
      if (parsed.subject && SUBJECTS.includes(parsed.subject)) setSubject(parsed.subject);
      if (parsed.grade_level) setGradeLevel(parsed.grade_level);
      if (parsed.discussion_prompts?.length) {
        setDiscussionPromptsText(parsed.discussion_prompts.join('\n'));
      }
      if (parsed.subchapters?.length > 0) {
        setUseSubchapters(true);
        setSubchapters(parsed.subchapters);
        setExpandedSubIdx(0);
      } else {
        setErrorMessage(
          'File Word terbaca, namun penanda === SUBBAB: Judul === tidak ditemukan. Gunakan tombol Template Word.'
        );
      }
    } catch (err) {
      setErrorMessage('Gagal membaca file Word (.docx): ' + err.message);
    } finally {
      e.target.value = '';
    }
  };

  const updateSubchapter = (idx, patch) => {
    setSubchapters((prev) => prev.map((sc, i) => (i === idx ? { ...sc, ...patch } : sc)));
  };

  const updateSubActivity = (idx, key, val) => {
    setSubchapters((prev) =>
      prev.map((sc, i) =>
        i === idx
          ? {
              ...sc,
              activity_config: { ...(sc.activity_config || {}), [key]: val },
            }
          : sc
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setErrorMessage('Judul bab / materi pelajaran tidak boleh kosong.');
      return;
    }

    if (useSubchapters) {
      if (subchapters.length === 0) {
        setErrorMessage('Minimal harus ada 1 sub-bab materi.');
        return;
      }
      const emptySub = subchapters.find((s) => !s.title?.trim() || !s.original_text?.trim());
      if (emptySub) {
        setErrorMessage('Setiap sub-bab wajib memiliki judul dan isi teks materi.');
        return;
      }
    } else {
      if (!text.trim()) {
        setErrorMessage('Teks materi pelajaran tidak boleh kosong.');
        return;
      }
      if (text.length > MAX_CHAR_LIMIT) {
        setErrorMessage(
          `Teks materi melebihi batas maksimal 15.000 karakter (${text.length.toLocaleString('id-ID')} karakter).`
        );
        return;
      }
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const url = isEditing ? `/api/materials/${initialData.id}` : '/api/materials';
      const method = isEditing ? 'PUT' : 'POST';

      const parsedPrompts = discussionPromptsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        subject,
        grade_level: gradeLevel,
        original_text: useSubchapters
          ? subchapters.map((s) => `## ${s.title}\n${s.original_text}`).join('\n\n')
          : text.trim(),
        subchapters: useSubchapters ? subchapters : [],
        activity_config: activityConfig,
        ebook_url: ebookUrl.trim() || null,
        teacher_name: defaultTeacherName || initialData?.teacher_name || null,
        is_published: isPublished,
        ...(parsedPrompts.length > 0 || isEditing ? { discussion_prompts: parsedPrompts } : {}),
        ...(isEditing ? { regenerateLevels: false } : { autoGenerateLevels: false }),
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menyimpan materi ke database.');
      }

      onSaved(data.data, isEditing ? 'update' : 'create');
      onClose();

      // Run AI leveling in background after instant save so upload/save never feels slow
      if (autoGenerateLevels && data.data?.id) {
        fetch(`/api/materials/${data.data.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ regenerateLevels: true }),
        })
          .then((r) => r.json())
          .then((aiRes) => {
            if (aiRes.success && aiRes.data) {
              onSaved(aiRes.data, 'update');
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      console.error('Error saving material:', err);
      setErrorMessage(err.message || 'Terjadi kesalahan internal saat menyimpan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const wordCount = useSubchapters
    ? subchapters.reduce((sum, s) => sum + countWords(s.original_text || ''), 0)
    : countWords(text);
  const charCount = useSubchapters
    ? subchapters.reduce((sum, s) => sum + (s.original_text || '').length, 0)
    : text.length;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-600 shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {isEditing ? 'Edit Bab & Materi Pelajaran' : 'Tambah Bab / Materi Baru'}
              </h2>
              <p className="text-xs text-slate-500">
                Susun materi tunggal atau struktur Bab & Sub-bab dengan Pre/Post-Test dan impor Word.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Quick Actions: Mode Toggle + Word Template Import */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-indigo-100">
              <button
                type="button"
                onClick={() => setUseSubchapters(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  !useSubchapters
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Teks Tunggal
              </button>
              <button
                type="button"
                onClick={() => {
                  setUseSubchapters(true);
                  if (subchapters.length === 0) setSubchapters([createEmptySubchapter(0)]);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  useSubchapters
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bab & Sub-bab Modular
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={downloadMaterialWordTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:border-indigo-300 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-indigo-600" />
                <span>Template Word Materi</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-2xs">
                <FileUp className="w-3.5 h-3.5" />
                <span>Impor Word (.docx)</span>
                <input
                  type="file"
                  accept=".docx"
                  onChange={handleImportMaterialWord}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Quick Presets (only in create mode) */}
          {!isEditing && !useSubchapters && (
            <div>
              <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2 block">
                Atau Isi Cepat dari Contoh Materi:
              </span>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      selectedPresetId === preset.id
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-300 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {preset.subject} — {preset.title.split(':')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subject & Grade Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mata Pelajaran <span className="text-rose-500">*</span>
              </label>
              <select
                value={subject}
                disabled={isSubmitting}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenjang / Fase Kelas <span className="text-rose-500">*</span>
              </label>
              <select
                value={gradeLevel}
                disabled={isSubmitting}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul {useSubchapters ? 'Bab' : 'Materi Pelajaran'} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Contoh: Bab 3 — Sintesis Protein dan Ekspresi Gen"
              value={title}
              disabled={isSubmitting}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-400 font-medium"
            />
          </div>

          {/* E-Book Google Drive Link & Local PDF Page Extractor */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/80 space-y-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-sky-950 mb-1">
                <Link2 className="w-3.5 h-3.5 text-sky-600" />
                <span>Lampiran E-Book PDF via Google Drive (Opsional)</span>
              </label>
              <input
                type="url"
                placeholder="Tempel link Google Drive (misal: https://drive.google.com/file/d/.../view)"
                value={ebookUrl}
                disabled={isSubmitting}
                onChange={(e) => setEbookUrl(e.target.value)}
                className="w-full text-xs sm:text-sm bg-white border border-sky-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              {ebookUrl.trim() && (
                <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                  {parseEbookEmbedUrl(ebookUrl).isGoogleDrive
                    ? '✓ Link Google Drive valid — akan tampil di tab "📄 E-Book PDF" pada halaman baca siswa (pastikan akses link: Siapa saja yang memiliki link).'
                    : '✓ Link PDF siap ditampilkan pada tab "📄 E-Book PDF".'}
                </p>
              )}
            </div>

            <div className="pt-2.5 border-t border-sky-200/70 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="text-xs font-bold text-sky-950 block">
                    Ekstrak Teks dari File PDF E-Book (Di Browser)
                  </span>
                  <span className="text-[11px] text-sky-800/80">
                    Pilih file PDF dari komputer untuk mengambil teks halaman tertentu ke materi / sub-bab agar bisa di-leveling AI.
                  </span>
                </div>

                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-sky-800 border border-sky-300 hover:bg-sky-100 cursor-pointer shrink-0">
                  <FileUp className="w-3.5 h-3.5" />
                  <span>{pdfFileName ? 'Ganti File PDF' : 'Pilih File PDF'}</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setErrorMessage('');
                      try {
                        const meta = await loadPdfMetadata(file);
                        setPdfFileName(file.name);
                        setPdfProxy(meta.pdf);
                        setPdfTotalPages(meta.numPages);
                        setPdfStartPage(1);
                        setPdfEndPage(Math.min(5, meta.numPages));
                      } catch (err) {
                        setErrorMessage('Gagal membaca file PDF: ' + err.message);
                      } finally {
                        e.target.value = '';
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              {pdfProxy && (
                <div className="p-3 rounded-xl bg-white border border-sky-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-semibold text-slate-700 truncate max-w-[200px]">
                    📄 {pdfFileName} ({pdfTotalPages} hal)
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                      Hal:
                      <input
                        type="number"
                        min={1}
                        max={pdfTotalPages}
                        value={pdfStartPage}
                        onChange={(e) => setPdfStartPage(Number(e.target.value) || 1)}
                        className="w-14 px-2 py-1 rounded-lg border border-slate-200 text-center font-bold"
                      />
                      <span>s.d.</span>
                      <input
                        type="number"
                        min={1}
                        max={pdfTotalPages}
                        value={pdfEndPage}
                        onChange={(e) => setPdfEndPage(Number(e.target.value) || 1)}
                        className="w-14 px-2 py-1 rounded-lg border border-slate-200 text-center font-bold"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={isExtractingPdf}
                      onClick={async () => {
                        setIsExtractingPdf(true);
                        setErrorMessage('');
                        try {
                          const extracted = await extractPdfPageRange(
                            pdfProxy,
                            pdfStartPage,
                            pdfEndPage
                          );
                          if (!extracted) {
                            setErrorMessage(
                              'Tidak ada teks yang dapat diekstrak pada rentang halaman tersebut (kemungkinan PDF berupa hasil scan gambar).'
                            );
                            return;
                          }
                          if (useSubchapters) {
                            const targetIdx = expandedSubIdx >= 0 ? expandedSubIdx : 0;
                            updateSubchapter(targetIdx, { original_text: extracted });
                          } else {
                            setText(extracted.slice(0, MAX_CHAR_LIMIT));
                          }
                        } catch (err) {
                          setErrorMessage('Gagal mengekstrak halaman PDF: ' + err.message);
                        } finally {
                          setIsExtractingPdf(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white cursor-pointer disabled:opacity-50"
                    >
                      {isExtractingPdf
                        ? 'Mengekstrak...'
                        : useSubchapters
                        ? `Ekstrak ke Sub-bab ${(expandedSubIdx >= 0 ? expandedSubIdx : 0) + 1}`
                        : 'Ekstrak ke Teks Materi'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CONTENT AREA: SINGLE TEXT OR SUBCHAPTERS */}
          {!useSubchapters ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Isi Teks Materi Asli <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-3 text-[11px] font-medium">
                  <span className="text-slate-500 flex items-center gap-1">
                    <FileText className="w-3 h-3" /> {wordCount} kata
                  </span>
                  <span
                    className={
                      charCount > MAX_CHAR_LIMIT ? 'text-rose-600 font-bold' : 'text-slate-400'
                    }
                  >
                    {charCount.toLocaleString('id-ID')} / 15.000 kar
                  </span>
                </div>
              </div>
              <textarea
                rows={8}
                placeholder="Tempelkan atau ketik teks materi pelajaran di sini..."
                value={text}
                disabled={isSubmitting}
                onChange={(e) => {
                  setText(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                className="w-full text-sm leading-relaxed bg-white border border-slate-300 rounded-xl p-3.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-normal placeholder:text-slate-400"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-800">
                    Daftar Sub-bab ({subchapters.length}) • Total {wordCount} kata
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = subchapters.length;
                    setSubchapters((prev) => [...prev, createEmptySubchapter(nextIdx)]);
                    setExpandedSubIdx(nextIdx);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Sub-bab</span>
                </button>
              </div>

              {subchapters.map((sc, idx) => {
                const isExpanded = expandedSubIdx === idx;
                const cfg = sc.activity_config || {};
                return (
                  <div
                    key={sc.id || idx}
                    className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
                  >
                    {/* Accordion Header */}
                    <div
                      onClick={() => setExpandedSubIdx(isExpanded ? -1 : idx)}
                      className="px-4 py-3 bg-slate-50 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-100/70"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {sc.title || `Sub-bab ${idx + 1}`}
                        </span>
                        {cfg.has_pretest && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            Pre-Test ({sc.pretest_questions?.length || 0})
                          </span>
                        )}
                        {cfg.has_posttest && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            Post-Test ({sc.posttest_questions?.length || 0})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {subchapters.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSubchapters((prev) => prev.filter((_, i) => i !== idx));
                              setExpandedSubIdx(0);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                            title="Hapus sub-bab"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>

                    {/* Accordion Body */}
                    {isExpanded && (
                      <div className="p-4 space-y-4 border-t border-slate-100">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Judul Sub-bab {idx + 1} *
                          </label>
                          <input
                            type="text"
                            value={sc.title}
                            onChange={(e) => updateSubchapter(idx, { title: e.target.value })}
                            placeholder="Contoh: 1. Transkripsi DNA menjadi mRNA"
                            className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Teks Bacaan Sub-bab *
                          </label>
                          <textarea
                            rows={5}
                            value={sc.original_text}
                            onChange={(e) =>
                              updateSubchapter(idx, { original_text: e.target.value })
                            }
                            placeholder="Tuliskan isi materi sub-bab ini..."
                            className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 leading-relaxed"
                          />
                        </div>

                        {/* Modular Activity Toggles for this Subchapter */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                          <span className="text-[11px] font-bold text-slate-700 block">
                            Atur Aktivitas pada Sub-bab Ini:
                          </span>
                          <div className="flex flex-wrap gap-3 text-xs">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                              <input
                                type="checkbox"
                                checked={Boolean(cfg.has_pretest)}
                                onChange={(e) =>
                                  updateSubActivity(idx, 'has_pretest', e.target.checked)
                                }
                                className="rounded text-indigo-600"
                              />
                              <span>Aktifkan Pre-Test</span>
                            </label>

                            <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                              <input
                                type="checkbox"
                                checked={cfg.has_reading !== false}
                                onChange={(e) =>
                                  updateSubActivity(idx, 'has_reading', e.target.checked)
                                }
                                className="rounded text-indigo-600"
                              />
                              <span>Bacaan Adaptif</span>
                            </label>

                            <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                              <input
                                type="checkbox"
                                checked={Boolean(cfg.has_posttest)}
                                onChange={(e) =>
                                  updateSubActivity(idx, 'has_posttest', e.target.checked)
                                }
                                className="rounded text-indigo-600"
                              />
                              <span>Aktifkan Post-Test</span>
                            </label>
                          </div>

                          {(cfg.has_pretest || cfg.has_posttest) && (
                            <div className="pt-2 border-t border-slate-200/70 flex flex-wrap gap-3 text-[11px] text-slate-600">
                              {cfg.has_pretest && (
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(cfg.lock_reading_until_pretest)}
                                    onChange={(e) =>
                                      updateSubActivity(
                                        idx,
                                        'lock_reading_until_pretest',
                                        e.target.checked
                                      )
                                    }
                                    className="rounded text-amber-600"
                                  />
                                  <Lock className="w-3 h-3 text-amber-600" />
                                  <span>Wajib Pre-Test sebelum baca</span>
                                </label>
                              )}
                              {cfg.has_posttest && (
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(cfg.lock_posttest_until_reading)}
                                    onChange={(e) =>
                                      updateSubActivity(
                                        idx,
                                        'lock_posttest_until_reading',
                                        e.target.checked
                                      )
                                    }
                                    className="rounded text-emerald-600"
                                  />
                                  <Lock className="w-3 h-3 text-emerald-600" />
                                  <span>Wajib selesai baca sebelum Post-Test</span>
                                </label>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Pre-Test Quiz Builder */}
                        {cfg.has_pretest && (
                          <QuizBuilder
                            quizType="pretest"
                            questions={sc.pretest_questions || []}
                            onChange={(qs) => updateSubchapter(idx, { pretest_questions: qs })}
                            sourceText={sc.original_text || ''}
                            subject={subject}
                          />
                        )}

                        {/* Post-Test Quiz Builder */}
                        {cfg.has_posttest && (
                          <QuizBuilder
                            quizType="posttest"
                            questions={sc.posttest_questions || []}
                            onChange={(qs) => updateSubchapter(idx, { posttest_questions: qs })}
                            sourceText={sc.original_text || ''}
                            subject={subject}
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Bab Closing Activities Config */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <span className="text-xs font-bold text-slate-800 block">
              Aktivitas Penutup Bab:
            </span>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={activityConfig.has_discussion !== false}
                  onChange={(e) =>
                    setActivityConfig((prev) => ({ ...prev, has_discussion: e.target.checked }))
                  }
                  className="rounded text-indigo-600"
                />
                <span>Aktifkan Ruang Diskusi</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={activityConfig.has_reflection !== false}
                  onChange={(e) =>
                    setActivityConfig((prev) => ({ ...prev, has_reflection: e.target.checked }))
                  }
                  className="rounded text-emerald-600"
                />
                <span>Aktifkan Refleksi Penutup</span>
              </label>
            </div>
          </div>

          {/* Optional Discussion Prompts */}
          {activityConfig.has_discussion !== false && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pertanyaan Pemantik Diskusi (Opsional, 1 pertanyaan per baris)
              </label>
              <textarea
                rows={2}
                placeholder="Kosongkan agar otomatis dibuat oleh AI Gemini 3.8 Flash, atau tulis pertanyaan sendiri (1 per baris)..."
                value={discussionPromptsText}
                disabled={isSubmitting}
                onChange={(e) => setDiscussionPromptsText(e.target.value)}
                className="w-full text-xs leading-relaxed bg-white border border-slate-300 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-400"
              />
            </div>
          )}

          {/* Options: Publish & AI Leveling */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="text-xs font-semibold text-slate-800 block">
                  Publikasikan Materi untuk Siswa
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Jika aktif, materi akan langsung tampil di katalog dashboard siswa.
                </span>
              </div>
              <input
                type="checkbox"
                checked={isPublished}
                disabled={isSubmitting}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
              />
            </label>

            <div className="border-t border-slate-200/60" />

            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs font-semibold text-slate-800 block">
                    {isEditing
                      ? '✨ Generate Ulang 3 Level Keterbacaan AI (Gemini 3.8 Flash)'
                      : '✨ Otomatis Generate 3 Level Keterbacaan AI'}
                  </span>
                  <span className="text-[11px] text-slate-500 block">
                    AI akan membuat Level 1, Level 2, Level 3, dan glosarium untuk setiap teks/sub-bab.
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoGenerateLevels}
                disabled={isSubmitting}
                onChange={(e) => setAutoGenerateLevels(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
              />
            </label>
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{autoGenerateLevels ? 'Menyimpan & Memproses AI...' : 'Menyimpan...'}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{isEditing ? 'Simpan Perubahan' : 'Simpan Bab Materi'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
