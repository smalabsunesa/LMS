import { createClient } from '@supabase/supabase-js';
import { INITIAL_SEEDS, INITIAL_TEACHERS } from './seeds.js';

let sqliteModulePromise = null;
async function getSqliteModule() {
  if (!sqliteModulePromise) {
    sqliteModulePromise = import('./database.js');
  }
  return sqliteModulePromise;
}

async function getDb() {
  const { getDb: openSqliteDb } = await getSqliteModule();
  return await openSqliteDb();
}

let supabaseClient = null;
let supabaseSeeded = false;

function getSupabaseCredentials() {
  const url =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;
  return { url, key };
}

export function isSupabaseConfigured() {
  const { url, key } = getSupabaseCredentials();
  return Boolean(url && key);
}

function getSupabase() {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseClient) {
    const { url, key } = getSupabaseCredentials();
    supabaseClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}

/**
 * Ensures database is ready (seeds initial data if empty)
 */
export async function ensureDatabaseReady() {
  const sb = getSupabase();
  if (!sb) {
    const { initDatabase } = await getSqliteModule();
    await initDatabase();
    return;
  }

  if (supabaseSeeded) return;

  // Auto-seed teachers if empty
  const { count: teacherCount, error: tErr } = await sb
    .from('teachers')
    .select('id', { count: 'exact', head: true });
  if (!tErr && teacherCount === 0) {
    await sb.from('teachers').insert(INITIAL_TEACHERS);
  }

  // Auto-seed materials if empty
  const { count: matCount, error: mErr } = await sb
    .from('materials')
    .select('id', { count: 'exact', head: true });
  if (!mErr && matCount === 0) {
    const teacherBySubject = {
      Biologi: 'Siti Aminah, M.Pd.',
      Sejarah: 'Bambang Pratama, S.Pd.',
      Informatika: 'Dimas Wicaksono, M.Kom.',
    };
    const seedsWithBool = INITIAL_SEEDS.map((s) => ({
      ...s,
      teacher_name: teacherBySubject[s.subject] || null,
      is_published: Boolean(s.is_published),
    }));
    await sb.from('materials').insert(seedsWithBool);
  }

  supabaseSeeded = true;
}

// =========================================================================
// MATERIALS
// =========================================================================

export async function listMaterials({ subject, grade, publishedOnly, search } = {}) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    let query = sb
      .from('materials')
      .select(
        'id, title, subject, grade_level, teacher_name, original_text, level_1, level_2, level_3, is_published, created_at, updated_at'
      )
      .order('created_at', { ascending: false });

    if (subject && subject.trim()) {
      query = query.ilike('subject', subject.trim());
    }
    if (grade && grade.trim()) {
      query = query.ilike('grade_level', `%${grade.trim()}%`);
    }
    if (publishedOnly === 'true' || publishedOnly === true) {
      query = query.eq('is_published', true);
    }

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);

    // Fetch counts for discussions & reflections
    const [{ data: discRows }, { data: reflRows }] = await Promise.all([
      sb.from('discussions').select('material_id'),
      sb.from('reflections').select('material_id'),
    ]);

    const discCounts = {};
    (discRows || []).forEach((r) => {
      discCounts[r.material_id] = (discCounts[r.material_id] || 0) + 1;
    });
    const reflCounts = {};
    (reflRows || []).forEach((r) => {
      reflCounts[r.material_id] = (reflCounts[r.material_id] || 0) + 1;
    });

    let filtered = rows || [];
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.subject.toLowerCase().includes(q) ||
          (r.original_text && r.original_text.toLowerCase().includes(q))
      );
    }

    return filtered.map((r) => ({
      id: r.id,
      title: r.title,
      subject: r.subject,
      grade_level: r.grade_level,
      teacher_name: r.teacher_name,
      is_published: Boolean(r.is_published),
      created_at: r.created_at,
      updated_at: r.updated_at,
      text_length: (r.original_text || '').length,
      excerpt: (r.level_1 || r.level_2 || r.original_text || '').slice(0, 180),
      has_levels: Boolean(r.level_1 && r.level_2 && r.level_3),
      discussions_count: discCounts[r.id] || 0,
      reflections_count: reflCounts[r.id] || 0,
    }));
  }

  // SQLite fallback
  const db = await getDb();
  const conditions = [];
  const params = [];

  if (subject && typeof subject === 'string' && subject.trim()) {
    conditions.push('LOWER(subject) = LOWER(?)');
    params.push(subject.trim());
  }
  if (grade && typeof grade === 'string' && grade.trim()) {
    conditions.push('LOWER(grade_level) LIKE LOWER(?)');
    params.push(`%${grade.trim()}%`);
  }
  if (publishedOnly === 'true' || publishedOnly === true) {
    conditions.push('is_published = 1');
  }
  if (search && typeof search === 'string' && search.trim()) {
    conditions.push(
      '(LOWER(title) LIKE LOWER(?) OR LOWER(subject) LIKE LOWER(?) OR LOWER(original_text) LIKE LOWER(?))'
    );
    const pattern = `%${search.trim()}%`;
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await db.all(
    `SELECT
      id, title, subject, grade_level, teacher_name, is_published, created_at, updated_at,
      length(original_text) AS text_length,
      substr(COALESCE(level_1, level_2, original_text), 1, 180) AS excerpt,
      (CASE WHEN level_1 IS NOT NULL AND level_2 IS NOT NULL AND level_3 IS NOT NULL THEN 1 ELSE 0 END) AS has_levels,
      (SELECT COUNT(*) FROM discussions d WHERE d.material_id = materials.id) AS discussions_count,
      (SELECT COUNT(*) FROM reflections r WHERE r.material_id = materials.id) AS reflections_count
    FROM materials
    ${whereClause}
    ORDER BY created_at DESC`,
    params
  );

  return rows.map((r) => ({
    ...r,
    is_published: Boolean(r.is_published),
    has_levels: Boolean(r.has_levels),
  }));
}

