import { Router } from 'express';
import crypto from 'crypto';
import {
  listMaterials,
  getMaterialById,
  insertMaterial,
  updateMaterialById,
  deleteMaterialById,
  listDiscussions,
  insertDiscussion,
  toggleDiscussionPin,
  deleteDiscussion,
  listReflections,
  insertReflection,
  listQuizAttempts,
  insertQuizAttempt,
  getQuizAttemptById,
  updateQuizAttemptById,
  listStudentProgress,
  upsertStudentProgress,
} from '../db/store.js';
import { generateLeveledContent, generateQuizQuestions } from '../services/aiLeveler.js';

const router = Router();
const MAX_CHAR_LIMIT = 15000;

function safeJsonParse(raw, fallback = []) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function formatMaterialRow(row) {
  return {
    ...row,
    is_published: Boolean(row.is_published),
    glossary: safeJsonParse(row.glossary_json, []),
    discussion_prompts: safeJsonParse(row.discussion_prompts_json, []),
    subchapters: safeJsonParse(row.subchapters_json, []),
    activity_config: safeJsonParse(row.activity_config_json, {
      has_discussion: true,
      has_reflection: true,
    }),
  };
}

async function processSubchaptersWithAI(subchapters, subject, shouldGenerate) {
  if (!Array.isArray(subchapters) || subchapters.length === 0) return [];
  const results = [];
  for (let i = 0; i < subchapters.length; i++) {
    const sc = subchapters[i];
    const scObj = {
      id: sc.id || `sub-${crypto.randomUUID().slice(0, 8)}`,
      title: String(sc.title || `Sub-bab ${i + 1}`).trim(),
      order_index: i,
      original_text: String(sc.original_text || '').trim(),
      level_1: sc.level_1 || null,
      level_2: sc.level_2 || null,
      level_3: sc.level_3 || null,
      glossary: Array.isArray(sc.glossary) ? sc.glossary : [],
      activity_config: sc.activity_config || {
        has_pretest: false,
        has_reading: true,
        has_posttest: false,
        lock_reading_until_pretest: false,
        lock_posttest_until_reading: false,
      },
      pretest_questions: Array.isArray(sc.pretest_questions) ? sc.pretest_questions : [],
      posttest_questions: Array.isArray(sc.posttest_questions) ? sc.posttest_questions : [],
    };

    if (
      shouldGenerate &&
      Boolean(process.env.GEMINI_API_KEY) &&
      scObj.original_text &&
      (!scObj.level_1 || !scObj.level_2 || !scObj.level_3)
    ) {
      try {
        const aiRes = await generateLeveledContent({
          text: scObj.original_text.slice(0, MAX_CHAR_LIMIT),
          subject,
        });
        scObj.level_1 = aiRes.level_1;
        scObj.level_2 = aiRes.level_2;
        scObj.level_3 = aiRes.level_3;
        if (!scObj.glossary.length && Array.isArray(aiRes.glossary)) {
          scObj.glossary = aiRes.glossary;
        }
      } catch (err) {
        console.warn(`⚠️ Gagal AI leveling sub-bab "${scObj.title}":`, err.message);
      }
    }

    results.push(scObj);
  }
  return results;
}

/**
 * GET /api/materials
 */
router.get('/', async (req, res) => {
  try {
    const rows = await listMaterials(req.query);
    return res.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error('Error in GET /api/materials:', error);
    return res.status(500).json({
      error: error.message || 'Terjadi kesalahan internal saat mengambil daftar materi.',
    });
  }
});

/**
 * POST /api/materials/generate-quiz
 * Generate AI Pre-Test or Post-Test questions from text
 */
router.post('/generate-quiz', async (req, res) => {
  try {
    const { text, subject, quizType = 'posttest', mcCount = 3, essayCount = 1, optionCount = 4 } =
      req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: 'Teks materi sumber wajib diisi untuk membuat soal AI.' });
    }
    const questions = await generateQuizQuestions({
      text: String(text),
      subject: subject || 'Umum',
      quizType,
      mcCount,
      essayCount,
      optionCount,
    });
    return res.json({
      success: true,
      data: questions.map((q) => ({
        ...q,
        id: `q-${crypto.randomUUID().slice(0, 8)}`,
      })),
    });
  } catch (error) {
    console.error('Error in POST /api/materials/generate-quiz:', error);
    return res.status(500).json({
      error: error.message || 'Gagal mengenerate soal otomatis dari AI.',
    });
  }
});

