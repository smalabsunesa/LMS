import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Sparkles,
  Loader2,
  CheckCircle2,
  FileUp,
  Download,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import {
  downloadQuizWordTemplate,
  parseQuizWordFile,
} from '../utils/wordTemplateUtils';

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'];

export default function QuizBuilder({
  quizType = 'pretest', // 'pretest' | 'posttest'
  questions = [],
  onChange,
  sourceText = '',
  subject = 'Umum',
}) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [defaultOptionCount, setDefaultOptionCount] = useState(4);
  const [passages, setPassages] = useState([]);

  const label = quizType === 'pretest' ? 'Pre-Test' : 'Post-Test';

  // Sync unique passages from imported/existing questions
  useEffect(() => {
    const map = new Map();
    (questions || []).forEach((q) => {
      if (q.passage_id && q.passage_text && !map.has(q.passage_id)) {
        map.set(q.passage_id, {
          id: q.passage_id,
          title: q.passage_title || 'Wacana Cerita',
          text: q.passage_text,
        });
      }
    });
    if (map.size > 0) {
      setPassages((prev) => {
        const merged = new Map(prev.map((p) => [p.id, p]));
        map.forEach((v, k) => merged.set(k, v));
        return Array.from(merged.values());
      });
    }
  }, [questions]);

  const handleAddPassage = () => {
    const newP = {
      id: `pas-${Math.random().toString(36).slice(2, 8)}`,
      title: `Wacana / Cerita ${passages.length + 1}`,
      text: '',
    };
    setPassages((prev) => [...prev, newP]);
  };

  const handleUpdatePassage = (passageId, patch) => {
    let updatedPassage = null;
    setPassages((prev) =>
      prev.map((p) => {
        if (p.id === passageId) {
          updatedPassage = { ...p, ...patch };
          return updatedPassage;
        }
        return p;
      })
    );

    if (updatedPassage) {
      const nextQs = questions.map((q) =>
        q.passage_id === passageId
          ? {
              ...q,
              passage_title: updatedPassage.title,
              passage_text: updatedPassage.text,
            }
          : q
      );
      onChange(nextQs);
    }
  };

  const handleDeletePassage = (passageId) => {
    setPassages((prev) => prev.filter((p) => p.id !== passageId));
    const nextQs = questions.map((q) => {
      if (q.passage_id === passageId) {
        const { passage_id, passage_title, passage_text, ...rest } = q;
        return rest;
      }
      return q;
    });
    onChange(nextQs);
  };

  const handleAddQuestion = (type = 'multiple_choice') => {
    const emptyOpts =
      type === 'multiple_choice'
        ? Array.from({ length: defaultOptionCount }, (_, i) => `Pilihan ${OPTION_LABELS[i]}`)
        : [];
    const newQ = {
      id: `q-${Math.random().toString(36).slice(2, 10)}`,
      type,
      question: '',
      options: emptyOpts,
      correct_answer: type === 'multiple_choice' ? 'A' : '',
      explanation: '',
      points: type === 'essay' ? 30 : 20,
    };
    onChange([...questions, newQ]);
  };

  const handleUpdateQuestion = (idx, patch) => {
    const next = questions.map((q, i) => (i === idx ? { ...q, ...patch } : q));
    onChange(next);
  };

  const handleChangeOptionCount = (idx, nextCount) => {
    const q = questions[idx];
    const currentOpts = Array.isArray(q.options) ? [...q.options] : [];
    const resized = Array.from({ length: nextCount }, (_, i) => currentOpts[i] || '');
    const validLabels = OPTION_LABELS.slice(0, nextCount);
    const nextCorrect = validLabels.includes(q.correct_answer) ? q.correct_answer : 'A';
    handleUpdateQuestion(idx, { options: resized, correct_answer: nextCorrect });
  };

  const handleRemoveQuestion = (idx) => {
    onChange(questions.filter((_, i) => i !== idx));
  };

  const handleGenerateWithAI = async () => {
    if (!sourceText.trim()) {
      setGenError('Isi teks materi sub-bab terlebih dahulu agar AI bisa membuat soal.');
      return;
    }
    setGenError('');
    setIsGenerating(true);
    try {
      const res = await fetch('/api/materials/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceText,
          subject,
          quizType,
          mcCount: 3,
          essayCount: 1,
          optionCount: defaultOptionCount,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Gagal generate soal.');
      onChange([...questions, ...(data.data || [])]);
    } catch (err) {
      setGenError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportQuizWord = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGenError('');
    try {
      const parsed = await parseQuizWordFile(file);
      if (!parsed.questions.length) {
        setGenError('Tidak ditemukan soal berformat [PG] atau [ISIAN] pada file Word.');
        return;
      }
      onChange([...questions, ...parsed.questions]);
    } catch (err) {
      setGenError('Gagal membaca file Word: ' + err.message);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
      {/* Header & Controls */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-indigo-600" />
          <span className="text-xs font-bold text-slate-800">
            Daftar Soal {label} ({questions.length} Soal)
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={defaultOptionCount}
            onChange={(e) => setDefaultOptionCount(Number(e.target.value))}
            className="px-2 py-1 text-[11px] font-semibold rounded-lg border border-slate-200 bg-white text-slate-700"
            title="Jumlah opsi jawaban default untuk Pilihan Ganda baru"
          >
            <option value={3}>3 Opsi (A-C)</option>
            <option value={4}>4 Opsi (A-D)</option>
            <option value={5}>5 Opsi (A-E)</option>
          </select>

          <button
            type="button"
            onClick={handleAddPassage}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-50 border border-sky-200 text-sky-800 hover:bg-sky-100 cursor-pointer"
            title="Tambah teks cerita / wacana yang dipakai untuk beberapa soal sekaligus"
          >
            <BookOpen className="w-3 h-3" />
            <span>+ Wacana Cerita</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddQuestion('multiple_choice')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-600 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Pilihan Ganda</span>
          </button>

          <button
            type="button"
            onClick={() => handleAddQuestion('essay')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:border-emerald-300 hover:text-emerald-700 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Isian / Esai</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateWithAI}
            disabled={isGenerating}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
          >
            {isGenerating ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            <span>AI Soal</span>
          </button>

          <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 cursor-pointer">
            <FileUp className="w-3 h-3" />
            <span>Impor Word</span>
            <input
              type="file"
              accept=".docx"
              onChange={handleImportQuizWord}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => downloadQuizWordTemplate(quizType)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
            title={`Unduh Template Word ${label}`}
          >
            <Download className="w-3 h-3" />
            <span>Template</span>
          </button>
        </div>
      </div>

      {genError && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
          {genError}
        </div>
      )}

      {/* Shared Passages / Wacana Editor */}
      {passages.length > 0 && (
        <div className="space-y-2">
          {passages.map((p) => (
            <div
              key={p.id}
              className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-1">
                  <BookOpen className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                  <input
                    type="text"
                    value={p.title}
                    onChange={(e) => handleUpdatePassage(p.id, { title: e.target.value })}
                    placeholder="Judul Wacana / Cerita..."
                    className="flex-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-white font-bold text-sky-950 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePassage(p.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                  title="Hapus wacana ini"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={3}
                value={p.text}
                onChange={(e) => handleUpdatePassage(p.id, { text: e.target.value })}
                placeholder="Tempelkan teks cerita / wacana bersama di sini..."
                className="w-full px-3 py-2 rounded-lg border border-sky-200 bg-white text-xs leading-relaxed"
              />
            </div>
          ))}
        </div>
      )}

      {questions.length === 0 ? (
        <p className="text-[11px] text-slate-400 italic text-center py-3">
          Belum ada soal {label}. Tambahkan Pilihan Ganda / Isian, generate dengan AI, atau impor dari file Word (.docx).
        </p>
      ) : (
        <div className="space-y-2.5">
          {questions.map((q, idx) => {
            const isMC = q.type === 'multiple_choice';
            const optCount = q.options?.length || 4;

            return (
              <div
                key={q.id || idx}
                className="p-3 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">Soal #{idx + 1}</span>
                    <select
                      value={q.type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        handleUpdateQuestion(idx, {
                          type: nextType,
                          options:
                            nextType === 'multiple_choice'
                              ? Array.from({ length: defaultOptionCount }, (_, i) => q.options?.[i] || '')
                              : [],
                          correct_answer: nextType === 'multiple_choice' ? 'A' : '',
                        });
                      }}
                      className="px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700"
                    >
                      <option value="multiple_choice">Pilihan Ganda</option>
                      <option value="essay">Isian / Uraian (Dinilai Guru)</option>
                    </select>

                    {isMC && (
                      <select
                        value={optCount}
                        onChange={(e) => handleChangeOptionCount(idx, Number(e.target.value))}
                        className="px-2 py-0.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600"
                      >
                        <option value={3}>3 Opsi</option>
                        <option value={4}>4 Opsi</option>
                        <option value={5}>5 Opsi</option>
                      </select>
                    )}

                    {passages.length > 0 && (
                      <select
                        value={q.passage_id || ''}
                        onChange={(e) => {
                          const pid = e.target.value;
                          if (!pid) {
                            handleUpdateQuestion(idx, {
                              passage_id: null,
                              passage_title: null,
                              passage_text: null,
                            });
                          } else {
                            const found = passages.find((p) => p.id === pid);
                            if (found) {
                              handleUpdateQuestion(idx, {
                                passage_id: found.id,
                                passage_title: found.title,
                                passage_text: found.text,
                              });
                            }
                          }
                        }}
                        className="px-2 py-0.5 rounded-lg border border-sky-200 bg-sky-50 text-[11px] font-semibold text-sky-800 max-w-[160px]"
                        title="Hubungkan soal ini ke teks wacana/cerita"
                      >
                        <option value="">Tanpa Wacana</option>
                        {passages.map((p) => (
                          <option key={p.id} value={p.id}>
                            📖 {p.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[11px] text-slate-500 font-semibold">
                      Poin:
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={q.points || 20}
                        onChange={(e) =>
                          handleUpdateQuestion(idx, { points: Number(e.target.value) || 10 })
                        }
                        className="w-14 px-2 py-0.5 rounded-lg border border-slate-200 text-center font-bold text-slate-800"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      title="Hapus soal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder="Tulis pertanyaan..."
                  value={q.question}
                  onChange={(e) => handleUpdateQuestion(idx, { question: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />

                {isMC ? (
                  <div className="space-y-1.5">
                    {(q.options || []).map((opt, optIdx) => {
                      const letter = OPTION_LABELS[optIdx];
                      const isCorrect = q.correct_answer === letter;
                      return (
                        <div key={letter} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleUpdateQuestion(idx, { correct_answer: letter })}
                            className={`w-6 h-6 rounded-full text-[11px] font-bold shrink-0 cursor-pointer border ${
                              isCorrect
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:border-emerald-400'
                            }`}
                            title={`Jadikan ${letter} kunci jawaban`}
                          >
                            {letter}
                          </button>
                          <input
                            type="text"
                            placeholder={`Teks opsi ${letter}...`}
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...(q.options || [])];
                              nextOpts[optIdx] = e.target.value;
                              handleUpdateQuestion(idx, { options: nextOpts });
                            }}
                            className="flex-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                      );
                    })}
                    <p className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Klik huruf di kiri untuk memilih kunci jawaban (saat ini: {q.correct_answer || 'A'}).
                    </p>
                  </div>
                ) : (
                  <div>
                    <input
                      type="text"
                      placeholder="Kunci / Rubrik penilaian guru (opsional)..."
                      value={q.correct_answer || ''}
                      onChange={(e) =>
                        handleUpdateQuestion(idx, { correct_answer: e.target.value })
                      }
                      className="w-full px-2.5 py-1 rounded-lg border border-slate-200 text-xs bg-emerald-50/40"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