export async function getMaterialById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('materials').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data || null;
  }

  const db = await getDb();
  return await db.get('SELECT * FROM materials WHERE id = ?', [id]);
}

export async function insertMaterial(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb
      .from('materials')
      .insert({
        ...record,
        is_published: Boolean(record.is_published),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const db = await getDb();
  await db.run(
    `INSERT INTO materials (
      id, title, subject, grade_level, original_text,
      level_1, level_2, level_3, glossary_json, discussion_prompts_json, teacher_name,
      is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.title,
      record.subject,
      record.grade_level,
      record.original_text,
      record.level_1,
      record.level_2,
      record.level_3,
      record.glossary_json,
      record.discussion_prompts_json,
      record.teacher_name,
      record.is_published ? 1 : 0,
      record.created_at,
      record.updated_at,
    ]
  );
  return await db.get('SELECT * FROM materials WHERE id = ?', [record.id]);
}

export async function updateMaterialById(id, fields) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb
      .from('materials')
      .update({
        ...fields,
        is_published: Boolean(fields.is_published),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const db = await getDb();
  await db.run(
    `UPDATE materials SET
      title = ?, subject = ?, grade_level = ?, original_text = ?, teacher_name = ?,
      level_1 = ?, level_2 = ?, level_3 = ?, glossary_json = ?, discussion_prompts_json = ?,
      is_published = ?, updated_at = ?
    WHERE id = ?`,
    [
      fields.title,
      fields.subject,
      fields.grade_level,
      fields.original_text,
      fields.teacher_name,
      fields.level_1,
      fields.level_2,
      fields.level_3,
      fields.glossary_json,
      fields.discussion_prompts_json,
      fields.is_published ? 1 : 0,
      fields.updated_at,
      id,
    ]
  );
  return await db.get('SELECT * FROM materials WHERE id = ?', [id]);
}

export async function deleteMaterialById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    await sb.from('discussions').delete().eq('material_id', id);
    await sb.from('reflections').delete().eq('material_id', id);
    const { error } = await sb.from('materials').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await getDb();
  await db.run('DELETE FROM discussions WHERE material_id = ?', [id]);
  await db.run('DELETE FROM reflections WHERE material_id = ?', [id]);
  await db.run('DELETE FROM materials WHERE id = ?', [id]);
}

// =========================================================================
// DISCUSSIONS
// =========================================================================

export async function listDiscussions(materialId) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb
      .from('discussions')
      .select('*')
      .eq('material_id', materialId)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((r) => ({ ...r, is_pinned: Boolean(r.is_pinned) }));
  }

  const db = await getDb();
  const rows = await db.all(
    `SELECT * FROM discussions WHERE material_id = ? ORDER BY is_pinned DESC, created_at ASC`,
    [materialId]
  );
  return rows.map((r) => ({ ...r, is_pinned: Boolean(r.is_pinned) }));
}

export async function insertDiscussion(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb
      .from('discussions')
      .insert({ ...record, is_pinned: false })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { ...data, is_pinned: Boolean(data.is_pinned) };
  }

  const db = await getDb();
  await db.run(
    `INSERT INTO discussions (
      id, material_id, parent_id, author_name, author_role, author_label, content, is_pinned, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      record.id,
      record.material_id,
      record.parent_id,
      record.author_name,
      record.author_role,
      record.author_label,
      record.content,
      record.created_at,
    ]
  );
  const created = await db.get('SELECT * FROM discussions WHERE id = ?', [record.id]);
  return { ...created, is_pinned: Boolean(created.is_pinned) };
}

export async function toggleDiscussionPin(materialId, discussionId) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data: existing, error: fErr } = await sb
      .from('discussions')
      .select('*')
      .eq('id', discussionId)
      .eq('material_id', materialId)
      .maybeSingle();
    if (fErr) throw new Error(fErr.message);
    if (!existing) return null;

    const nextPinned = !Boolean(existing.is_pinned);
    const { error: uErr } = await sb
      .from('discussions')
      .update({ is_pinned: nextPinned })
      .eq('id', discussionId);
    if (uErr) throw new Error(uErr.message);
    return nextPinned;
  }

  const db = await getDb();
  const existing = await db.get(
    'SELECT * FROM discussions WHERE id = ? AND material_id = ?',
    [discussionId, materialId]
  );
  if (!existing) return null;

  const nextPinned = existing.is_pinned ? 0 : 1;
  await db.run('UPDATE discussions SET is_pinned = ? WHERE id = ?', [nextPinned, discussionId]);
  return Boolean(nextPinned);
}

