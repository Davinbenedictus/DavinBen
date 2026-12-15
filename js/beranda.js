/* =========================================================
   beranda.js — Halaman Beranda (index.html)
   - Jadwal stylist per jam, bisa ganti hari (7 hari ke depan)
   - Penanda jam sekarang & info rentang waktu yang terisi
   - Cek status booking memakai kode booking
   - Daftar harga dikelompokkan per kategori
   - Daftar stylist & info lokasi
   Memakai DOM murni (querySelector, createElement, innerHTML)
   ========================================================= */

let tanggalJadwal = tanggalISO(0); // tanggal yang sedang ditampilkan di jadwal
const JUMLAH_HARI = 7;

// Mencari booking stylist yang menempati rentang [mulai, selesai) pada tanggal tertentu
function cariBookingDiJam(stylistId, tanggal, mulai, selesai) {
  const daftar = Store.ambilBooking();
  for (let i = 0; i < daftar.length; i++) {
    const b = daftar[i];
    if (b.status === "Dibatalkan") continue;
    if (b.stylistId !== stylistId || b.tanggal !== tanggal) continue;
    const bMulai = jamKeMenit(b.jam);
    const bSelesai = bMulai + b.durasi;
    if (mulai < bSelesai && selesai > bMulai) return b;
  }
  return null;
}

/* ---------- 1. Strip pilihan hari ---------- */
function tampilkanStripHari() {
  const strip = document.getElementById("strip-hari");
  let html = "";

  for (let i = 0; i < JUMLAH_HARI; i++) {
    const iso = tanggalISO(i);
    const p = iso.split("-");
    const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    const namaHari = i === 0 ? "Hari ini" : d.toLocaleDateString("id-ID", { weekday: "short" });

    html +=
      '<button type="button" class="hari" data-tanggal="' + iso + '" aria-pressed="' + (iso === tanggalJadwal) + '" ' +
        'aria-label="' + formatTanggal(iso) + '">' +
        "<span>" + namaHari + "</span><strong>" + d.getDate() + "</strong>" +
      "</button>";
  }
  strip.innerHTML = html;
}

/* ---------- 2. Tabel jadwal ---------- */
function tampilkanJadwal(animasi) {
  const tabel = document.getElementById("tabel-janji");
  const hariIni = tanggalISO(0);
  const lihatHariIni = tanggalJadwal === hariIni;
  const sekarang = new Date();
  const menitSekarang = sekarang.getHours() * 60 + sekarang.getMinutes();
  const jamBuka = jamKeMenit(SALON.jamBuka) / 60;
  const jamTutup = jamKeMenit(SALON.jamTutup) / 60;

  // Judul menyesuaikan hari yang dipilih (SELECTION)
  let judul;
  if (lihatHariIni) {
    judul = "Jadwal hari ini";
  } else if (tanggalJadwal === tanggalISO(1)) {
    judul = "Jadwal besok";
  } else {
    const p = tanggalJadwal.split("-");
    judul = "Jadwal " + new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]))
      .toLocaleDateString("id-ID", { weekday: "long" });
  }
  document.getElementById("judul-jadwal").textContent = judul;
  document.getElementById("tanggal-hari-ini").textContent = formatTanggal(tanggalJadwal);
  tabel.classList.toggle("tanpa-animasi", !animasi);

  // Kepala tabel: nama stylist
  let kepala = '<tr><th scope="col"><span class="visually-hidden">Jam</span></th>';
  STYLIST.forEach(function (s) {
    kepala += '<th scope="col">' + s.nama + "<small>" + s.keterangan + "</small></th>";
  });
  kepala += "</tr>";
  tabel.querySelector("thead").innerHTML = kepala;

  // Isi tabel: satu baris per jam
  let isi = "";
  let urutan = 0;
  let jumlahKosong = 0;

  for (let jam = jamBuka; jam < jamTutup; jam++) {
    const mulai = jam * 60;
    const barisSekarang = lihatHariIni && menitSekarang >= mulai && menitSekarang < mulai + 60;

    isi += "<tr" + (barisSekarang ? ' class="jam-sekarang"' : "") + '><th scope="row">' +
      menitKeJam(mulai) + (barisSekarang ? '<span class="visually-hidden"> (sekarang)</span>' : "") + "</th>";

    for (const s of STYLIST) {
      const tunda = "--tunda:" + (urutan * 0.015).toFixed(3) + "s";
      urutan++;

      // Jam mulai yang bisa dipesan: HH:00, atau HH:30 bila HH:00 sudah lewat (hanya untuk hari ini)
      let jamBooking = menitKeJam(mulai);
      if (lihatHariIni && mulai <= menitSekarang) {
        jamBooking = mulai + 30 > menitSekarang ? menitKeJam(mulai + 30) : null;
      }

      const terisi = cariBookingDiJam(s.id, tanggalJadwal, mulai, mulai + 60);
      let sel;

      if (terisi) {
        const rentang = terisi.jam + "–" + menitKeJam(jamKeMenit(terisi.jam) + terisi.durasi);
        sel = '<span class="slot-janji slot-janji--terisi" style="' + tunda + '" data-info="' + rentang + '" ' +
              'aria-label="' + s.nama + " terisi " + rentang + '">Terisi</span>';
      } else if (jamBooking === null) {
        sel = '<span class="slot-janji slot-janji--lewat" style="' + tunda + '">Lewat</span>';
      } else {
        jumlahKosong++;
        const tautan = "booking.html?stylist=" + s.id + "&tanggal=" + tanggalJadwal + "&jam=" + jamBooking;
        sel = '<a class="slot-janji" style="' + tunda + '" href="' + tautan + '" ' +
              'aria-label="Booking ' + s.nama + " jam " + jamBooking + '">Pilih</a>';
      }
      isi += "<td>" + sel + "</td>";
    }
    isi += "</tr>";
  }
  tabel.querySelector("tbody").innerHTML = isi;

  document.getElementById("catatan-jadwal").textContent = jumlahKosong > 0
    ? "Masih ada " + jumlahKosong + " jam kosong. Klik salah satu untuk langsung booking dengan stylist itu."
    : "Semua jam sudah terisi atau lewat. Coba pilih hari lain.";
}

