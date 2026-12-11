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
  ClipboardList,
  ArrowRight,
  ArrowLeft,
  Layers,
  CheckCircle2,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { countWords, estimateReadingTime, getSubjectColor, cleanMarkdown } from '../utils/textUtils';
import { parseEbookEmbedUrl } from '../utils/pdfUtils';
import GlossarySection from './GlossarySection';
import DiscussionPanel, { getSavedStudentProfile } from './DiscussionPanel';
import ReflectionPanel from './ReflectionPanel';
import QuizRunner from './QuizRunner';
import { LEVEL_OPTIONS } from './LevelToolbar';

function loadLocalProgress(materialId) {
  if (!materialId) return { subchapters: {}, discussion_done: false, reflection_done: false };
  try {
    const raw = localStorage.getItem(`bukateks_progress_${materialId}`);
    return raw ? JSON.parse(raw) : { subchapters: {}, discussion_done: false, reflection_done: false };
  } catch {
    return { subchapters: {}, discussion_done: false, reflection_done: false };
  }
}

function saveLocalProgress(materialId, progressObj) {
  if (!materialId) return;
  try {
    localStorage.setItem(`bukateks_progress_${materialId}`, JSON.stringify(progressObj));
  } catch {}
}

export default function ReaderView({
  material,
  currentLevel,
  onSelectLevel,
  displayText,
  glossary = [],
  onOpenEditModal,
  onBackToDashboard,
  userRole = 'siswa',
  currentTeacher = null,
}) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [fontSize, setFontSize] = useState('base');

  const subchapters = Array.isArray(material.subchapters) ? material.subchapters : [];
  const hasSubchapters = subchapters.length > 0;
  const babConfig = material.activity_config || { has_discussion: true, has_reflection: true };

  const [activeSubIdx, setActiveSubIdx] = useState(0);
  const [activeStage, setActiveStage] = useState('read'); // 'pretest' | 'read' | 'posttest' | 'discuss' | 'reflect'
  const [progress, setProgress] = useState(() => loadLocalProgress(material.id));

  const subjectStyle = getSubjectColor(material.subject);
  const activeLevelConfig =
    LEVEL_OPTIONS.find((opt) => opt.id === currentLevel) || LEVEL_OPTIONS[0];

  const activeSub = hasSubchapters ? subchapters[activeSubIdx] || subchapters[0] : null;
  const subCfg = activeSub?.activity_config || {
    has_pretest: false,
    has_reading: true,
    has_posttest: false,
    lock_reading_until_pretest: false,
    lock_posttest_until_reading: false,
  };

  // Determine effective text and glossary for current view (Sub-bab or single Bab)
  let effectiveText = displayText;
  let effectiveGlossary = glossary;
  if (hasSubchapters && activeSub) {
    const subOrig = activeSub.original_text || '';
    if (currentLevel === 'level_1') effectiveText = activeSub.level_1 || subOrig;
    else if (currentLevel === 'level_2') effectiveText = activeSub.level_2 || subOrig;
    else if (currentLevel === 'level_3') effectiveText = activeSub.level_3 || subOrig;
    else effectiveText = subOrig;
    effectiveGlossary =
      Array.isArray(activeSub.glossary) && activeSub.glossary.length > 0
        ? activeSub.glossary
        : glossary;
  }

  const currentWordCount = countWords(effectiveText);
  const currentReadingTime = estimateReadingTime(currentWordCount);

  // Reset when material changes
  useEffect(() => {
    setActiveSubIdx(0);
    setProgress(loadLocalProgress(material.id));
    if (hasSubchapters) {
      const firstSub = subchapters[0];
      const firstCfg = firstSub?.activity_config || {};
      if (firstCfg.has_pretest && firstSub.pretest_questions?.length) {
        setActiveStage('pretest');
      } else {
        setActiveStage('read');
      }
    } else {
      setActiveStage('read');
    }
  }, [material.id, material.title]);

  // Persist progress locally and sync to Supabase if student name is set
  const updateProgress = (updater) => {
    setProgress((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveLocalProgress(material.id, next);

      // Compute percent_complete
      let totalSteps = 0;
      let doneSteps = 0;
      if (hasSubchapters) {
        subchapters.forEach((sc) => {
          const sp = next.subchapters?.[sc.id] || {};
          const cfg = sc.activity_config || {};
          if (cfg.has_pretest && sc.pretest_questions?.length) {
            totalSteps++;
            if (sp.pretest_done) doneSteps++;
          }
          if (cfg.has_reading !== false) {
            totalSteps++;
            if (sp.reading_done) doneSteps++;
          }
          if (cfg.has_posttest && sc.posttest_questions?.length) {
            totalSteps++;
            if (sp.posttest_done) doneSteps++;
          }
        });
      } else {
        totalSteps++;
        if (next.reading_done) doneSteps++;
      }
      if (babConfig.has_discussion !== false) {
        totalSteps++;
        if (next.discussion_done) doneSteps++;
      }
      if (babConfig.has_reflection !== false) {
        totalSteps++;
        if (next.reflection_done) doneSteps++;
      }
      const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

      const profile = getSavedStudentProfile();
      if (material.id && profile.name?.trim()) {
        const completedArr = Object.entries(next.subchapters || {}).map(([subId, val]) => ({
          subchapter_id: subId,
          ...val,
        }));
        fetch(`/api/materials/${material.id}/progress`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            student_name: profile.name.trim(),
            student_class: profile.studentClass?.trim() || '',
            completed_subchapters: completedArr,
            discussion_done: Boolean(next.discussion_done),
            reflection_done: Boolean(next.reflection_done),
            percent_complete: pct,
          }),
        }).catch(() => {});
      }

      return next;
    });
  };

  // Mark reading as done when viewing 'read' stage
  const markCurrentReadingDone = () => {
    if (hasSubchapters && activeSub) {
      updateProgress((prev) => ({
        ...prev,
        subchapters: {
          ...(prev.subchapters || {}),
          [activeSub.id]: {
            ...(prev.subchapters?.[activeSub.id] || {}),
            reading_done: true,
          },
        },
      }));
    } else {
      updateProgress((prev) => ({ ...prev, reading_done: true }));
    }
  };

  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  }, [currentLevel, activeSubIdx, material.id]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleStageChange = (nextStage) => {
    if (nextStage !== 'read' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
    if (activeStage === 'read' && nextStage !== 'read') {
      markCurrentReadingDone();
    }
    if (nextStage === 'discuss') {
      updateProgress((prev) => ({ ...prev, discussion_done: true }));
    }
    setActiveStage(nextStage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubchapter = (idx) => {
    if (activeStage === 'read') markCurrentReadingDone();
    setActiveSubIdx(idx);
    const targetSub = subchapters[idx];
    const targetCfg = targetSub?.activity_config || {};
    const targetProg = progress.subchapters?.[targetSub?.id] || {};
    if (targetCfg.has_pretest && targetSub.pretest_questions?.length && !targetProg.pretest_done) {
      setActiveStage('pretest');
    } else {
      setActiveStage('read');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyText = () => {
    if (!effectiveText) return;
    navigator.clipboard.writeText(cleanMarkdown(effectiveText));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
    const cleanText = cleanMarkdown(effectiveText);
    if (!cleanText.trim()) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'id-ID';
    utterance.rate = 0.96;
    const voices = window.speechSynthesis.getVoices();
    const idVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('id')) ||
      voices.find((v) => v.name.toLowerCase().includes('indonesia'));
    if (idVoice) utterance.voice = idVoice;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    window.speechSynthesis.speak(utterance);
  };

  const handlePauseSpeak = () => {
    if ('speechSynthesis' in window && isSpeaking && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const handleStopSpeak = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  };

  const fontSizeClasses = {
    sm: 'text-base',
    base: 'text-lg',
    lg: 'text-xl',
  };

  const renderFormattedText = (raw) => {
    if (!raw) return null;
    const blocks = raw.split(/\n\s*\n/);
    return blocks.map((block, bIdx) => {
      const trimmedBlock = block.trim();
      if (!trimmedBlock) return null;
      const lines = trimmedBlock.split('\n').map((l) => l.trim());
      const isListBlock = lines.every(
        (line) =>
          line.startsWith('- ') ||
          line.startsWith('* ') ||
          line.startsWith('• ') ||
          /^\d+[.)]\s/.test(line)
      );

      if (isListBlock) {
        return (
          <ul key={bIdx} className="my-5 space-y-2.5 pl-6 list-disc marker:text-indigo-500">
            {lines.map((line, lIdx) => (
              <li key={lIdx} className="pl-1">
                {renderInlineFormatting(line.replace(/^([-*•]|\d+[.)])\s+/, ''))}
              </li>
            ))}
          </ul>
        );
      }

      if (lines.length === 1 && lines[0].startsWith('#')) {
        const headingText = lines[0].replace(/^#{1,6}\s+/, '');
        return (
          <h3 key={bIdx} className="text-lg sm:text-xl font-bold text-slate-900 mt-7 mb-3">
            {headingText}
          </h3>
        );
      }

      return (
        <p key={bIdx} className="mb-5 last:mb-0">
          {lines.map((line, lIdx) => (
            <React.Fragment key={lIdx}>
              {renderInlineFormatting(line)}
              {lIdx < lines.length - 1 && <br />}
            </React.Fragment>
          ))}
        </p>
      );
    });
  };

  const renderInlineFormatting = (textStr) => {
    const parts = textStr.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\([^)]+\))/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={i} className="italic text-slate-700">
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith('(') && part.endsWith(')') && currentLevel === 'level_1') {
        return (
          <span
            key={i}
            className="text-indigo-700 bg-indigo-50/70 px-1.5 py-0.5 rounded-md font-medium mx-0.5"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const subProgressState = activeSub ? progress.subchapters?.[activeSub.id] || {} : {};
  const isReadingLocked =
    hasSubchapters &&
    subCfg.has_pretest &&
    activeSub?.pretest_questions?.length > 0 &&
    subCfg.lock_reading_until_pretest &&
    !subProgressState.pretest_done;
  const isPosttestLocked =
    hasSubchapters &&
    subCfg.has_posttest &&
    activeSub?.posttest_questions?.length > 0 &&
    subCfg.lock_posttest_until_reading &&
    !subProgressState.reading_done;

  return (
    <div className={hasSubchapters ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : ''}>
      {/* LEFT SIDEBAR: SUBCHAPTER LIST (when material has subchapters) */}
      {hasSubchapters && (
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-xs lg:sticky lg:top-20 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
              Daftar Sub-bab ({subchapters.length})
            </h3>
          </div>

          <div className="space-y-1.5">
            {subchapters.map((sc, idx) => {
              const isActive = idx === activeSubIdx && activeStage !== 'discuss' && activeStage !== 'reflect';
              const sp = progress.subchapters?.[sc.id] || {};
              const scDone =
                (!sc.activity_config?.has_pretest || sp.pretest_done) &&
                (sc.activity_config?.has_reading === false || sp.reading_done) &&
                (!sc.activity_config?.has_posttest || sp.posttest_done);

              return (
                <button
                  key={sc.id || idx}
                  type="button"
                  onClick={() => handleSelectSubchapter(idx)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-center justify-between gap-2 cursor-pointer border ${
                    isActive
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-bold'
                      : 'bg-white border-transparent hover:bg-slate-50 text-slate-700 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 ${
                        scDone
                          ? 'bg-emerald-500 text-white'
                          : isActive
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {scDone ? '✓' : idx + 1}
                    </span>
                    <span className="truncate">{sc.title}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Closing Bab Steps */}
          {(babConfig.has_discussion !== false || babConfig.has_reflection !== false) && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Penutup Bab
              </p>
              {babConfig.has_discussion !== false && (
                <button
                  type="button"
                  onClick={() => handleStageChange('discuss')}
                  className={`w-full text-left p-2.5 rounded-xl text-xs flex items-center justify-between cursor-pointer border ${
                    activeStage === 'discuss'
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-bold'
                      : 'hover:bg-slate-50 border-transparent text-slate-700 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-600" />
                    Ruang Diskusi
                  </span>
                  {progress.discussion_done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                </button>
              )}
              {babConfig.has_reflection !== false && (
                <button
                  type="button"
                  onClick={() => handleStageChange('reflect')}
                  className={`w-full text-left p-2.5 rounded-xl text-xs flex items-center justify-between cursor-pointer border ${
                    activeStage === 'reflect'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold'
                      : 'hover:bg-slate-50 border-transparent text-slate-700 font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Refleksi Penutup
                  </span>
                  {progress.reflection_done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                </button>
              )}
            </div>
          )}
        </aside>
      )}

      {/* MAIN CONTENT CARD */}
      <article
        className={`${
          hasSubchapters ? 'lg:col-span-9' : ''
        } bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden transition-all duration-300`}
      >
        {/* Material Header Banner */}
        <div className="px-6 sm:px-8 pt-6 pb-5 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
            <div className="flex items-center gap-2 flex-wrap">
              {onBackToDashboard && (
                <button
                  onClick={onBackToDashboard}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 mr-1 cursor-pointer transition-colors"
                >
                  ← Kembali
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

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug mb-1">
            {material.title}
          </h1>
          {hasSubchapters && activeSub && activeStage !== 'discuss' && activeStage !== 'reflect' && (
            <p className="text-xs sm:text-sm font-semibold text-indigo-700 mb-3">
              Sub-bab {activeSubIdx + 1}: {activeSub.title}
            </p>
          )}

          {/* Stage Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mt-3 mb-2 no-scrollbar">
            {hasSubchapters && subCfg.has_pretest && activeSub?.pretest_questions?.length > 0 && (
              <button
                type="button"
                onClick={() => handleStageChange('pretest')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  activeStage === 'pretest'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Pre-Test {subProgressState.pretest_done ? '✓' : ''}</span>
              </button>
            )}

            {(!hasSubchapters || subCfg.has_reading !== false) && (
              <button
                type="button"
                onClick={() => handleStageChange('read')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  activeStage === 'read'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Baca Materi</span>
              </button>
            )}

            {hasSubchapters && subCfg.has_posttest && activeSub?.posttest_questions?.length > 0 && (
              <button
                type="button"
                onClick={() => handleStageChange('posttest')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  activeStage === 'posttest'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Post-Test {subProgressState.posttest_done ? '✓' : ''}</span>
              </button>
            )}

            {(!hasSubchapters || babConfig.has_discussion !== false) && (
              <button
                type="button"
                onClick={() => handleStageChange('discuss')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  activeStage === 'discuss'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Ruang Diskusi</span>
              </button>
            )}

            {(!hasSubchapters || babConfig.has_reflection !== false) && (
              <button
                type="button"
                onClick={() => handleStageChange('reflect')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  activeStage === 'reflect'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Refleksi Penutup</span>
              </button>
            )}

            {material.ebook_url && (
              <button
                type="button"
                onClick={() => handleStageChange('ebook')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer border ${
                  activeStage === 'ebook'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-white text-sky-700 border-sky-200 hover:bg-sky-50'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>E-Book PDF</span>
              </button>
            )}
          </div>

          {/* Reading Utility Bar */}
          {activeStage === 'read' && !isReadingLocked && (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200/60 text-xs text-slate-600">
              <div className="flex items-center gap-4 sm:gap-6">
                <div className="flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-slate-400" />
                  <span className="font-semibold text-slate-800">{currentWordCount}</span>
                  <span className="text-slate-500">Kata</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span className="font-semibold text-slate-800">{currentReadingTime}</span>
                  <span className="text-slate-500">Waktu Baca</span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                  {['sm', 'base', 'lg'].map((sz, idx) => (
                    <button
                      key={sz}
                      onClick={() => setFontSize(sz)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                        fontSize === sz
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                      }`}
                    >
                      {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 gap-1">
                  <button
                    onClick={handlePlayOrResumeSpeak}
                    disabled={isSpeaking && !isPaused}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      isSpeaking && !isPaused
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-700 hover:text-indigo-600 hover:bg-white'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isPaused ? 'Lanjut' : 'Dengarkan'}</span>
                  </button>
                  <button
                    onClick={handlePauseSpeak}
                    disabled={!isSpeaking || isPaused}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg text-slate-700 hover:text-amber-600 hover:bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleStopSpeak}
                    disabled={!isSpeaking && !isPaused}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg text-slate-700 hover:text-rose-600 hover:bg-white disabled:opacity-40 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={handleCopyText}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                    copied
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? '✓ Tersalin' : 'Salin'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* MAIN STAGE BODY */}
        <div className="p-5 sm:p-7 lg:p-8">
          {/* STAGE: PRE-TEST */}
          {activeStage === 'pretest' && hasSubchapters && activeSub && (
            <QuizRunner
              materialId={material.id}
              subchapterId={activeSub.id}
              subchapterTitle={activeSub.title}
              quizType="pretest"
              questions={activeSub.pretest_questions || []}
              onCompleted={(attempt) => {
                updateProgress((prev) => ({
                  ...prev,
                  subchapters: {
                    ...(prev.subchapters || {}),
                    [activeSub.id]: {
                      ...(prev.subchapters?.[activeSub.id] || {}),
                      pretest_done: true,
                      pretest_score: attempt.total_score,
                    },
                  },
                }));
              }}
              onApplyRecommendedLevel={(recLvl) => {
                if (onSelectLevel) onSelectLevel(recLvl);
                handleStageChange('read');
              }}
            />
          )}

          {/* STAGE: READ */}
          {activeStage === 'read' && (
            isReadingLocked ? (
              <div className="p-8 text-center rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                <Lock className="w-10 h-10 text-amber-600 mx-auto" />
                <h3 className="text-base font-bold text-amber-950">
                  Kerjakan Pre-Test Terlebih Dahulu
                </h3>
                <p className="text-xs text-amber-800 max-w-md mx-auto">
                  Guru mengatur agar Pre-Test pada sub-bab ini diselesaikan sebelum membuka bacaan materi.
                </p>
                <button
                  type="button"
                  onClick={() => handleStageChange('pretest')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                >
                  Mulai Pre-Test Sekarang →
                </button>
              </div>
            ) : (
              <div
                className={`max-w-[68ch] mx-auto text-slate-800 leading-[1.8] ${fontSizeClasses[fontSize]}`}
                style={{ maxWidth: '68ch', lineHeight: '1.8' }}
              >
                {renderFormattedText(effectiveText)}

                <GlossarySection glossary={effectiveGlossary} subject={material.subject} />

                {/* Sub-bab / Next Stage Footer Navigation */}
                <div className="mt-10 pt-6 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                  {hasSubchapters && activeSubIdx > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleSelectSubchapter(activeSubIdx - 1)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200/70 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Sub-bab Sebelumnya</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">Selesai membaca bagian ini?</span>
                  )}

                  {hasSubchapters && subCfg.has_posttest && activeSub?.posttest_questions?.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleStageChange('posttest')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      <span>Lanjut ke Post-Test</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : hasSubchapters && activeSubIdx < subchapters.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => handleSelectSubchapter(activeSubIdx + 1)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                    >
                      <span>Sub-bab Selanjutnya</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleStageChange(
                          babConfig.has_discussion !== false ? 'discuss' : 'reflect'
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>
                        {babConfig.has_discussion !== false
                          ? 'Lanjut ke Ruang Diskusi'
                          : 'Lanjut ke Refleksi'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          )}

          {/* STAGE: POST-TEST */}
          {activeStage === 'posttest' && hasSubchapters && activeSub && (
            isPosttestLocked ? (
              <div className="p-8 text-center rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                <Lock className="w-10 h-10 text-amber-600 mx-auto" />
                <h3 className="text-base font-bold text-amber-950">
                  Baca Materi Terlebih Dahulu
                </h3>
                <p className="text-xs text-amber-800 max-w-md mx-auto">
                  Silakan baca materi pada sub-bab ini sebelum mengerjakan Post-Test.
                </p>
                <button
                  type="button"
                  onClick={() => handleStageChange('read')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Kembali ke Bacaan →
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <QuizRunner
                  materialId={material.id}
                  subchapterId={activeSub.id}
                  subchapterTitle={activeSub.title}
                  quizType="posttest"
                  questions={activeSub.posttest_questions || []}
                  pretestScore={subProgressState.pretest_score ?? null}
                  onCompleted={(attempt) => {
                    updateProgress((prev) => ({
                      ...prev,
                      subchapters: {
                        ...(prev.subchapters || {}),
                        [activeSub.id]: {
                          ...(prev.subchapters?.[activeSub.id] || {}),
                          posttest_done: true,
                          posttest_score: attempt.total_score,
                        },
                      },
                    }));
                  }}
                />

                <div className="pt-6 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleStageChange('read')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200/70 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali ke Bacaan</span>
                  </button>

                  {activeSubIdx < subchapters.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => handleSelectSubchapter(activeSubIdx + 1)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                    >
                      <span>Sub-bab Selanjutnya</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        handleStageChange(
                          babConfig.has_discussion !== false ? 'discuss' : 'reflect'
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
                    >
                      <span>Lanjut ke Penutup Bab</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          )}

          {/* STAGE: DISCUSS */}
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

                {babConfig.has_reflection !== false && (
                  <button
                    type="button"
                    onClick={() => handleStageChange('reflect')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs transition-all cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Lanjut ke Refleksi Penutup</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STAGE: REFLECT */}
          {activeStage === 'reflect' && material.id && (
            <div className="max-w-3xl mx-auto">
              <ReflectionPanel
                materialId={material.id}
                currentLevel={currentLevel}
                userRole={userRole}
                onSubmitted={() => {
                  updateProgress((prev) => ({ ...prev, reflection_done: true }));
                }}
              />

              <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() =>
                    handleStageChange(babConfig.has_discussion !== false ? 'discuss' : 'read')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali</span>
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

          {/* STAGE: EMBEDDED E-BOOK PDF (GOOGLE DRIVE / PDF URL) */}
          {activeStage === 'ebook' && material.ebook_url && (
            (() => {
              const { embedUrl, originalUrl, isGoogleDrive } = parseEbookEmbedUrl(
                material.ebook_url
              );
              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-3 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs">
                    <div className="flex items-center gap-2 text-sky-950 font-semibold">
                      <FileText className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>
                        {isGoogleDrive
                          ? 'Menampilkan E-Book dari Google Drive'
                          : 'Menampilkan Lampiran E-Book PDF'}
                      </span>
                    </div>
                    <a
                      href={originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white transition-colors"
                    >
                      <span>Buka di Tab Baru</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="w-full h-[72vh] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                    <iframe
                      src={embedUrl}
                      title={`E-Book ${material.title}`}
                      className="w-full h-full border-0"
                      allow="autoplay"
                    />
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </article>
    </div>
  );
}
