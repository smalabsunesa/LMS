<<<<<<< HEAD
# BukaTeks AI - AI Text Leveler

Aplikasi web standalone (React + Vite + Tailwind CSS + Node.js/Express) yang berfokus pada fitur **AI Text Leveler** untuk halaman pembaca materi pelajaran siswa SMA (Kurikulum Merdeka).

---

## ✨ Fitur Utama

1. **Pemisahan Peran & Dashboard Terdedikasi (Guru vs Siswa)**:
   - **Role Switcher di Navbar**: Pilihan satu klik antara **Mode Guru** dan **Mode Siswa** tanpa login berbelit.
   - **Dashboard Guru (Portal Manajemen Materi)**:
     - Kartu statistik metrik: Total Materi, Tayang ke Siswa, Draf Guru, dan Leveling AI Siap.
     - Form modal pembuatan/edit materi dengan opsi auto-generate 3 level bacaan AI Gemini 3.8 Flash.
     - Manajemen materi: saklar cepat publikasikan/drafkan (`is_published`), tombol Regenerate AI, edit, hapus, dan pratinjau bacaan.
     - Pencarian dan filter interaktif berdasarkan Mata Pelajaran dan Jenjang Kelas.
   - **Dashboard Siswa (Perpustakaan Belajar Adaptif)**:
     - Katalog kartu materi khusus yang berstatus terpublikasi (`is_published: true`).
     - Tampilan visual ramah siswa dengan estimasi waktu baca, badge jenjang, dan info ketersediaan 3 level bacaan.
     - Filter cepat mata pelajaran dan jenjang kelas (Fase E & F).
     - Tombol langsung **"Mulai Membaca Materi →"** menuju Reader View.

2. **Database & Manajemen Materi LMS (`/api/materials`)**:
   - Penyimpanan lokal berkinerja tinggi menggunakan **SQLite**.
   - Tabel `materials` terstruktur: `id` (UUID), `title`, `subject`, `grade_level`, `original_text`, `level_1`, `level_2`, `level_3`, `glossary_json`, `is_published`, `created_at`, dan `updated_at`.
   - **Inisialisasi & 3 Data Seed Awal**:
     1. **Biologi**: *Sintesis Protein: Transkripsi dan Translasi Seluler* (Kelas XI / Fase F)
     2. **Sejarah**: *Dinamika Kemerdekaan: Peristiwa Rengasdengklok 1945* (Kelas XI / Fase F)
     3. **Informatika**: *Kriptografi Kunci Publik: Cara Kerja Enkripsi Asimetris* (Kelas X / Fase E)
     - Setiap data seed telah terisi lengkap dengan variasi Level 1, 2, 3, dan glosarium.
   - **Endpoint REST API Lengkap**:
     - `GET /api/materials`: Mengambil daftar materi (filter: `?subject=...`, `?grade=...`, `?publishedOnly=true`, `?search=...`).
     - `GET /api/materials/:id`: Mengambil detail lengkap materi beserta hasil leveling dan array glosarium.
     - `POST /api/materials`: Menambah materi baru dengan opsi `autoGenerateLevels: true` (AI otomatis membuat Level 1–3 & glosarium langsung ke database).
     - `PUT /api/materials/:id`: Memperbarui judul, mapel, jenjang, teks asli, atau mengedit manual hasil leveling guru.
     - `DELETE /api/materials/:id`: Menghapus materi dari database.

2. **Backend Pintar (`/api/level-text`)**:
   - Didukung oleh SDK resmi `@google/genai` dengan model `gemini-3.8-flash` dan `temperature: 0.25`.
   - Validasi batas panjang karakter input: maksimal **15.000 karakter** untuk mencegah *payload* berlebih.
   - Endpoint pemantauan `GET /api/health` mengembalikan status JSON `{ status: "ok", apiKeyConfigured: boolean, model: string }`.
   - Menghasilkan output terstruktur JSON dengan `responseMimeType: "application/json"` dan `responseSchema`:
     - **Level 1 (Ringkas & Mudah)**: Kalimat sangat pendek (≤ 8–10 kata), kosakata konkret sehari-hari, paragraf dipecah menjadi poin-poin singkat yang mudah dipindai, penjelasan istilah teknis langsung dalam tanda kurung.
     - **Level 2 (Standar Terpandu)**: Kalimat majemuk setara (10–15 kata), bahasa Indonesia baku komunikatif, kata penghubung antarparagraf eksplisit, istilah teknis dengan konteks penjelas natural.
     - **Level 3 (Akademis)**: Kompleksitas akademis SMA (Fase E/F) utuh sesuai teks asli, sintaksis dirapikan agar alur pemikiran jernih dan berbobot.
     - **Glossary**: 3–6 istilah teknis kunci dari teks materi beserta definisi singkat yang mudah dipahami.
   - *System Instruction* ketat: Melarang keras AI menambah fakta baru di luar teks asli atau menghilangkan konsep inti mata pelajaran.

2. **Panel Input Materi (Modal/Collapsible)**:
   - Dropdown pilihan Mata Pelajaran (Biologi, Sejarah, Informatika, Fisika, Kimia, dll.).
   - Textarea input teks materi pelajaran.
   - **3 Tombol Preset Materi Contoh**:
     1. **Biologi**: *Sintesis Protein: Transkripsi dan Translasi Seluler*
     2. **Sejarah**: *Dinamika Kemerdekaan: Peristiwa Rengasdengklok 1945*
     3. **Informatika**: *Kriptografi Kunci Publik: Cara Kerja Enkripsi Asimetris*

