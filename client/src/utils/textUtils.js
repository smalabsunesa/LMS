/**
 * Simple fast string hash for caching
 */
export function hashText(str) {
  let hash = 0;
  if (!str || str.length === 0) return '0';
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36) + '_' + str.length;
}

/**
 * Generates unique cache key with prefix 'bukateks_cache_' based on subject + text
 */
export function getCacheKey(subject, text) {
  const normalizedSubject = (subject || 'Umum').trim().toLowerCase();
  const normalizedText = (text || '').trim();
  const combined = `${normalizedSubject}::${normalizedText}`;
  return `bukateks_cache_${hashText(combined)}`;
}

/**
 * Retrieve leveling data from localStorage
 */
export function getCachedLeveling(subject, text) {
  if (!text) return null;
  try {
    const key = getCacheKey(subject, text);
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (err) {
    console.warn('Gagal membaca cache dari localStorage:', err);
    return null;
  }
}

/**
 * Save leveling data to localStorage
 */
export function setCachedLeveling(subject, text, data) {
  if (!text || !data) return;
  try {
    const key = getCacheKey(subject, text);
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn('Gagal menyimpan cache ke localStorage:', err);
  }
}

/**
 * Cleans Markdown symbols (*, #, -, _, >, `, links) to extract pure readable text
 */
export function cleanMarkdown(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    // Remove markdown headers (# Header)
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold and italic (*text* or **text** or _text_)
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    // Remove bullet points (-, *, +, •) at start of lines
    .replace(/^\s*[-*+•]\s+/gm, '')
    // Remove numbered list prefixes (1. or 1) )
    .replace(/^\s*\d+[.)]\s+/gm, '')
    // Remove markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove blockquotes (> )
    .replace(/^\s*>\s+/gm, '')
    // Remove inline code backticks `code` -> code
    .replace(/`([^`]+)`/g, '$1')
    // Remove horizontal rules
    .replace(/^[-*_]{3,}\s*$/gm, '');
}

/**
 * Counts words accurately by stripping Markdown syntax first
 */
export function countWords(text) {
  if (!text || typeof text !== 'string') return 0;
  const cleaned = cleanMarkdown(text).trim();
  if (!cleaned) return 0;
  const words = cleaned.match(/[\w\d\u00C0-\u024F\u1E00-\u1EFF'-]+/g);
  return words ? words.length : 0;
}

/**
 * Calculates estimated reading time in minutes (based on 180 words/min average for Indonesian high school students)
 */
export function estimateReadingTime(wordCount) {
  if (!wordCount || wordCount <= 0) return '0 mnt';
  const minutes = wordCount / 180;
  if (minutes < 0.6) {
    const seconds = Math.max(15, Math.round(minutes * 60));
    return `~${seconds} dtk`;
  }
  return `~${minutes.toFixed(1)} mnt`;
}

/**
 * Comprehensive Subject Configuration
 */
export const SUBJECT_CONFIG = {
  Biologi: {
    name: 'Biologi',
    description: 'Sintesis protein, genetika, metabolisme seluler, bioteknologi, & ekosistem.',
    iconName: 'Dna',
    gradient: 'from-emerald-500 to-teal-600',
    lightBg: 'bg-emerald-50',
    border: 'border-emerald-200',
    hoverBorder: 'hover:border-emerald-400',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    accentText: 'text-emerald-700',
    indicator: 'bg-emerald-500',
    category: 'MIPA',
  },
  Sejarah: {
    name: 'Sejarah',
    description: 'Peristiwa Rengasdengklok, dinamika kemerdekaan, & sejarah kebangsaan.',
    iconName: 'Landmark',
    gradient: 'from-amber-500 to-orange-600',
    lightBg: 'bg-amber-50',
    border: 'border-amber-200',
    hoverBorder: 'hover:border-amber-400',
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
    accentText: 'text-amber-800',
    indicator: 'bg-amber-500',
    category: 'Sosial',
  },
  Informatika: {
    name: 'Informatika',
    description: 'Kriptografi kunci publik, algoritma, keamanan siber, & jaringan komputer.',
    iconName: 'Binary',
    gradient: 'from-sky-500 to-blue-600',
    lightBg: 'bg-sky-50',
    border: 'border-sky-200',
    hoverBorder: 'hover:border-sky-400',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    accentText: 'text-sky-700',
    indicator: 'bg-sky-500',
    category: 'Teknologi',
  },
  Fisika: {
    name: 'Fisika',
    description: 'Mekanika kuantum, termodinamika, gelombang elektromagnetik, & relativitas.',
    iconName: 'Atom',
    gradient: 'from-indigo-500 to-blue-600',
    lightBg: 'bg-indigo-50',
    border: 'border-indigo-200',
    hoverBorder: 'hover:border-indigo-400',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    accentText: 'text-indigo-700',
    indicator: 'bg-indigo-500',
    category: 'MIPA',
  },
  Kimia: {
    name: 'Kimia',
    description: 'Ikatan kimia, stoikiometri, reaksi redoks, & struktur molekul organik.',
    iconName: 'FlaskConical',
    gradient: 'from-purple-500 to-pink-600',
    lightBg: 'bg-purple-50',
    border: 'border-purple-200',
    hoverBorder: 'hover:border-purple-400',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    accentText: 'text-purple-700',
    indicator: 'bg-purple-500',
    category: 'MIPA',
  },
  Matematika: {
    name: 'Matematika',
    description: 'Kalkulus diferensial, aljabar linear, matriks, transformasi, & peluang.',
    iconName: 'Calculator',
    gradient: 'from-rose-500 to-red-600',
    lightBg: 'bg-rose-50',
    border: 'border-rose-200',
    hoverBorder: 'hover:border-rose-400',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    accentText: 'text-rose-700',
    indicator: 'bg-rose-500',
    category: 'MIPA',
  },
  Sosiologi: {
    name: 'Sosiologi',
    description: 'Struktur sosial, stratifikasi masyarakat, konflik sosial, & perubahan budaya.',
    iconName: 'Users',
    gradient: 'from-teal-500 to-emerald-600',
    lightBg: 'bg-teal-50',
    border: 'border-teal-200',
    hoverBorder: 'hover:border-teal-400',
    badge: 'bg-teal-100 text-teal-800 border-teal-200',
    accentText: 'text-teal-700',
    indicator: 'bg-teal-500',
    category: 'Sosial',
  },
  Geografi: {
    name: 'Geografi',
    description: 'Sistem Informasi Geografis (SIG), litosfer, hidrosfer, & mitigasi bencana.',
    iconName: 'Globe',
    gradient: 'from-cyan-500 to-teal-600',
    lightBg: 'bg-cyan-50',
    border: 'border-cyan-200',
    hoverBorder: 'hover:border-cyan-400',
    badge: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    accentText: 'text-cyan-700',
    indicator: 'bg-cyan-500',
    category: 'Sosial',
  },
  Ekonomi: {
    name: 'Ekonomi',
    description: 'Kebijakan fiskal, moneter, pasar modal internasional, & manajemen usaha.',
    iconName: 'TrendingUp',
    gradient: 'from-violet-500 to-indigo-600',
    lightBg: 'bg-violet-50',
    border: 'border-violet-200',
    hoverBorder: 'hover:border-violet-400',
    badge: 'bg-violet-100 text-violet-800 border-violet-200',
    accentText: 'text-violet-700',
    indicator: 'bg-violet-500',
    category: 'Sosial',
  },
  'Bahasa Indonesia': {
    name: 'Bahasa Indonesia',
    description: 'Analisis teks ilmiah, artikel opini, kritik sastra, & kebahasaan baku.',
    iconName: 'BookText',
    gradient: 'from-blue-500 to-indigo-600',
    lightBg: 'bg-blue-50',
    border: 'border-blue-200',
    hoverBorder: 'hover:border-blue-400',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    accentText: 'text-blue-700',
    indicator: 'bg-blue-500',
    category: 'Bahasa',
  },
  'Buku Umum': {
    name: 'Buku Umum',
    description: 'Buku bacaan umum, literasi, referensi lintas mapel, dan pengayaan.',
    iconName: 'BookOpen',
    gradient: 'from-slate-600 to-indigo-700',
    lightBg: 'bg-slate-50',
    border: 'border-slate-200',
    hoverBorder: 'hover:border-indigo-400',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
    accentText: 'text-slate-700',
    indicator: 'bg-slate-600',
    category: 'Umum',
  },
};

/**
 * Helper to get subject color styling
 */
export function getSubjectColor(subject) {
  const norm = Object.keys(SUBJECT_CONFIG).find(
    (k) => k.toLowerCase() === (subject || '').trim().toLowerCase()
  );
  if (norm && SUBJECT_CONFIG[norm]) {
    const s = SUBJECT_CONFIG[norm];
    return {
      bg: s.lightBg,
      text: s.accentText,
      border: s.border,
      badge: s.badge,
      indicator: s.indicator,
      gradient: s.gradient,
      hoverBorder: s.hoverBorder,
    };
  }

  return {
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
    badge: 'bg-slate-100 text-slate-800 border-slate-200',
    indicator: 'bg-indigo-500',
    gradient: 'from-slate-600 to-slate-800',
    hoverBorder: 'hover:border-slate-400',
  };
}

