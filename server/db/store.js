import { createClient } from '@supabase/supabase-js';
import { INITIAL_SEEDS, INITIAL_TEACHERS } from './seeds.js';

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
  const { url, key } = getSupabaseCredentials();
  if (!url || !key) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Pastikan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY sudah diatur di Environment Variables.'
    );
  }
  if (!supabaseClient) {
    supabaseClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}

/**
 * Ensures Supabase tables have initial seed data if empty
 */
export async function ensureDatabaseReady() {
  const sb = getSupabase();
  if (supabaseSeeded) return;

  const { count: teacherCount, error: tErr } = await sb
    .from('teachers')
    .select('id', { count: 'exact', head: true });
  if (tErr) throw new Error(`Supabase teachers check failed: ${tErr.message}`);
  if (teacherCount === 0) {
    const { error: tInsErr } = await sb.from('teachers').insert(INITIAL_TEACHERS);
    if (tInsErr) throw new Error(`Supabase teachers seed failed: ${tInsErr.message}`);
  }

  const { count: matCount, error: mErr } = await sb
    .from('materials')
    .select('id', { count: 'exact', head: true });
  if (mErr) throw new Error(`Supabase materials check failed: ${mErr.message}`);
  if (matCount === 0) {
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
    const { error: mInsErr } = await sb.from('materials').insert(seedsWithBool);
    if (mInsErr) throw new Error(`Supabase materials seed failed: ${mInsErr.message}`);
  }

  supabaseSeeded = true;
}

// =========================================================================
// MATERIALS
// =========================================================================

export async function listMaterials({ subject, grade, publishedOnly, search } = {}) {
  await ensureDatabaseReady();
  const sb = getSupabase();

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

export async function getMaterialById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb.from('materials').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data || null;
}

export async function insertMaterial(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();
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

export async function updateMaterialById(id, fields) {
  await ensureDatabaseReady();
  const sb = getSupabase();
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

export async function deleteMaterialById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  await sb.from('discussions').delete().eq('material_id', id);
  await sb.from('reflections').delete().eq('material_id', id);
  const { error } = await sb.from('materials').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// =========================================================================
// DISCUSSIONS
// =========================================================================

export async function listDiscussions(materialId) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb
    .from('discussions')
    .select('*')
    .eq('material_id', materialId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({ ...r, is_pinned: Boolean(r.is_pinned) }));
}

export async function insertDiscussion(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb
    .from('discussions')
    .insert({ ...record, is_pinned: false })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return { ...data, is_pinned: Boolean(data.is_pinned) };
}

export async function toggleDiscussionPin(materialId, discussionId) {
  await ensureDatabaseReady();
  const sb = getSupabase();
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

export async function deleteDiscussion(materialId, discussionId) {
  await ensureDatabaseReady();
  const sb = getSupabase();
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

// =========================================================================
// REFLECTIONS
// =========================================================================

export async function listReflections(materialId) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb
    .from('reflections')
    .select('*')
    .eq('material_id', materialId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function insertReflection(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb.from('reflections').insert(record).select().single();
  if (error) throw new Error(error.message);
  return data;
}

// =========================================================================
// TEACHERS
// =========================================================================

export async function listTeachers() {
  await ensureDatabaseReady();
  const sb = getSupabase();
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

export async function getTeacherById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb.from('teachers').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data || null;
}

export async function insertTeacher(record) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb.from('teachers').insert(record).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateTeacherById(id, fields) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { data, error } = await sb
    .from('teachers')
    .update(fields)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteTeacherById(id) {
  await ensureDatabaseReady();
  const sb = getSupabase();
  const { error } = await sb.from('teachers').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
