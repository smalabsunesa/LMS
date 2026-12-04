import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  Pin,
  Trash2,
  CornerDownRight,
  Sparkles,
  User,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const STUDENT_PROFILE_KEY = 'bukateks_student_profile';

export function getSavedStudentProfile() {
  try {
    const raw = localStorage.getItem(STUDENT_PROFILE_KEY);
    return raw ? JSON.parse(raw) : { name: '', studentClass: '' };
  } catch {
    return { name: '', studentClass: '' };
  }
}

export function saveStudentProfile(profile) {
  try {
    localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(profile));
  } catch {}
}

export default function DiscussionPanel({
  materialId,
  subject,
  discussionPrompts = [],
  userRole = 'siswa',
  currentTeacher = null,
}) {
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [studentProfile, setStudentProfile] = useState(getSavedStudentProfile);
  const [newContent, setNewContent] = useState('');
  const [replyTo, setReplyTo] = useState(null); // { id, author_name }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isStaff = userRole === 'guru' || userRole === 'admin';

  const fetchDiscussions = async () => {
    if (!materialId) return;
    try {
      setIsLoading(true);
      const res = await fetch(`/api/materials/${materialId}/discussions`);
      const data = await res.json();
      if (res.ok && data.success) {
        setComments(data.data || []);
      }
    } catch (err) {
      console.warn('Gagal memuat diskusi:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscussions();
    setReplyTo(null);
    setErrorMsg('');
  }, [materialId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const authorName =
      userRole === 'guru'
        ? currentTeacher?.name || `Guru ${subject}`
        : userRole === 'admin'
        ? 'Admin Kurikulum'
        : studentProfile.name.trim();

    if (!authorName) {
      setErrorMsg('Silakan isi Nama Lengkap kamu terlebih dahulu sebelum mengirim tanggapan.');
      return;
    }

    if (!newContent.trim()) {
      setErrorMsg('Isi tanggapan diskusi tidak boleh kosong.');
      return;
    }

    if (userRole === 'siswa') {
      saveStudentProfile(studentProfile);
    }

    const authorLabel =
      userRole === 'guru'
        ? `Guru ${currentTeacher?.subject || subject}`
        : userRole === 'admin'
        ? 'Admin'
        : studentProfile.studentClass.trim() || 'Siswa';

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/materials/${materialId}/discussions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_id: replyTo?.id || null,
          author_name: authorName,
          author_role: userRole,
          author_label: authorLabel,
          content: newContent.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal mengirim komentar.');
      }

      setComments((prev) => [...prev, data.data]);
      setNewContent('');
      setReplyTo(null);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mengirim tanggapan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePin = async (discussionId) => {
    try {
      const res = await fetch(
        `/api/materials/${materialId}/discussions/${discussionId}/pin`,
        { method: 'PATCH' }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setComments((prev) =>
          prev
            .map((c) => (c.id === discussionId ? { ...c, is_pinned: data.is_pinned } : c))
            .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
        );
      }
    } catch (err) {
      console.warn('Gagal mengubah pin:', err);
    }
  };

  const handleDelete = async (discussionId) => {
    if (!window.confirm('Hapus komentar diskusi ini?')) return;
    try {
      const res = await fetch(`/api/materials/${materialId}/discussions/${discussionId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setComments((prev) =>
          prev.filter((c) => c.id !== discussionId && c.parent_id !== discussionId)
        );
      }
    } catch (err) {
      console.warn('Gagal menghapus komentar:', err);
    }
  };

  // Group top-level comments and replies
  const topLevelComments = comments.filter((c) => !c.parent_id);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parent_id) {
      if (!acc[c.parent_id]) acc[c.parent_id] = [];
      acc[c.parent_id].push(c);
    }
    return acc;
  }, {});

  const formatTime = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <section className="mt-10 pt-8 border-t border-slate-200 space-y-5">
      {/* Section Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                Tahap 2
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Ruang Diskusi Materi
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Diskusikan pemahamanmu bersama teman sekelas dan guru {subject}.
            </p>
          </div>
        </div>

        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
          {comments.length} Tanggapan
        </span>
      </div>

      {/* Discussion Prompts Card */}
      {discussionPrompts && discussionPrompts.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-50/90 to-violet-50/70 border border-indigo-200/80 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Pertanyaan Pemantik Diskusi (Pilih salah satu untuk ditanggapi):</span>
          </div>
          <ol className="space-y-1.5 pl-5 list-decimal text-xs sm:text-sm text-indigo-950/90 leading-relaxed">
            {discussionPrompts.map((prompt, idx) => (
              <li key={idx} className="font-medium">
                {prompt}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Composer Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-3"
      >
        {/* Student Identity Row (if student role) */}
        {userRole === 'siswa' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Nama Siswa *
              </label>
              <input
                type="text"
                placeholder="Contoh: Andi Pratama"
                value={studentProfile.name}
                onChange={(e) =>
                  setStudentProfile((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Kelas (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: XI IPA 2"
                value={studentProfile.studentClass}
                onChange={(e) =>
                  setStudentProfile((prev) => ({ ...prev, studentClass: e.target.value }))
                }
                className="w-full px-3 py-1.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100 w-fit">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>
              Mengirim sebagai:{' '}
              {userRole === 'guru'
                ? `${currentTeacher?.name || 'Guru'} (Guru ${currentTeacher?.subject || subject})`
                : 'Admin Kurikulum'}
            </span>
          </div>
        )}

        {replyTo && (
          <div className="flex items-center justify-between text-xs bg-white px-3 py-1.5 rounded-xl border border-indigo-200 text-indigo-800">
            <span className="flex items-center gap-1.5">
              <CornerDownRight className="w-3.5 h-3.5 text-indigo-500" />
              Membalas tanggapan <strong>{replyTo.author_name}</strong>
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
            >
              ✕ Batal
            </button>
          </div>
        )}

        <div>
          <textarea
            rows={3}
            placeholder={
              replyTo
                ? `Tulis balasan untuk ${replyTo.author_name}...`
                : 'Tulis jawaban pemantik, pendapat, atau pertanyaanmu tentang materi ini...'
            }
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
          />
        </div>

        {errorMsg && (
          <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Mengirim...' : 'Kirim Tanggapan'}</span>
          </button>
        </div>
      </form>

      {/* Discussion Threads */}
      {isLoading ? (
        <div className="text-center py-6 text-xs text-slate-400">
          Memuat tanggapan diskusi...
        </div>
      ) : topLevelComments.length === 0 ? (
        <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-slate-200 bg-white">
          <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            Belum ada tanggapan diskusi
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            Jadilah yang pertama menjawab pertanyaan pemantik di atas!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {topLevelComments.map((comment) => {
            const replies = repliesByParent[comment.id] || [];
            const isCommentStaff =
              comment.author_role === 'guru' || comment.author_role === 'admin';

            return (
              <div
                key={comment.id}
                className={`p-4 rounded-2xl border transition-all ${
                  comment.is_pinned
                    ? 'bg-emerald-50/50 border-emerald-200 shadow-2xs'
                    : 'bg-white border-slate-200/90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        isCommentStaff
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {comment.author_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                          {comment.author_name}
                        </span>
                        {comment.author_label && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isCommentStaff
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {comment.author_label}
                          </span>
                        )}
                        {comment.is_pinned && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            Terverifikasi Guru
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {formatTime(comment.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Staff/Reply Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setReplyTo({ id: comment.id, author_name: comment.author_name })}
                      className="px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                    >
                      Balas
                    </button>
                    {isStaff && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleTogglePin(comment.id)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            comment.is_pinned
                              ? 'text-emerald-600 bg-emerald-100'
                              : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title="Tandai sebagai jawaban terverifikasi"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(comment.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus komentar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="mt-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {comment.content}
                </p>

                {/* Nested Replies */}
                {replies.length > 0 && (
                  <div className="mt-3 pl-4 sm:pl-6 border-l-2 border-slate-200 space-y-2.5">
                    {replies.map((reply) => {
                      const isReplyStaff =
                        reply.author_role === 'guru' || reply.author_role === 'admin';
                      return (
                        <div
                          key={reply.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-100"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-slate-800">
                                {reply.author_name}
                              </span>
                              {reply.author_label && (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    isReplyStaff
                                      ? 'bg-indigo-100 text-indigo-800'
                                      : 'bg-white text-slate-600 border border-slate-200'
                                  }`}
                                >
                                  {reply.author_label}
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400">
                                • {formatTime(reply.created_at)}
                              </span>
                            </div>

                            {isStaff && (
                              <button
                                type="button"
                                onClick={() => handleDelete(reply.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer"
                                title="Hapus balasan"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                            {reply.content}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

