/* =========================================================
   data-booking.js — Halaman Data Booking (data-booking.html)
   - Ringkasan angka (statistik)
   - Tabel booking: cari, filter status & waktu, ubah status, detail, hapus
   - Rekap data pelanggan (dikelompokkan per nomor HP)
   - Unduh CSV, isi ulang data contoh, hapus semua data
   Tab & toolbar memakai jQuery, isi tabel memakai DOM.
   ========================================================= */

$(function () {
  const filter = { cari: "", status: "semua", waktu: "semua", cariPelanggan: "" };
  const urutan = { kolom: "jadwal", arah: "desc" }; // kolom tabel yang sedang dipakai mengurutkan
  let kodeDisorot = null; // baris yang baru diubah, diberi efek sorot

  // Chip filter status dibuat dari array STATUS_BOOKING (LOOPING)
  ["semua"].concat(STATUS_BOOKING).forEach(function (s) {
    $("<button>", {
      type: "button",
      class: "chip",
      "data-status": s,
      "aria-pressed": String(s === filter.status)
    })
      .append($("<span>").text(s === "semua" ? "Semua" : s))
      .append($('<span class="jumlah">0</span>'))
      .appendTo("#chip-status");
  });

  // Jumlah booking per status di setiap chip
  function perbaruiChipStatus(daftar) {
    $("#chip-status .chip").each(function () {
      const status = $(this).data("status");
      const jumlah = status === "semua"
        ? daftar.length
        : daftar.filter(function (b) { return b.status === status; }).length;
      $(this).find(".jumlah").text(jumlah);
    });
  }

  // Membandingkan dua booking sesuai kolom urutan (SWITCH)
  function bandingkan(a, b) {
    let hasil;
    switch (urutan.kolom) {
      case "kode":
        hasil = a.kode.localeCompare(b.kode);
        break;
      case "nama":
        hasil = a.nama.localeCompare(b.nama, "id");
        break;
      case "total":
        hasil = a.total - b.total;
        break;
      default:
        hasil = (a.tanggal + a.jam).localeCompare(b.tanggal + b.jam);
    }
    return urutan.arah === "asc" ? hasil : -hasil;
  }

  /* ---------- Ringkasan angka ---------- */
  function tampilkanRingkasan(daftar) {
    const hariIni = tanggalISO(0);
    let aktif = 0;
    let jadwalHariIni = 0;
    let pendapatan = 0;
    const hitungLayanan = {}; // object sebagai penghitung: { L01: 3, L06: 2, ... }

    for (const b of daftar) {
      if (b.status === "Dibatalkan") continue;
      aktif++;
      if (b.tanggal === hariIni) jadwalHariIni++;
      if (b.status === "Selesai") pendapatan += b.total;
      b.layanan.forEach(function (id) {
        hitungLayanan[id] = (hitungLayanan[id] || 0) + 1;
      });
    }

    // Mencari perawatan dengan jumlah terbanyak
    let terlaris = null;
    let maks = 0;
    for (const id in hitungLayanan) {
      if (hitungLayanan[id] > maks) {
        maks = hitungLayanan[id];
        terlaris = id;
      }
    }

    $("#stat-total").text(aktif);
    $("#stat-hari-ini").text(jadwalHariIni);
    $("#stat-pendapatan").text(formatRupiah(pendapatan));
    $("#stat-terlaris").text(terlaris ? cariLayanan(terlaris).nama + " (" + maks + "x)" : "-");
  }

  /* ---------- Tabel booking ---------- */
  function lolosFilter(b) {
    const hariIni = tanggalISO(0);
    const kunci = filter.cari.toLowerCase();

    if (kunci !== "") {
      const teks = (b.kode + " " + b.nama + " " + b.hp).toLowerCase();
      if (!teks.includes(kunci)) return false;
    }
    if (filter.status !== "semua" && b.status !== filter.status) return false;

    switch (filter.waktu) {
      case "hari-ini":
        return b.tanggal === hariIni;
      case "mendatang":
        return b.tanggal > hariIni;
      case "lewat":
        return b.tanggal < hariIni;
      default:
        return true;
    }
  }

  function tampilkanBooking(daftar) {
    const tbody = document.getElementById("isi-booking");
    const hasil = daftar.filter(lolosFilter);

    hasil.sort(bandingkan);

    $("#jumlah-booking").text(daftar.length);
    perbaruiChipStatus(daftar);

    if (hasil.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="td-kosong"><div class="kosong">' +
        (daftar.length === 0
          ? '<strong>Belum ada booking</strong><a href="booking.html">Buat booking pertama</a>'
          : "<strong>Tidak ada booking yang cocok</strong>Ubah kata kunci atau filter.") +
        "</div></td></tr>";
      return;
    }

    tbody.innerHTML = "";
    hasil.forEach(function (b) {
      const tr = document.createElement("tr");
      if (b.kode === kodeDisorot) tr.className = "baris-disorot";
      const namaLayanan = b.layanan.map(function (id) { return cariLayanan(id).nama; }).join(", ");
      const selesai = menitKeJam(jamKeMenit(b.jam) + b.durasi);

      let opsiStatus = "";
      for (let i = 0; i < STATUS_BOOKING.length; i++) {
        const s = STATUS_BOOKING[i];
        opsiStatus += '<option value="' + s + '"' + (s === b.status ? " selected" : "") + ">" + s + "</option>";
      }

      tr.innerHTML =
        '<td data-label="Kode"><span class="kode">' + b.kode + "</span></td>" +
        '<td data-label="Pelanggan"><div>' + escapeHtml(b.nama) + '<span class="sub">' + b.hp + "</span></div></td>" +
        '<td data-label="Perawatan">' + namaLayanan + "</td>" +
        '<td data-label="Stylist">' + cariStylist(b.stylistId).nama + "</td>" +
        '<td data-label="Jadwal"><div>' + formatTanggal(b.tanggal, true) + '<span class="sub">' + b.jam + "–" + selesai + "</span></div></td>" +
        '<td data-label="Total" class="angka">' + formatRupiah(b.total) + "</td>" +
        '<td data-label="Status">' +
          '<label class="visually-hidden" for="status-' + b.kode + '">Status ' + b.kode + "</label>" +
          '<select id="status-' + b.kode + '" class="ubah-status ' + kelasStatus(b.status) + '" data-kode="' + b.kode + '">' + opsiStatus + "</select>" +
        "</td>" +
        '<td data-label="Aksi"><div class="aksi-baris">' +
          '<button type="button" class="tombol-ikon tombol-detail-booking" data-kode="' + b.kode + '" aria-label="Detail ' + b.kode + '" title="Detail">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>' +
          "</button>" +
          '<button type="button" class="tombol-ikon tombol-ikon--hapus tombol-hapus" data-kode="' + b.kode + '" aria-label="Hapus ' + b.kode + '" title="Hapus">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          "</button>" +
        "</div></td>";
      tbody.appendChild(tr);
    });
  }

  /* ---------- Rekap pelanggan ---------- */
  function rekapPelanggan(daftar) {
    const peta = {}; // dikelompokkan berdasarkan nomor HP

    daftar.forEach(function (b) {
      if (!peta[b.hp]) {
        peta[b.hp] = { nama: b.nama, hp: b.hp, email: "", jumlah: 0, belanja: 0, terakhir: "" };
      }
      const p = peta[b.hp];
      if (b.email) p.email = b.email;
      if (b.status !== "Dibatalkan") {
        p.jumlah++;
        if (b.tanggal >= p.terakhir) {
          p.terakhir = b.tanggal;
          p.nama = b.nama; // pakai nama dari booking terbaru
        }
      }
      if (b.status === "Selesai") p.belanja += b.total;
    });

    return Object.values(peta).sort(function (a, b) {
      return b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, "id");
    });
  }

  function tampilkanPelanggan(daftar) {
    const tbody = document.getElementById("isi-pelanggan");
    const semua = rekapPelanggan(daftar);
    const kunci = filter.cariPelanggan.toLowerCase();
    const hasil = semua.filter(function (p) {
      return kunci === "" || (p.nama + " " + p.hp).toLowerCase().includes(kunci);
    });

    $("#jumlah-pelanggan").text(semua.length);

    if (hasil.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="td-kosong"><div class="kosong"><strong>' +
        (semua.length === 0 ? "Belum ada data pelanggan" : "Pelanggan tidak ditemukan") +
        "</strong>Data pelanggan tercatat otomatis setiap ada booking baru.</div></td></tr>";
      return;
    }

    let html = "";
    for (const p of hasil) {
      html +=
        "<tr>" +
          '<td data-label="Nama"><strong>' + escapeHtml(p.nama) + "</strong></td>" +
          '<td data-label="WhatsApp" class="angka">' + p.hp + "</td>" +
          '<td data-label="Email">' + (p.email ? escapeHtml(p.email) : "-") + "</td>" +
          '<td data-label="Booking" class="angka">' + p.jumlah + "x</td>" +
          '<td data-label="Belanja" class="angka">' + formatRupiah(p.belanja) + "</td>" +
          '<td data-label="Terakhir">' + (p.terakhir ? formatTanggal(p.terakhir, true) : "-") + "</td>" +
        "</tr>";
    }
    tbody.innerHTML = html;
  }

  /* ---------- Muat ulang semua tampilan ---------- */
  function muatUlang() {
    const daftar = Store.ambilBooking();
    tampilkanRingkasan(daftar);
    tampilkanBooking(daftar);
    tampilkanPelanggan(daftar);
    kodeDisorot = null;
  }

  /* ---------- Detail booking (modal) ---------- */
  function tampilkanDetail(kode) {
    const b = Store.ambilBooking().find(function (x) { return x.kode === kode; });
    if (!b) return;

    const rincianLayanan = b.layanan.map(function (id) {
      const l = cariLayanan(id);
      return l.nama + " (" + formatRupiah(l.harga) + ")";
    }).join("<br>");

    bukaModal(
      "Detail booking",
      '<span class="kode-besar">' + b.kode + "</span>" +
      '<dl class="rincian">' +
        "<div><dt>Status</dt><dd><span class=\"" + kelasStatus(b.status) + "\">" + b.status + "</span></dd></div>" +
        "<div><dt>Nama</dt><dd>" + escapeHtml(b.nama) + "</dd></div>" +
        "<div><dt>WhatsApp</dt><dd>" + b.hp + "</dd></div>" +
        "<div><dt>Email</dt><dd>" + (b.email ? escapeHtml(b.email) : "-") + "</dd></div>" +
        "<div><dt>Perawatan</dt><dd>" + rincianLayanan + "</dd></div>" +
        "<div><dt>Stylist</dt><dd>" + cariStylist(b.stylistId).nama + "</dd></div>" +
        "<div><dt>Jadwal</dt><dd>" + formatTanggal(b.tanggal) + ", " + b.jam + "–" + menitKeJam(jamKeMenit(b.jam) + b.durasi) + "</dd></div>" +
        "<div><dt>Durasi</dt><dd>" + formatDurasi(b.durasi) + "</dd></div>" +
        "<div><dt>Total</dt><dd>" + formatRupiah(b.total) + "</dd></div>" +
        "<div><dt>Catatan</dt><dd>" + (b.catatan ? escapeHtml(b.catatan) : "-") + "</dd></div>" +
      "</dl>"
    );
  }

  /* ---------- Unduh CSV ---------- */
  function unduhCsv() {
    const daftar = Store.ambilBooking();
    if (daftar.length === 0) {
      tampilkanToast("Belum ada data untuk diunduh.", "error");
      return;
    }
    const kolom = ["Kode", "Nama", "WhatsApp", "Email", "Perawatan", "Stylist", "Tanggal", "Jam", "Durasi (menit)", "Total", "Status"];
    const baris = [kolom];
    daftar.forEach(function (b) {
      baris.push([
        b.kode, b.nama, b.hp, b.email,
        b.layanan.map(function (id) { return cariLayanan(id).nama; }).join(" + "),
        cariStylist(b.stylistId).nama, b.tanggal, b.jam, b.durasi, b.total, b.status
      ]);
    });
    const csv = baris.map(function (r) {
      return r.map(function (sel) { return '"' + String(sel).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");

    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const tautan = document.createElement("a");
    tautan.href = URL.createObjectURL(blob);
    tautan.download = "data-booking-seruni-" + tanggalISO(0) + ".csv";
    document.body.appendChild(tautan);
    tautan.click();
    tautan.remove();
    URL.revokeObjectURL(tautan.href);
    tampilkanToast("File CSV diunduh");
  }

  /* ---------- Event listener (jQuery) ---------- */

  // Tab Booking / Pelanggan
  $(".tab").on("click", function () {
    const $tab = $(this);
    $(".tab").attr({ "aria-selected": "false", tabindex: "-1" });
    $tab.attr({ "aria-selected": "true", tabindex: "0" });
    $(".panel").prop("hidden", true);
    $("#" + $tab.attr("aria-controls")).prop("hidden", false).hide().fadeIn(180);
  });

  // Navigasi tab dengan tombol panah kiri/kanan
  $(".tab-daftar").on("keydown", ".tab", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const $tabs = $(".tab");
    const i = $tabs.index(this);
    const berikut = e.key === "ArrowRight" ? (i + 1) % $tabs.length : (i - 1 + $tabs.length) % $tabs.length;
    $tabs.eq(berikut).trigger("focus").trigger("click");
  });

  $("#cari-booking").on("input", function () {
    filter.cari = $(this).val().trim();
    tampilkanBooking(Store.ambilBooking());
  });

  // Chip filter status
  $("#chip-status").on("click", ".chip", function () {
    filter.status = $(this).data("status");
    $("#chip-status .chip").attr("aria-pressed", "false");
    $(this).attr("aria-pressed", "true");
    tampilkanBooking(Store.ambilBooking());
  });

  // Klik judul kolom untuk mengurutkan (klik lagi untuk membalik arah)
  $(".tabel").on("click", ".urut", function () {
    const kolom = $(this).data("kolom");
    if (urutan.kolom === kolom) {
      urutan.arah = urutan.arah === "asc" ? "desc" : "asc";
    } else {
      urutan.kolom = kolom;
      urutan.arah = kolom === "jadwal" || kolom === "total" ? "desc" : "asc";
    }
    $(".urut").closest("th").removeAttr("aria-sort");
    $(this).closest("th").attr("aria-sort", urutan.arah === "asc" ? "ascending" : "descending");
    tampilkanBooking(Store.ambilBooking());
  });

  $("#filter-waktu").on("change", function () {
    filter.waktu = $(this).val();
    tampilkanBooking(Store.ambilBooking());
  });

  $("#cari-pelanggan").on("input", function () {
    filter.cariPelanggan = $(this).val().trim();
    tampilkanPelanggan(Store.ambilBooking());
  });

  // Ubah status booking
  $("#isi-booking").on("change", ".ubah-status", function () {
    const kode = $(this).data("kode");
    const statusBaru = $(this).val();
    Store.ubahStatus(kode, statusBaru);
    kodeDisorot = kode;
    muatUlang();
    tampilkanToast("Status " + kode + " diubah menjadi " + statusBaru);
  });

  // Lihat detail
  $("#isi-booking").on("click", ".tombol-detail-booking", function () {
    tampilkanDetail($(this).data("kode"));
  });

  // Hapus booking, bisa diurungkan selama 5 detik lewat toast
  $("#isi-booking").on("click", ".tombol-hapus", function () {
    const kode = $(this).data("kode");
    // simpan salinan booking yang dihapus untuk "Urungkan"
    const cadangan = Store.ambilBooking().find(function (b) { return b.kode === kode; });

    $(this).closest("tr").fadeOut(250, function () {
      Store.hapusBooking(kode);
      muatUlang();
      tampilkanToast("Booking " + kode + " dihapus", "ok", {
        label: "Urungkan",
        fungsi: function () {
          Store.tambahBooking(cadangan);
          kodeDisorot = kode;
          muatUlang();
          tampilkanToast("Booking " + kode + " dikembalikan");
        }
      });
    });
  });

  $("#tombol-csv").on("click", unduhCsv);

  $("#tombol-contoh").on("click", function () {
    if (!confirm("Ganti semua data dengan data contoh? Booking yang sudah ada akan ditimpa.")) return;
    isiDataContoh();
    muatUlang();
    tampilkanToast("Data contoh dimuat ulang");
  });

  $("#tombol-hapus-semua").on("click", function () {
    if (!confirm("Hapus semua data booking dan pelanggan? Tindakan ini tidak bisa dibatalkan.")) return;
    Store.hapusSemua();
    muatUlang();
    tampilkanToast("Semua data dihapus");
  });

  // Tampilan awal
  muatUlang();
});
