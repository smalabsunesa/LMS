# Ringkasan Aplikasi, Detail Fitur, dan Alur Kerja: BukaTeks AI (AI Text Leveler)

Dokumen ini berisi dokumentasi komprehensif mengenai konsep, arsitektur, detail fitur teknis dan pedagogis, serta alur kerja sistem dari aplikasi **BukaTeks AI**.

---

## 1. Konsep dan Tujuan Utama

Aplikasi **BukaTeks AI (AI Text Leveler)** adalah modul antarmuka pembaca materi pelajaran mandiri (*standalone LMS reader*) yang dirancang untuk mendukung **diferensiasi pembelajaran (pembelajaran berdiferensiasi)** pada kurikulum SMA (Fase E & F / Kurikulum Merdeka).

Tantangan utama di kelas heterogen adalah kesenjangan tingkat literasi siswa. Fitur ini memungkinkan siswa dengan beragam profil keterbacaan untuk mempelajari materi esensial yang sama tanpa kehilangan akurasi ilmiah teks aslinya.

---

## 2. Detail Fitur Aplikasi

### A. Dashboard Terpisah (Mode Guru vs Mode Siswa)
1. **Navigasi & Role Switcher**:
   - Di navbar terdapat pemilih peran instan (**Mode Guru** dan **Mode Siswa**) yang persisten di `localStorage`.
2. **Dashboard Guru (Portal Manajemen Bahan Ajar)**:
   - Metrik statistik: Total Materi, Materi Tayang, Draf, dan Materi dengan Level AI Siap.
   - Form modal pembuatan dan pengeditan materi terintegrasi database SQLite (`POST`/`PUT /api/materials`).
   - Fitur sekali klik: Saklar publikasi (`is_published`), Regenerate Leveling AI, edit, dan hapus materi.
   - Filter cepat mata pelajaran dan jenjang fase kelas.
3. **Dashboard Siswa (Perpustakaan Belajar Adaptif)**:
   - Menampilkan katalog materi yang telah dipublikasikan guru.
   - Kartu materi informatif: estimasi waktu baca, jumlah kata, cuplikan isi, dan status 3 tingkatan bacaan.
   - Pencarian instan dan tab filter mata pelajaran.
   - Tombol "Mulai Membaca" langsung membuka Reader View dengan Text Leveler, TTS audio, dan glosarium.

### B. Lapisan Database & REST API Materi LMS (`/api/materials`)
1. **Penyimpanan Lokal SQLite**:
   - Berkas database tersimpan di `data/bukateks.db` dengan performa tinggi (WAL mode aktif).
   - Tabel `materials` memuat: `id` (UUID), `title`, `subject`, `grade_level`, `original_text`, `level_1`, `level_2`, `level_3`, `glossary_json`, `is_published`, `created_at`, dan `updated_at`.
2. **Inisialisasi & 3 Data Seed Awal Lengkap**:
   - Secara otomatis mengisi database saat pertama kali dijalankan:
     1. *Biologi*: Sintesis Protein: Transkripsi dan Translasi Seluler (`Kelas XI / Fase F`)
     2. *Sejarah*: Dinamika Kemerdekaan: Peristiwa Rengasdengklok 1945 (`Kelas XI / Fase F`)
     3. *Informatika*: Kriptografi Kunci Publik: Cara Kerja Enkripsi Asimetris (`Kelas X / Fase E`)
   - Ketiga materi sudah terisi variasi Level 1, Level 2, Level 3, dan glosarium istilah lengkap.
3. **Endpoint REST API Materi (`/api/materials`)**:
   - `GET /api/materials`: Daftar semua materi dengan query filter `?subject=...`, `?grade=...`, `?publishedOnly=true`, dan `?search=...`.
   - `GET /api/materials/:id`: Detail lengkap materi beserta hasil bacaan Level 1–3 dan array objek glosarium.
   - `POST /api/materials`: Simpan materi baru dengan opsi `autoGenerateLevels: true` (AI otomatis menghasilkan variasi teks dan glosarium langsung ke database).
   - `PUT /api/materials/:id`: Pembaruan materi atau edit manual teks hasil leveling oleh guru.
   - `DELETE /api/materials/:id`: Hapus materi dari database.

### B. Backend AI & Kecerdasan Buatan (`/api/level-text`)
1. **Model Generatif Terbaru**:
   - Terintegrasi dengan **Google Gemini 3.8 Flash** via SDK resmi `@google/genai`.
   - Menggunakan parameter `temperature: 0.25` untuk menjamin hasil yang faktual, konsisten, dan bebas dari halusinasi.
