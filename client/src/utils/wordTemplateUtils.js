import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Download Word Template for Bab & Sub-bab Material
 */
export async function downloadMaterialWordTemplate() {
  const lines = [
    'JUDUL_BAB: Sintesis Protein dan Ekspresi Gen',
    'MAPEL: Biologi',
    'JENJANG: Kelas XI / Fase F',
    '',
    '=== SUBBAB: 1. Transkripsi DNA menjadi mRNA ===',
    'Tuliskan isi materi Sub-bab 1 di sini. Anda bisa menulis beberapa paragraf atau poin-poin penting.',
    'Transkripsi adalah proses penyalinan kode genetik dari DNA menjadi mRNA di dalam inti sel oleh enzim RNA polimerase.',
    '',
    '=== SUBBAB: 2. Translasi di Ribosom ===',
    'Tuliskan isi materi Sub-bab 2 di sini.',
    'Translasi berlangsung di ribosom dengan bantuan tRNA yang membawa asam amino sesuai kodon mRNA.',
    '',
    '=== PEMANTIK_DISKUSI ===',
    '- Mengapa mRNA harus melalui proses splicing sebelum keluar dari inti sel?',
    '- Apa dampak mutasi pada kodon start AUG terhadap sintesis protein?',
  ];

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: 'TEMPLATE INPUT MATERI & SUB-BAB (BUKATEKS LMS)',
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'Petunjuk: Pertahankan penanda === SUBBAB: ... === untuk memisahkan sub-bab. Anda dapat menambah sebanyak mungkin sub-bab.',
                italics: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          ...lines.map((line) => new Paragraph({ text: line })),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, 'Template_Materi_Subbab_BukaTeks.docx');
}

/**
 * Download Separate Word Template for Pre-Test or Post-Test
 */
export async function downloadQuizWordTemplate(quizType = 'pretest') {
  const isPre = quizType === 'pretest';
  const label = isPre ? 'PRE-TEST' : 'POST-TEST';
  const lines = [
    `JENIS_TES: ${label}`,
    'TARGET_SUBBAB: 1',
    '(Isi angka urutan sub-bab misal 1 atau 2, atau tulis "Bab" jika untuk tes tingkat Bab)',
    '',
    '[WACANA: Kutipan Cerita / Teks Bacaan]',
    'Pagi itu embun masih menempel di dedaunan halaman sekolah. Raka duduk di bangku kayu sambil membaca ulang catatan sejarah yang ia pinjam dari perpustakaan. Ia sadar bahwa memahami peristiwa masa lalu membantunya mengambil keputusan lebih bijak hari ini.',
    '[/WACANA]',
    '',
    '[PG]',
    'POIN: 25',
    '1. Berdasarkan kutipan cerita di atas, apa yang dilakukan Raka di pagi hari?',
    'A. Bermain di lapangan sekolah',
    'B. Membaca ulang catatan sejarah di bangku kayu',
    'C. Mengembalikan buku ke perpustakaan',
    'D. Menulis puisi tentang embun pagi',
    'KUNCI: B',
    'PEMBAHASAN: Raka membaca ulang catatan sejarah yang dipinjam dari perpustakaan.',
    '',
    '[ISIAN]',
    'POIN: 25',
    '2. Apa pesan moral yang dapat dipetik dari sikap Raka pada teks di atas?',
    'KUNCI: Memahami masa lalu membantu mengambil keputusan lebih bijak di masa kini.',
    'PEMBAHASAN: Soal isian akan diperiksa dan dinilai oleh guru.',
    '',
    '[TANPA_WACANA]',
    '[PG]',
    'POIN: 50',
    '3. Contoh soal berdiri sendiri tanpa wacana cerita: Kata baku dari "praktek" adalah...',
    'A. Praktik',
    'B. Praktekkan',
    'C. Praktis',
    'D. Pratik',
    'KUNCI: A',
    'PEMBAHASAN: Kata baku sesuai KBBI adalah praktik.',
  ];

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: `TEMPLATE SOAL ${label} (BUKATEKS LMS)`,
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'Petunjuk: Gunakan tag [PG] untuk Pilihan Ganda (bisa 3-5 opsi A-E) dan [ISIAN] untuk soal uraian/isian singkat.',
                italics: true,
              }),
            ],
          }),
          new Paragraph({ text: '' }),
          ...lines.map((line) => new Paragraph({ text: line })),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(
    blob,
    isPre ? 'Template_PreTest_BukaTeks.docx' : 'Template_PostTest_BukaTeks.docx'
  );
}

/**
 * Parse .docx file into Material Bab + Subchapters + Discussion Prompts
 */
