export const SUBJECTS = [
  'Biologi',
  'Sejarah',
  'Informatika',
  'Fisika',
  'Kimia',
  'Matematika',
  'Sosiologi',
  'Geografi',
  'Ekonomi',
  'Bahasa Indonesia',
];

export const GRADE_LEVELS = [
  'Kelas X / Fase E',
  'Kelas XI / Fase F',
  'Kelas XII / Fase F',
];

export const PRESETS = [
  {
    id: 'biologi-sintesis-protein',
    subject: 'Biologi',
    grade_level: 'Kelas XI / Fase F',
    title: 'Sintesis Protein: Transkripsi dan Translasi Seluler',
    text: `Sintesis protein merupakan proses anabolisme intraseluler yang fundamental bagi kelangsungan hidup organisme eukariotik maupun prokariotik. Proses ini mengubah informasi genetik yang tersimpan dalam untai ganda DNA (Deoxyribonucleic Acid) menjadi rantai polipeptida fungsional melalui dua tahap berkesinambungan: transkripsi dan translasi.

Pada tahap pertama, yakni transkripsi, enzim RNA polimerase mengikat daerah promotor pada molekul DNA di dalam nukleus untuk menginisiasi pemisahan untai ganda. Enzim ini kemudian membaca untai cetakan (antisense) dari arah 3' ke 5' guna mensintesis molekul mRNA (messenger RNA) komplemen dari arah 5' ke 3'. Setelah mengalami pemrosesan pasca-transkripsi berupa penambahan tudung 5' (5' cap), poliadenilasi pada ujung 3' (poly-A tail), dan splicing untuk membuang sekuens intron non-koding, mRNA matang ditranslokasikan ke sitoplasma melalui pori nukleus.

Tahap berikutnya adalah translasi yang berlangsung di ribosom bebas atau retikulum endoplasma kasar. Translasi diawali dengan pengikatan subunit kecil ribosom pada kodon start (AUG) pada molekul mRNA. Selanjutnya, molekul tRNA (transfer RNA) yang membawa antikodon komplemen dan asam amino metionin berpasangan secara spesifik dengan kodon tersebut. Subunit besar ribosom kemudian bergabung membentuk kompleks translasi aktif dengan tiga situs fungsional utama: situs A (aminoasil), situs P (peptidil), dan situs E (exit). Elongasi berlanjut seiring ribosom bergeser sepanjang kodon demi kodon hingga mencapai kodon stop (UAA, UAG, atau UGA), di mana faktor pelepasan (release factor) memicu disosiasi kompleks dan pembebasan rantai polipeptida yang baru terbentuk untuk kemudian mengalami pelipatan konformasional menjadi protein fungsional.`,
  },
  {
    id: 'sejarah-peristiwa-rengasdengklok',
    subject: 'Sejarah',
    grade_level: 'Kelas XI / Fase F',
    title: 'Dinamika Kemerdekaan: Peristiwa Rengasdengklok 1945',
    text: `Peristiwa Rengasdengklok yang terjadi pada dini hari tanggal 16 Agustus 1945 merupakan kulminasi dari eskalasi ketegangan ideologis dan metodologis antara golongan pemuda radikal-progresif dan golongan tua yang memegang kepemimpinan formal pergerakan nasional Indonesia. Perbedaan mendasar ini dipicu oleh tersiarnya kabar kapitulasi tanpa syarat Kekaisaran Jepang kepada Pasukan Sekutu setelah pengeboman atom di Hiroshima dan Nagasaki, suatu realitas kekosongan kekuasaan (vacuum of power) yang pertama kali diendus oleh Sutan Sjahrir melalui siaran radio gelombang pendek yang beroperasi secara klandestin.

Golongan muda yang dipelopori oleh Chaerul Saleh, Sukarni, Wikana, dan Sayuti Melik menuntut agar Proklamasi Kemerdekaan segera diproklamasikan secara unilateral oleh bangsa Indonesia sendiri tanpa keterlibatan Panitia Persiapan Kemerdekaan Indonesia (PPKI). Para pemuda berargumen bahwa kemerdekaan yang dideklarasikan melalui wadah bentukan militer Jepang tersebut berisiko delegitimasi historis serta berpotensi dicap oleh Sekutu sebagai hadiah ciptaan fasisme Tokyo. Sebaliknya, figur golongan tua seperti Ir. Soekarno dan Drs. Mohammad Hatta berpendirian kalkulatif bahwa proklamasi harus dibicarakan secara legal-institusional dalam rapat resmi PPKI demi menghindari pertumpahan darah prematur dengan garnisun tentara pendudukan Jepang yang masih bersenjata lengkap.

Kebuntuan perdebatan pada malam tanggal 15 Agustus 1945 di Pegangsaan Timur mendorong golongan pemuda mengambil tindakan pengamanan preventif. Pada pukul 04.00 WIB tanggal 16 Agustus 1945, Soekarno dan Hatta diungsikan ke Rengasdengklok, Karawang, sebuah markas tentara Pembela Tanah Air (PETA) pimpinan Cudanco Singgih yang dinilai aman dari pengawasan intelijen militer Jepang (Kenpeitai). Misi pengamanan ini bertujuan melepaskan dwitunggal dari segala bentuk intervensi maupun tekanan psikologis pihak Jepang. Melalui mediasi diplomatik intensif oleh Mr. Achmad Soebardjo yang menjamin keselamatan dan kepastian bahwa proklamasi akan diumumkan selambat-lambatnya pada 17 Agustus 1945 pukul 12.00 WIB, kedua tokoh nasional tersebut akhirnya dipulangkan ke Jakarta untuk merumuskan naskah proklamasi di kediaman Laksamana Muda Tadashi Maeda.`,
  },
  {
    id: 'informatika-enkripsi-asimetris',
    subject: 'Informatika',
    grade_level: 'Kelas X / Fase E',
    title: 'Kriptografi Kunci Publik: Cara Kerja Enkripsi Asimetris',
    text: `Enkripsi asimetris, atau yang secara luas dikenal sebagai kriptografi kunci publik (public-key cryptography), merupakan paradigma fundamental dalam keamanan siber modern yang mengatasi kelemahan kritikal dari sistem kriptografi simetris konvensional, khususnya terkait masalah distribusi kunci rahasia secara aman (key exchange problem). Tidak seperti enkripsi simetris yang bergantung pada satu kunci tunggal bersama untuk proses enkripsi maupun dekripsi, sistem asimetris mengimplementasikan sepasang kunci matematis yang berbeda namun terikat secara fungsional: kunci publik (public key) dan kunci privat (private key).

Mekanisme matematis yang mendasari pasangan kunci ini berpijak pada fungsi satu arah dengan celah rahasia (trapdoor one-way functions), yaitu operasi komputasi yang sangat mudah dikalkulasi dalam satu arah tetapi secara eksponensial mustahil dibalik tanpa mengetahui parameter rahasia tertentu. Sebagai contoh, algoritma RSA memanfaatkan tingkat kesulitan faktorisasi bilangan prima berukuran sangat besar (mencapai ribuan bit), sedangkan Elliptic Curve Cryptography (ECC) mengeksploitasi kompleksitas logaritma diskret pada kurva eliptik.

Dalam skenario komunikasi data yang aman, pengirim pesan akan mengenkripsi teks biasa (plaintext) menggunakan kunci publik milik penerima yang dipublikasikan secara terbuka tanpa risiko kompromi keamanan. Hasil transformasi tersebut berupa teks tersandi (ciphertext) yang tidak dapat didekripsi oleh siapa pun, bahkan oleh pihak pengirim itu sendiri, melainkan hanya dapat dikembalikan ke bentuk aslinya menggunakan kunci privat yang disimpan secara rahasia dan eksklusif oleh sang penerima. Selain menjaga kerahasiaan data (confidentiality), arsitektur enkripsi asimetris juga menjadi pilar tanda tangan digital (digital signature) yang menjamin integritas data (integrity) serta nir-penyangkalan (non-repudiation) dalam protokol internet vital seperti HTTPS, SSL/TLS, Secure Shell (SSH), dan teknologi buku besar terdistribusi (blockchain).`,
  },
];