/**
 * GET /api/materials/progress/student?studentName=...
 * Retrieve all progress records for a student across materials
 */
router.get('/progress/student', async (req, res) => {
  try {
    const { studentName } = req.query;
    if (!studentName || !String(studentName).trim()) {
      return res.json({ success: true, data: [] });
    }
    const rows = await listStudentProgress({ studentName: String(studentName) });
    return res.json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        completed_subchapters: safeJsonParse(r.completed_subchapters_json, []),
      })),
    });
  } catch (error) {
    console.error('Error in GET /api/materials/progress/student:', error);
    return res.status(500).json({ error: 'Gagal memuat progres belajar siswa.' });
  }
});

/**
 * GET /api/materials/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const row = await getMaterialById(id);
    if (!row) {
      return res.status(404).json({
        error: `Materi dengan ID "${id}" tidak ditemukan.`,
      });
    }

    return res.json({
      success: true,
      data: formatMaterialRow(row),
    });
  } catch (error) {
    console.error(`Error in GET /api/materials/${req.params.id}:`, error);
    return res.status(500).json({
      error: 'Terjadi kesalahan internal saat mengambil detail materi.',
    });
  }
});

/**
 * POST /api/materials
 */
router.post('/', async (req, res) => {
  try {
    const {
      title,
      subject,
      grade_level,
      original_text,
      teacher_name,
      is_published = true,
      autoGenerateLevels = true,
      level_1,
      level_2,
      level_3,
      glossary,
      discussion_prompts,
      subchapters,
      activity_config,
      ebook_url,
    } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Judul materi wajib diisi.' });
    }
    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ error: 'Mata pelajaran wajib dipilih.' });
    }
    if (!grade_level || typeof grade_level !== 'string' || !grade_level.trim()) {
      return res.status(400).json({ error: 'Jenjang / Fase kelas wajib ditentukan.' });
    }

    const hasSubchapters = Array.isArray(subchapters) && subchapters.length > 0;
    const effectiveOriginalText =
      original_text && String(original_text).trim()
        ? String(original_text).trim()
        : hasSubchapters
        ? subchapters
            .map((s) => `${s.title || ''}\n${s.original_text || ''}`)
            .join('\n\n')
            .trim()
        : '';

    if (!effectiveOriginalText) {
      return res.status(400).json({ error: 'Teks asli materi atau isi sub-bab tidak boleh kosong.' });
    }
    if (effectiveOriginalText.length > MAX_CHAR_LIMIT && !hasSubchapters) {
      return res.status(400).json({
        error: `Teks materi terlalu panjang (${effectiveOriginalText.length.toLocaleString('id-ID')} karakter). Maksimal adalah ${MAX_CHAR_LIMIT.toLocaleString('id-ID')} karakter.`,
      });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    let finalLevel1 = level_1 || null;
    let finalLevel2 = level_2 || null;
    let finalLevel3 = level_3 || null;
    let finalGlossaryJson = glossary ? JSON.stringify(glossary) : null;
    let finalPromptsJson = Array.isArray(discussion_prompts)
      ? JSON.stringify(discussion_prompts)
      : null;
    let levelsGeneratedByAI = false;

    const processedSubchapters = hasSubchapters
      ? await processSubchaptersWithAI(subchapters, subject.trim(), autoGenerateLevels)
      : [];

    if (autoGenerateLevels && Boolean(process.env.GEMINI_API_KEY) && !hasSubchapters) {
      try {
        console.log(`✨ Mengenerate 3 variasi level bacaan untuk materi baru "${title}"...`);
        const aiResult = await generateLeveledContent({
          text: effectiveOriginalText.slice(0, MAX_CHAR_LIMIT),
          subject: subject.trim(),
        });

        finalLevel1 = aiResult.level_1;
        finalLevel2 = aiResult.level_2;
        finalLevel3 = aiResult.level_3;
        finalGlossaryJson = JSON.stringify(aiResult.glossary);
        if (!finalPromptsJson && Array.isArray(aiResult.discussion_prompts)) {
          finalPromptsJson = JSON.stringify(aiResult.discussion_prompts);
        }
        levelsGeneratedByAI = true;
      } catch (aiErr) {
        console.warn('⚠️ Gagal auto-generate levels saat menyimpan materi:', aiErr.message);
      }
    } else if (hasSubchapters && processedSubchapters.some((s) => s.level_1)) {
      levelsGeneratedByAI = true;
    }

    const created = await insertMaterial({
      id,
      title: title.trim(),
      subject: subject.trim(),
      grade_level: grade_level.trim(),
      original_text: effectiveOriginalText.slice(0, MAX_CHAR_LIMIT),
      level_1: finalLevel1,
      level_2: finalLevel2,
      level_3: finalLevel3,
      glossary_json: finalGlossaryJson,
      discussion_prompts_json: finalPromptsJson,
      subchapters_json: JSON.stringify(processedSubchapters),
      activity_config_json: activity_config ? JSON.stringify(activity_config) : null,
      ebook_url: ebook_url ? String(ebook_url).trim() : null,
      teacher_name: teacher_name ? String(teacher_name).trim() : null,
      is_published: Boolean(is_published),
      created_at: now,
      updated_at: now,
    });

    return res.status(201).json({
      success: true,
      message: levelsGeneratedByAI
        ? 'Materi berhasil disimpan dan 3 level keterbacaan berhasil digenerate oleh AI.'
        : 'Materi berhasil disimpan.',
      data: formatMaterialRow(created),
    });
  } catch (error) {
    console.error('Error in POST /api/materials:', error);
    return res.status(500).json({
      error: error.message || 'Terjadi kesalahan internal saat menyimpan materi.',
    });
  }
});

