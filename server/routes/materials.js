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
} from '../db/store.js';
import { generateLeveledContent } from '../services/aiLeveler.js';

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
  };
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
      error: 'Terjadi kesalahan internal saat mengambil daftar materi.',
    });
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
    if (!original_text || typeof original_text !== 'string' || !original_text.trim()) {
      return res.status(400).json({ error: 'Teks asli materi tidak boleh kosong.' });
    }
    if (original_text.length > MAX_CHAR_LIMIT) {
      return res.status(400).json({
        error: `Teks materi terlalu panjang (${original_text.length.toLocaleString('id-ID')} karakter). Maksimal adalah ${MAX_CHAR_LIMIT.toLocaleString('id-ID')} karakter.`,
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

    if (autoGenerateLevels && Boolean(process.env.GEMINI_API_KEY)) {
      try {
        console.log(`✨ Mengenerate 3 variasi level bacaan untuk materi baru "${title}"...`);
        const aiResult = await generateLeveledContent({
          text: original_text,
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
    }

    const created = await insertMaterial({
      id,
      title: title.trim(),
      subject: subject.trim(),
      grade_level: grade_level.trim(),
      original_text: original_text.trim(),
      level_1: finalLevel1,
      level_2: finalLevel2,
      level_3: finalLevel3,
      glossary_json: finalGlossaryJson,
      discussion_prompts_json: finalPromptsJson,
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
    const finalPublished = is_published !== undefined ? Boolean(is_published) : Boolean(existing.is_published);
    const now = new Date().toISOString();

    if (regenerateLevels && Boolean(process.env.GEMINI_API_KEY)) {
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

export default router;
