import React, { useState, useEffect } from 'react';
import {
  ClipboardList,
  CheckCircle2,
  AlertCircle,
  Send,
  Sparkles,
  Clock,
  Award,
  RotateCcw,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getSavedStudentProfile, saveStudentProfile } from './DiscussionPanel';

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'];

const LEVEL_NAMES = {
  level_1: 'Level 1 (Ringkas & Poin-poin)',
  level_2: 'Level 2 (Standar Terpandu)',
  level_3: 'Level 3 (Akademis SMA)',
};

export default function QuizRunner({
  materialId,
  subchapterId = null,
  subchapterTitle = '',
  quizType = 'pretest', // 'pretest' | 'posttest'
  questions = [],
  pretestScore = null,
  onCompleted,
  onApplyRecommendedLevel,
}) {
  const [studentProfile, setStudentProfile] = useState(getSavedStudentProfile);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);
  const [recommendedLevel, setRecommendedLevel] = useState(null);
  const [activePassageIdx, setActivePassageIdx] = useState(0);
  const [isMobilePassageOpen, setIsMobilePassageOpen] = useState(true);

  const isPre = quizType === 'pretest';
  const titleLabel = isPre ? 'Pre-Test (Pemetaan Awal)' : 'Post-Test (Evaluasi Pemahaman)';

  // Extract unique shared passages from questions
  const uniquePassages = [];
  const seenPassageIds = new Set();
  (questions || []).forEach((q) => {
    if (q.passage_text && !seenPassageIds.has(q.passage_id || q.passage_text)) {
      const key = q.passage_id || q.passage_text;
      seenPassageIds.add(key);
      uniquePassages.push({
        id: q.passage_id || key,
        title: q.passage_title || `Wacana ${uniquePassages.length + 1}`,
        text: q.passage_text,
      });
    }
  });
  const hasPassages = uniquePassages.length > 0;

  // Load any previously saved attempt for this student & subchapter
  useEffect(() => {
    setResult(null);
    setRecommendedLevel(null);
    setAnswers({});
    setErrorMsg('');

    const name = getSavedStudentProfile().name?.trim();
    if (!materialId || !name) return;

    const params = new URLSearchParams({
      quizType,
      studentName: name,
    });
    if (subchapterId) params.set('subchapterId', subchapterId);

    fetch(`/api/materials/${materialId}/quizzes?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data) && d.data.length > 0) {
          const latest = d.data[0];
          setResult(latest);
          if (isPre) {
            const pct = latest.total_score;
            setRecommendedLevel(pct < 60 ? 'level_1' : pct <= 80 ? 'level_2' : 'level_3');
          }
        }
      })
      .catch(() => {});
  }, [materialId, subchapterId, quizType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!studentProfile.name.trim()) {
      setErrorMsg('Silakan isi Nama Lengkap siswa terlebih dahulu.');
      return;
    }

    saveStudentProfile(studentProfile);

    const formattedAnswers = questions.map((q) => ({
      question_id: q.id,
      student_answer: answers[q.id] || '',
    }));

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/materials/${materialId}/quizzes/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subchapter_id: subchapterId,
          quiz_type: quizType,
          student_name: studentProfile.name.trim(),
          student_class: studentProfile.studentClass.trim(),
          answers: formattedAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal mengirim jawaban tes.');
      }

      setResult(data.data);
      if (data.recommended_level) {
        setRecommendedLevel(data.recommended_level);
      }
      if (onCompleted) {
        onCompleted(data.data, data.recommended_level);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!questions || questions.length === 0) {
    return (
      <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
        Belum ada soal {titleLabel} untuk bagian ini.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
              isPre
                ? 'bg-amber-50 text-amber-600 border-amber-200'
                : 'bg-emerald-50 text-emerald-600 border-emerald-200'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {titleLabel} {subchapterTitle ? `• ${subchapterTitle}` : ''}
            </h3>
            <p className="text-xs text-slate-500">
              {questions.length} Soal • Pilihan Ganda dinilai otomatis, Isian diperiksa oleh guru.
            </p>
          </div>
        </div>
      </div>

      {/* RESULT VIEW */}
      {result ? (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-slate-50 border border-indigo-200 space-y-3">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-xs">
                  {result.total_score}
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">
                    Skor {isPre ? 'Pre-Test' : 'Post-Test'}: {result.total_score} / 100
                  </h4>
                  <div className="flex items-center gap-2 flex-wrap text-xs mt-0.5">
                    {result.grading_status === 'needs_review' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-[11px]">
                        <Clock className="w-3 h-3" />
                        Soal Isian Menunggu Penilaian Guru
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                        <CheckCircle2 className="w-3 h-3" />
                        Sudah Dinilai ({result.graded_by || 'Sistem'})
                      </span>
                    )}

                    {!isPre && pretestScore !== null && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[11px]">
                        <Award className="w-3 h-3" />
                        Perbandingan: Pre-Test {pretestScore} → Post-Test {result.total_score} (
                        {result.total_score - pretestScore >= 0 ? '+' : ''}
                        {result.total_score - pretestScore})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setResult(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Kerjakan Ulang</span>
              </button>
            </div>

            {/* Reading Level Recommendation after Pre-Test */}
            {isPre && recommendedLevel && (
              <div className="p-3.5 rounded-xl bg-white border border-indigo-200 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Rekomendasi Level Bacaan untukmu:{' '}
                    <strong className="text-indigo-700">{LEVEL_NAMES[recommendedLevel]}</strong>
                  </span>
                </div>
                {onApplyRecommendedLevel && (
                  <button
                    type="button"
                    onClick={() => onApplyRecommendedLevel(recommendedLevel)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                  >
                    Gunakan Level Ini & Mulai Baca →
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Detailed Answer Review */}
          <div className="space-y-2.5">
            {(result.answers || []).map((ans, idx) => (
              <div
                key={ans.question_id || idx}
                className="p-4 rounded-2xl bg-white border border-slate-200 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">
                    Soal {idx + 1}: {ans.question_text}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-slate-700 shrink-0">
                    {ans.earned_points} / {ans.max_points} Poin
                  </span>
                </div>
                <p className="text-slate-600">
                  Jawaban kamu:{' '}
                  <strong className="text-slate-900">{ans.student_answer || '(Kosong)'}</strong>
                  {ans.question_type === 'multiple_choice' && (
                    <span
                      className={`ml-2 font-bold ${
                        ans.is_correct ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {ans.is_correct ? '✓ Benar' : `✗ Kunci: ${ans.correct_answer}`}
                    </span>
                  )}
                </p>
                {ans.teacher_feedback && (
                  <p className="p-2 rounded-lg bg-indigo-50 text-indigo-900">
                    <strong>Catatan Guru:</strong> {ans.teacher_feedback}
                  </p>
                )}
                {ans.explanation && (
                  <p className="text-[11px] text-slate-500 italic">
                    Pembahasan: {ans.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* QUIZ FORM */
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Student Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Nama Lengkap Siswa *
              </label>
              <input
                type="text"
                placeholder="Contoh: Andi Pratama"
                value={studentProfile.name}
                onChange={(e) =>
                  setStudentProfile((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Kelas (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: XI IPA 1"
                value={studentProfile.studentClass}
                onChange={(e) =>
                  setStudentProfile((prev) => ({ ...prev, studentClass: e.target.value }))
                }
                className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Questions List (Split-View if shared passages exist) */}
          <div className={hasPassages ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start' : 'space-y-4'}>
            {hasPassages && (
              <div className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl bg-sky-50/70 border border-sky-200 overflow-hidden">
                <div className="px-4 py-3 bg-sky-100/70 border-b border-sky-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-950">
                    <BookOpen className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>{uniquePassages[activePassageIdx]?.title || 'Teks Bacaan / Cerita'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobilePassageOpen((v) => !v)}
                    className="lg:hidden inline-flex items-center gap-1 text-[11px] font-bold text-sky-800 cursor-pointer"
                  >
                    <span>{isMobilePassageOpen ? 'Tutup' : 'Baca Cerita'}</span>
                    {isMobilePassageOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {uniquePassages.length > 1 && (
                  <div className="px-3 pt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {uniquePassages.map((p, pIdx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setActivePassageIdx(pIdx)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer ${
                          activePassageIdx === pIdx
                            ? 'bg-sky-700 text-white'
                            : 'bg-white text-sky-800 border border-sky-200'
                        }`}
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className={`${
                    isMobilePassageOpen ? 'block' : 'hidden lg:block'
                  } p-4 max-h-[60vh] overflow-y-auto text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line`}
                >
                  {uniquePassages[activePassageIdx]?.text}
                </div>
              </div>
            )}

            <div className={hasPassages ? 'lg:col-span-7 space-y-4' : 'space-y-4'}>
              {questions.map((q, idx) => {
                const isMC = q.type === 'multiple_choice';
                const linkedPassageIndex = q.passage_text
                  ? uniquePassages.findIndex(
                      (p) => p.id === (q.passage_id || q.passage_text)
                    )
                  : -1;

                return (
                  <div
                    key={q.id || idx}
                    onClick={() => {
                      if (linkedPassageIndex >= 0) setActivePassageIdx(linkedPassageIndex);
                    }}
                    className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3"
                  >
                    {q.passage_text && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                        <BookOpen className="w-3 h-3" />
                        Berdasarkan: {q.passage_title || 'Wacana Cerita'}
                      </span>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 leading-relaxed">
                        {idx + 1}. {q.question}
                      </p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                        {q.points || 20} Poin
                      </span>
                    </div>

                    {isMC ? (
                      <div className="space-y-2">
                        {(q.options || []).map((opt, optIdx) => {
                          const letter = OPTION_LABELS[optIdx];
                          const checked = answers[q.id] === letter;
                          return (
                            <label
                              key={letter}
                              className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs sm:text-sm cursor-pointer transition-all ${
                                checked
                                  ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-semibold'
                                  : 'bg-slate-50/50 border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`q-${q.id}`}
                                checked={checked}
                                onChange={() =>
                                  setAnswers((prev) => ({ ...prev, [q.id]: letter }))
                                }
                                className="text-indigo-600"
                              />
                              <span className="font-bold">{letter}.</span>
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        rows={3}
                        placeholder="Tulis jawaban isian/uraian singkatmu di sini..."
                        value={answers[q.id] || ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shadow-xs cursor-pointer disabled:opacity-50 ${
                isPre ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? 'Mengirim Jawaban...'
                  : `Kumpulkan ${isPre ? 'Pre-Test' : 'Post-Test'}`}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

