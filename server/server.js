import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { ensureDatabaseReady, isSupabaseConfigured } from './db/store.js';
import materialsRouter from './routes/materials.js';
import teachersRouter from './routes/teachers.js';
import ebooksRouter from './routes/ebooks.js';
import { generateLeveledContent } from './services/aiLeveler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server directory first, fallback to root directory
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const MAX_CHAR_LIMIT = 15000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY);
  res.json({
    status: 'ok',
    apiKeyConfigured: hasApiKey,
    model: GEMINI_MODEL,
    database: isSupabaseConfigured() ? 'supabase' : 'unconfigured',
  });
});

// Standalone text leveling endpoint
app.post('/api/level-text', async (req, res) => {
  try {
    const { text, subject } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({
        error: 'Teks materi tidak boleh kosong. Harap masukkan teks yang ingin diolah.',
      });
    }

    if (text.length > MAX_CHAR_LIMIT) {
      return res.status(400).json({
        error: `Teks materi terlalu panjang (${text.length.toLocaleString('id-ID')} karakter). Batas maksimal adalah ${MAX_CHAR_LIMIT.toLocaleString('id-ID')} karakter.`,
      });
    }

    const leveledData = await generateLeveledContent({
      text: text.trim(),
      subject: subject || 'Umum',
    });

    return res.json({
      success: true,
      data: leveledData,
    });
  } catch (error) {
    console.error('Error in /api/level-text:', error);
    return res.status(500).json({
      error: error.message || 'Terjadi kesalahan internal saat memproses penyesuaian teks.',
    });
  }
});

// Mount LMS Materials, Teachers & E-Books router
app.use('/api/materials', materialsRouter);
app.use('/api/teachers', teachersRouter);
app.use('/api/ebooks', ebooksRouter);

// Start local HTTP server only when NOT running in Vercel serverless environment
if (!process.env.VERCEL) {
  ensureDatabaseReady()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server BukaTeks LMS berjalan di http://localhost:${PORT}`);
        console.log(`Model AI: ${GEMINI_MODEL}`);
        console.log(`Database: ${isSupabaseConfigured() ? 'Supabase (PostgreSQL)' : 'BELUM DIATUR'}`);
        console.log(
          `Status GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? 'Terdeteksi' : 'BELUM DIATUR'}`
        );
      });
    })
    .catch((err) => {
      console.error('Gagal menginisialisasi database server:', err);
      process.exit(1);
    });
}

export default app;