/* ---------- 3. Cek status booking ---------- */
function tampilkanHasilCek(kode) {
  const hasil = document.getElementById("hasil-cek");
  const bersih = kode.trim().toUpperCase();

  // Validasi format kode: SRN-MMDD-XXX
  if (bersih === "") {
    hasil.innerHTML = '<p class="cek-pesan cek-pesan--error">Masukkan kode booking dulu.</p>';
    return;
  }
  if (!/^SRN-\d{4}-\d{3}$/.test(bersih)) {
    hasil.innerHTML = '<p class="cek-pesan cek-pesan--error">Format kode belum benar. Contoh yang benar: SRN-1213-107.</p>';
    return;
  }

  const b = Store.ambilBooking().find(function (x) { return x.kode === bersih; });
  if (!b) {
    hasil.innerHTML = '<p class="cek-pesan cek-pesan--error">Kode ' + bersih + " tidak ditemukan. Periksa lagi huruf dan angkanya.</p>";
    return;
  }

  // Pelacak status: Menunggu -> Dikonfirmasi -> Selesai
  const alur = ["Menunggu", "Dikonfirmasi", "Selesai"];
  const posisi = alur.indexOf(b.status);
  let pelacak = "";

  if (b.status === "Dibatalkan") {
    pelacak = '<p class="cek-pesan">Booking ini sudah dibatalkan. Silakan buat booking baru bila masih ingin datang.</p>';
  } else {
    pelacak = '<ol class="pelacak">';
    alur.forEach(function (langkah, i) {
      let kelas = "";
      if (i < posisi) kelas = "lewat";
      else if (i === posisi) kelas = "aktif";
      pelacak += '<li class="' + kelas + '"' + (i === posisi ? ' aria-current="step"' : "") + ">" + langkah + "</li>";
    });
    pelacak += "</ol>";
  }

  const namaLayanan = b.layanan.map(function (id) { return cariLayanan(id).nama; }).join(", ");
  hasil.innerHTML =
    '<div class="kartu-cek">' +
      '<div class="kartu-cek__kepala">' +
        '<strong class="kartu-cek__kode">' + b.kode + "</strong>" +
        '<span class="' + kelasStatus(b.status) + '">' + b.status + "</span>" +
      "</div>" +
      pelacak +
      '<dl class="rincian">' +
        "<div><dt>Atas nama</dt><dd>" + escapeHtml(b.nama.split(" ")[0]) + "</dd></div>" +
        "<div><dt>Perawatan</dt><dd>" + namaLayanan + "</dd></div>" +
        "<div><dt>Stylist</dt><dd>" + cariStylist(b.stylistId).nama + "</dd></div>" +
        "<div><dt>Jadwal</dt><dd>" + formatTanggal(b.tanggal) + ", " + b.jam + "–" +
          menitKeJam(jamKeMenit(b.jam) + b.durasi) + "</dd></div>" +
      "</dl>" +
    "</div>";
}

