import { open } from 'sqlite';
import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { INITIAL_SEEDS, INITIAL_TEACHERS } from './seeds.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.resolve(dataDir, 'bukateks.db');

let dbInstance = null;

export async function initDatabase() {
  if (dbInstance) return dbInstance;

  dbInstance = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  // Enable WAL mode for better concurrency and performance
  await dbInstance.exec('PRAGMA journal_mode = WAL;');

  // Create materials table
  await dbInstance.exec(`
    CREATE TABLE IF NOT EXISTS materials (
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
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_materials_subject ON materials (subject);
    CREATE INDEX IF NOT EXISTS idx_materials_grade ON materials (grade_level);
    CREATE INDEX IF NOT EXISTS idx_materials_published ON materials (is_published);

    CREATE TABLE IF NOT EXISTS teachers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      nip TEXT,
      subject TEXT NOT NULL,
      email TEXT,
      status TEXT NOT NULL DEFAULT 'Aktif',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_teachers_subject ON teachers (subject);

    CREATE TABLE IF NOT EXISTS discussions (
      id TEXT PRIMARY KEY,
      material_id TEXT NOT NULL,
      parent_id TEXT,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      author_label TEXT,
      content TEXT NOT NULL,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_discussions_material ON discussions (material_id);

    CREATE TABLE IF NOT EXISTS reflections (
      id TEXT PRIMARY KEY,
      material_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      student_class TEXT,
      used_level TEXT NOT NULL,
      understanding_score INTEGER NOT NULL,
      learned_summary TEXT NOT NULL,
      confusion_note TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_reflections_material ON reflections (material_id);
  `);

  // Ensure newer columns exist if materials table was created in earlier versions
  for (const alterSql of [
    'ALTER TABLE materials ADD COLUMN teacher_name TEXT;',
    'ALTER TABLE materials ADD COLUMN discussion_prompts_json TEXT;',
  ]) {
    try {
      await dbInstance.exec(alterSql);
    } catch {
      // Column already exists, safe to ignore
    }
  }

  // Auto-seed teachers if empty
  const teacherCountRow = await dbInstance.get('SELECT COUNT(*) as count FROM teachers');
  if (teacherCountRow && teacherCountRow.count === 0) {
    console.log('📦 Mengisi data guru mata pelajaran awal...');
    for (const t of INITIAL_TEACHERS) {
      await dbInstance.run(
        `INSERT INTO teachers (id, name, nip, subject, email, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, t.name, t.nip, t.subject, t.email, t.status, t.created_at, t.updated_at]
      );
    }
    console.log('✅ Data guru mata pelajaran berhasil diinisialisasi.');
  }

  // Update existing seed materials with teacher names & discussion prompts if empty
  await dbInstance.run(`UPDATE materials SET teacher_name = 'Siti Aminah, M.Pd.' WHERE subject = 'Biologi' AND (teacher_name IS NULL OR teacher_name = '')`);
  await dbInstance.run(`UPDATE materials SET teacher_name = 'Bambang Pratama, S.Pd.' WHERE subject = 'Sejarah' AND (teacher_name IS NULL OR teacher_name = '')`);
  await dbInstance.run(`UPDATE materials SET teacher_name = 'Dimas Wicaksono, M.Kom.' WHERE subject = 'Informatika' AND (teacher_name IS NULL OR teacher_name = '')`);

  for (const seed of INITIAL_SEEDS) {
    if (seed.discussion_prompts_json) {
      await dbInstance.run(
        `UPDATE materials SET discussion_prompts_json = ? WHERE id = ? AND (discussion_prompts_json IS NULL OR discussion_prompts_json = '')`,
        [seed.discussion_prompts_json, seed.id]
      );
    }
  }

  // Auto-seed if empty
  const countRow = await dbInstance.get('SELECT COUNT(*) as count FROM materials');
  if (countRow && countRow.count === 0) {
    console.log('📦 Database materi kosong. Mengisi 3 data seed awal (Biologi, Sejarah, Informatika)...');
    for (const seed of INITIAL_SEEDS) {
      await dbInstance.run(
        `INSERT INTO materials (
          id, title, subject, grade_level, original_text,
          level_1, level_2, level_3, glossary_json, discussion_prompts_json,
          is_published, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          seed.id,
          seed.title,
          seed.subject,
          seed.grade_level,
          seed.original_text,
          seed.level_1,
          seed.level_2,
          seed.level_3,
          seed.glossary_json,
          seed.discussion_prompts_json || null,
          seed.is_published,
          seed.created_at,
          seed.updated_at,
        ]
      );
    }
    console.log('✅ 3 data seed awal berhasil disimpan ke database SQLite.');
  }

  return dbInstance;
}

export async function getDb() {
  if (!dbInstance) {
    return await initDatabase();
  }
  return dbInstance;
}

