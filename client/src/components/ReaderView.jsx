import React, { useState, useEffect } from 'react';
import {
  Clock,
  FileText,
  Copy,
  Check,
  Volume2,
  Pause,
  Square,
  Edit3,
  BookOpen,
  MessageSquare,
  ClipboardCheck,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { countWords, estimateReadingTime, getSubjectColor, cleanMarkdown } from '../utils/textUtils';
import GlossarySection from './GlossarySection';
import DiscussionPanel from './DiscussionPanel';
import ReflectionPanel from './ReflectionPanel';
import { LEVEL_OPTIONS } from './LevelToolbar';

export default function ReaderView({
  material,
  currentLevel,
  displayText,
  glossary = [],
  onOpenEditModal,
  onBackToDashboard,
  userRole = 'siswa',
  currentTeacher = null,
  isLeveled,
}) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [fontSize, setFontSize] = useState('base'); // 'sm' (text-base), 'base' (text-lg), 'lg' (text-xl)
  const [activeStage, setActiveStage] = useState('read'); // 'read' | 'discuss' | 'reflect'

  const subjectStyle = getSubjectColor(material.subject);
  const activeLevelConfig =
    LEVEL_OPTIONS.find((opt) => opt.id === currentLevel) || LEVEL_OPTIONS[0];

  // Dynamic statistics based on the currently displayed text
  const currentWordCount = countWords(displayText);
  const currentReadingTime = estimateReadingTime(currentWordCount);

  // Reset stage to 'read' when opening a different material
  useEffect(() => {
    setActiveStage('read');
  }, [material.id, material.title]);

  // Switch learning stage cleanly
  const handleStageChange = (nextStage) => {
    if (nextStage !== 'read' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
    setActiveStage(nextStage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Stop audio automatically whenever user switches level tab or applies new material
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  }, [currentLevel, material.text, material.subject, material.title]);

  // Cleanup speech synthesis on component unmount
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Copy clean text to clipboard
  const handleCopyText = () => {
    if (!displayText) return;
    const cleanText = cleanMarkdown(displayText);
    navigator.clipboard.writeText(cleanText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Text-to-Speech: Play or Resume
  const handlePlayOrResumeSpeak = () => {
    if (!('speechSynthesis' in window)) {
      alert('Fitur Text-to-Speech tidak didukung pada peramban ini.');
      return;
    }

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsSpeaking(true);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = cleanMarkdown(displayText);
    if (!cleanText.trim()) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'id-ID';
    utterance.rate = 0.95;

    // Prioritize Indonesian voice
    const voices = window.speechSynthesis.getVoices();
    const idVoice = voices.find(
      (v) => v.lang.startsWith('id') || v.lang.toLowerCase().includes('indonesian')
    );
    if (idVoice) utterance.voice = idVoice;

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
    setIsPaused(false);
  };

  // Text-to-Speech: Pause
  const handlePauseSpeak = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  // Text-to-Speech: Stop
  const handleStopSpeak = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  // Font size mapping: A- (text-base), A (text-lg), A+ (text-xl)
  const fontSizeClasses = {
    sm: 'text-base',
    base: 'text-lg',
    lg: 'text-xl',
  };

  // Render paragraphs and bullets cleanly with proportional inheritance
  const renderFormattedText = (raw) => {
    if (!raw) return null;

    // Split text by lines
    const lines = raw.split(/\r?\n/);
    const elements = [];
    let currentBulletList = [];

    const flushBulletList = () => {
      if (currentBulletList.length > 0) {
        elements.push(
          <ul key={`ul-${elements.length}`} className="my-4 space-y-2.5">
            {currentBulletList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 text-slate-800 leading-[1.8]">
                <span className="w-2 h-2 rounded-full bg-indigo-500 mt-2.5 shrink-0"></span>
                <span className="flex-1">{item}</span>
              </li>
            ))}
          </ul>
        );
        currentBulletList = [];
      }
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Check if bullet point
      const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
      // Check if numbered list
      const numMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);

      if (bulletMatch) {
        currentBulletList.push(bulletMatch[1]);
      } else if (numMatch) {
        flushBulletList();
        elements.push(
          <div key={`num-${index}`} className="flex items-start gap-3 my-2 text-slate-800 leading-[1.8]">
            <span className="font-semibold text-indigo-600 shrink-0">
              {numMatch[1]}.
            </span>
            <span className="flex-1">{numMatch[2]}</span>
          </div>
        );
      } else if (trimmed.length === 0) {
        flushBulletList();
      } else {
        flushBulletList();
        elements.push(
          <p key={`p-${index}`} className="mb-4 text-slate-800 leading-[1.8] last:mb-0">
            {trimmed}
          </p>
        );
      }
    });

    flushBulletList();
    return elements;
  };

  return (
    <article className="bg-white border border-slate-200/90 rounded-3xl shadow-sm overflow-hidden">
      {/* Article Header */}
      <div className="p-6 sm:p-8 border-b border-slate-100 bg-gradient-to-b from-slate-50/50 to-white">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          {/* Back button & Subject Badge & Level Badge */}
          <div className="flex items-center gap-2 flex-wrap">
            {onBackToDashboard && (
              <button
                onClick={onBackToDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer mr-1"
                title="Kembali ke Dashboard Katalog Materi"
              >
                <span>← Kembali</span>
              </button>
            )}

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${subjectStyle.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${subjectStyle.indicator}`}></span>
              {material.subject}
            </span>

            {material.grade_level && (
              <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full border border-slate-200">
                {material.grade_level}
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${activeLevelConfig.badgeColor}`}
            >
              {activeLevelConfig.label}
            </span>
          </div>

          {/* Edit Material Button (for teachers and admins) */}
          {(userRole === 'guru' || userRole === 'admin') && onOpenEditModal && (
            <button
              onClick={onOpenEditModal}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-indigo-600 bg-white border border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/50 transition-all cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{userRole === 'admin' ? 'Edit Materi' : 'Edit Materi Guru'}</span>
            </button>
          )}
        </div>

        {/* Title */}
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight leading-snug mb-4">
          {material.title}
        </h1>

        {/* Learning Stage Tabs (Tahap 1: Baca | Tahap 2: Diskusi | Tahap 3: Refleksi) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-3 no-scrollbar">
          <button
            type="button"
            onClick={() => handleStageChange('read')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
              activeStage === 'read'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>1. Baca Materi</span>
          </button>

          <button
            type="button"
            onClick={() => handleStageChange('discuss')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
              activeStage === 'discuss'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>2. Ruang Diskusi</span>
          </button>

          <button
            type="button"
            onClick={() => handleStageChange('reflect')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
              activeStage === 'reflect'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>3. Refleksi Penutup</span>
          </button>
        </div>

        {/* Dynamic Statistics & Reader Tools Bar (shown on 'read' stage) */}
        {activeStage === 'read' && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200/60 text-xs text-slate-600">
          {/* Dynamic Stats */}
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-1.5" title="Jumlah kata terhitung untuk tingkat ini">
              <FileText className="w-4 h-4 text-slate-400" />
              <span className="font-semibold text-slate-800">{currentWordCount}</span>
              <span className="text-slate-500">Kata</span>
            </div>

            <div className="flex items-center gap-1.5" title="Estimasi waktu baca (standar 180 kata/menit)">
              <Clock className="w-4 h-4 text-slate-400" />
              <span className="font-semibold text-slate-800">{currentReadingTime}</span>
              <span className="text-slate-500">Waktu Baca</span>
            </div>
          </div>

          {/* Reader Accessibility Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Font size toggle: A- (text-base), A (text-lg), A+ (text-xl) */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-400 px-1.5 hidden sm:inline">Ukuran:</span>
              <button
                onClick={() => setFontSize('sm')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  fontSize === 'sm'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
                title="Ukuran teks kecil (text-base)"
              >
                A-
              </button>
              <button
                onClick={() => setFontSize('base')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  fontSize === 'base'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
                title="Ukuran teks normal (text-lg)"
              >
                A
              </button>
              <button
                onClick={() => setFontSize('lg')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  fontSize === 'lg'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                }`}
                title="Ukuran teks besar (text-xl)"
              >
                A+
              </button>
            </div>

            {/* Audio Text-to-Speech Controls */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 gap-1">
              {/* Play / Resume */}
              <button
                onClick={handlePlayOrResumeSpeak}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  isSpeaking && !isPaused
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white'
                }`}
                title="Dengarkan pembacaan teks materi"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>🔊 Dengarkan</span>
              </button>

              {/* Pause */}
              <button
                onClick={handlePauseSpeak}
                disabled={!isSpeaking}
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  isPaused
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed'
                }`}
                title={isPaused ? 'Sedang dijeda' : 'Jeda pembacaan audio'}
              >
                <Pause className="w-3.5 h-3.5" />
                <span>⏸️ Jeda</span>
              </button>

              {/* Stop */}
              <button
                onClick={handleStopSpeak}
                disabled={!isSpeaking && !isPaused}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer text-slate-700 hover:text-rose-600 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
                title="Hentikan pembacaan audio"
              >
                <Square className="w-3.5 h-3.5" />
                <span>⏹️ Hentikan</span>
              </button>
            </div>

            {/* Copy button with "✓ Tersalin" status */}
            <button
              onClick={handleCopyText}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer border ${
                copied
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold shadow-xs'
                  : 'bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 border-slate-200 shadow-xs'
              }`}
              title="Salin teks bersih dari level yang sedang aktif"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>✓ Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Salin Teks</span>
                </>
              )}
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Main Content Body (Tabbed by Learning Stage) */}
      <div className="p-6 sm:p-10">
        {activeStage === 'read' && (
          <div
            className={`max-w-[68ch] mx-auto text-slate-800 leading-[1.8] ${fontSizeClasses[fontSize]}`}
            style={{ maxWidth: '68ch', lineHeight: '1.8' }}
          >
            {renderFormattedText(displayText)}

            {/* Glossary Section */}
            <GlossarySection glossary={glossary} subject={material.subject} />

            {/* Next Stage CTA */}
            {material.id && (
              <div className="mt-10 pt-6 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs text-slate-500">
                  Selesai membaca? Lanjutkan ke diskusi kelas untuk memperdalam pemahamanmu.
                </span>
                <button
                  type="button"
                  onClick={() => handleStageChange('discuss')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Lanjut ke Ruang Diskusi</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {activeStage === 'discuss' && material.id && (
          <div className="max-w-3xl mx-auto">
            <DiscussionPanel
              materialId={material.id}
              subject={material.subject}
              discussionPrompts={material.discussion_prompts || []}
              userRole={userRole}
              currentTeacher={currentTeacher}
            />

            <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => handleStageChange('read')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Bacaan</span>
              </button>

              <button
                type="button"
                onClick={() => handleStageChange('reflect')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-all cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Lanjut ke Refleksi Penutup</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeStage === 'reflect' && material.id && (
          <div className="max-w-3xl mx-auto">
            <ReflectionPanel
              materialId={material.id}
              currentLevel={currentLevel}
              userRole={userRole}
            />

            <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => handleStageChange('discuss')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Diskusi</span>
              </button>

              {onBackToDashboard && (
                <button
                  type="button"
                  onClick={onBackToDashboard}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  <span>Kembali ke Daftar Materi</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
