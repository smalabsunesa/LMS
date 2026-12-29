import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import AdminDashboard from './components/AdminDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import StudentDashboard from './components/StudentDashboard';
import BookDirectory from './components/BookDirectory';
import LevelToolbar from './components/LevelToolbar';
import ReaderView from './components/ReaderView';
import MaterialFormModal from './components/MaterialFormModal';
import { PRESETS } from './data/presets';
import { getCachedLeveling, setCachedLeveling, hashText } from './utils/textUtils';
import { AlertCircle, CheckCircle2, Sparkles, RefreshCw } from 'lucide-react';

export default function App() {
  // Role: 'admin', 'guru' (default), or 'siswa'
  const [currentRole, setCurrentRole] = useState(() => {
    try {
      return localStorage.getItem('bukateks_active_role') || 'guru';
    } catch {
      return 'guru';
    }
  });

  // View: 'dashboard' (default) or 'reader'
  const [currentView, setCurrentView] = useState(() => {
    try {
      return localStorage.getItem('bukateks_active_view') || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });

  // Teachers from database
  const [teachers, setTeachers] = useState([]);
  const [currentTeacher, setCurrentTeacher] = useState(() => {
    try {
      const saved = localStorage.getItem('bukateks_active_teacher');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Materials from database
  const [materials, setMaterials] = useState([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(true);

  // Active material currently being read in ReaderView
  const [activeMaterial, setActiveMaterial] = useState(() => {
    try {
      const saved = localStorage.getItem('bukateks_active_material');
      return saved ? JSON.parse(saved) : PRESETS[0];
    } catch {
      return PRESETS[0];
    }
  });

  // Active level in ReaderView: 'asli', 'level_1', 'level_2', 'level_3'
  const [currentLevel, setCurrentLevel] = useState(() => {
    try {
      return localStorage.getItem('bukateks_active_level') || 'asli';
    } catch {
      return 'asli';
    }
  });

  // Modals & Status
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [createModalOptions, setCreateModalOptions] = useState({
    defaultSubject: 'Biologi',
    defaultTeacherName: '',
  });
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [isLoadingLeveling, setIsLoadingLeveling] = useState(false);
  const [notification, setNotification] = useState(null);
  const [healthInfo, setHealthInfo] = useState(null);

  // Persist role & view
  useEffect(() => {
    try {
      localStorage.setItem('bukateks_active_role', currentRole);
    } catch {}
  }, [currentRole]);

  useEffect(() => {
    try {
      localStorage.setItem('bukateks_active_view', currentView);
    } catch {}
  }, [currentView]);

  useEffect(() => {
    try {
      localStorage.setItem('bukateks_active_material', JSON.stringify(activeMaterial));
    } catch {}
  }, [activeMaterial]);

  useEffect(() => {
    try {
      localStorage.setItem('bukateks_active_level', currentLevel);
    } catch {}
  }, [currentLevel]);

  useEffect(() => {
    try {
      if (currentTeacher) {
        localStorage.setItem('bukateks_active_teacher', JSON.stringify(currentTeacher));
      }
    } catch {}
  }, [currentTeacher]);

  // Fetch teachers list from database
  const fetchTeachers = async () => {
    try {
      const res = await fetch('/api/teachers');
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        setTeachers(data.data);
        // Default currentTeacher to first teacher if not set or not matching
        setCurrentTeacher((prev) => {
          if (prev && data.data.some((t) => t.id === prev.id)) {
            // Keep updated data for active teacher
            return data.data.find((t) => t.id === prev.id);
          }
          return data.data[0] || null;
        });
      }
    } catch (err) {
      console.warn('Gagal memuat data guru:', err);
    }
  };

  // Fetch materials list from SQLite database
  const fetchMaterials = async () => {
    try {
      setIsLoadingMaterials(true);
      const res = await fetch('/api/materials');
      const data = await res.json();
      if (res.ok && data.success) {
        setMaterials(data.data || []);
      }
    } catch (err) {
      console.warn('Gagal memuat materi dari database SQLite:', err);
    } finally {
      setIsLoadingMaterials(false);
    }
  };

  // Check health and load materials & teachers on mount
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setHealthInfo(data))
      .catch((err) => {
        console.warn('Backend server belum merespon:', err.message);
        setHealthInfo({ apiKeyConfigured: false, status: 'unreachable' });
      });

    fetchMaterials();
    fetchTeachers();
  }, []);

  // Show temporary notification toast/banner
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Load complete single material and switch to Reader View
  const handleOpenReader = async (materialId) => {
    try {
      // First check if it's already in the loaded list or cached
      const res = await fetch(`/api/materials/${materialId}`);
      const data = await res.json();

      if (res.ok && data.success && data.data) {
        const item = data.data;
        setActiveMaterial(item);
        // If levels are ready, default to 'level_1' for students or keep level
        if (item.level_1) {
          setCurrentLevel('level_1');
        } else {
          setCurrentLevel('asli');
        }
        setCurrentView('reader');
      } else {
        throw new Error(data.error || 'Materi tidak ditemukan.');
      }
    } catch (err) {
      console.error('Error opening material reader:', err);
      showNotification(err.message, 'error');
    }
  };

  // Toggle publication status (Guru)
  const handleTogglePublish = async (materialId, nextPublished) => {
    try {
      const res = await fetch(`/api/materials/${materialId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: nextPublished }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      // Update local materials array
      setMaterials((prev) =>
        prev.map((m) =>
          m.id === materialId ? { ...m, is_published: nextPublished } : m
        )
      );

      showNotification(
        nextPublished
          ? 'Materi berhasil ditayangkan ke katalog siswa.'
          : 'Materi disimpan sebagai draf.',
        'info'
      );
    } catch (err) {
      showNotification(err.message || 'Gagal mengubah status tayang.', 'error');
    }
  };

  // Regenerate / Generate AI levels (Guru)
  const handleRegenerateAiLevels = async (materialId) => {
    try {
      showNotification('Gemini 3.8 Flash sedang mengenerate 3 variasi level...', 'info');
      const res = await fetch(`/api/materials/${materialId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regenerateLevels: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      // Refresh list
      await fetchMaterials();

      if (activeMaterial?.id === materialId) {
        setActiveMaterial(data.data);
      }

      showNotification(
        'Berhasil mengenerate 3 tingkatan bacaan AI dan glosarium istilah!',
        'success'
      );
    } catch (err) {
      showNotification(err.message || 'Gagal mengenerate level AI.', 'error');
    }
  };

  // Delete material (Guru / Admin)
  const handleDeleteMaterial = async (materialId, title) => {
    const targetTitle =
      title || materials.find((m) => m.id === materialId)?.title || 'materi ini';
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus materi "${targetTitle}" dari database?`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/materials/${materialId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      setMaterials((prev) => prev.filter((m) => m.id !== materialId));
      showNotification(`Materi "${targetTitle}" berhasil dihapus.`, 'info');

      // If active material was deleted, return to dashboard
      if (activeMaterial?.id === materialId) {
        setCurrentView('dashboard');
      }
    } catch (err) {
      showNotification(err.message || 'Gagal menghapus materi.', 'error');
    }
  };

  // Open Create Modal with optional subject preset
  const handleOpenCreateModal = (options = {}) => {
    setEditingMaterial(null);
    setCreateModalOptions({
      defaultSubject: options.defaultSubject || (currentRole === 'guru' ? currentTeacher?.subject : 'Biologi') || 'Biologi',
      defaultTeacherName: options.defaultTeacherName || (currentRole === 'guru' ? currentTeacher?.name : '') || '',
    });
    setIsFormModalOpen(true);
  };

  // Save or update teacher (Admin)
  const handleSaveTeacher = async (teacherData) => {
    const isEdit = Boolean(teacherData.id);
    const url = isEdit ? `/api/teachers/${teacherData.id}` : '/api/teachers';
    const method = isEdit ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(teacherData),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Gagal menyimpan data guru.');
    }

    await fetchTeachers();
    showNotification(
      isEdit
        ? `Data guru ${teacherData.name} berhasil diperbarui.`
        : `Guru ${teacherData.name} (${teacherData.subject}) berhasil didaftarkan!`,
      'success'
    );
  };

  // Delete teacher (Admin)
  const handleDeleteTeacher = async (teacherId) => {
    const teacher = teachers.find((t) => t.id === teacherId);
    const confirmed = window.confirm(
      `Apakah Anda yakin ingin menghapus data guru ${teacher?.name || ''}?`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/teachers/${teacherId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);

      setTeachers((prev) => {
        const remaining = prev.filter((t) => t.id !== teacherId);
        if (currentTeacher?.id === teacherId) {
          setCurrentTeacher(remaining[0] || null);
        }
        return remaining;
      });
      showNotification('Data guru berhasil dihapus.', 'info');
    } catch (err) {
      showNotification(err.message || 'Gagal menghapus data guru.', 'error');
    }
  };

  // Open Edit Modal for a material
  const handleOpenEditModal = async (material) => {
    // Fetch fresh detail
    try {
      const res = await fetch(`/api/materials/${material.id}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setEditingMaterial(data.data);
      } else {
        setEditingMaterial(material);
      }
    } catch {
      setEditingMaterial(material);
    }
    setIsFormModalOpen(true);
  };

  // Material saved callback from modal
  const handleMaterialSaved = async (savedData, action) => {
    await fetchMaterials();
    showNotification(
      action === 'create'
        ? 'Materi baru berhasil disimpan ke database.'
        : 'Perubahan materi berhasil diperbarui.',
      'success'
    );
    if (savedData && (action === 'create' || activeMaterial?.id === savedData.id)) {
      setActiveMaterial(savedData);
    }
  };

  // Check if active material has AI levels (single text or subchapters)
  const hasSubchapters = Array.isArray(activeMaterial.subchapters) && activeMaterial.subchapters.length > 0;
  const hasDbLevels = hasSubchapters
    ? activeMaterial.subchapters.some((sc) => sc.level_1 && sc.level_2 && sc.level_3)
    : Boolean(activeMaterial.level_1 && activeMaterial.level_2 && activeMaterial.level_3);

  // Check local cache for fallback
  const currentSubject = activeMaterial.subject || 'Umum';
  const originalText = activeMaterial.original_text || activeMaterial.text || '';
  const cachedResult = getCachedLeveling(currentSubject, originalText);
  const isLeveled = hasDbLevels || Boolean(cachedResult);

  // Determine current display text based on active level
  let displayText = originalText;
  if (currentLevel === 'level_1') {
    displayText = activeMaterial.level_1 || cachedResult?.level_1 || originalText;
  } else if (currentLevel === 'level_2') {
    displayText = activeMaterial.level_2 || cachedResult?.level_2 || originalText;
  } else if (currentLevel === 'level_3') {
    displayText = activeMaterial.level_3 || cachedResult?.level_3 || originalText;
  }

  // Active glossary
  const activeGlossary =
    activeMaterial.glossary && activeMaterial.glossary.length > 0
      ? activeMaterial.glossary
      : cachedResult?.glossary || [];

  // Trigger leveling from ReaderView toolbar (if text hasn't been leveled)
  const handleTriggerLeveling = async () => {
    setIsLoadingLeveling(true);
    try {
      if (activeMaterial.id) {
        // Use PUT /api/materials/:id with regenerateLevels
        const res = await fetch(`/api/materials/${activeMaterial.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ regenerateLevels: true }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error);

        setActiveMaterial(data.data);
        await fetchMaterials();
        setCurrentLevel('level_1');
        showNotification('Teks berhasil disesuaikan ke 3 level oleh AI!', 'success');
      } else {
        // Fallback to standalone POST /api/level-text
        const res = await fetch('/api/level-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: originalText,
            subject: currentSubject,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error);

        setCachedLeveling(currentSubject, originalText, data.data);
        setActiveMaterial((prev) => ({
          ...prev,
          level_1: data.data.level_1,
          level_2: data.data.level_2,
          level_3: data.data.level_3,
          glossary: data.data.glossary,
        }));
        setCurrentLevel('level_1');
        showNotification('Teks berhasil disesuaikan ke 3 level oleh AI!', 'success');
      }
    } catch (err) {
      showNotification(err.message || 'Gagal menyesuaikan teks.', 'error');
    } finally {
      setIsLoadingLeveling(false);
    }
  };

  // Handle level change in toolbar
  const handleSelectLevel = (levelId) => {
    if (levelId === 'asli') {
      setCurrentLevel('asli');
      return;
    }
    if (!isLeveled) {
      setCurrentLevel(levelId);
      handleTriggerLeveling();
      return;
    }
    setCurrentLevel(levelId);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-indigo-100 selection:text-indigo-900">
      {/* Top Navigation Bar with Role Switcher (Admin, Guru, Siswa) */}
      <Navbar
        currentRole={currentRole}
        onChangeRole={(newRole) => {
          setCurrentRole(newRole);
          setCurrentView('dashboard');
        }}
        currentTeacher={currentTeacher}
        currentView={currentView}
        onBackToDashboard={() => setCurrentView('dashboard')}
        onOpenBookDirectory={() => setCurrentView('books')}
        onOpenCreateMaterial={() => handleOpenCreateModal()}
        healthInfo={healthInfo}
      />

      {/* Main Content Area */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ${
          currentView === 'reader' ? 'max-w-[1440px]' : 'max-w-7xl'
        }`}
      >
        {/* Floating Notification Toast */}
        {notification && (
          <div
            className={`mb-6 p-4 rounded-2xl flex items-center justify-between gap-3 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200 border ${
              notification.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : notification.type === 'info'
                ? 'bg-blue-50 border-blue-200 text-blue-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              {notification.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-xs opacity-60 hover:opacity-100 cursor-pointer font-bold px-2 py-0.5"
            >
              ✕
            </button>
          </div>
        )}

        {/* Server Unreachable / API Key Missing Alert */}
        {healthInfo && healthInfo.status === 'unreachable' ? (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200/90 text-rose-900 flex items-start gap-3 shadow-xs">
            <AlertCircle className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
            <div className="text-xs sm:text-sm">
              <p className="font-semibold text-rose-950 mb-0.5">
                Server API backend tidak dapat dijangkau (/api/health gagal)
              </p>
              <p className="text-rose-800 leading-relaxed">
                Periksa logs runtime pada dashboard Vercel (atau pastikan server backend lokal berjalan) serta pastikan variabel <code className="px-1.5 py-0.5 rounded bg-rose-100 font-mono text-xs">SUPABASE_URL</code> dan <code className="px-1.5 py-0.5 rounded bg-rose-100 font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</code> sudah terpasang.
              </p>
            </div>
          </div>
        ) : (
          healthInfo &&
          !healthInfo.apiKeyConfigured && (
            <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200/90 text-amber-900 flex items-start gap-3 shadow-xs">
              <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm">
                <p className="font-semibold text-amber-950 mb-0.5">
                  GEMINI_API_KEY belum terkonfigurasi di server
                </p>
                <p className="text-amber-800 leading-relaxed">
                  Tambahkan <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-xs">GEMINI_API_KEY=AIzaSy...</code> pada file <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono text-xs">.env</code> atau Environment Variables Vercel untuk mengaktifkan fitur penyesuaian level AI otomatis.
                </p>
              </div>
            </div>
          )
        )}

        {/* VIEW 1: DASHBOARD VIEW (Admin vs Guru vs Siswa) */}
        {currentView === 'dashboard' && (
          <>
            {currentRole === 'admin' ? (
              <AdminDashboard
                materials={materials}
                teachers={teachers}
                isLoading={isLoadingMaterials}
                healthInfo={healthInfo}
                onOpenCreateMaterial={() => handleOpenCreateModal()}
                onOpenEditMaterial={handleOpenEditModal}
                onOpenReader={handleOpenReader}
                onTogglePublish={handleTogglePublish}
                onRegenerateAiLevels={handleRegenerateAiLevels}
                onDeleteMaterial={handleDeleteMaterial}
                onSaveTeacher={handleSaveTeacher}
                onDeleteTeacher={handleDeleteTeacher}
                onSelectTeacherRole={(selectedTeacher) => {
                  setCurrentTeacher(selectedTeacher);
                  setCurrentRole('guru');
                  setCurrentView('dashboard');
                }}
              />
            ) : currentRole === 'guru' ? (
              <TeacherDashboard
                materials={materials}
                teachers={teachers}
                currentTeacher={currentTeacher}
                onSwitchTeacher={(selectedTeacher) => setCurrentTeacher(selectedTeacher)}
                isLoading={isLoadingMaterials}
                onOpenCreateModal={(opts) => handleOpenCreateModal(opts)}
                onOpenEditModal={handleOpenEditModal}
                onOpenReader={handleOpenReader}
                onTogglePublish={handleTogglePublish}
                onRegenerateAiLevels={handleRegenerateAiLevels}
                onDeleteMaterial={handleDeleteMaterial}
              />
            ) : (
              <StudentDashboard
                materials={materials}
                isLoading={isLoadingMaterials}
                onSelectMaterial={handleOpenReader}
              />
            )}
          </>
        )}

        {/* VIEW 2: READER VIEW (Halaman Baca Materi Pelajaran) */}
        {currentView === 'reader' && (
          <div className="w-full mx-auto space-y-6">
            {/* Text Leveler Toolbar */}
            <LevelToolbar
              currentLevel={currentLevel}
              onSelectLevel={handleSelectLevel}
              onTriggerLeveling={handleTriggerLeveling}
              isLoading={isLoadingLeveling}
              isLeveled={isLeveled}
              isCached={Boolean(cachedResult) || hasDbLevels}
            />

            {/* Reader View Component */}
            <ReaderView
              material={{
                ...activeMaterial,
                text: originalText,
              }}
              currentLevel={currentLevel}
              onSelectLevel={handleSelectLevel}
              displayText={displayText}
              glossary={activeGlossary}
              onOpenEditModal={() => handleOpenEditModal(activeMaterial)}
              onBackToDashboard={() => setCurrentView('dashboard')}
              userRole={currentRole}
              currentTeacher={currentTeacher}
              isLeveled={isLeveled}
            />
          </div>
        )}

        {/* VIEW 3: DIREKTORI BUKU (E-Book PDF Reader) */}
        {currentView === 'books' && (
          <BookDirectory
            userRole={currentRole}
            currentTeacher={currentTeacher}
          />
        )}
      </main>

      {/* Material Form Modal (Create / Edit) */}
      <MaterialFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingMaterial(null);
        }}
        initialData={editingMaterial}
        defaultSubject={createModalOptions.defaultSubject}
        defaultTeacherName={createModalOptions.defaultTeacherName}
        onSaved={handleMaterialSaved}
      />

      {/* Minimal Footer with AI System Status Indicator */}
      <footer className="mt-auto py-5 border-t border-slate-200/80 bg-white/70 backdrop-blur-xs text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div>
            <p className="font-semibold text-slate-700 tracking-tight">
              BukaTeks LMS • AI Text Leveler
            </p>
            <p className="text-[11px] text-slate-400">
              Diferensiasi Pembelajaran Berfokus pada Manajemen & Pembacaan Materi (Kurikulum Merdeka SMA)
            </p>
          </div>

          <div className="flex items-center gap-2">
            {healthInfo ? (
              healthInfo.apiKeyConfigured ? (
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs"
                  title="Koneksi Google Gemini API aktif dan siap menerima permintaan leveling"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>● Sistem AI Siap • {healthInfo.model || 'Gemini 3.8 Flash'}</span>
                </div>
              ) : (
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs"
                  title="GEMINI_API_KEY belum terkonfigurasi pada file .env"
                >
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                  <span>● API Key Belum Terpasang di .env</span>
                </div>
              )
            ) : (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse"></span>
                <span>Memeriksa status AI...</span>
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