export async function deleteDiscussion(materialId, discussionId) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data: existing } = await sb
      .from('discussions')
      .select('id')
      .eq('id', discussionId)
      .eq('material_id', materialId)
      .maybeSingle();
    if (!existing) return false;

    await sb.from('discussions').delete().eq('parent_id', discussionId);
    const { error } = await sb.from('discussions').delete().eq('id', discussionId);
    if (error) throw new Error(error.message);
    return true;
  }

  const db = await getDb();
  const existing = await db.get(
    'SELECT id FROM discussions WHERE id = ? AND material_id = ?',
    [discussionId, materialId]
  );
  if (!existing) return false;

  await db.run('DELETE FROM discussions WHERE id = ? OR parent_id = ?', [
    discussionId,
    discussionId,
  ]);
  return true;
}

// =========================================================================
// REFLECTIONS
// =========================================================================

export async function listReflections(materialId) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb
      .from('reflections')
      .select('*')
      .eq('material_id', materialId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }

  const db = await getDb();
  return await db.all(
    'SELECT * FROM reflections WHERE material_id = ? ORDER BY created_at DESC',
    [materialId]
  );
}

export async function insertReflection(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('reflections').insert(record).select().single();
    if (error) throw new Error(error.message);
    return data;
  }

  const db = await getDb();
  await db.run(
    `INSERT INTO reflections (
      id, material_id, student_name, student_class, used_level,
      understanding_score, learned_summary, confusion_note, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.material_id,
      record.student_name,
      record.student_class,
      record.used_level,
      record.understanding_score,
      record.learned_summary,
      record.confusion_note,
      record.created_at,
    ]
  );
  return await db.get('SELECT * FROM reflections WHERE id = ?', [record.id]);
}

// =========================================================================
// TEACHERS
// =========================================================================

export async function listTeachers() {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const [{ data: teachers, error: tErr }, { data: matRows, error: mErr }] = await Promise.all([
      sb.from('teachers').select('*').order('subject', { ascending: true }).order('name', { ascending: true }),
      sb.from('materials').select('subject'),
    ]);
    if (tErr) throw new Error(tErr.message);
    if (mErr) throw new Error(mErr.message);

    const countMap = {};
    (matRows || []).forEach((r) => {
      const k = (r.subject || '').toLowerCase();
      countMap[k] = (countMap[k] || 0) + 1;
    });

    return (teachers || []).map((t) => ({
      ...t,
      materials_count: countMap[(t.subject || '').toLowerCase()] || 0,
    }));
  }

  const db = await getDb();
  const teachers = await db.all('SELECT * FROM teachers ORDER BY subject ASC, name ASC');
  const subjectCounts = await db.all(
    'SELECT subject, COUNT(*) as count FROM materials GROUP BY subject'
  );
  const countMap = {};
  subjectCounts.forEach((row) => {
    countMap[row.subject.toLowerCase()] = row.count;
  });

  return teachers.map((t) => ({
    ...t,
    materials_count: countMap[t.subject?.toLowerCase()] || 0,
  }));
}

export async function getTeacherById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('teachers').select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    return data || null;
  }

  const db = await getDb();
  return await db.get('SELECT * FROM teachers WHERE id = ?', [id]);
}

export async function insertTeacher(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb.from('teachers').insert(record).select().single();
    if (error) throw new Error(error.message);
    return data;
  }

  const db = await getDb();
  await db.run(
    `INSERT INTO teachers (id, name, nip, subject, email, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.name,
      record.nip,
      record.subject,
      record.email,
      record.status,
      record.created_at,
      record.updated_at,
    ]
  );
  return await db.get('SELECT * FROM teachers WHERE id = ?', [record.id]);
}

export async function updateTeacherById(id, fields) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { data, error } = await sb
      .from('teachers')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const db = await getDb();
  await db.run(
    `UPDATE teachers SET name = ?, nip = ?, subject = ?, email = ?, status = ?, updated_at = ?
     WHERE id = ?`,
    [
      fields.name,
      fields.nip,
      fields.subject,
      fields.email,
      fields.status,
      fields.updated_at,
      id,
    ]
  );
  return await db.get('SELECT * FROM teachers WHERE id = ?', [id]);
}

export async function deleteTeacherById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();

  if (sb) {
    const { error } = await sb.from('teachers').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const db = await getDb();
  await db.run('DELETE FROM teachers WHERE id = ?', [id]);
}