// Tombol kode contoh agar mudah dicoba
function tampilkanContohKode() {
  const wadah = document.getElementById("contoh-kode");
  const aktif = Store.ambilBooking().filter(function (b) { return b.status !== "Dibatalkan"; });
  if (aktif.length === 0) {
    wadah.textContent = "";
    return;
  }
  const contoh = aktif[aktif.length - 1].kode;
  wadah.innerHTML = 'Belum punya kode? Coba <button type="button" class="tombol-tautan" data-kode="' + contoh + '">' + contoh + "</button>";
}

/* ---------- 4. Daftar harga per kategori (looping bersarang) ---------- */
function tampilkanDaftarHarga() {
  const wadah = document.getElementById("daftar-harga");
  wadah.innerHTML = "";

  KATEGORI.forEach(function (kat) {
    const grup = document.createElement("div");
    grup.className = "grup-harga";

    let baris = "";
    for (const l of LAYANAN) {
      if (l.kategori !== kat.id) continue;
      baris +=
        '<li class="baris-harga">' +
          '<span class="baris-harga__nama">' + l.nama + "</span>" +
          '<span class="baris-harga__durasi">' + l.durasi + " mnt</span>" +
          '<span class="baris-harga__titik" aria-hidden="true"></span>' +
          '<span class="baris-harga__harga">' + formatRupiah(l.harga) + "</span>" +
        "</li>";
    }

    grup.innerHTML =
      '<h3><a href="layanan.html?kategori=' + kat.id + '">' + kat.nama + "</a></h3>" +
      "<ul>" + baris + "</ul>";
    wadah.appendChild(grup);
  });
}

/* ---------- 5. Stylist & info salon ---------- */
function tampilkanStylist() {
  const daftar = document.getElementById("daftar-stylist");
  daftar.innerHTML = STYLIST.map(function (s) {
    return (
      "<li>" +
        '<span class="inisial" aria-hidden="true">' + s.nama.charAt(0) + "</span>" +
        "<div><strong>" + s.nama + "</strong><span>" + s.keterangan + "</span></div>" +
      "</li>"
    );
  }).join("");

  document.getElementById("info-alamat").textContent = SALON.alamat;
  document.getElementById("info-telepon").textContent = SALON.telepon;
}

/* ---------- Event listener ---------- */
document.addEventListener("DOMContentLoaded", function () {
  tampilkanStripHari();
  tampilkanJadwal(true);
  tampilkanDaftarHarga();
  tampilkanStylist();
  tampilkanContohKode();

  // Ganti hari jadwal
  document.getElementById("strip-hari").addEventListener("click", function (e) {
    const tombol = e.target.closest(".hari");
    if (!tombol || tombol.dataset.tanggal === tanggalJadwal) return;

    tanggalJadwal = tombol.dataset.tanggal;
    this.querySelectorAll(".hari").forEach(function (h) {
      h.setAttribute("aria-pressed", String(h === tombol));
    });
    tampilkanJadwal(false);
    $("#tabel-janji tbody").hide().fadeIn(180); // efek halus (jQuery)
  });

  // Perbarui jadwal tiap menit agar jam yang sudah lewat ikut berubah
  setInterval(function () {
    if (tanggalJadwal === tanggalISO(0)) tampilkanJadwal(false);
  }, 60000);

  // Form cek status
  const formCek = document.getElementById("form-cek");
  const inputKode = document.getElementById("input-kode");

  formCek.addEventListener("submit", function (e) {
    e.preventDefault();
    tampilkanHasilCek(inputKode.value);
  });

  // Huruf otomatis kapital saat mengetik kode
  inputKode.addEventListener("input", function () {
    const posisi = inputKode.selectionStart;
    inputKode.value = inputKode.value.toUpperCase();
    inputKode.setSelectionRange(posisi, posisi);
  });

  // Klik kode contoh
  document.getElementById("contoh-kode").addEventListener("click", function (e) {
    const tombol = e.target.closest("[data-kode]");
    if (!tombol) return;
    inputKode.value = tombol.dataset.kode;
    tampilkanHasilCek(tombol.dataset.kode);
  });
});
