import express from 'express';
import crypto from 'crypto';
import {
  listTeachers,
  getTeacherById,
  insertTeacher,
  updateTeacherById,
  deleteTeacherById,
} from '../db/store.js';

const router = express.Router();

/**
 * GET /api/teachers
 */
router.get('/', async (req, res) => {
  try {
    const enriched = await listTeachers();
    return res.json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    console.error('Error in GET /api/teachers:', error);
    return res.status(500).json({
      error: 'Terjadi kesalahan internal saat mengambil daftar guru.',
    });
  }
});

/**
 * POST /api/teachers
 */
router.post('/', async (req, res) => {
  try {
    const { name, nip, subject, email, status = 'Aktif' } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Nama guru wajib diisi.' });
    }
    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return res.status(400).json({ error: 'Mata pelajaran yang diampu wajib dipilih.' });
    }

    const now = new Date().toISOString();
    const created = await insertTeacher({
      id: `tch-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      nip: nip ? String(nip).trim() : null,
      subject: subject.trim(),
      email: email ? String(email).trim() : null,
      status: status || 'Aktif',
      created_at: now,
      updated_at: now,
    });

    return res.status(201).json({
      success: true,
      message: `Guru ${name} berhasil didaftarkan untuk mata pelajaran ${subject}.`,
      data: created,
    });
  } catch (error) {
    console.error('Error in POST /api/teachers:', error);
    return res.status(500).json({
      error: 'Terjadi kesalahan saat mendaftarkan data guru.',
    });
  }
});

/**
 * PUT /api/teachers/:id
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await getTeacherById(id);
    if (!existing) {
      return res.status(404).json({ error: `Guru dengan ID "${id}" tidak ditemukan.` });
    }

    const { name, nip, subject, email, status } = req.body;

    const updatedName = name !== undefined ? String(name).trim() : existing.name;
    const updatedNip = nip !== undefined ? String(nip).trim() : existing.nip;
    const updatedSubject = subject !== undefined ? String(subject).trim() : existing.subject;
    const updatedEmail = email !== undefined ? String(email).trim() : existing.email;
    const updatedStatus = status !== undefined ? String(status).trim() : existing.status;

    if (!updatedName) return res.status(400).json({ error: 'Nama guru tidak boleh kosong.' });
    if (!updatedSubject) return res.status(400).json({ error: 'Mata pelajaran tidak boleh kosong.' });

    const updated = await updateTeacherById(id, {
      name: updatedName,
      nip: updatedNip,
      subject: updatedSubject,
      email: updatedEmail,
      status: updatedStatus,
      updated_at: new Date().toISOString(),
    });

    return res.json({
      success: true,
      message: `Data guru ${updated.name} berhasil diperbarui.`,
      data: updated,
    });
  } catch (error) {
    console.error(`Error in PUT /api/teachers/${req.params.id}:`, error);
    return res.status(500).json({
      error: 'Terjadi kesalahan saat memperbarui data guru.',
    });
  }
});

/**
 * DELETE /api/teachers/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await getTeacherById(id);
    if (!existing) {
      return res.status(404).json({ error: `Guru dengan ID "${id}" tidak ditemukan.` });
    }

    await deleteTeacherById(id);
    return res.json({
      success: true,
      message: `Guru ${existing.name} (${existing.subject}) berhasil dihapus.`,
    });
  } catch (error) {
    console.error(`Error in DELETE /api/teachers/${req.params.id}:`, error);
    return res.status(500).json({
      error: 'Terjadi kesalahan saat menghapus data guru.',
    });
  }
});

export default router;
