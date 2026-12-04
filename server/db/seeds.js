export const INITIAL_SEEDS = [
  {
    id: 'bio-sintesis-protein-001',
    title: 'Sintesis Protein: Transkripsi dan Translasi Seluler',
    subject: 'Biologi',
    grade_level: 'Kelas XI / Fase F',
    original_text: `Sintesis protein merupakan proses anabolisme intraseluler yang fundamental bagi kelangsungan hidup organisme eukariotik maupun prokariotik. Proses ini mengubah informasi genetik yang tersimpan dalam untai ganda DNA (Deoxyribonucleic Acid) menjadi rantai polipeptida fungsional melalui dua tahap berkesinambungan: transkripsi dan translasi.

Pada tahap pertama, yakni transkripsi, enzim RNA polimerase mengikat daerah promotor pada molekul DNA di dalam nukleus untuk menginisiasi pemisahan untai ganda. Enzim ini kemudian membaca untai cetakan (antisense) dari arah 3' ke 5' guna mensintesis molekul mRNA (messenger RNA) komplemen dari arah 5' ke 3'. Setelah mengalami pemrosesan pasca-transkripsi berupa penambahan tudung 5' (5' cap), poliadenilasi pada ujung 3' (poly-A tail), dan splicing untuk membuang sekuens intron non-koding, mRNA matang ditranslokasikan ke sitoplasma melalui pori nukleus.

Tahap berikutnya adalah translasi yang berlangsung di ribosom bebas atau retikulum endoplasma kasar. Translasi diawali dengan pengikatan subunit kecil ribosom pada kodon start (AUG) pada molekul mRNA. Selanjutnya, molekul tRNA (transfer RNA) yang membawa antikodon komplemen dan asam amino metionin berpasangan secara spesifik dengan kodon tersebut. Subunit besar ribosom kemudian bergabung membentuk kompleks translasi aktif dengan tiga situs fungsional utama: situs A (aminoasil), situs P (peptidil), dan situs E (exit). Elongasi berlanjut seiring ribosom bergeser sepanjang kodon demi kodon hingga mencapai kodon stop (UAA, UAG, atau UGA), di mana faktor pelepasan (release factor) memicu disosiasi kompleks dan pembebasan rantai polipeptida yang baru terbentuk untuk kemudian mengalami pelipatan konformasional menjadi protein fungsional.`,
    level_1: `Sintesis protein adalah proses pembuatan protein di dalam sel.
Proses ini sangat penting bagi semua makhluk hidup.

Tahap 1: Transkripsi (Penyalinan Kode di Inti Sel)
- DNA (materi pembawa gen) dibuka oleh enzim RNA polimerase.
- Enzim membuat salinan pesan bernama mRNA (RNA pembawa pesan).
- Bagian mRNA yang tidak berguna dibuang melalui proses splicing (pemotongan).
- mRNA yang sudah matang keluar menuju sitoplasma (cairan sel).

Tahap 2: Translasi (Penerjemahan Kode di Ribosom)
- Ribosom (pabrik pembuat protein) menempel pada mRNA di kode AUG.
- tRNA (RNA pengantar) membawa asam amino (bahan baku protein).
- Asam amino dirangkai satu per satu menjadi rantai panjang.
- Proses berhenti saat bertemu kode stop.
- Rantai protein lepas lalu melipat menjadi protein siap pakai.`,
    level_2: `Sintesis protein adalah proses pembentukan protein di dalam sel makhluk hidup. Proses ini bertujuan mengubah kode genetik pada DNA menjadi protein fungsional melalui dua tahap utama, yaitu transkripsi dan translasi.

Tahap pertama adalah transkripsi yang berlangsung di dalam inti sel. Pada tahap ini, enzim RNA polimerase membuka pilinan DNA dan menyalin kodenya menjadi molekul mRNA. Setelah itu, molekul mRNA mengalami pematangan dengan memotong bagian yang tidak diperlukan sebelum dikirim ke cairan sel.

Selanjutnya, tahap translasi berlangsung di organel ribosom. Ribosom membaca kode pada mRNA mulai dari kodon start AUG, lalu molekul tRNA membawa asam amino yang sesuai untuk dirangkai menjadi rantai polipeptida. Oleh karena itu, perakitan asam amino terus berlanjut hingga mencapai kodon stop, sehingga rantai protein yang terbentuk terlepas dan melipat menjadi protein yang siap bekerja bagi tubuh.`,
    level_3: `Sintesis protein merupakan proses anabolisme intraseluler fundamental yang mengonversi informasi genetik DNA menjadi rantai polipeptida fungsional melalui tahapan transkripsi dan translasi yang terkoordinasi secara presisi.

Pada fase transkripsi di dalam nukleus, enzim RNA polimerase mengenali dan berikatan dengan sekuens promotor DNA untuk memisahkan untai ganda heliks. Enzim kemudian mentranskripsikan untai cetakan antisense arah 3' ke 5' menjadi pre-mRNA komplemen arah 5' ke 3'. Melalui serangkaian modifikasi pasca-transkripsi mencakup penambahan tudung 5', poliadenilasi ujung 3', serta pemotongan intron melalui proses splicing, mRNA matang ditranslokasikan melintasi membran nukleus menuju sitosol.

Memasuki fase translasi di ribosom, inisiasi diawali oleh penempelan subunit ribosom pada kodon start AUG mRNA yang disambut pasangan antikodon tRNA pembawa inisiator metionin. Penggabungan subunit besar ribosom mengaktivasi situs aminoasil, peptidil, dan exit untuk memfasilitasi elongasi terarah rantai asam amino seiring translokasi ribosom. Tatkala ribosom mendeteksi kodon stop terminasi, faktor pelepas memicu disosiasi kompleks ribosom dan melepaskan rantai polipeptida bebas untuk menjalani konformasi pelipatan tiga dimensi menjadi protein aktif.`,
    glossary_json: JSON.stringify([
      {
        term: 'Transkripsi',
        definition: 'Tahap penyalinan kode genetik dari untai DNA menjadi molekul mRNA di dalam inti sel.',
      },
      {
        term: 'Translasi',
        definition: 'Tahap penerjemahan urutan kodon mRNA menjadi rangkaian asam amino di ribosom.',
      },
      {
        term: 'mRNA (Messenger RNA)',
        definition: 'Molekul RNA pembawa pesan genetik dari DNA nukleus menuju ribosom di sitoplasma.',
      },
      {
        term: 'tRNA (Transfer RNA)',
        definition: 'Molekul RNA pengangkut asam amino spesifik yang mencocokkan antikodonnya dengan kodon mRNA.',
      },
      {
        term: 'Polipeptida',
        definition: 'Rantai linear asam amino yang saling terhubung melalui ikatan peptida sebelum melipat menjadi protein utuh.',
      },
      {
        term: 'Splicing',
        definition: 'Proses pemotongan dan pembuangan sekuens intron non-koding dari pre-mRNA agar menghasilkan mRNA matang.',
      },
    ]),
    discussion_prompts_json: JSON.stringify([
      'Mengapa mRNA harus melalui proses splicing sebelum keluar dari inti sel menuju sitoplasma?',
      'Jika terjadi mutasi yang mengubah kodon start (AUG) pada mRNA, apa dampaknya terhadap proses translasi di ribosom?',
      'Bandingkan peran mRNA dan tRNA dengan analogi sederhana dalam kehidupan sehari-hari!'
    ]),
    is_published: 1,
    created_at: new Date('2026-11-18T10:00:00Z').toISOString(),
    updated_at: new Date('2026-11-18T10:00:00Z').toISOString(),
  },
  {
    id: 'sej-rengasdengklok-002',
    title: 'Dinamika Kemerdekaan: Peristiwa Rengasdengklok 1945',
    subject: 'Sejarah',
    grade_level: 'Kelas XI / Fase F',
    original_text: `Peristiwa Rengasdengklok yang terjadi pada dini hari tanggal 16 Agustus 1945 merupakan kulminasi dari eskalasi ketegangan ideologis dan metodologis antara golongan pemuda radikal-progresif dan golongan tua yang memegang kepemimpinan formal pergerakan nasional Indonesia. Perbedaan mendasar ini dipicu oleh tersiarnya kabar kapitulasi tanpa syarat Kekaisaran Jepang kepada Pasukan Sekutu setelah pengeboman atom di Hiroshima dan Nagasaki, suatu realitas kekosongan kekuasaan (vacuum of power) yang pertama kali diendus oleh Sutan Sjahrir melalui siaran radio gelombang pendek yang beroperasi secara klandestin.

Golongan muda yang dipelopori oleh Chaerul Saleh, Sukarni, Wikana, dan Sayuti Melik menuntut agar Proklamasi Kemerdekaan segera diproklamasikan secara unilateral oleh bangsa Indonesia sendiri tanpa keterlibatan Panitia Persiapan Kemerdekaan Indonesia (PPKI). Para pemuda berargumen bahwa kemerdekaan yang dideklarasikan melalui wadah bentukan militer Jepang tersebut berisiko delegitimasi historis serta berpotensi dicap oleh Sekutu sebagai hadiah ciptaan fasisme Tokyo. Sebaliknya, figur golongan tua seperti Ir. Soekarno dan Drs. Mohammad Hatta berpendirian kalkulatif bahwa proklamasi harus dibicarakan secara legal-institusional dalam rapat resmi PPKI demi menghindari pertumpahan darah prematur dengan garnisun tentara pendudukan Jepang yang masih bersenjata lengkap.

Kebuntuan perdebatan pada malam tanggal 15 Agustus 1945 di Pegangsaan Timur mendorong golongan pemuda mengambil tindakan pengamanan preventif. Pada pukul 04.00 WIB tanggal 16 Agustus 1945, Soekarno dan Hatta diungsikan ke Rengasdengklok, Karawang, sebuah markas tentara Pembela Tanah Air (PETA) pimpinan Cudanco Singgih yang dinilai aman dari pengawasan intelijen militer Jepang (Kenpeitai). Misi pengamanan ini bertujuan melepaskan dwitunggal dari segala bentuk intervensi maupun tekanan psikologis pihak Jepang. Melalui mediasi diplomatik intensif oleh Mr. Achmad Soebardjo yang menjamin keselamatan dan kepastian bahwa proklamasi akan diumumkan selambat-lambatnya pada 17 Agustus 1945 pukul 12.00 WIB, kedua tokoh nasional tersebut akhirnya dipulangkan ke Jakarta untuk merumuskan naskah proklamasi di kediaman Laksamana Muda Tadashi Maeda.`,
    level_1: `Peristiwa Rengasdengklok terjadi tanggal 16 Agustus 1945 dini hari.
Peristiwa ini adalah perselisihan antara golongan muda dan tua.

Penyebab Utama:
- Jepang menyerah tanpa syarat kepada Sekutu.
- Terjadi kekosongan kekuasaan di Indonesia.
- Sutan Sjahrir mendengar berita lewat siaran radio rahasia.

Perbedaan Pendapat:
- Golongan muda ingin proklamasi diumumkan segera oleh rakyat.
- Mereka menolak keterlibatan PPKI (badan bentukan Jepang).
- Golongan tua (Soekarno-Hatta) ingin rapat PPKI dahulu.
- Tujuannya menghindari bentrokan senjata dengan tentara Jepang.

Aksi Pengungsian:
- Pemuda membawa Soekarno dan Hatta ke Rengasdengklok, Karawang.
- Markas PETA (tentara sukarela lokal) dipilih karena aman dari mata-mata Jepang.
- Tokoh muda ingin menjauhkan pemimpin bangsa dari pengaruh Jepang.
- Achmad Soebardjo datang menjamin kemerdekaan akan diumumkan esok harinya.
- Soekarno dan Hatta akhirnya kembali ke Jakarta malam itu.`,
    level_2: `Peristiwa Rengasdengklok terjadi pada tanggal 16 Agustus 1945 dini hari. Peristiwa penting ini bermula dari perbedaan pandangan yang tajam antara golongan muda dan golongan tua mengenai waktu pelaksanaan proklamasi kemerdekaan Indonesia.

Ketegangan tersebut muncul setelah Jepang menyerah kepada Sekutu akibat pengeboman kota Hiroshima dan Nagasaki. Mengetahui terjadinya kekosongan kekuasaan, golongan muda mendesak agar kemerdekaan segera diproklamasikan sendiri tanpa campur tangan PPKI. Sebaliknya, Ir. Soekarno dan Drs. Mohammad Hatta berpendapat bahwa proklamasi sebaiknya dibicarakan melalui sidang resmi PPKI agar tidak memicu bentrokan dengan tentara Jepang yang masih berjaga.

Oleh karena itu, para pemuda memutuskan membawa Soekarno dan Hatta ke Rengasdengklok di Karawang untuk mengamankan mereka dari tekanan militer Jepang. Ketegangan akhirnya mereda setelah Mr. Achmad Soebardjo menjamin bahwa proklamasi kemerdekaan akan dikumandangkan pada 17 Agustus 1945, sehingga kedua tokoh tersebut segera dibawa kembali ke Jakarta untuk menyusun naskah proklamasi.`,
    level_3: `Peristiwa Rengasdengklok pada dini hari 16 Agustus 1945 mencerminkan puncak polarisasi strategi antara kelompok pemuda progresif dan para pemimpin nasional senior dalam momentum krusial peralihan kekuasaan politik di Indonesia.

Katalis utama perselisihan ini berpangkal pada kapitulasi tanpa syarat Kekaisaran Jepang pasca-pengeboman Hiroshima dan Nagasaki, yang menciptakan situasi vakum kekuasaan di tanah air. Faksi pemuda radikal bersikeras mendeklarasikan kemerdekaan secara sepihak dan menentang pemanfaatan organ PPKI guna menghindari cap politis sebagai produk fasisme militer Jepang. Di lain pihak, Soekarno dan Hatta mengedepankan kalkulasi kehati-hatian institusional demi memitigasi risiko pertumpahan darah melawan komando garnisun militer pendudukan yang masih memiliki otoritas persenjataan penuh.

Guna mengeliminasi interferensi psikologis otoritas Jepang, kelompok pemuda mengasingkan dwitunggal ke komando PETA di Rengasdengklok. Kebuntuan politik ini berhasil dijembatani melalui perundingan diplomasi yang diprakarsai Mr. Achmad Soebardjo dengan jaminan kepastian pelaksanaan proklamasi paling lambat 17 Agustus 1945, yang memungkinkan pemulangan kedua pemimpin bangsa ke Jakarta guna merumuskan teks proklamasi bersejarah.`,
    glossary_json: JSON.stringify([
      {
        term: 'Vacuum of Power',
        definition: 'Kondisi kekosongan kekuasaan politik dan pemerintahan di suatu wilayah ketika penguasa lama telah jatuh sementara penguasa baru belum terbentuk.',
      },
      {
        term: 'PPKI',
        definition: 'Panitia Persiapan Kemerdekaan Indonesia, badan resmi yang dibentuk oleh pihak Jepang untuk menyiapkan kemerdekaan Republik Indonesia.',
      },
      {
        term: 'Kapitulasi',
        definition: 'Penyerahan kekuasaan secara resmi dan tanpa syarat oleh suatu negara atau kekuatan militer yang kalah perang.',
      },
      {
        term: 'PETA',
        definition: 'Pembela Tanah Air, kesatuan militer sukarela bentukan Jepang di Jawa yang kemudian menjadi cikal bakal tentara nasional Indonesia.',
      },
      {
        term: 'Kenpeitai',
        definition: 'Korps polisi militer dan badan intelijen Kekaisaran Jepang yang bertugas mengawasi ketertiban dan menindak gerakan anti-Jepang.',
      },
    ]),
    discussion_prompts_json: JSON.stringify([
      'Mengapa golongan muda bersikeras agar proklamasi kemerdekaan tidak dilakukan melalui PPKI?',
      'Menurutmu, apakah tindakan mengungsikan Soekarno dan Hatta ke Rengasdengklok merupakan langkah yang tepat dalam situasi genting saat itu? Jelaskan alasanmu!',
      'Apa peran krusial Mr. Achmad Soebardjo dalam menjembatani perbedaan antara golongan muda dan golongan tua?'
    ]),
    is_published: 1,
    created_at: new Date('2026-11-18T10:30:00Z').toISOString(),
    updated_at: new Date('2026-11-18T10:30:00Z').toISOString(),
  },
  {
    id: 'inf-enkripsi-asimetris-003',
    title: 'Kriptografi Kunci Publik: Cara Kerja Enkripsi Asimetris',
    subject: 'Informatika',
    grade_level: 'Kelas X / Fase E',
    original_text: `Enkripsi asimetris, atau yang secara luas dikenal sebagai kriptografi kunci publik (public-key cryptography), merupakan paradigma fundamental dalam keamanan siber modern yang mengatasi kelemahan kritikal dari sistem kriptografi simetris konvensional, khususnya terkait masalah distribusi kunci rahasia secara aman (key exchange problem). Tidak seperti enkripsi simetris yang bergantung pada satu kunci tunggal bersama untuk proses enkripsi maupun dekripsi, sistem asimetris mengimplementasikan sepasang kunci matematis yang berbeda namun terikat secara fungsional: kunci publik (public key) dan kunci privat (private key).

Mekanisme matematis yang mendasari pasangan kunci ini berpijak pada fungsi satu arah dengan celah rahasia (trapdoor one-way functions), yaitu operasi komputasi yang sangat mudah dikalkulasi dalam satu arah tetapi secara eksponensial mustahil dibalik tanpa mengetahui parameter rahasia tertentu. Sebagai contoh, algoritma RSA memanfaatkan tingkat kesulitan faktorisasi bilangan prima berukuran sangat besar (mencapai ribuan bit), sedangkan Elliptic Curve Cryptography (ECC) mengeksploitasi kompleksitas logaritma diskret pada kurva eliptik.

Dalam skenario komunikasi data yang aman, pengirim pesan akan mengenkripsi teks biasa (plaintext) menggunakan kunci publik milik penerima yang dipublikasikan secara terbuka tanpa risiko kompromi keamanan. Hasil transformasi tersebut berupa teks tersandi (ciphertext) yang tidak dapat didekripsi oleh siapa pun, bahkan oleh pihak pengirim itu sendiri, melainkan hanya dapat dikembalikan ke bentuk aslinya menggunakan kunci privat yang disimpan secara rahasia dan eksklusif oleh sang penerima. Selain menjaga kerahasiaan data (confidentiality), arsitektur enkripsi asimetris juga menjadi pilar tanda tangan digital (digital signature) yang menjamin integritas data (integrity) serta nir-penyangkalan (non-repudiation) dalam protokol internet vital seperti HTTPS, SSL/TLS, Secure Shell (SSH), dan teknologi buku besar terdistribusi (blockchain).`,
    level_1: `Enkripsi asimetris adalah metode mengamankan pesan menggunakan dua kunci berbeda.
Metode ini menjaga data internet kita tetap aman dari penyadap.

Dua Jenis Kunci:
- Kunci Publik: Dibagikan ke siapa saja untuk mengunci pesan (enkripsi).
- Kunci Privat: Disimpan rahasia oleh pemilik untuk membuka pesan (dekripsi).

Cara Kerja Pengiriman Pesan:
- Pengirim mengetik pesan teks biasa (plaintext).
- Pengirim mengunci pesan menggunakan kunci publik milik penerima.
- Pesan berubah menjadi kode acak rahasia (ciphertext).
- Tidak ada yang bisa membuka kode itu di internet.
- Hanya penerima yang bisa membuka pesan dengan kunci privatnya.

Penerapan Sehari-hari:
- Menjaga keamanan belanja online dan perbankan digital.
- Membuka situs web yang diawali https:// secara aman.
- Tanda tangan digital untuk memastikan dokumen asli.`,
    level_2: `Enkripsi asimetris atau kriptografi kunci publik adalah sistem keamanan data yang menggunakan sepasang kunci berbeda untuk melindungi informasi. Sistem ini diciptakan untuk mengatasi kelemahan enkripsi konvensional yang sulit membagikan kunci rahasia secara aman melalui internet.

Sepasang kunci tersebut terdiri dari kunci publik yang disebarkan secara bebas dan kunci privat yang harus disimpan rapat oleh pemiliknya. Ketika seseorang ingin mengirim pesan rahasia, pengirim akan mengunci teks menggunakan kunci publik milik penerima, sehingga pesan berubah menjadi kode acak yang tidak dapat dibaca oleh orang lain.

Selanjutnya, hanya penerima pesan yang memegang kunci privat yang mampu mendekripsi pesan tersebut kembali ke bentuk semula. Oleh sebab itu, teknologi enkripsi asimetris sangat penting dalam mengamankan lalu lintas data web seperti protokol HTTPS, perbankan seluler, serta tanda tangan digital resmi.`,
    level_3: `Enkripsi asimetris merepresentasikan arsitektur kriptografi modern yang mentransformasikan model pertukaran kunci konvensional melalui pendayagunaan sepasang kunci matematis komplementer: kunci publik terdistribusi dan kunci privat eksklusif.

Pondasi komputasional sistem ini bertumpu pada fungsi satu arah berpintu jebakan (*trapdoor one-way function*), di mana proses enkripsi berlangsung efisien searah, namun kalkulasi inversi untuk proses dekripsi membutuhkan kompleksitas eksponensial tanpa kepemilikan parameter rahasia. Implementasi algoritma seperti RSA dan ECC mengeksploitasi batasan faktorisasi bilangan prima masif serta logaritma diskret kurva eliptik untuk menegakkan benteng keamanan kriptografis.

Melalui skema ini, pengirim mentransformasikan *plaintext* menjadi *ciphertext* memanfaatkan kunci publik penerima, yang secara matematis hanya dapat dipulihkan ke bentuk orisinal oleh kunci privat pasangannya. Selain menegakkan kerahasiaan (*confidentiality*), kerangka kerja asimetris memvalidasi keaslian tanda tangan digital untuk menegakkan integritas data serta nir-penyangkalan (*non-repudiation*) pada protokol fundamental seperti TLS/HTTPS, SSH, dan infrastruktur komputasi terdistribusi.`,
    glossary_json: JSON.stringify([
      {
        term: 'Kunci Publik (Public Key)',
        definition: 'Kunci matematis yang disebarkan secara terbuka untuk mengenkripsi data atau memverifikasi tanda tangan digital.',
      },
      {
        term: 'Kunci Privat (Private Key)',
        definition: 'Kunci rahasia milik pemilik yang digunakan secara eksklusif untuk mendekripsi teks tersandi atau membuat tanda tangan digital.',
      },
      {
        term: 'Enkripsi',
        definition: 'Proses pengubahan data teks biasa (plaintext) menjadi kode acak (ciphertext) agar tidak dapat dibaca pihak tidak berwenang.',
      },
      {
        term: 'Dekripsi',
        definition: 'Proses membalik teks tersandi (ciphertext) kembali menjadi data teks asli yang dapat dibaca menggunakan kunci yang tepat.',
      },
      {
        term: 'Nir-penyangkalan (Non-repudiation)',
        definition: 'Jaminan keamanan kriptografi bahwa pihak pengirim atau penandatangan data tidak dapat menyangkal keaslian pesan yang telah dikirimkannya.',
      },
    ]),
    discussion_prompts_json: JSON.stringify([
      'Mengapa kunci publik boleh dibagikan secara terbuka kepada siapa saja tanpa membahayakan kerahasiaan pesan?',
      'Bagaimana enkripsi asimetris membantu menjaga keamanan saat kamu berbelanja atau login di situs HTTPS?',
      'Apa perbedaan utama antara menjaga kerahasiaan (confidentiality) dan nir-penyangkalan (non-repudiation) pada tanda tangan digital?'
    ]),
    is_published: 1,
    created_at: new Date('2026-11-18T11:00:00Z').toISOString(),
    updated_at: new Date('2026-11-18T11:00:00Z').toISOString(),
  },
];

