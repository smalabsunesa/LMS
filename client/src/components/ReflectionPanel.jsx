import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  Send,
  AlertCircle,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { getSavedStudentProfile, saveStudentProfile } from './DiscussionPanel';

const SCORE_OPTIONS = [
  { score: 1, emoji: '😕', label: 'Masih Bingung' },
  { score: 2, emoji: '🤔', label: 'Perlu Diulang' },
  { score: 3, emoji: '🙂', label: 'Cukup Paham' },
  { score: 4, emoji: '😊', label: 'Paham Baik' },
  { score: 5, emoji: '🤩', label: 'Sangat Paham' },
];

const LEVEL_LABELS = [
  { id: 'level_1', label: 'Level 1 (Ringkas)' },
  { id: 'level_2', label: 'Level 2 (Standar)' },
  { id: 'level_3', label: 'Level 3 (Akademis)' },
  { id: 'asli', label: 'Teks Asli' },
];

export default function ReflectionPanel({
  materialId,
  currentLevel = 'level_1',
  userRole = 'siswa',
  onSubmitted,
}) {
  const [studentProfile, setStudentProfile] = useState(getSavedStudentProfile);
  const [score, setScore] = useState(4);
  const [usedLevel, setUsedLevel] = useState(currentLevel);
  const [learnedSummary, setLearnedSummary] = useState('');
  const [confusionNote, setConfusionNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedData, setSubmittedData] = useState(null);

  // Sync active level suggestion & check local completion state per material
  useEffect(() => {
    setUsedLevel(currentLevel || 'level_1');
  }, [currentLevel]);

  useEffect(() => {
    setErrorMsg('');
    try {
      const saved = localStorage.getItem(`bukateks_reflected_${materialId}`);
      setSubmittedData(saved ? JSON.parse(saved) : null);
    } catch {
      setSubmittedData(null);
    }
  }, [materialId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const nameToUse =
      studentProfile.name.trim() || (userRole !== 'siswa' ? 'Simulasi Siswa' : '');

    if (!nameToUse) {
      setErrorMsg('Silakan isi Nama Siswa terlebih dahulu.');
      return;
    }
    if (!learnedSummary.trim()) {
      setErrorMsg('Tuliskan minimal satu kalimat intisari yang kamu pahami hari ini.');
      return;
    }

    if (userRole === 'siswa') {
      saveStudentProfile(studentProfile);
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/materials/${materialId}/reflections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student_name: nameToUse,
          student_class: studentProfile.studentClass.trim(),
          used_level: usedLevel,
          understanding_score: score,
          learned_summary: learnedSummary.trim(),
          confusion_note: confusionNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menyimpan refleksi.');
      }

      setSubmittedData(data.data);
      try {
        localStorage.setItem(`bukateks_reflected_${materialId}`, JSON.stringify(data.data));
      } catch {}

      setLearnedSummary('');
      setConfusionNote('');
      if (onSubmitted) {
        onSubmitted(data.data);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengirim refleksi belajar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mt-8 pt-8 border-t border-slate-200 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
          <ClipboardCheck className="w-4 h-4" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
              Tahap 3 • Penutup
            </span>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              Refleksi Pembelajaran
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Tutup sesi belajarmu dengan mencatat pemahaman dan hal yang masih ingin ditanyakan.
          </p>
        </div>
      </div>

      {submittedData ? (
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <h4 className="text-sm sm:text-base font-bold text-emerald-950">
                  Sesi Belajar Selesai & Refleksi Tersimpan!
                </h4>
                <p className="text-xs text-emerald-800">
                  Terima kasih, <strong>{submittedData.student_name}</strong>. Refleksimu telah dikirim ke Guru Mata Pelajaran.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubmittedData(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-emerald-800 bg-white/80 hover:bg-white border border-emerald-200 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Isi Ulang</span>
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-white/80 border border-emerald-100 text-xs text-slate-700 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-slate-500">Pemahaman:</span>
              <span className="font-bold text-emerald-700">
                {SCORE_OPTIONS.find((s) => s.score === Number(submittedData.understanding_score))?.emoji}{' '}
                {submittedData.understanding_score}/5
              </span>
              <span className="text-slate-300">•</span>
              <span className="font-semibold text-slate-500">Level Pilihan:</span>
              <span className="font-bold text-indigo-700">
                {LEVEL_LABELS.find((l) => l.id === submittedData.used_level)?.label ||
                  submittedData.used_level}
              </span>
            </div>
            <p>
              <strong className="text-slate-600">Intisari:</strong> {submittedData.learned_summary}
            </p>
            {submittedData.confusion_note && (
              <p>
                <strong className="text-slate-600">Catatan Pertanyaan:</strong>{' '}
                {submittedData.confusion_note}
              </p>
            )}
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 rounded-2xl bg-emerald-50/40 border border-emerald-200/80 space-y-4"
        >
          {/* Name & Class */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Nama Lengkap Siswa *
              </label>
              <input
                type="text"
                placeholder="Contoh: Siti Rahmawati"
                value={studentProfile.name}
                onChange={(e) =>
                  setStudentProfile((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Kelas (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: XI Merdeka 1"
                value={studentProfile.studentClass}
                onChange={(e) =>
                  setStudentProfile((prev) => ({ ...prev, studentClass: e.target.value }))
                }
                className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Understanding Score 1-5 */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              1. Seberapa paham kamu terhadap materi ini?
            </label>
            <div className="grid grid-cols-5 gap-2">
              {SCORE_OPTIONS.map((opt) => {
                const selected = score === opt.score;
                return (
                  <button
                    key={opt.score}
                    type="button"
                    onClick={() => setScore(opt.score)}
                    className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                      selected
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs scale-[1.02]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="text-lg sm:text-xl leading-none mb-1">{opt.emoji}</div>
                    <div className="text-[10px] font-bold leading-tight">{opt.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Most helpful reading level */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              2. Level teks mana yang paling membantumu memahami materi?
            </label>
            <div className="flex flex-wrap gap-2">
              {LEVEL_LABELS.map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setUsedLevel(lvl.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    usedLevel === lvl.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Learned summary */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              3. Satu hal penting yang saya pahami hari ini *
            </label>
            <textarea
              rows={2}
              placeholder="Tuliskan intisari materi dengan bahasamu sendiri..."
              value={learnedSummary}
              onChange={(e) => setLearnedSummary(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Optional confusion note */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              4. Bagian yang masih membingungkan / ingin ditanyakan (Opsional)
            </label>
            <input
              type="text"
              placeholder="Contoh: Saya masih bingung membedakan fungsi mRNA dan tRNA..."
              value={confusionNote}
              onChange={(e) => setConfusionNote(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {errorMsg && (
            <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? 'Menyimpan...' : 'Kirim Refleksi & Selesaikan Materi'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

