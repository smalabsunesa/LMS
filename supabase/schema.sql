-- ============================================================================
-- BukaTeks LMS — Skema Database PostgreSQL untuk Supabase
-- Jalankan script ini di: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabel Materi Pelajaran (Bab + Sub-bab + Pengaturan Aktivitas + Soal)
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
  subchapters_json TEXT,
  activity_config_json TEXT,
  teacher_name TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Migrasi aman jika tabel materials sudah ada sebelumnya
ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS subchapters_json TEXT;
ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS activity_config_json TEXT;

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

-- 5. Tabel Hasil Pre-Test & Post-Test Siswa (mendukung Pilihan Ganda & Isian/Penilaian Guru)
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id TEXT PRIMARY KEY,
  material_id TEXT NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  subchapter_id TEXT,
  quiz_type TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_class TEXT,
  answers_json TEXT NOT NULL,
  auto_score INTEGER NOT NULL DEFAULT 0,
  manual_score INTEGER NOT NULL DEFAULT 0,
  total_score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 100,
  grading_status TEXT NOT NULL DEFAULT 'graded',
  graded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_material ON public.quiz_attempts (material_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student ON public.quiz_attempts (student_name);

-- 6. Tabel Progres Belajar Siswa per Materi
CREATE TABLE IF NOT EXISTS public.student_progress (
  id TEXT PRIMARY KEY,
  material_id TEXT NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_class TEXT,
  completed_subchapters_json TEXT,
  discussion_done BOOLEAN NOT NULL DEFAULT false,
  reflection_done BOOLEAN NOT NULL DEFAULT false,
  percent_complete INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_progress_material ON public.student_progress (material_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_student ON public.student_progress (student_name);

-- 7. Tabel Direktori Buku (E-Book PDF)
CREATE TABLE IF NOT EXISTS public.ebooks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level TEXT,
  description TEXT,
  file_url TEXT NOT NULL,
  storage_path TEXT,
  file_size BIGINT,
  uploaded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ebooks_subject ON public.ebooks (subject);

-- 8. Bucket Storage Publik untuk E-Book PDF
INSERT INTO storage.buckets (id, name, public)
VALUES ('ebooks', 'ebooks', true)
ON CONFLICT (id) DO NOTHING;
