/* =========================================================
   app.js — Fungsi bersama yang dipakai semua halaman
   - Helper format (rupiah, durasi, tanggal, jam)
   - Object "Store" untuk LocalStorage
   - Logika jadwal: cek bentrok & daftar slot jam
   - Navigasi mobile, toast (jQuery), dan modal (DOM)
   ========================================================= */

/* ---------- 1. Helper format ---------- */

// Mengubah angka menjadi format Rupiah, contoh: 85000 -> "Rp 85.000"
function formatRupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

// Mengubah menit menjadi teks, contoh: 90 -> "1 jam 30 menit"
function formatDurasi(menit) {
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  if (jam === 0) return sisa + " menit";
  if (sisa === 0) return jam + " jam";
  return jam + " jam " + sisa + " menit";
}

// "09:30" -> 570 (menit sejak 00:00)
function jamKeMenit(jam) {
  const bagian = jam.split(":");
  return parseInt(bagian[0], 10) * 60 + parseInt(bagian[1], 10);
}

// 570 -> "09:30"
function menitKeJam(menit) {
  const j = String(Math.floor(menit / 60)).padStart(2, "0");
  const m = String(menit % 60).padStart(2, "0");
  return j + ":" + m;
}

// Tanggal lokal format YYYY-MM-DD (bisa digeser beberapa hari)
function tanggalISO(geserHari) {
  const d = new Date();
  d.setDate(d.getDate() + (geserHari || 0));
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const hari = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + bulan + "-" + hari;
}

