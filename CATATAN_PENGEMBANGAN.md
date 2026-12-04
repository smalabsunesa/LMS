# Catatan Pengembangan & Pemeliharaan — BukaTeks LMS

Dokumen ini adalah panduan teknis ringkas untuk memudahkan pemeliharaan, perbaikan bug, dan penambahan fitur baru pada aplikasi **BukaTeks LMS (AI Text Leveler)** di masa mendatang.

---

## 1. Ringkasan Stack & Arsitektur

- **Frontend**: React 19 + Vite 8 + Tailwind CSS v4 + Lucide Icons (`client/`)
- **Backend**: Node.js (ESM) + Express 5 (`server/`)
- **Database**: SQLite lokal via driver `sqlite` + `sqlite3` (disimpan di `data/bukateks.db` dengan mode WAL)
- **AI Engine**: Google Gemini API (`@google/genai`), model default `gemini-3.8-flash`, `temperature: 0.25`, output JSON terstruktur (`responseSchema`)

### Perintah Penting
Jalankan dari root proyek (`d:\LMS Text Leveler`):
- `npm run dev` — Menjalankan backend (`http://localhost:5000`) dan frontend (`http://localhost:5173`) bersamaan.
- `npm run build` — Mem-build bundle produksi frontend ke `client/dist`.
- `npm start` — Menjalankan server backend saja (`server/server.js`).

> **Catatan `node --watch`:** Di `server/package.json`, script `dev` memakai `--watch-path=server.js --watch-path=routes --watch-path=services --watch-path=db` dan database diletakkan di `data/bukateks.db` (di luar folder `server/`) agar penulisan WAL SQLite tidak memicu restart server terus-menerus.

---

## 2. Peta Struktur File Utama

### Backend (`server/`)
| File | Tanggung Jawab |
| :--- | :--- |
| `server/server.js` | Entry point Express, CORS, `/api/health`, `/api/level-text`, dan mounting router `/api/materials` & `/api/teachers`. |
| `server/db/database.js` | Inisialisasi koneksi SQLite, pembuatan tabel, migrasi kolom (`ALTER TABLE` aman), dan auto-seed data awal. |
| `server/db/seeds.js` | Data awal: 3 materi lengkap (`INITIAL_SEEDS`: Biologi, Sejarah, Informatika) dan 6 profil guru (`INITIAL_TEACHERS`). |
| `server/services/aiLeveler.js` | Integrasi Gemini API: menghasilkan `level_1`, `level_2`, `level_3`, `glossary`, dan `discussion_prompts` dengan retry otomatis jika terjadi error transient `503`. |
| `server/routes/materials.js` | CRUD `/api/materials`, plus sub-endpoint `/discussions` dan `/reflections`. |
| `server/routes/teachers.js` | CRUD `/api/teachers` untuk manajemen guru mata pelajaran di Dashboard Admin. |

### Frontend (`client/src/`)
| File | Tanggung Jawab |
| :--- | :--- |
| `client/src/App.jsx` | State global (`currentRole`: `admin`/`guru`/`siswa`, `currentView`: `dashboard`/`reader`, `currentTeacher`, `activeMaterial`), fetch API, notifikasi, dan modal form. |
| `client/src/components/Navbar.jsx` | Header sticky dengan pengalih 3 peran (`Admin`, `Guru [Mapel]`, `Siswa`), tombol kembali dari Reader, dan indikator status Gemini API. |
| `client/src/components/AdminDashboard.jsx` | Portal Admin: metrik sekolah, manajemen penugasan guru per mapel, tabel seluruh materi, dan status sistem/AI. |
| `client/src/components/TeacherDashboard.jsx` | Portal Guru per Mata Pelajaran: statistik mapel, filter materi sendiri/semua mapel, toggle publikasi, regenerate AI, dan modal **Rekap Refleksi Siswa**. |
| `client/src/components/StudentDashboard.jsx` | Portal Siswa: halaman utama berupa **Kartu Mata Pelajaran** (dengan filter rumpun & pencarian cepat), lalu *drill-down* ke daftar materi per mapel. |
| `client/src/components/ReaderView.jsx` | Pembaca materi dengan **3 Tab Tahap Belajar** (`1. Baca Materi`, `2. Ruang Diskusi`, `3. Refleksi Penutup`), pengatur font (`A-`/`A`/`A+`), TTS Bahasa Indonesia, dan salin teks. |
| `client/src/components/LevelToolbar.jsx` | Pemilih tingkat bacaan (`Asli`, `Level 1`, `Level 2`, `Level 3`) + badge cache. |
| `client/src/components/GlossarySection.jsx` | Panel glosarium istilah dengan pencarian real-time dan tombol salin. |
| `client/src/components/DiscussionPanel.jsx` | Ruang diskusi materi: pertanyaan pemantik, utas komentar, balasan bertingkat, pin verifikasi guru, dan hapus komentar. |
| `client/src/components/ReflectionPanel.jsx` | Jurnal refleksi penutup siswa (skor 1–5, level pilihan, intisari, dan catatan kebingungan). |
| `client/src/components/MaterialFormModal.jsx` | Modal tambah/edit materi (termasuk preset contoh, edit pertanyaan pemantik diskusi, dan opsi auto-generate AI). |
| `client/src/data/presets.js` | Daftar konstan `SUBJECTS`, `GRADE_LEVELS`, dan `PRESETS`. |
| `client/src/utils/textUtils.js` | Helper `SUBJECT_CONFIG` (ikon, gradien, warna per mapel), cache `localStorage`, pembersih Markdown (`cleanMarkdown`), penghitung kata, dan estimasi waktu baca. |

