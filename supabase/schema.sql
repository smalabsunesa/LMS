-- ============================================================================
-- BukaTeks LMS — Skema Database PostgreSQL untuk Supabase
-- Jalankan script ini di: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabel Materi Pelajaran
CREATE TABLE IF NOT EXISTS public.materials (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level TEXT NOT NULL,
  original_text TEXT NOT NULL,
  level_1 TEXT,
  level_2 TEXT,
  level_3 TEXT,
  glossary_json TEXT,
  discussion_prompts_json TEXT,
  teacher_name TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_materials_subject ON public.materials (subject);
CREATE INDEX IF NOT EXISTS idx_materials_grade ON public.materials (grade_level);
CREATE INDEX IF NOT EXISTS idx_materials_published ON public.materials (is_published);

-- 2. Tabel Guru Mata Pelajaran
CREATE TABLE IF NOT EXISTS public.teachers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  nip TEXT,
  subject TEXT NOT NULL,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'Aktif',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_teachers_subject ON public.teachers (subject);

-- 3. Tabel Diskusi Kelas per Materi
CREATE TABLE IF NOT EXISTS public.discussions (
  id TEXT PRIMARY KEY,
  material_id TEXT NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  parent_id TEXT,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  author_label TEXT,
  content TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discussions_material ON public.discussions (material_id);

-- 4. Tabel Refleksi Penutup Siswa
CREATE TABLE IF NOT EXISTS public.reflections (
  id TEXT PRIMARY KEY,
  material_id TEXT NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_class TEXT,
  used_level TEXT NOT NULL,
  understanding_score INTEGER NOT NULL,
  learned_summary TEXT NOT NULL,
  confusion_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reflections_material ON public.reflections (material_id);

-- Catatan Keamanan:
-- Backend Express mengakses tabel ini menggunakan SUPABASE_SERVICE_ROLE_KEY
-- (server-side only). Data seed awal (3 materi & 6 guru) akan otomatis diisi
-- oleh server saat pertama kali API diakses jika tabel masih kosong.

