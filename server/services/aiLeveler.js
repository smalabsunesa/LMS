import { GoogleGenAI, Type } from '@google/genai';

export const responseSchema = {
  type: Type.OBJECT,
  properties: {
    level_1: {
      type: Type.STRING,
      description:
        'Teks Level 1: Kalimat sangat pendek (maksimal 8-10 kata per kalimat), gunakan kosakata konkret sehari-hari, pecah paragraf padat menjadi poin-poin singkat agar mudah dipindai, dan jika ada istilah teknis wajib beri penjelasan singkat dalam tanda kurung.',
    },
    level_2: {
      type: Type.STRING,
      description:
        'Teks Level 2: Kalimat majemuk setara yang jelas (10-15 kata), bahasa Indonesia baku yang komunikatif, gunakan kata penghubung antarparagraf yang eksplisit, pertahankan istilah teknis dengan konteks penjelas yang natural.',
    },
    level_3: {
      type: Type.STRING,
      description:
        'Teks Level 3: Pertahankan kompleksitas akademis dan kosakata tingkat SMA (Fase E/F) secara utuh sesuai teks asli, namun rapikan struktur sintaksis yang berbelit-belit agar alur logikanya jernih.',
    },
    glossary: {
      type: Type.ARRAY,
      description:
        'Daftar 3-6 istilah teknis kunci dari teks materi asli dengan definisi singkat yang mudah dipahami siswa.',
      items: {
        type: Type.OBJECT,
        properties: {
          term: {
            type: Type.STRING,
            description: 'Istilah teknis atau kata kunci penting dari teks materi.',
          },
          definition: {
            type: Type.STRING,
            description: 'Definisi atau penjelasan singkat, padat, dan mudah dipahami siswa SMA.',
          },
        },
        required: ['term', 'definition'],
      },
    },
    discussion_prompts: {
      type: Type.ARRAY,
      description:
        'Daftar 2 hingga 3 pertanyaan pemantik diskusi HOTS/kontekstual untuk dibahas siswa setelah membaca materi.',
      items: {
        type: Type.STRING,
      },
    },
  },
  required: ['level_1', 'level_2', 'level_3', 'glossary', 'discussion_prompts'],
};

/**
 * Calls Gemini AI to generate 3 leveled texts and glossary with auto-retry on 503 spikes
 */
export async function generateLeveledContent({ text, subject }, retries = 2, delayMs = 1500) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY belum dikonfigurasi pada server. Buat file .env dan isi dengan GEMINI_API_KEY=your_key.'
    );
  }

  const modelName = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `Anda adalah asisten pedagogis AI spesialis adaptasi tingkat keterbacaan (text leveling) bahan ajar kurikulum SMA di Indonesia.

ATURAN UTAMA & LARANGAN KERAS:
1. DILARANG KERAS menambah fakta, data, opini, atau informasi baru di luar teks asli.
2. DILARANG KERAS menghilangkan konsep inti, nama istilah penting, mekanisme kunci, atau substansi pembelajaran dari mata pelajaran yang bersangkutan.
3. Tetap pertahankan akurasi ilmiah dan kebenaran konteks materi pelajaran "${subject || 'Umum'}".

TUGAS ANDA:
Membaca dan menganalisis teks sumber yang diberikan, lalu memproduksi 3 variasi tingkat keterbacaan serta 1 daftar glosarium istilah:

1. LEVEL 1 (Ringkas & Mudah):
   - Kalimat sangat pendek (maksimal 8-10 kata per kalimat).
   - Gunakan kosakata konkret dan ramah sehari-hari tanpa menghilangkan esensi.
   - Pecah paragraf padat menjadi poin-poin (bullet points) singkat agar nyaman dipindai mata.
   - Jika ada istilah teknis yang tidak dapat dihindari, WAJIB beri penjelasan singkat dalam tanda kurung langsung di samping kata tersebut.

2. LEVEL 2 (Standar Terpandu):
   - Kalimat majemuk setara yang jelas dan proporsional (rata-rata 10-15 kata).
   - Menggunakan bahasa Indonesia baku yang komunikatif dan terstruktur.
   - Gunakan kata penghubung antarparagraf yang eksplisit (misal: "Oleh karena itu", "Selanjutnya", "Di sisi lain").
   - Pertahankan istilah teknis dengan menyisipkan konteks penjelas yang mengalir secara natural dalam kalimat.

3. LEVEL 3 (Akademis):
   - Pertahankan kompleksitas akademis, nuansa formal, dan kosakata tingkat SMA (Fase E/F) secara utuh sesuai teks asli.
   - Rapikan kalimat majemuk bertingkat atau struktur sintaksis yang terlalu berbelit-belit agar alur pemikiran logisnya menjadi jernih dan berbobot.

4. GLOSSARY (Glosarium Istilah):
   - Pilih 3 hingga 6 istilah teknis atau konsep kunci paling esensial dari teks asli.
   - Berikan definisi singkat, padat, dan akurat yang mudah dipahami siswa.

5. DISCUSSION_PROMPTS (Pertanyaan Pemantik Diskusi):
   - Buat 2 hingga 3 pertanyaan terbuka (HOTS / studi kasus / analisis sebab-akibat) berdasarkan materi asli untuk memicu diskusi kelas setelah membaca.
   - Gunakan bahasa Indonesia yang jelas, menarik, dan mendorong siswa mengemukakan pendapat atau argumen.

Keluarkan hasil HANYA dalam format JSON sesuai schema yang telah ditetapkan.`;

  const prompt = `Mata Pelajaran: ${subject || 'Umum'}

Berikut adalah teks materi pelajaran asli yang perlu diolah ke dalam 3 tingkatan bacaan dan glosarium:
---
${text.trim()}
---`;

  let lastError;
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.25,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error('Tidak ada respon teks yang diterima dari Gemini API.');
      }

      return JSON.parse(rawText);
    } catch (err) {
      lastError = err;
      const isTransient =
        err.status === 503 ||
        err.message?.includes('503') ||
        err.message?.includes('high demand') ||
        err.message?.includes('UNAVAILABLE');

      if (attempt <= retries && isTransient) {
        console.warn(
          `⏳ Gemini API 503 high demand spike. Mencoba ulang (${attempt}/${retries}) dalam ${delayMs}ms...`
        );
        await new Promise((r) => setTimeout(r, delayMs * attempt));
        continue;
      }
      break;
    }
  }

  console.error('Failed to generate leveled content after attempts:', lastError);
  throw lastError;
}

