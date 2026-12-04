import React, { useState } from 'react';
import { X, BookOpen, Sparkles, FileText, Check, AlertCircle, ArrowRight } from 'lucide-react';
import { SUBJECTS, PRESETS } from '../data/presets';
import { countWords } from '../utils/textUtils';

export default function MaterialInputModal({
  isOpen,
  onClose,
  onSubmitMaterial,
  currentSubject,
  currentTitle,
  currentText,
}) {
  const [subject, setSubject] = useState(currentSubject || 'Biologi');
  const [title, setTitle] = useState(currentTitle || '');
  const [text, setText] = useState(currentText || '');
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [validationError, setValidationError] = useState('');

  if (!isOpen) return null;

  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setSubject(preset.subject);
    setTitle(preset.title);
    setText(preset.text);
    setValidationError('');
  };

  const MAX_CHAR_LIMIT = 15000;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) {
      setValidationError('Teks materi tidak boleh kosong.');
      return;
    }
    if (text.length > MAX_CHAR_LIMIT) {
      setValidationError(
        `Teks materi melebihi batas maksimal 15.000 karakter (${text.length.toLocaleString('id-ID')} karakter). Harap persingkat materi.`
      );
      return;
    }
    setValidationError('');
    onSubmitMaterial({
      subject,
      title: title.trim() || `Materi ${subject}`,
      text: text.trim(),
    });
    onClose();
  };

  const wordCount = countWords(text);
  const charCount = text.length;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-slate-200/80 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-600 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-slate-800">
                Input Materi Pelajaran
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500">
                Masukkan teks materi atau pilih preset contoh di bawah
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1">
          {/* Preset Buttons */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Contoh Materi Cepat (Preset)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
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
                    <p className="text-slate-600 line-clamp-1 font-medium">
                      {preset.title.split(':')[1]?.trim() || preset.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject & Title */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Mata Pelajaran
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Judul Materi Pelajaran
              </label>
              <input
                type="text"
                placeholder="Contoh: Sintesis Protein Seluler"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Material Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Isi Teks Materi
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
              placeholder="Tempel atau ketik teks materi pelajaran di sini..."
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (validationError) setValidationError('');
              }}
              className="w-full text-sm leading-relaxed bg-white border border-slate-300 rounded-xl p-3.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-normal placeholder:text-slate-400"
            />
          </div>

          {validationError && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200 transition-all cursor-pointer"
            >
              <span>Terapkan ke Pembaca</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