> **Catatan komponen lama:** `client/src/components/MaterialInputModal.jsx` adalah sisa versi awal sebelum terhubung ke SQLite dan saat ini tidak lagi dipakai di `App.jsx` (digantikan oleh `MaterialFormModal.jsx`).

---

## 3. Skema Database SQLite (`data/bukateks.db`)

1. **`materials`**: `id`, `title`, `subject`, `grade_level`, `original_text`, `level_1`, `level_2`, `level_3`, `glossary_json`, `discussion_prompts_json`, `teacher_name`, `is_published`, `created_at`, `updated_at`.
2. **`teachers`**: `id`, `name`, `nip`, `subject`, `email`, `status`, `created_at`, `updated_at`.
3. **`discussions`**: `id`, `material_id`, `parent_id`, `author_name`, `author_role`, `author_label`, `content`, `is_pinned`, `created_at`.
4. **`reflections`**: `id`, `material_id`, `student_name`, `student_class`, `used_level`, `understanding_score`, `learned_summary`, `confusion_note`, `created_at`.

### Cara Aman Menambah Kolom Baru
Database sudah memiliki data aktif di `data/bukateks.db`. Jika menambah kolom baru pada tabel yang sudah ada:
- Tambahkan kolom di `CREATE TABLE IF NOT EXISTS ...` pada `server/db/database.js`.
- Tambahkan juga perintah `ALTER TABLE <tabel> ADD COLUMN <kolom> <tipe>;` di dalam blok `try { ... } catch {}` pada `initDatabase()` agar database lama tetap kompatibel tanpa perlu menghapus `data/bukateks.db`.

---

## 4. Daftar Endpoint REST API

- `GET /api/health` — Cek status server, model AI, dan ketersediaan `GEMINI_API_KEY`.
- `POST /api/level-text` — Penyesuaian teks standalone (maksimal `15.000` karakter).
- `GET /api/materials` — Daftar materi (mendukung `?subject=`, `?grade=`, `?publishedOnly=true`, `?search=`).
- `GET /api/materials/:id` — Detail materi lengkap beserta `glossary` dan `discussion_prompts`.
- `POST /api/materials` — Buat materi baru (jika `autoGenerateLevels: true`, otomatis memanggil Gemini AI).
- `PUT /api/materials/:id` — Edit materi, status publikasi, atau regenerate AI (`regenerateLevels: true`).
- `DELETE /api/materials/:id` — Hapus materi beserta diskusi dan refleksinya.
- `GET /api/materials/:id/discussions` & `POST /api/materials/:id/discussions` — Ambil & kirim komentar/balasan diskusi.
- `PATCH /api/materials/:id/discussions/:discussionId/pin` — Pin/unpin jawaban terverifikasi guru.
- `DELETE /api/materials/:id/discussions/:discussionId` — Hapus komentar dan balasannya.
- `GET /api/materials/:id/reflections` & `POST /api/materials/:id/reflections` — Rekap skor/distribusi level & kirim refleksi siswa.
- `GET / POST / PUT / DELETE /api/teachers` — Manajemen data guru mata pelajaran.

---

## 5. Penyimpanan Lokal Browser (`localStorage`)

Key yang digunakan oleh frontend:
- `bukateks_active_role`: Peran aktif (`admin` / `guru` / `siswa`).
- `bukateks_active_view`: Tampilan aktif (`dashboard` / `reader`).
- `bukateks_active_teacher`: Profil guru yang sedang dipilih di Mode Guru.
- `bukateks_active_material`: Materi terakhir yang dibuka di ReaderView.
- `bukateks_active_level`: Level bacaan terakhir (`asli`, `level_1`, `level_2`, `level_3`).
- `bukateks_cache_<hash>`: Cache hasil leveling standalone berbasis `subject + text`.
- `bukateks_student_profile`: Nama & kelas siswa agar tidak perlu mengetik ulang di Diskusi dan Refleksi.
- `bukateks_reflected_<materialId>`: Penanda bahwa siswa sudah mengisi refleksi pada materi tersebut.

---

## 6. Panduan Cepat untuk Update Berikutnya

1. **Menambah Mata Pelajaran Baru**:
   - Tambahkan nama mapel di `SUBJECTS` pada `client/src/data/presets.js`.
   - Tambahkan konfigurasi ikon, gradien, dan deskripsi di `SUBJECT_CONFIG` pada `client/src/utils/textUtils.js`.
   - Jika ikon baru dari `lucide-react` digunakan, daftarkan juga di `ICON_COMPONENTS` (`StudentDashboard.jsx`) dan `ICON_MAP` (`AdminDashboard.jsx`, `TeacherDashboard.jsx`).

2. **Mengubah Perilaku / Output AI Gemini**:
   - Edit `responseSchema` dan `systemInstruction` di `server/services/aiLeveler.js`.
   - Pastikan field baru juga ikut disimpan di `server/routes/materials.js` (`POST` dan `PUT`).
   - Untuk mengganti model AI, cukup ubah variabel `GEMINI_MODEL` di file `.env`.

3. **Menambah Fitur Login / Autentikasi Asli**:
   - Saat ini sistem memakai *Role Switcher* instan untuk kemudahan demo & penggunaan cepat di kelas.
   - Jika nanti ingin menambahkan autentikasi nyata, tambahkan tabel `users` / kolom `password_hash` di `teachers`, buat middleware JWT di `server/`, dan ganti `onChangeRole` di `Navbar.jsx` dengan halaman/modal login.

4. **Catatan Driver SQLite di Windows (Node v22+)**:
   - Proyek ini mempertahankan `sqlite` + `sqlite3` di `server/db/database.js` karena modul native `better-sqlite3` sempat mengalami crash pada environment Node v22 di Windows. Jangan memindahkan koneksi database kembali ke `better-sqlite3` tanpa menguji ulang kompilasi native addon-nya.