/**
 * PUT /api/materials/:id
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await getMaterialById(id);
    if (!existing) {
      return res.status(404).json({
        error: `Materi dengan ID "${id}" tidak ditemukan.`,
      });
    }

    const {
      title,
      subject,
      grade_level,
      original_text,
      teacher_name,
      level_1,
      level_2,
      level_3,
      glossary,
      discussion_prompts,
      subchapters,
      activity_config,
      ebook_url,
      is_published,
      regenerateLevels,
    } = req.body;

    const updatedTitle = title !== undefined ? String(title).trim() : existing.title;
    const updatedSubject = subject !== undefined ? String(subject).trim() : existing.subject;
    const updatedGrade = grade_level !== undefined ? String(grade_level).trim() : existing.grade_level;
    const updatedText = original_text !== undefined ? String(original_text).trim() : existing.original_text;
    const updatedTeacher =
      teacher_name !== undefined
        ? teacher_name
          ? String(teacher_name).trim()
          : null
        : existing.teacher_name;

    if (!updatedTitle) return res.status(400).json({ error: 'Judul materi tidak boleh kosong.' });
    if (!updatedSubject) return res.status(400).json({ error: 'Mata pelajaran tidak boleh kosong.' });
    if (!updatedText) return res.status(400).json({ error: 'Teks materi tidak boleh kosong.' });

    if (updatedText.length > MAX_CHAR_LIMIT) {
      return res.status(400).json({
        error: `Teks materi terlalu panjang (${updatedText.length.toLocaleString('id-ID')} karakter). Maksimal adalah ${MAX_CHAR_LIMIT.toLocaleString('id-ID')} karakter.`,
      });
    }

    let finalLevel1 = level_1 !== undefined ? level_1 : existing.level_1;
    let finalLevel2 = level_2 !== undefined ? level_2 : existing.level_2;
    let finalLevel3 = level_3 !== undefined ? level_3 : existing.level_3;
    let finalGlossaryJson = glossary !== undefined ? JSON.stringify(glossary) : existing.glossary_json;
    let finalPromptsJson =
      discussion_prompts !== undefined
        ? JSON.stringify(discussion_prompts)
        : existing.discussion_prompts_json;
    let finalSubchaptersJson = existing.subchapters_json;
    if (subchapters !== undefined) {
      const processedSubs = await processSubchaptersWithAI(
        subchapters,
        updatedSubject,
        Boolean(regenerateLevels)
      );
      finalSubchaptersJson = JSON.stringify(processedSubs);
    }
    const finalActivityConfigJson =
      activity_config !== undefined
        ? JSON.stringify(activity_config)
        : existing.activity_config_json;
    const finalPublished = is_published !== undefined ? Boolean(is_published) : Boolean(existing.is_published);
    const now = new Date().toISOString();

    if (regenerateLevels && Boolean(process.env.GEMINI_API_KEY)) {
      const currentSubs = safeJsonParse(finalSubchaptersJson, []);
      if (currentSubs.length > 0 && subchapters === undefined) {
        const releveled = await processSubchaptersWithAI(
          currentSubs.map((s) => ({ ...s, level_1: null, level_2: null, level_3: null })),
          updatedSubject,
          true
        );
        finalSubchaptersJson = JSON.stringify(releveled);
      } else if (currentSubs.length === 0) {
        console.log(`✨ Mengenerate ulang variasi level bacaan untuk "${updatedTitle}"...`);
        const aiResult = await generateLeveledContent({
          text: updatedText,
          subject: updatedSubject,
        });
        finalLevel1 = aiResult.level_1;
        finalLevel2 = aiResult.level_2;
        finalLevel3 = aiResult.level_3;
        finalGlossaryJson = JSON.stringify(aiResult.glossary);
        if (discussion_prompts === undefined && Array.isArray(aiResult.discussion_prompts)) {
          finalPromptsJson = JSON.stringify(aiResult.discussion_prompts);
        }
      }
    }

    const updatedEbookUrl =
      ebook_url !== undefined
        ? ebook_url
          ? String(ebook_url).trim()
          : null
        : existing.ebook_url;

    const updated = await updateMaterialById(id, {
      title: updatedTitle,
      subject: updatedSubject,
      grade_level: updatedGrade,
      original_text: updatedText,
      teacher_name: updatedTeacher,
      level_1: finalLevel1,
      level_2: finalLevel2,
      level_3: finalLevel3,
      glossary_json: finalGlossaryJson,
      discussion_prompts_json: finalPromptsJson,
      subchapters_json: finalSubchaptersJson,
      activity_config_json: finalActivityConfigJson,
      ebook_url: updatedEbookUrl,
      is_published: finalPublished,
      updated_at: now,
    });

    return res.json({
      success: true,
      message: 'Materi berhasil diperbarui.',
      data: formatMaterialRow(updated),
    });
  } catch (error) {
    console.error(`Error in PUT /api/materials/${req.params.id}:`, error);
    return res.status(500).json({
      error: error.message || 'Terjadi kesalahan internal saat memperbarui materi.',
    });
  }
});

/**
 * DELETE /api/materials/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await getMaterialById(id);
    if (!existing) {
      return res.status(404).json({
        error: `Materi dengan ID "${id}" tidak ditemukan.`,
      });
    }

    await deleteMaterialById(id);

    return res.json({
      success: true,
      message: `Materi "${existing.title}" berhasil dihapus dari database.`,
      deletedId: id,
    });
  } catch (error) {
    console.error(`Error in DELETE /api/materials/${req.params.id}:`, error);
    return res.status(500).json({
      error: 'Terjadi kesalahan internal saat menghapus materi.',
    });
  }
});

// =========================================================================
// DISCUSSIONS ENDPOINTS
// =========================================================================

router.get('/:id/discussions', async (req, res) => {
  try {
    const rows = await listDiscussions(req.params.id);
    return res.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error(`Error in GET /api/materials/${req.params.id}/discussions:`, error);
    return res.status(500).json({ error: 'Gagal memuat diskusi materi.' });
  }
});

router.post('/:id/discussions', async (req, res) => {
  try {
    const { id } = req.params;
    const { parent_id = null, author_name, author_role = 'siswa', author_label = '', content } = req.body;

    const material = await getMaterialById(id);
    if (!material) {
      return res.status(404).json({ error: 'Materi tidak ditemukan.' });
    }

    if (!author_name || !String(author_name).trim()) {
      return res.status(400).json({ error: 'Nama pengirim wajib diisi.' });
    }
    if (!content || !String(content).trim()) {
      return res.status(400).json({ error: 'Isi tanggapan diskusi tidak boleh kosong.' });
    }

    const created = await insertDiscussion({
      id: `disc-${crypto.randomUUID().slice(0, 8)}`,
      material_id: id,
      parent_id: parent_id || null,
      author_name: String(author_name).trim(),
      author_role: ['siswa', 'guru', 'admin'].includes(author_role) ? author_role : 'siswa',
      author_label: author_label ? String(author_label).trim() : null,
      content: String(content).trim(),
      created_at: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    console.error(`Error in POST /api/materials/${req.params.id}/discussions:`, error);
    return res.status(500).json({ error: 'Gagal mengirim tanggapan diskusi.' });
  }
});

router.patch('/:id/discussions/:discussionId/pin', async (req, res) => {
  try {
    const { id, discussionId } = req.params;
    const isPinned = await toggleDiscussionPin(id, discussionId);
    if (isPinned === null) {
      return res.status(404).json({ error: 'Komentar diskusi tidak ditemukan.' });
    }

    return res.json({
      success: true,
      is_pinned: isPinned,
    });
  } catch (error) {
    console.error('Error toggling pin on discussion:', error);
    return res.status(500).json({ error: 'Gagal memperbarui status pin komentar.' });
  }
});

router.delete('/:id/discussions/:discussionId', async (req, res) => {
  try {
    const { id, discussionId } = req.params;
    const deleted = await deleteDiscussion(id, discussionId);
    if (!deleted) {
      return res.status(404).json({ error: 'Komentar diskusi tidak ditemukan.' });
    }

    return res.json({ success: true, deletedId: discussionId });
  } catch (error) {
    console.error('Error deleting discussion:', error);
    return res.status(500).json({ error: 'Gagal menghapus komentar diskusi.' });
  }
});

// =========================================================================
// REFLECTIONS ENDPOINTS
// =========================================================================

router.get('/:id/reflections', async (req, res) => {
  try {
    const rows = await listReflections(req.params.id);
    const total = rows.length;
    const avgScore =
      total > 0
        ? Number((rows.reduce((sum, r) => sum + Number(r.understanding_score || 0), 0) / total).toFixed(1))
        : 0;

    const levelDistribution = rows.reduce(
      (acc, r) => {
        const lvl = r.used_level || 'asli';
        acc[lvl] = (acc[lvl] || 0) + 1;
        return acc;
      },
      { asli: 0, level_1: 0, level_2: 0, level_3: 0 }
    );

    return res.json({
      success: true,
      summary: {
        total,
        avg_score: avgScore,
        level_distribution: levelDistribution,
      },
      data: rows,
    });
  } catch (error) {
    console.error(`Error in GET /api/materials/${req.params.id}/reflections:`, error);
    return res.status(500).json({ error: 'Gagal memuat data refleksi siswa.' });
  }
});

router.post('/:id/reflections', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      student_name,
      student_class = '',
      used_level = 'level_1',
      understanding_score,
      learned_summary,
      confusion_note = '',
    } = req.body;

    const material = await getMaterialById(id);
    if (!material) {
      return res.status(404).json({ error: 'Materi tidak ditemukan.' });
    }

    if (!student_name || !String(student_name).trim()) {
      return res.status(400).json({ error: 'Nama siswa wajib diisi.' });
    }
    const score = Number(understanding_score);
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      return res.status(400).json({ error: 'Skor pemahaman harus bernilai 1 sampai 5.' });
    }
    if (!learned_summary || !String(learned_summary).trim()) {
      return res.status(400).json({ error: 'Intisari pembelajaran wajib diisi.' });
    }

    const created = await insertReflection({
      id: `refl-${crypto.randomUUID().slice(0, 8)}`,
      material_id: id,
      student_name: String(student_name).trim(),
      student_class: student_class ? String(student_class).trim() : null,
      used_level: ['asli', 'level_1', 'level_2', 'level_3'].includes(used_level)
        ? used_level
        : 'level_1',
      understanding_score: score,
      learned_summary: String(learned_summary).trim(),
      confusion_note: confusion_note ? String(confusion_note).trim() : null,
      created_at: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      message: 'Refleksi belajar berhasil disimpan. Terima kasih!',
      data: created,
    });
  } catch (error) {
    console.error(`Error in POST /api/materials/${req.params.id}/reflections:`, error);
    return res.status(500).json({ error: 'Gagal menyimpan refleksi siswa.' });
  }
});

// =========================================================================
// QUIZ ATTEMPTS ENDPOINTS (PRE-TEST & POST-TEST + TEACHER GRADING)
// =========================================================================

router.get('/:id/quizzes', async (req, res) => {
  try {
    const { id } = req.params;
    const { subchapterId, quizType, studentName } = req.query;
    const rows = await listQuizAttempts(id, { subchapterId, quizType, studentName });

    const formatted = rows.map((r) => ({
      ...r,
      answers: safeJsonParse(r.answers_json, []),
    }));

    const needsReviewCount = formatted.filter((r) => r.grading_status === 'needs_review').length;

    return res.json({
      success: true,
      count: formatted.length,
      needs_review_count: needsReviewCount,
      data: formatted,
    });
  } catch (error) {
    console.error(`Error in GET /api/materials/${req.params.id}/quizzes:`, error);
    return res.status(500).json({ error: error.message || 'Gagal memuat hasil Pre-Test / Post-Test.' });
  }
});

router.post('/:id/quizzes/submit', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      subchapter_id = null,
      quiz_type = 'posttest',
      student_name,
      student_class = '',
      answers = [],
    } = req.body;

    if (!student_name || !String(student_name).trim()) {
      return res.status(400).json({ error: 'Nama siswa wajib diisi sebelum mengumpulkan tes.' });
    }

    const materialRow = await getMaterialById(id);
    if (!materialRow) {
      return res.status(404).json({ error: 'Materi tidak ditemukan.' });
    }

    const formattedMat = formatMaterialRow(materialRow);
    let questions = [];
    if (subchapter_id) {
      const sub = (formattedMat.subchapters || []).find((s) => s.id === subchapter_id);
      if (sub) {
        questions =
          quiz_type === 'pretest' ? sub.pretest_questions || [] : sub.posttest_questions || [];
      }
    } else if (formattedMat.activity_config) {
      questions =
        quiz_type === 'pretest'
          ? formattedMat.activity_config.chapter_pretest_questions || []
          : formattedMat.activity_config.chapter_posttest_questions || [];
    }

    if (!questions.length) {
      return res.status(400).json({ error: 'Soal tes tidak ditemukan pada materi/sub-bab ini.' });
    }

    const answerMap = {};
    (Array.isArray(answers) ? answers : []).forEach((a) => {
      answerMap[a.question_id] = a.student_answer ?? '';
    });

    let autoScore = 0;
    let maxScore = 0;
    let hasEssay = false;

    const evaluatedAnswers = questions.map((q) => {
      const qPoints = Number(q.points) || 10;
      maxScore += qPoints;
      const studentAns = String(answerMap[q.id] ?? '').trim();

      if (q.type === 'essay') {
        hasEssay = true;
        return {
          question_id: q.id,
          question_text: q.question,
          question_type: 'essay',
          student_answer: studentAns,
          correct_answer: q.correct_answer || '',
          explanation: q.explanation || '',
          max_points: qPoints,
          earned_points: 0,
          is_correct: null,
          teacher_feedback: '',
        };
      }

      const isCorrect =
        studentAns.toUpperCase() === String(q.correct_answer || '').trim().toUpperCase();
      const earned = isCorrect ? qPoints : 0;
      autoScore += earned;

      return {
        question_id: q.id,
        question_text: q.question,
        question_type: 'multiple_choice',
        options: q.options || [],
        student_answer: studentAns,
        correct_answer: q.correct_answer || '',
        explanation: q.explanation || '',
        max_points: qPoints,
        earned_points: earned,
        is_correct: isCorrect,
        teacher_feedback: '',
      };
    });

    const totalPct = maxScore > 0 ? Math.round((autoScore / maxScore) * 100) : 0;
    const now = new Date().toISOString();

    const created = await insertQuizAttempt({
      id: `quiz-${crypto.randomUUID().slice(0, 8)}`,
      material_id: id,
      subchapter_id: subchapter_id || null,
      quiz_type: quiz_type === 'pretest' ? 'pretest' : 'posttest',
      student_name: String(student_name).trim(),
      student_class: student_class ? String(student_class).trim() : null,
      answers_json: JSON.stringify(evaluatedAnswers),
      auto_score: autoScore,
      manual_score: 0,
      total_score: totalPct,
      max_score: maxScore,
      grading_status: hasEssay ? 'needs_review' : 'graded',
      graded_by: hasEssay ? null : 'Sistem Otomatis',
      created_at: now,
      updated_at: now,
    });

    // Recommendation for reading level based on Pre-Test score
    let recommendedLevel = null;
    if (quiz_type === 'pretest') {
      if (totalPct < 60) recommendedLevel = 'level_1';
      else if (totalPct <= 80) recommendedLevel = 'level_2';
      else recommendedLevel = 'level_3';
    }

    return res.status(201).json({
      success: true,
      recommended_level: recommendedLevel,
      data: {
        ...created,
        answers: evaluatedAnswers,
      },
    });
  } catch (error) {
    console.error(`Error in POST /api/materials/${req.params.id}/quizzes/submit:`, error);
    return res.status(500).json({ error: error.message || 'Gagal menyimpan jawaban tes.' });
  }
});

router.patch('/:id/quizzes/:attemptId/grade', async (req, res) => {
  try {
    const { attemptId } = req.params;
    const { grades = [], graded_by = 'Guru' } = req.body;

    const existing = await getQuizAttemptById(attemptId);
    if (!existing) {
      return res.status(404).json({ error: 'Data pengerjaan tes tidak ditemukan.' });
    }

    const currentAnswers = safeJsonParse(existing.answers_json, []);
    const gradeMap = {};
    (Array.isArray(grades) ? grades : []).forEach((g) => {
      gradeMap[g.question_id] = g;
    });

    let autoScore = 0;
    let manualScore = 0;
    let maxScore = 0;

    const updatedAnswers = currentAnswers.map((ans) => {
      const maxPts = Number(ans.max_points) || 10;
      maxScore += maxPts;

      if (ans.question_type === 'essay') {
        const g = gradeMap[ans.question_id];
        const pts = g
          ? Math.max(0, Math.min(maxPts, Number(g.earned_points) || 0))
          : Number(ans.earned_points) || 0;
        manualScore += pts;
        return {
          ...ans,
          earned_points: pts,
          is_correct: pts >= maxPts * 0.6,
          teacher_feedback: g?.teacher_feedback !== undefined ? g.teacher_feedback : ans.teacher_feedback || '',
        };
      }

      const earned = Number(ans.earned_points) || 0;
      autoScore += earned;
      return ans;
    });

    const totalPct = maxScore > 0 ? Math.round(((autoScore + manualScore) / maxScore) * 100) : 0;

    const updated = await updateQuizAttemptById(attemptId, {
      answers_json: JSON.stringify(updatedAnswers),
      auto_score: autoScore,
      manual_score: manualScore,
      total_score: totalPct,
      max_score: maxScore,
      grading_status: 'graded',
      graded_by: String(graded_by || 'Guru').trim(),
      updated_at: new Date().toISOString(),
    });

    return res.json({
      success: true,
      message: `Nilai berhasil disimpan (${totalPct}/100).`,
      data: {
        ...updated,
        answers: updatedAnswers,
      },
    });
  } catch (error) {
    console.error('Error grading quiz attempt:', error);
    return res.status(500).json({ error: 'Gagal menyimpan penilaian guru.' });
  }
});

// =========================================================================
// STUDENT PROGRESS ENDPOINTS
// =========================================================================

router.get('/:id/progress', async (req, res) => {
  try {
    const { id } = req.params;
    const { studentName } = req.query;
    const rows = await listStudentProgress({ materialId: id, studentName });
    return res.json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        completed_subchapters: safeJsonParse(r.completed_subchapters_json, []),
      })),
    });
  } catch (error) {
    console.error('Error getting material progress:', error);
    return res.status(500).json({ error: 'Gagal memuat progres materi.' });
  }
});

router.post('/:id/progress', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      student_name,
      student_class = '',
      completed_subchapters = [],
      discussion_done = false,
      reflection_done = false,
      percent_complete = 0,
    } = req.body;

    if (!student_name || !String(student_name).trim()) {
      return res.status(400).json({ error: 'Nama siswa wajib diisi.' });
    }

    const saved = await upsertStudentProgress({
      id: `prog-${crypto.randomUUID().slice(0, 8)}`,
      material_id: id,
      student_name: String(student_name).trim(),
      student_class: student_class ? String(student_class).trim() : null,
      completed_subchapters_json: JSON.stringify(completed_subchapters),
      discussion_done: Boolean(discussion_done),
      reflection_done: Boolean(reflection_done),
      percent_complete: Math.max(0, Math.min(100, Number(percent_complete) || 0)),
      updated_at: new Date().toISOString(),
    });

    return res.json({
      success: true,
      data: {
        ...saved,
        completed_subchapters: safeJsonParse(saved.completed_subchapters_json, []),
      },
    });
  } catch (error) {
    console.error('Error saving student progress:', error);
    return res.status(500).json({ error: 'Gagal menyimpan progres belajar.' });
  }
});

export default router;