2. **Keluaran Terstruktur (Strict JSON Schema)**:
   - Memanfaatkan fitur `responseMimeType: "application/json"` dan `responseSchema` dari Gemini API untuk memastikan respon selalu valid:
     - **Level 1 (Ringkas & Mudah)**:
       - Kalimat sangat pendek (maksimal 8–10 kata per kalimat).
       - Mengutamakan kosakata konkret dan ramah siswa.
       - Paragraf padat dipecah menjadi poin-poin (*bullet points*) ringkas yang mudah dipindai mata.
       - Istilah teknis wajib disertai penjelasan singkat langsung di dalam tanda kurung.
     - **Level 2 (Standar Terpandu)**:
       - Kalimat majemuk setara yang seimbang (rata-rata 10–15 kata per kalimat).
       - Bahasa Indonesia baku yang komunikatif dan terstruktur.
       - Menggunakan kata penghubung antarparagraf yang eksplisit (misal: *"Oleh karena itu"*, *"Selanjutnya"*).
       - Mempertahankan istilah teknis dengan konteks penjelas yang mengalir natural.
     - **Level 3 (Akademis)**:
       - Mempertahankan kompleksitas akademis, kosakata formal, dan nuansa tingkat SMA (Fase E/F) sesuai teks asli.
       - Merapikan struktur kalimat majemuk bertingkat yang berbelit-belit agar alur pemikiran logisnya jernih dan berbobot.
     - **Glossary (Glosarium)**:
       - Ekstraksi otomatis 3–6 istilah teknis atau konsep kunci dari teks asli.
       - Dilengkapi definisi singkat, padat, dan mudah dipahami.
3. **Instruksi Pedagogis Ketat (*Guardrails*)**:
   - Dilarang keras menambah fakta baru di luar teks asli.
   - Dilarang keras membuang konsep esensial materi pelajaran.
4. **Endpoint Pemantauan (`/api/health`)**:
   - Mengembalikan JSON `{ status: "ok", apiKeyConfigured: boolean, model: string }` untuk memverifikasi kesiapan koneksi dan konfigurasi Gemini API.
5. **Validasi Batas Karakter**:
   - Membatasi input teks materi maksimal **15.000 karakter** baik di backend maupun antarmuka modal input untuk menghindari *payload* berlebih.

---

### B. Antarmuka Pengguna & Fitur Pembaca (Frontend UI)
1. **Panel Input Materi (Modal Interaktif)**:
   - Dropdown pilihan Mata Pelajaran (Biologi, Sejarah, Informatika, Fisika, Kimia, dll.).
   - Textarea fleksibel untuk memasukkan teks materi apapun.
   - **3 Tombol Preset Siap Pakai**:
     1. *Biologi*: Sintesis Protein (Transkripsi dan Translasi Seluler)
     2. *Sejarah*: Dinamika Kemerdekaan (Peristiwa Rengasdengklok 1945)
     3. *Informatika*: Kriptografi Kunci Publik (Cara Kerja Enkripsi Asimetris)
2. **Toolbar Text Leveler & Segmented Selector**:
   - Tombol utama **`"✨ Sesuaikan Tingkat Bacaan"`** dengan indikator *loading* interaktif.
   - Segmented buttons 4 opsi:
     - `Asli` (Teks original)
     - `Level 1: Ringkas & Mudah`
     - `Level 2: Standar Terpandu`
     - `Level 3: Akademis`
3. **Sistem Smart Caching Persistent (`localStorage`)**:
   - Hasil olahan AI di-persist ke `localStorage` browser menggunakan kunci unik berbasis hash kombinasi `subject + text` dengan prefix `bukateks_cache_`.
   - Materi aktif dan level bacaan yang dipilih tetap bertahan saat halaman di-refresh (`F5`).
   - Perpindahan antar tingkat bacaan berlangsung **0 ms (instan)** tanpa memanggil ulang API Gemini.
   - Dilengkapi badge indikator visual **`"⚡ Dari Cache"`** di toolbar pembaca.
4. **Statistik Pembaca Dinamis & Akurat**:
   - **Jumlah Kata** dan **Estimasi Waktu Baca** (berbasis standar 180 kata/menit) dihitung setelah membersihkan seluruh simbol Markdown (`*`, `#`, `-`, `>`, `_`), sehingga angka statistik akurat tanpa distorsi sintaksis.
5. **Tipografi & Kontrol Utilitas Kenyamanan Membaca**:
   - Styling area bacaan: `max-width: 68ch`, `line-height: 1.8`, dan warna teks lembut `slate-800`.
   - **Pengatur Ukuran Font**: 3 tombol **`A-`** (kecil / `text-base`), **`A`** (normal / `text-lg`), dan **`A+`** (besar / `text-xl`) yang secara proporsional memperbesar/memperkecil paragraf maupun daftar poin (`ul`/`li`) pada Level 1.
   - **Tombol Salin Teks**: Menyalin teks bersih dari level aktif ke *clipboard* dan menampilkan status `"✓ Tersalin"` selama 2 detik.
   - **Audio Text-to-Speech (TTS) Bahasa Indonesia**: Tombol kontrol lengkap (**`🔊 Dengarkan`**, **`⏸️ Jeda`**, **`⏹️ Hentikan`**) memprioritaskan voice `id-ID`, membaca teks bersih bebas simbol Markdown, dan otomatis berhenti (*auto-cancel*) saat berpindah tab level atau mengganti materi.
