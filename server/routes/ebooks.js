import { Router } from 'express';
import crypto from 'crypto';
import {
  createEbookSignedUpload,
  listEbooks,
  insertEbook,
  deleteEbookById,
} from '../db/store.js';

const router = Router();

/**
 * GET /api/ebooks
 * List all uploaded e-books with optional subject/grade/search filters
 */
router.get('/', async (req, res) => {
  try {
    const rows = await listEbooks(req.query);
    return res.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error('Error in GET /api/ebooks:', error);
    return res.status(500).json({
      error: error.message || 'Gagal memuat direktori buku.',
    });
  }
});

/**
 * POST /api/ebooks/upload-url
 * Generate a signed upload URL for direct browser -> Supabase Storage PDF upload
 */
router.post('/upload-url', async (req, res) => {
  try {
    const { filename } = req.body;
    const uploadInfo = await createEbookSignedUpload(filename || 'ebook.pdf');
    return res.json({
      success: true,
      data: uploadInfo,
    });
  } catch (error) {
    console.error('Error in POST /api/ebooks/upload-url:', error);
    return res.status(500).json({
      error: error.message || 'Gagal menyiapkan URL unggah ke Supabase Storage.',
    });
  }
});

/**
 * POST /api/ebooks
 * Save e-book metadata after upload (or external PDF URL)
 */
router.post('/', async (req, res) => {
  try {
    const {
      title,
      subject,
      grade_level = 'SMA',
      description = '',
      file_url,
      storage_path = null,
      file_size = null,
      uploaded_by = 'Guru',
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Judul buku wajib diisi.' });
    }
    if (!subject || !String(subject).trim()) {
      return res.status(400).json({ error: 'Mata pelajaran wajib dipilih.' });
    }
    if (!file_url || !String(file_url).trim()) {
      return res.status(400).json({ error: 'File PDF atau tautan buku wajib diisi.' });
    }

    const created = await insertEbook({
      id: `book-${crypto.randomUUID().slice(0, 8)}`,
      title: String(title).trim(),
      subject: String(subject).trim(),
      grade_level: grade_level ? String(grade_level).trim() : 'SMA',
      description: description ? String(description).trim() : null,
      file_url: String(file_url).trim(),
      storage_path: storage_path || null,
      file_size: file_size ? Number(file_size) : null,
      uploaded_by: uploaded_by ? String(uploaded_by).trim() : 'Guru',
      created_at: new Date().toISOString(),
    });

    return res.status(201).json({
      success: true,
      message: `Buku "${created.title}" berhasil ditambahkan ke Direktori Buku.`,
      data: created,
    });
  } catch (error) {
    console.error('Error in POST /api/ebooks:', error);
    return res.status(500).json({
      error: error.message || 'Gagal menyimpan data buku.',
    });
  }
});

/**
 * DELETE /api/ebooks/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await deleteEbookById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Buku tidak ditemukan.' });
    }
    return res.json({
      success: true,
      message: `Buku "${deleted.title}" berhasil dihapus.`,
      deletedId: req.params.id,
    });
  } catch (error) {
    console.error('Error in DELETE /api/ebooks/:id:', error);
    return res.status(500).json({
      error: error.message || 'Gagal menghapus buku.',
    });
  }
});

export default router;