3. **Halaman Pembaca Materi (Reader View UI)**:
   - **Header Materi**: Judul materi, badge mata pelajaran dengan indikator warna tematik, tombol ganti materi.
   - **Statistik Dinamis**:
     - **Jumlah Kata** (berubah otomatis mengikuti level teks yang aktif).
     - **Estimasi Waktu Baca** (dihitung dinamis rata-rata kecepatan baca siswa).
   - **Toolbar Text Leveler**:
     - Tombol aksi utama `"✨ Sesuaikan Tingkat Bacaan"`.
     - **Segmented Button Selector** (4 opsi): `Asli`, `Level 1: Ringkas & Mudah`, `Level 2: Standar Terpandu`, `Level 3: Akademis`.
     - **Smart Cache Persistent (`localStorage`)**: Hasil leveling disimpan ke dalam `localStorage` menggunakan kunci unik berbasis hash kombinasi `subject + text` (prefix: `bukateks_cache_`). Jika halaman di-refresh (`F5`), materi yang pernah diproses langsung dapat berpindah antar level dalam **0 ms** tanpa memanggil ulang API, disertai indikator badge **`"⚡ Dari Cache"`**.
   - **Tipografi Bacaan Nyaman**: Font sans-serif bersih, line-height `1.8`, max-width `68ch`, kontras lembut `slate-800`.
   - **Fitur Utilitas Pembaca**:
     - Pengatur ukuran font proporsional 3 level: **`A-`** (kecil / `text-base`), **`A`** (normal / `text-lg`), dan **`A+`** (besar / `text-xl`) yang berlaku seimbang untuk paragraf maupun daftar poin (`ul`/`li`).
     - Tombol **Salin Teks** dengan pembersihan simbol Markdown dan konfirmasi sementara `"✓ Tersalin"` selama 2 detik.
     - Penghitung **Jumlah Kata** dan **Estimasi Waktu Baca** akurat dengan pembersihan simbol Markdown (`#`, `*`, `-`).
     - **Audio Text-to-Speech (TTS) Interaktif**: Kontrol lengkap (**`🔊 Dengarkan`**, **`⏸️ Jeda`**, **`⏹️ Hentikan`**) berbahasa Indonesia (`id-ID`) dengan pembersihan simbol Markdown untuk intonasi alami, serta penghentian audio otomatis (*auto-cancel*) saat berpindah tab level atau mengganti materi.
   - **Glosarium Istilah Interaktif**:
     - Kolom pencarian instan (*real-time filter*) berdasarkan nama istilah maupun kata kunci definisi.
     - Tombol salin format `"Istilah: Definisi"` dengan indikator konfirmasi langsung pada masing-masing kartu istilah.
   - **Responsivitas Mobile & Tablet**: Segmented Button Selector mendukung horizontal scroll mulus (`overflow-x-auto` & `touch-pan-x`), serta modal input adaptif dengan auto-close.
   - **Footer Minimal & Status AI**: Menampilkan indikator titik hijau (`● Sistem AI Siap • Gemini 3.8 Flash`) atau peringatan merah langsung dari endpoint `/api/health`.

---

## 🚀 Panduan Menjalankan Aplikasi

### 1. Konfigurasi API Key
Buka file `.env` di root direktori (atau buat baru) dan masukkan API Key Gemini Anda:
```env
GEMINI_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxx
PORT=5000
```
> Catatan: Dapatkan API Key gratis di [Google AI Studio](https://aistudio.google.com/app/apikey).

### 2. Jalankan Server & Client Bersamaan
Di direktori utama `d:\LMS Text Leveler`, jalankan:
```bash
npm run dev
```

Perintah ini akan secara otomatis menjalankan:
- **Backend Express**: `http://localhost:5000`
- **Frontend Vite + React**: `http://localhost:5173`

Buka browser Anda di `http://localhost:5173`. Model yang digunakan adalah `gemini-3.8-flash`.

---

## 📁 Struktur Direktori

```
d:\LMS Text Leveler\
├── .env                  # Konfigurasi GEMINI_API_KEY & GEMINI_MODEL
├── .env.example          # Contoh template environment
├── package.json          # Root scripts (concurrently dev)
├── data/
│   └── bukateks.db       # Database SQLite lokal
├── server/
│   ├── package.json      # Express, sqlite, sqlite3, @google/genai, uuid
│   ├── server.js         # Entry point server
│   ├── db/
│   │   ├── database.js   # Inisialisasi SQLite & auto-seed
│   │   └── seeds.js      # 3 Data seed awal lengkap (Biologi, Sejarah, Informatika)
│   ├── routes/
│   │   └── materials.js  # CRUD REST API /api/materials
│   └── services/
│       └── aiLeveler.js  # Layanan Gemini 3.8 Flash leveling & auto-retry
└── client/
    ├── package.json      # React 19, Tailwind CSS v4, Lucide
    ├── vite.config.js    # Konfigurasi Vite & Proxy /api ke port 5000
    ├── src/
    │   ├── main.jsx      # Entry point React
    │   ├── App.jsx       # Root App, State & Caching logic
    │   ├── index.css     # Tailwind styling & reader typography
    │   ├── data/
    │   │   └── presets.js       # 3 Preset materi contoh (Biologi, Sejarah, Informatika)
    │   ├── utils/
    │   │   └── textUtils.js     # Word count, reading time, hashing, subject colors
    │   └── components/
    │       ├── Navbar.jsx              # Header bar & status API Key
    │       ├── LevelToolbar.jsx        # Segmented buttons & trigger leveling
    │       ├── ReaderView.jsx          # Tipografi pembaca & statistik dinamis
    │       ├── GlossarySection.jsx     # Toggle & kartu daftar istilah
    │       └── MaterialInputModal.jsx  # Input modal & preset selector
```

=======
# LMS
>>>>>>> 9deffe1bda45eb3f623e2d56d0bdf5f9dc020559