6. **Glosarium Istilah Interaktif**:
   - Kolom pencarian instan (*real-time filter*) aktif setiap kali panel dibuka.
   - Tombol salin kecil di setiap kartu istilah untuk menyalin format `"Istilah: Definisi"` dengan feedback `"Tersalin"`.
7. **Responsivitas & Status Sistem di Footer**:
   - Segmented buttons mendukung *horizontal scrolling* mulus pada layar mobile (`overflow-x-auto` & `shrink-0`) tanpa terpotong.
   - Panel input modal fleksibel pada layar kecil dan otomatis tertutup setelah materi diterapkan.
   - Footer minimal dengan indikator titik hijau langsung dari `/api/health` (`● Sistem AI Siap • Gemini 3.8 Flash`).

---

## 3. Diagram Alur Kerja (Workflow Diagram)

```mermaid
flowchart TD
    A([Pengguna Membuka Web]) --> B[Teks Materi Ditampilkan\nStatus: Teks Asli]
    
    subgraph Input Materi
        C[Klik 'Ganti / Edit Materi' atau 'Materi Baru'] --> D{Pilih Input}
        D -->|Gunakan Preset| E[Pilih Biologi / Sejarah / Informatika]
        D -->|Manual| F[Pilih Mapel & Paste Teks Sendiri]
        E --> G[Terapkan ke Reader]
        F --> G
        G --> B
    end

    subgraph Proses Leveling AI
        B --> H{Klik '✨ Sesuaikan Tingkat Bacaan'\natau Tab L1/L2/L3}
        H --> I{Cek Cache Lokal\nberdasarkan Hash Teks?}
        I -->|Sudah Ada di Cache| J[Ambil Langsung dari Cache\n(Perubahan Instan 0 ms)]
        I -->|Belum Ada| K[Kirim POST /api/level-text]
        K --> L[Backend panggil Gemini 3.8 Flash\n+ Strict Response Schema]
        L --> M[Dapatkan JSON: Level 1, 2, 3 & Glossary]
        M --> N[Simpan ke Cache & LocalStorage]
        N --> J
    end

    subgraph Tampilan Reader
        J --> O[Render Teks Sesuai Level Terpilih]
        O --> P[Update Dinamis: Jumlah Kata & Waktu Baca]
        O --> Q[Tampilkan Kartu Glosarium Istilah]
        O --> R[Pengaturan Pembaca: Ukuran Font / TTS Audio / Salin]
    end
```

---

## 4. Penjelasan Langkah-demi-Langkah Alur Sistem

1. **Inisialisasi Awal**:
   - Saat aplikasi pertama kali dimuat di peramban, preset teks materi (Biologi: Sintesis Protein) langsung ditampilkan dalam tab `Asli` agar pengguna tidak disajikan layar kosong.
2. **Pemicuan Penyesuaian Teks**:
   - Pengguna menekan tombol `"✨ Sesuaikan Tingkat Bacaan"` atau mengklik langsung salah satu tab level (`Level 1`, `Level 2`, atau `Level 3`).
3. **Pengecekan Cache Lokal**:
   - Frontend menghitung hash unik dari teks sumber.
   - Jika teks tersebut sudah pernah diproses sebelumnya, data diambil langsung dari memori/localStorage tanpa jeda dan tanpa panggilan jaringan.
4. **Pemrosesan di Backend**:
   - Jika teks belum ada di cache, frontend mengirimkan request `POST /api/level-text` berisi `{ text, subject }`.
   - Backend memvalidasi input, menyiapkan prompt terstruktur beserta instruksi guardrails, dan memanggil Gemini 3.8 Flash dengan `temperature: 0.25`.
   - AI mengembalikan JSON tervalidasi yang memuat 3 tingkatan bacaan dan daftar glosarium.
5. **Pembaruan Antarmuka & Interaktivitas**:
   - Hasil disimpan ke cache.
   - Reader View langsung memperbarui teks bacaan sesuai level aktif.
   - Penghitung kata dan estimasi waktu baca langsung dihitung ulang.
   - Glosarium istilah muncul di bagian bawah bacaan.
   - Siswa dapat mengatur kenyamanan baca (ukuran font, salin teks, atau mendengarkan bacaan via TTS).