export const INITIAL_TEACHERS = [
  {
    id: 'tch-bio-01',
    name: 'Siti Aminah, M.Pd.',
    nip: '198503122010012015',
    subject: 'Biologi',
    email: 'siti.aminah@sma.merdeka.sch.id',
    status: 'Aktif',
    created_at: new Date('2026-11-01T08:00:00Z').toISOString(),
    updated_at: new Date('2026-11-01T08:00:00Z').toISOString(),
  },
  {
    id: 'tch-sej-02',
    name: 'Bambang Pratama, S.Pd.',
    nip: '198207192008011009',
    subject: 'Sejarah',
    email: 'bambang.pratama@sma.merdeka.sch.id',
    status: 'Aktif',
    created_at: new Date('2026-11-01T08:00:00Z').toISOString(),
    updated_at: new Date('2026-11-01T08:00:00Z').toISOString(),
  },
  {
    id: 'tch-inf-03',
    name: 'Dimas Wicaksono, M.Kom.',
    nip: '199104052018021004',
    subject: 'Informatika',
    email: 'dimas.wicaksono@sma.merdeka.sch.id',
    status: 'Aktif',
    created_at: new Date('2026-11-01T08:00:00Z').toISOString(),
    updated_at: new Date('2026-11-01T08:00:00Z').toISOString(),
  },
  {
    id: 'tch-fis-04',
    name: 'Rina Wijaya, S.Pd.',
    nip: '198711202012022003',
    subject: 'Fisika',
    email: 'rina.wijaya@sma.merdeka.sch.id',
    status: 'Aktif',
    created_at: new Date('2026-11-01T08:00:00Z').toISOString(),
    updated_at: new Date('2026-11-01T08:00:00Z').toISOString(),
  },
  {
    id: 'tch-kim-05',
    name: 'Hendra Gunawan, M.Si.',
    nip: '198006152005011007',
    subject: 'Kimia',
    email: 'hendra.gunawan@sma.merdeka.sch.id',
    status: 'Aktif',
    created_at: new Date('2026-11-01T08:00:00Z').toISOString(),
    updated_at: new Date('2026-11-01T08:00:00Z').toISOString(),
  },
  {
    id: 'tch-mat-06',
    name: 'Dian Lestari, S.Pd.',
    nip: '199308252019032011',
    subject: 'Matematika',
    email: 'dian.lestari@sma.merdeka.sch.id',
    status: 'Aktif',
    created_at: new Date('2026-11-01T08:00:00Z').toISOString(),
    updated_at: new Date('2026-11-01T08:00:00Z').toISOString(),
  },
];


