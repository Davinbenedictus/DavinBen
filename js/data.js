/* =========================================================
   data.js — Data master Seruni Beauty Salon
   Berisi OBJECT dan ARRAY OF OBJECT: info salon, kategori,
   daftar perawatan (layanan), stylist, dan status booking.
   ========================================================= */

// Object: informasi umum salon
const SALON = {
  nama: "Seruni Beauty Salon",
  alamat: "Jl. Melati Raya No. 12, Serang, Banten",
  telepon: "0812-0000-1313",
  jamBuka: "09:00",
  jamTutup: "20:00",
  intervalSlot: 30 // menit antar pilihan jam mulai
};

// Array of object: kategori perawatan
const KATEGORI = [
  { id: "rambut", nama: "Rambut" },
  { id: "wajah", nama: "Wajah" },
  { id: "kuku", nama: "Kuku" },
  { id: "spa", nama: "Spa & pijat" },
  { id: "makeup", nama: "Make-up" }
];

// Array of object: daftar perawatan (jenis layanan)
const LAYANAN = [
  { id: "L01", nama: "Potong & styling", kategori: "rambut", durasi: 60, harga: 75000, populer: true,
    deskripsi: "Konsultasi model, keramas, potong, lalu blow dan styling.",
    detail: "Cocok untuk ganti model atau sekadar merapikan ujung rambut. Sudah termasuk vitamin rambut." },
  { id: "L02", nama: "Creambath", kategori: "rambut", durasi: 60, harga: 85000, populer: true,
    deskripsi: "Krim perawatan, pijat kepala, bahu, dan tangan.",
    detail: "Pilihan krim: ginseng, alpukat, atau lidah buaya. Membantu rambut lembap dan badan lebih rileks." },
  { id: "L03", nama: "Hair spa", kategori: "rambut", durasi: 75, harga: 120000, populer: false,
    deskripsi: "Masker, uap, dan serum untuk rambut kering atau rusak.",
    detail: "Dianjurkan untuk rambut yang sering dicatok atau diwarnai. Hasil terasa setelah satu kali perawatan." },
  { id: "L04", nama: "Smoothing", kategori: "rambut", durasi: 180, harga: 350000, populer: false,
    deskripsi: "Meluruskan dan menghaluskan rambut hingga 3–4 bulan.",
    detail: "Harga untuk rambut sebahu. Rambut lebih panjang dikenakan biaya tambahan di tempat." },
  { id: "L05", nama: "Pewarnaan rambut", kategori: "rambut", durasi: 150, harga: 300000, populer: false,
    deskripsi: "Satu warna penuh dengan cat bebas amonia.",
    detail: "Termasuk tes alergi singkat dan konsultasi warna yang sesuai warna kulit." },
  { id: "L06", nama: "Facial basic", kategori: "wajah", durasi: 60, harga: 100000, populer: true,
    deskripsi: "Pembersihan, ekstraksi komedo, masker, dan pijat wajah.",
    detail: "Perawatan rutin untuk semua jenis kulit. Disarankan setiap 3–4 minggu." },
  { id: "L07", nama: "Facial brightening", kategori: "wajah", durasi: 75, harga: 165000, populer: false,
    deskripsi: "Facial lengkap dengan serum vitamin C dan masker jeli.",
    detail: "Membantu kulit tampak lebih cerah dan segar. Tidak dianjurkan untuk kulit yang sedang iritasi." },
  { id: "L08", nama: "Totok wajah", kategori: "wajah", durasi: 30, harga: 50000, populer: false,
    deskripsi: "Pijat titik wajah untuk melancarkan peredaran darah.",
    detail: "Bisa ditambahkan setelah facial atau dilakukan sendiri saat waktu sempit." },
  { id: "L09", nama: "Eyelash extension", kategori: "wajah", durasi: 90, harga: 200000, populer: false,
    deskripsi: "Pemasangan bulu mata satu per satu, model natural.",
    detail: "Tahan 3–4 minggu. Hindari air dan uap selama 24 jam setelah pemasangan." },
  { id: "L10", nama: "Manicure", kategori: "kuku", durasi: 45, harga: 60000, populer: false,
    deskripsi: "Rendam, rapikan kutikula, bentuk kuku, dan kutek biasa.",
    detail: "Termasuk pijat tangan singkat. Pilihan warna kutek tersedia di salon." },
  { id: "L11", nama: "Pedicure", kategori: "kuku", durasi: 60, harga: 70000, populer: false,
    deskripsi: "Rendam air hangat, scrub tumit, rapikan kuku kaki.",
    detail: "Membantu mengurangi kulit kering dan pecah-pecah di tumit." },
  { id: "L12", nama: "Nail art gel", kategori: "kuku", durasi: 90, harga: 150000, populer: true,
    deskripsi: "Kutek gel tahan lama dengan motif pilihan.",
    detail: "Tahan sampai 3 minggu tanpa mengelupas. Bawa contoh motif favoritmu." },
  { id: "L13", nama: "Body massage", kategori: "spa", durasi: 60, harga: 120000, populer: false,
    deskripsi: "Pijat seluruh badan dengan minyak aromaterapi.",
    detail: "Pilihan tekanan lembut atau kuat. Kabari terapis bila ada bagian badan yang sakit." },
  { id: "L14", nama: "Lulur tradisional", kategori: "spa", durasi: 90, harga: 150000, populer: false,
    deskripsi: "Lulur rempah, masker badan, lalu mandi susu.",
    detail: "Resep lulur kunyit dan beras khas perawatan pengantin Jawa." },
  { id: "L15", nama: "Refleksi kaki", kategori: "spa", durasi: 45, harga: 80000, populer: false,
    deskripsi: "Pijat titik refleksi telapak kaki dan betis.",
    detail: "Pas setelah seharian berdiri atau perjalanan jauh." },
  { id: "L16", nama: "Make-up wisuda", kategori: "makeup", durasi: 90, harga: 250000, populer: true,
    deskripsi: "Riasan flawless yang awet seharian, termasuk bulu mata.",
    detail: "Datang dengan wajah bersih. Bisa digabung dengan hijab do atau sanggul." },
  { id: "L17", nama: "Make-up pesta", kategori: "makeup", durasi: 90, harga: 300000, populer: false,
    deskripsi: "Riasan untuk kondangan, lamaran, atau acara malam.",
    detail: "Konsultasi tema dan warna baju sebelum mulai dirias." },
  { id: "L18", nama: "Hijab do", kategori: "makeup", durasi: 30, harga: 75000, populer: false,
    deskripsi: "Penataan hijab rapi sesuai bentuk wajah dan acara.",
    detail: "Bawa hijab dan inner sendiri. Aksesori bros tersedia di salon." }
];

// Array of object: stylist / terapis
const STYLIST = [
  { id: "rina", nama: "Rina", keahlian: ["rambut"], keterangan: "Rambut & pewarnaan" },
  { id: "dewi", nama: "Dewi", keahlian: ["wajah", "makeup"], keterangan: "Wajah & make-up" },
  { id: "maya", nama: "Maya", keahlian: ["kuku", "makeup"], keterangan: "Kuku & nail art" },
  { id: "sari", nama: "Sari", keahlian: ["spa", "rambut"], keterangan: "Spa & creambath" }
];

// Array status booking (urutan alur pengerjaan)
const STATUS_BOOKING = ["Menunggu", "Dikonfirmasi", "Selesai", "Dibatalkan"];