export async function parseMaterialWordFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const { value: rawText } = await mammoth.extractRawText({ arrayBuffer });
  const lines = rawText.split(/\r?\n/);

  let title = '';
  let subject = '';
  let grade_level = '';
  const subchapters = [];
  const discussion_prompts = [];

  let mode = 'meta'; // 'meta' | 'subchapter' | 'discussion'
  let currentSub = null;

  const flushSub = () => {
    if (currentSub && (currentSub.title || currentSub.bodyLines.length > 0)) {
      subchapters.push({
        id: `sub-${Math.random().toString(36).slice(2, 10)}`,
        title: currentSub.title || `Sub-bab ${subchapters.length + 1}`,
        original_text: currentSub.bodyLines.join('\n').trim(),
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
      });
    }
    currentSub = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line && mode === 'meta') continue;

    if (/^JUDUL_BAB\s*:/i.test(line)) {
      title = line.replace(/^JUDUL_BAB\s*:/i, '').trim();
      continue;
    }
    if (/^MAPEL\s*:/i.test(line)) {
      subject = line.replace(/^MAPEL\s*:/i, '').trim();
      continue;
    }
    if (/^JENJANG\s*:/i.test(line)) {
      grade_level = line.replace(/^JENJANG\s*:/i, '').trim();
      continue;
    }

    const subMatch = line.match(/^={2,}\s*SUBBAB\s*:\s*(.+?)\s*={2,}$/i);
    if (subMatch) {
      flushSub();
      mode = 'subchapter';
      currentSub = { title: subMatch[1].trim(), bodyLines: [] };
      continue;
    }

    if (/^={2,}\s*PEMANTIK_DISKUSI\s*={2,}$/i.test(line)) {
      flushSub();
      mode = 'discussion';
      continue;
    }

    if (mode === 'subchapter' && currentSub) {
      currentSub.bodyLines.push(rawLine.trimEnd());
    } else if (mode === 'discussion' && line) {
      const cleaned = line.replace(/^[-*•\d.)]+\s*/, '').trim();
      if (cleaned) discussion_prompts.push(cleaned);
    }
  }
  flushSub();

  return {
    title,
    subject,
    grade_level,
    subchapters,
    discussion_prompts,
  };
}

/**
 * Parse separate .docx file into Pre-Test or Post-Test questions
 */
export async function parseQuizWordFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const { value: rawText } = await mammoth.extractRawText({ arrayBuffer });
  const lines = rawText.split(/\r?\n/);

  let targetSubchapter = '1';
  const questions = [];
  let current = null;
  let activePassage = null; // { id, title, text }
  let inPassageBlock = false;
  let passageLines = [];
  let passageTitle = '';
  let passageCounter = 0;

  const flushQuestion = () => {
    if (current && current.question.trim()) {
      questions.push({
        id: `q-${Math.random().toString(36).slice(2, 10)}`,
        type: current.type,
        question: current.question.trim(),
        options: current.type === 'multiple_choice' ? current.options : [],
        correct_answer: current.correct_answer.trim(),
        explanation: current.explanation.trim(),
        points: Number(current.points) || (current.type === 'essay' ? 30 : 20),
        ...(activePassage
          ? {
              passage_id: activePassage.id,
              passage_title: activePassage.title,
              passage_text: activePassage.text,
            }
          : {}),
      });
    }
    current = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    // Handle [WACANA] ... [/WACANA] blocks
    const wacanaStart = line.match(/^\[WACANA(?:\s*:\s*(.+))?\]$/i);
    if (wacanaStart) {
      flushQuestion();
      inPassageBlock = true;
      passageLines = [];
      passageCounter += 1;
      passageTitle = (wacanaStart[1] || `Wacana ${passageCounter}`).trim();
      continue;
    }

    if (/^\[\/WACANA\]$/i.test(line)) {
      if (inPassageBlock) {
        const textBody = passageLines.join('\n').trim();
        if (textBody) {
          activePassage = {
            id: `pas-${Math.random().toString(36).slice(2, 8)}`,
            title: passageTitle,
            text: textBody,
          };
        }
      }
      inPassageBlock = false;
      continue;
    }

    if (inPassageBlock) {
      passageLines.push(rawLine.trimEnd());
      continue;
    }

    if (!line) continue;

    if (/^\[(TANPA_WACANA|AKHIR_WACANA)\]$/i.test(line)) {
      flushQuestion();
      activePassage = null;
      continue;
    }

    if (/^TARGET_SUBBAB\s*:/i.test(line)) {
      targetSubchapter = line.replace(/^TARGET_SUBBAB\s*:/i, '').trim() || '1';
      continue;
    }

    if (/^\[(PG|PILIHAN\s*GANDA)\]/i.test(line)) {
      flushQuestion();
      current = {
        type: 'multiple_choice',
        question: '',
        options: [],
        correct_answer: 'A',
        explanation: '',
        points: 20,
      };
      continue;
    }

    if (/^\[(ISIAN|ESSAY|URAIAN)\]/i.test(line)) {
      flushQuestion();
      current = {
        type: 'essay',
        question: '',
        options: [],
        correct_answer: '',
        explanation: '',
        points: 30,
      };
      continue;
    }

    if (!current) continue;

    if (/^POIN\s*:/i.test(line)) {
      current.points = parseInt(line.replace(/^POIN\s*:/i, '').trim(), 10) || current.points;
      continue;
    }
    if (/^KUNCI\s*:/i.test(line)) {
      current.correct_answer = line.replace(/^KUNCI\s*:/i, '').trim();
      continue;
    }
    if (/^PEMBAHASAN\s*:/i.test(line)) {
      current.explanation = line.replace(/^PEMBAHASAN\s*:/i, '').trim();
      continue;
    }

    const optMatch = line.match(/^([A-E])[.)]\s+(.+)$/i);
    if (optMatch && current.type === 'multiple_choice') {
      current.options.push(optMatch[2].trim());
      continue;
    }

    const qText = line.replace(/^\d+[.)]\s*/, '');
    current.question = current.question ? `${current.question}\n${qText}` : qText;
  }
  flushQuestion();

  return {
    targetSubchapter,
    questions,
  };
}

