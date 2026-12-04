import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Sparkles,
  Check,
  AlertCircle,
  Loader2,
  BookOpen,
  Send,
  Layers,
} from 'lucide-react';
import { SUBJECTS, GRADE_LEVELS, PRESETS } from '../data/presets';
import { countWords } from '../utils/textUtils';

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
  const [text, setText] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [autoGenerateLevels, setAutoGenerateLevels] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [discussionPromptsText, setDiscussionPromptsText] = useState('');

  const MAX_CHAR_LIMIT = 15000;

  // Sync state when initialData changes or modal opens
  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setSubject(initialData.subject || defaultSubject || 'Biologi');
      setGradeLevel(initialData.grade_level || 'Kelas XI / Fase F');
      setText(initialData.original_text || '');
      setIsPublished(
        initialData.is_published !== undefined ? Boolean(initialData.is_published) : true
      );
      setAutoGenerateLevels(false); // In edit mode, don't re-generate by default unless asked
      setDiscussionPromptsText(
        Array.isArray(initialData.discussion_prompts)
          ? initialData.discussion_prompts.join('\n')
          : ''
      );
    } else {
      // Default to empty new material form
      setTitle('');
      setSubject(defaultSubject || 'Biologi');
      setGradeLevel('Kelas XI / Fase F');
      setText('');
      setIsPublished(true);
      setAutoGenerateLevels(true);
      setSelectedPresetId('');
      setDiscussionPromptsText('');
    }
    setErrorMessage('');
  }, [initialData, isOpen, defaultSubject]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setSubject(preset.subject);
    setGradeLevel(preset.grade_level || 'Kelas XI / Fase F');
    setTitle(preset.title);
    setText(preset.text);
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) {
      setErrorMessage('Judul materi pelajaran tidak boleh kosong.');
      return;
    }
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

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const url = isEditing
        ? `/api/materials/${initialData.id}`
        : '/api/materials';
      const method = isEditing ? 'PUT' : 'POST';

      const parsedPrompts = discussionPromptsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        subject,
        grade_level: gradeLevel,
        original_text: text.trim(),
        teacher_name: defaultTeacherName || initialData?.teacher_name || null,
        is_published: isPublished,
        ...(parsedPrompts.length > 0 || isEditing ? { discussion_prompts: parsedPrompts } : {}),
        ...(isEditing
          ? { regenerateLevels: autoGenerateLevels }
          : { autoGenerateLevels }),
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
    } catch (err) {
      console.error('Error saving material:', err);
      setErrorMessage(err.message || 'Terjadi kesalahan internal saat menyimpan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const wordCount = countWords(text);
  const charCount = text.length;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-600 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                {isEditing ? 'Edit Materi Pelajaran' : 'Tambah Materi Pelajaran Baru'}
              </h3>
              <p className="text-xs text-slate-500">
                {isEditing
                  ? 'Perbarui teks atau sesuaikan hasil adaptasi materi'
                  : 'Simpan materi ke database guru dengan opsi auto-leveling AI'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
          {/* Quick preset buttons if creating new material */}
          {!isEditing && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Preset Materi Contoh Cepat
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PRESETS.map((preset) => {
                  const isSelected = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleSelectPreset(preset)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50/50 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-indigo-700">
                          {preset.subject}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                      </div>
                      <p className="text-slate-600 line-clamp-1 font-medium text-[11px]">
                        {preset.title.split(':')[1]?.trim() || preset.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Judul Materi Pelajaran <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Contoh: Sintesis Protein Seluler"
              value={title}
              disabled={isSubmitting}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
            />
          </div>

          {/* Subject & Grade Level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Mata Pelajaran <span className="text-rose-500">*</span>
              </label>
              <select
                value={subject}
                disabled={isSubmitting}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Jenjang / Fase Kelas <span className="text-rose-500">*</span>
              </label>
              <select
                value={gradeLevel}
                disabled={isSubmitting}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
              >
                {GRADE_LEVELS.map((gr) => (
                  <option key={gr} value={gr}>
                    {gr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Original Text */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Isi Teks Asli Materi (Bahan Ajar) <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2 text-xs">
                <span className={charCount > MAX_CHAR_LIMIT ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                  {charCount.toLocaleString('id-ID')} / 15.000 karakter
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-500">{wordCount} kata</span>
              </div>
            </div>
            <textarea
              rows={8}
              placeholder="Tempel atau ketik teks materi pelajaran lengkap dari buku ajar atau modul guru di sini..."
              value={text}
              disabled={isSubmitting}
              onChange={(e) => {
                setText(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              className="w-full text-sm leading-relaxed bg-white border border-slate-300 rounded-xl p-3.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-normal placeholder:text-slate-400"
            />
          </div>

          {/* Optional Discussion Prompts */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Pertanyaan Pemantik Diskusi (Opsional, 1 pertanyaan per baris)
            </label>
            <textarea
              rows={3}
              placeholder="Kosongkan agar otomatis dibuat oleh AI Gemini 3.8 Flash, atau tulis pertanyaan sendiri (1 per baris)..."
              value={discussionPromptsText}
              disabled={isSubmitting}
              onChange={(e) => setDiscussionPromptsText(e.target.value)}
              className="w-full text-xs leading-relaxed bg-white border border-slate-300 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 placeholder:text-slate-400"
            />
          </div>

          {/* Options: Publish & AI Leveling */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            {/* Publish Toggle */}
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

            {/* AI Auto-generate Toggle */}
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
                    AI akan otomatis membuat Level 1 (Ringkas), Level 2 (Standar), Level 3 (Akademis), serta glosarium istilah ke database.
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

          {/* Error Message */}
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
                  <span>
                    {autoGenerateLevels
                      ? 'AI Sedang Menyesuaikan Teks & Menyimpan...'
                      : 'Menyimpan Materi...'}
                  </span>
                </>
              ) : (
                <>
                  <span>{isEditing ? 'Simpan Perubahan' : 'Simpan Materi'}</span>
                  <Send className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