// "2026-12-13" -> "Minggu, 13 Desember 2026"
function formatTanggal(iso, pendek) {
  const p = iso.split("-");
  const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  const opsi = pendek
    ? { weekday: "short", day: "numeric", month: "short" }
    : { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  return d.toLocaleDateString("id-ID", opsi);
}

// Mencegah teks input pengguna dibaca sebagai HTML (keamanan)
function escapeHtml(teks) {
  return String(teks)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ---------- 2. Pencarian data master ---------- */

function cariLayanan(id) {
  return LAYANAN.find(function (l) { return l.id === id; });
}

function cariStylist(id) {
  return STYLIST.find(function (s) { return s.id === id; });
}

function namaKategori(id) {
  const k = KATEGORI.find(function (k) { return k.id === id; });
  return k ? k.nama : id;
}

// Menghitung total harga & durasi dari daftar id layanan (LOOPING)
function hitungTotal(daftarId) {
  let harga = 0;
  let durasi = 0;
  for (let i = 0; i < daftarId.length; i++) {
    const layanan = cariLayanan(daftarId[i]);
    if (layanan) {
      harga += layanan.harga;
      durasi += layanan.durasi;
    }
  }
  return { harga: harga, durasi: durasi };
}

/* ---------- 3. Object Store: penyimpanan LocalStorage ---------- */

const Store = {
  KUNCI_BOOKING: "seruni_bookings",
  KUNCI_PILIHAN: "seruni_pilihan",
  KUNCI_SEED: "seruni_seeded",
  KUNCI_DRAF: "seruni_draf",

  // Membaca array booking dari LocalStorage
  ambilBooking: function () {
    try {
      const data = JSON.parse(localStorage.getItem(this.KUNCI_BOOKING));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  },

  simpanBooking: function (daftar) {
    localStorage.setItem(this.KUNCI_BOOKING, JSON.stringify(daftar));
  },

  tambahBooking: function (booking) {
    const daftar = this.ambilBooking();
    daftar.push(booking);
    this.simpanBooking(daftar);
  },

  ubahStatus: function (kode, statusBaru) {
    const daftar = this.ambilBooking();
    for (const b of daftar) {
      if (b.kode === kode) {
        b.status = statusBaru;
      }
    }
    this.simpanBooking(daftar);
  },

  hapusBooking: function (kode) {
    const sisa = this.ambilBooking().filter(function (b) { return b.kode !== kode; });
    this.simpanBooking(sisa);
  },

  // Layanan yang dipilih di halaman Perawatan (dibawa ke halaman Booking)
  ambilPilihan: function () {
    try {
      const data = JSON.parse(localStorage.getItem(this.KUNCI_PILIHAN));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  },

  simpanPilihan: function (daftarId) {
    localStorage.setItem(this.KUNCI_PILIHAN, JSON.stringify(daftarId));
    // beri tahu halaman bahwa pilihan berubah (untuk badge di tombol Booking)
    document.dispatchEvent(new CustomEvent("pilihanberubah"));
  },

  // Draf data diri di form booking (agar tidak hilang saat halaman di-refresh)
  ambilDraf: function () {
    try {
      return JSON.parse(localStorage.getItem(this.KUNCI_DRAF)) || null;
    } catch (e) {
      return null;
    }
  },

  simpanDraf: function (draf) {
    localStorage.setItem(this.KUNCI_DRAF, JSON.stringify(draf));
  },

  hapusDraf: function () {
    localStorage.removeItem(this.KUNCI_DRAF);
  },

  hapusSemua: function () {
    localStorage.removeItem(this.KUNCI_BOOKING);
    localStorage.removeItem(this.KUNCI_PILIHAN);
    localStorage.removeItem(this.KUNCI_DRAF);
    localStorage.setItem(this.KUNCI_SEED, "1");
    document.dispatchEvent(new CustomEvent("pilihanberubah"));
  }
};

// Membuat kode booking unik, contoh: SRN-1213-047
function buatKodeBooking(tanggal) {
  const p = tanggal.split("-");
  const daftar = Store.ambilBooking();
  let kode;
  do {
    const acak = String(Math.floor(Math.random() * 1000)).padStart(3, "0");
    kode = "SRN-" + p[1] + p[2] + "-" + acak;
  } while (daftar.some(function (b) { return b.kode === kode; }));
  return kode;
}

/* ---------- 4. Logika jadwal ---------- */

// Mengecek apakah jadwal baru bertabrakan dengan booking lain milik stylist yang sama
function cekBentrok(stylistId, tanggal, jamMulai, durasi) {
  const mulaiBaru = jamKeMenit(jamMulai);
  const selesaiBaru = mulaiBaru + durasi;
  const daftar = Store.ambilBooking();

  for (const b of daftar) {
    // Booking yang dibatalkan tidak mengunci jadwal
    if (b.status === "Dibatalkan") continue;
    if (b.stylistId !== stylistId || b.tanggal !== tanggal) continue;

    const mulaiLama = jamKeMenit(b.jam);
    const selesaiLama = mulaiLama + b.durasi;
    // Dua rentang waktu bertabrakan jika saling tumpang tindih
    if (mulaiBaru < selesaiLama && selesaiBaru > mulaiLama) {
      return true;
    }
  }
  return false;
}

// Menghasilkan daftar slot jam beserta status ketersediaannya
function daftarSlot(stylistId, tanggal, durasi) {
  const buka = jamKeMenit(SALON.jamBuka);
  const tutup = jamKeMenit(SALON.jamTutup);
  const sekarang = new Date();
  const menitSekarang = sekarang.getHours() * 60 + sekarang.getMinutes();
  const hariIni = tanggal === tanggalISO(0);
  const hasil = [];

  for (let m = buka; m < tutup; m += SALON.intervalSlot) {
    const jam = menitKeJam(m);
    let alasan = "";

    // SELECTION: menentukan alasan slot tidak tersedia
    if (hariIni && m <= menitSekarang) {
      alasan = "Sudah lewat";
    } else if (m + durasi > tutup) {
      alasan = "Melewati jam tutup";
    } else if (cekBentrok(stylistId, tanggal, jam, durasi)) {
      alasan = "Sudah terisi";
    }

    hasil.push({ jam: jam, tersedia: alasan === "", alasan: alasan });
  }
  return hasil;
}

// Menentukan kelas CSS badge berdasarkan status (SWITCH)
function kelasStatus(status) {
  switch (status) {
    case "Menunggu":
      return "badge badge--menunggu";
    case "Dikonfirmasi":
      return "badge badge--konfirmasi";
    case "Selesai":
      return "badge badge--selesai";
    case "Dibatalkan":
      return "badge badge--batal";
    default:
      return "badge";
  }
}

/* ---------- 5. Data contoh agar aplikasi tidak kosong saat pertama dibuka ---------- */

function isiDataContoh() {
  const contoh = [
    { nama: "Sinta Maharani", hp: "081234560001", email: "sinta@contoh.id", layanan: ["L02"], stylistId: "sari", geser: 0, jam: "09:00", status: "Selesai" },
    { nama: "Nabila Putri", hp: "081234560002", email: "", layanan: ["L01"], stylistId: "rina", geser: 0, jam: "10:00", status: "Dikonfirmasi" },
    { nama: "Aulia Kirana", hp: "081234560003", email: "aulia@contoh.id", layanan: ["L06", "L08"], stylistId: "dewi", geser: 0, jam: "13:00", status: "Dikonfirmasi" },
    { nama: "Fitri Handayani", hp: "081234560004", email: "", layanan: ["L12"], stylistId: "maya", geser: 0, jam: "15:00", status: "Menunggu" },
    { nama: "Rizka Amalia", hp: "081234560005", email: "", layanan: ["L05"], stylistId: "rina", geser: 0, jam: "14:00", status: "Menunggu" },
    { nama: "Nabila Putri", hp: "081234560002", email: "", layanan: ["L06"], stylistId: "dewi", geser: -3, jam: "11:00", status: "Selesai" },
    { nama: "Dinda Lestari", hp: "081234560006", email: "dinda@contoh.id", layanan: ["L16", "L18"], stylistId: "dewi", geser: -1, jam: "08:00", status: "Selesai" },
    { nama: "Tasya Nuraini", hp: "081234560007", email: "", layanan: ["L13", "L15"], stylistId: "sari", geser: -1, jam: "16:00", status: "Selesai" },
    { nama: "Rahma Safitri", hp: "081234560008", email: "", layanan: ["L10", "L11"], stylistId: "maya", geser: -2, jam: "10:30", status: "Dibatalkan" },
    { nama: "Aulia Kirana", hp: "081234560003", email: "aulia@contoh.id", layanan: ["L03"], stylistId: "rina", geser: 1, jam: "11:00", status: "Menunggu" },
    { nama: "Putri Ayu", hp: "081234560009", email: "", layanan: ["L14"], stylistId: "sari", geser: 2, jam: "13:30", status: "Menunggu" }
  ];

  const daftar = [];
  contoh.forEach(function (c, i) {
    const tanggal = tanggalISO(c.geser);
    // Jam 08:00 di atas hanya contoh; dikoreksi ke jam buka
    const jam = jamKeMenit(c.jam) < jamKeMenit(SALON.jamBuka) ? SALON.jamBuka : c.jam;
    const total = hitungTotal(c.layanan);
    const p = tanggal.split("-");
    daftar.push({
      kode: "SRN-" + p[1] + p[2] + "-" + String(100 + i * 7),
      nama: c.nama,
      hp: c.hp,
      email: c.email,
      catatan: "",
      layanan: c.layanan,
      stylistId: c.stylistId,
      tanggal: tanggal,
      jam: jam,
      durasi: total.durasi,
      total: total.harga,
      status: c.status,
      dibuat: new Date().toISOString()
    });
  });

  Store.simpanBooking(daftar);
  localStorage.setItem(Store.KUNCI_SEED, "1");
}

// Isi data contoh hanya sekali, saat aplikasi pertama kali dibuka
if (!localStorage.getItem(Store.KUNCI_SEED)) {
  isiDataContoh();
}

/* ---------- 6. Komponen tampilan ---------- */

// Toast notifikasi memakai jQuery (fadeIn / fadeOut)
// aksi (opsional): { label: "Urungkan", fungsi: function () {...} }
function tampilkanToast(pesan, tipe, aksi) {
  let $wadah = $(".toast-wadah");
  if ($wadah.length === 0) {
    $wadah = $('<div class="toast-wadah" role="status" aria-live="polite"></div>').appendTo("body");
  }
  // batasi maksimal 3 toast agar layar tidak penuh
  $wadah.children().slice(0, -2).remove();

  const $toast = $('<div class="toast"></div>')
    .addClass(tipe === "error" ? "toast--error" : "toast--ok")
    .append($("<span></span>").text(pesan))
    .hide()
    .appendTo($wadah);

  const lama = aksi ? 5000 : 2600;
  const timer = setTimeout(tutup, lama);

  function tutup() {
    $toast.stop(true).fadeOut(250, function () {
      $(this).remove();
    });
  }

  if (aksi) {
    $('<button type="button" class="toast__aksi"></button>')
      .text(aksi.label)
      .on("click", function () {
        clearTimeout(timer);
        aksi.fungsi();
        tutup();
      })
      .appendTo($toast);
  }

  $toast.fadeIn(200);
}

// Modal dialog memakai DOM murni + addEventListener
let elemenFokusSebelumModal = null;

function bukaModal(judul, isiHtml, tombolHtml) {
  tutupModal();
  elemenFokusSebelumModal = document.activeElement;

  const latar = document.createElement("div");
  latar.className = "modal-latar";
  latar.innerHTML =
    '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-judul">' +
      '<div class="modal__kepala">' +
        '<h2 id="modal-judul">' + judul + "</h2>" +
        '<button type="button" class="modal__tutup" aria-label="Tutup">' +
          '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
        "</button>" +
      "</div>" +
      '<div class="modal__isi">' + isiHtml + "</div>" +
      (tombolHtml ? '<div class="modal__aksi">' + tombolHtml + "</div>" : "") +
    "</div>";

  document.body.appendChild(latar);
  document.body.classList.add("modal-terbuka");

  latar.querySelector(".modal__tutup").addEventListener("click", tutupModal);
  latar.addEventListener("click", function (e) {
    if (e.target === latar) tutupModal();
  });
  latar.querySelector(".modal__tutup").focus();
  return latar;
}

function tutupModal() {
  const latar = document.querySelector(".modal-latar");
  if (latar) {
    latar.remove();
    document.body.classList.remove("modal-terbuka");
    if (elemenFokusSebelumModal) elemenFokusSebelumModal.focus();
  }
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") tutupModal();
});

/* ---------- 7. Navigasi (jQuery) ---------- */

// Matikan animasi jQuery bila pengguna memilih "kurangi animasi" di perangkatnya
if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  $.fx.off = true;
}

$(function () {
  // Tombol menu di layar kecil: buka/tutup navigasi dengan slideToggle
  $(".nav-toggle").on("click", function () {
    const terbuka = $(this).attr("aria-expanded") === "true";
    $(this).attr("aria-expanded", String(!terbuka));
    $(".nav-utama").stop(true, true).slideToggle(200);
  });

  // Saat layar dilebarkan kembali, kembalikan tampilan nav
  $(window).on("resize", function () {
    if (window.innerWidth > 760) {
      $(".nav-utama").removeAttr("style");
      $(".nav-toggle").attr("aria-expanded", "false");
    }
  });

  // Tahun berjalan di footer
  $(".tahun-ini").text(new Date().getFullYear());

  // Badge jumlah perawatan terpilih di tombol Booking & tombol menu HP
  const $tombolBooking = $(".nav-utama a.tombol--utama");
  const $badge = $('<span class="badge-pilihan" aria-hidden="true"></span>').appendTo($tombolBooking);
  const $titik = $('<span class="badge-pilihan badge-pilihan--menu" aria-hidden="true"></span>').appendTo(".nav-toggle");
  let jumlahSebelum = null;

  function perbaruiBadge() {
    const jumlah = Store.ambilPilihan().length;
    $badge.add($titik).text(jumlah).css("display", jumlah > 0 ? "inline-block" : "none");
    $tombolBooking.attr("aria-label", jumlah > 0 ? "Booking, " + jumlah + " perawatan dipilih" : null);

    // animasi "pop" hanya saat jumlah berubah, bukan saat halaman dibuka
    if (jumlahSebelum !== null && jumlah !== jumlahSebelum && jumlah > 0) {
      $badge.add($titik).removeClass("pop");
      void $badge[0].offsetWidth; // reset animasi
      $badge.add($titik).addClass("pop");
    }
    jumlahSebelum = jumlah;
  }

  document.addEventListener("pilihanberubah", perbaruiBadge);
  perbaruiBadge();
});
