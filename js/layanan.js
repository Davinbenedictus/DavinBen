/* =========================================================
   layanan.js — Halaman Daftar Perawatan (layanan.html)
   FITUR jQUERY:
   - Filter kategori (chip), pencarian, dan pengurutan
   - Detail perawatan dengan slideToggle
   - Memilih/membatalkan perawatan + bar ringkasan pilihan
   ========================================================= */

$(function () {
  // State halaman disimpan dalam satu object
  const state = {
    kategori: "semua",
    kataKunci: "",
    urutan: "rekomendasi",
    maksDurasi: 180, // 180 = tanpa batas (durasi terlama)
    pilihan: Store.ambilPilihan()
  };
  const DURASI_TANPA_BATAS = 180;

  // Kategori bisa dibuka langsung lewat URL, contoh: layanan.html?kategori=wajah
  const paramKategori = new URLSearchParams(window.location.search).get("kategori");
  if (paramKategori && KATEGORI.some(function (k) { return k.id === paramKategori; })) {
    state.kategori = paramKategori;
  }

  /* ---------- Chip filter kategori ---------- */
  function tampilkanChip() {
    const $grup = $("#filter-kategori").empty();
    const semua = [{ id: "semua", nama: "Semua" }].concat(KATEGORI);

    $.each(semua, function (i, kat) {
      $("<button>", {
        type: "button",
        class: "chip",
        "data-kategori": kat.id,
        "aria-pressed": String(kat.id === state.kategori)
      })
        .append($("<span>").text(kat.nama))
        .append($('<span class="jumlah"></span>'))
        .appendTo($grup);
    });
  }

  /* ---------- Menyaring & mengurutkan data ---------- */

  // Cocok dengan kata kunci & batas durasi (tanpa melihat kategori)
  function cocokFilterDasar(l) {
    const kunci = state.kataKunci.toLowerCase();
    const cocokKata =
      kunci === "" ||
      l.nama.toLowerCase().includes(kunci) ||
      l.deskripsi.toLowerCase().includes(kunci) ||
      namaKategori(l.kategori).toLowerCase().includes(kunci);
    const cocokDurasi = l.durasi <= state.maksDurasi;
    return cocokKata && cocokDurasi;
  }

  // Angka kecil di setiap chip: jumlah perawatan yang cocok dengan filter saat ini
  function perbaruiJumlahChip() {
    $("#filter-kategori .chip").each(function () {
      const id = $(this).data("kategori");
      const jumlah = LAYANAN.filter(function (l) {
        return (id === "semua" || l.kategori === id) && cocokFilterDasar(l);
      }).length;
      $(this).find(".jumlah").text(jumlah);
      $(this).toggleClass("chip--nol", jumlah === 0);
    });
  }

  function ambilHasil() {
    // filter berdasarkan kategori, kata kunci, dan durasi
    const hasil = LAYANAN.filter(function (l) {
      const cocokKategori = state.kategori === "semua" || l.kategori === state.kategori;
      return cocokKategori && cocokFilterDasar(l);
    });

    // pengurutan memakai SWITCH
    switch (state.urutan) {
      case "termurah":
        hasil.sort(function (a, b) { return a.harga - b.harga; });
        break;
      case "termahal":
        hasil.sort(function (a, b) { return b.harga - a.harga; });
        break;
      case "tercepat":
        hasil.sort(function (a, b) { return a.durasi - b.durasi; });
        break;
      case "nama":
        hasil.sort(function (a, b) { return a.nama.localeCompare(b.nama, "id"); });
        break;
      default:
        // rekomendasi: yang populer tampil lebih dulu
        hasil.sort(function (a, b) { return (b.populer ? 1 : 0) - (a.populer ? 1 : 0); });
    }
    return hasil;
  }

  /* ---------- Menampilkan daftar perawatan ---------- */
  function tampilkanDaftar() {
    const hasil = ambilHasil();
    const $daftar = $("#menu-perawatan").empty();

    $("#info-hasil").text(hasil.length + " perawatan ditampilkan");
    perbaruiJumlahChip();

    // tombol "Hapus semua filter" muncul bila ada filter aktif
    const adaFilter = state.kategori !== "semua" || state.kataKunci !== "" || state.maksDurasi < DURASI_TANPA_BATAS;
    $("#reset-filter").prop("hidden", !adaFilter);

    if (hasil.length === 0) {
      $daftar.prop("hidden", true);
      $("#hasil-kosong").prop("hidden", false);
      return;
    }
    $daftar.prop("hidden", false);
    $("#hasil-kosong").prop("hidden", true);

    hasil.forEach(function (l) {
      const dipilih = state.pilihan.includes(l.id);
      const $item = $(
        '<li class="item-perawatan">' +
          '<div class="item-perawatan__baris">' +
            '<div class="item-perawatan__teks">' +
              '<div class="item-perawatan__judul">' +
                "<h3>" + l.nama + "</h3>" +
                (l.populer ? '<span class="label-populer">Favorit</span>' : "") +
              "</div>" +
              '<p class="item-perawatan__desk">' + l.deskripsi + "</p>" +
              '<div class="item-perawatan__meta">' +
                "<span>" + namaKategori(l.kategori) + "</span>" +
                '<span><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' + formatDurasi(l.durasi) + "</span>" +
                '<button type="button" class="tombol-detail" aria-expanded="false">Detail</button>' +
              "</div>" +
              '<div class="item-perawatan__detail">' + l.detail + "</div>" +
            "</div>" +
            '<div class="item-perawatan__kanan">' +
              '<span class="item-perawatan__harga">' + formatRupiah(l.harga) + "</span>" +
              '<button type="button" class="tombol tombol--garis tombol--kecil tombol-pilih"></button>' +
            "</div>" +
          "</div>" +
        "</li>"
      );

      $item.attr("data-id", l.id);
      aturTombolPilih($item, dipilih);
      $daftar.append($item);
    });

    // efek muncul halus setiap kali daftar berubah
    $daftar.children().hide().fadeIn(220);
  }

  // Mengatur tampilan tombol "Pilih" / "Dipilih"
  function aturTombolPilih($item, dipilih) {
    const nama = $item.find("h3").text();
    $item.toggleClass("dipilih", dipilih);
    $item.find(".tombol-pilih")
      .attr("aria-pressed", String(dipilih))
      .attr("aria-label", (dipilih ? "Batalkan " : "Pilih ") + nama)
      .html(dipilih
        ? '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Dipilih'
        : "Pilih");
  }

  /* ---------- Bar ringkasan pilihan ---------- */
  function perbaruiBar() {
    const jumlah = state.pilihan.length;
    const $bar = $("#bar-pilihan");

    if (jumlah === 0) {
      $bar.prop("hidden", true);
      return;
    }

    const total = hitungTotal(state.pilihan);
    $("#ringkas-pilihan").html(
      "<strong>" + jumlah + " perawatan</strong> dipilih, total <strong>" +
      formatRupiah(total.harga) + "</strong> (" + formatDurasi(total.durasi) + ")"
    );
    $bar.prop("hidden", false);
  }

  /* ---------- Event listener (jQuery) ---------- */

  // Klik chip kategori
  $("#filter-kategori").on("click", ".chip", function () {
    state.kategori = $(this).data("kategori");
    $(".chip").attr("aria-pressed", "false");
    $(this).attr("aria-pressed", "true");
    tampilkanDaftar();
  });

  // Ketik di kolom pencarian (ditunda sedikit agar tidak terlalu sering)
  let timerCari;
  $("#cari-layanan").on("input", function () {
    const nilai = $(this).val().trim();
    clearTimeout(timerCari);
    timerCari = setTimeout(function () {
      state.kataKunci = nilai;
      tampilkanDaftar();
    }, 200);
  });

  // Ganti urutan
  $("#urutkan").on("change", function () {
    state.urutan = $(this).val();
    tampilkanDaftar();
  });

  // Slider "waktu yang kamu punya"
  $("#maks-durasi").on("input", function () {
    state.maksDurasi = Number($(this).val());
    $("#nilai-durasi").text(
      state.maksDurasi >= DURASI_TANPA_BATAS ? "Berapa pun" : "Maks. " + formatDurasi(state.maksDurasi)
    );
    clearTimeout(timerCari);
    timerCari = setTimeout(tampilkanDaftar, 120);
  });

  // Hapus semua filter
  $("#reset-filter").on("click", function () {
    state.kategori = "semua";
    state.kataKunci = "";
    state.maksDurasi = DURASI_TANPA_BATAS;
    $("#cari-layanan").val("");
    $("#maks-durasi").val(DURASI_TANPA_BATAS).trigger("input");
    $(".chip").attr("aria-pressed", "false");
    $('.chip[data-kategori="semua"]').attr("aria-pressed", "true");
    tampilkanDaftar();
  });

  // Pintasan keyboard: tekan "/" untuk langsung mencari
  $(document).on("keydown", function (e) {
    const sedangMengetik = $(e.target).is("input, textarea, select");
    if (e.key === "/" && !sedangMengetik) {
      e.preventDefault();
      $("#cari-layanan").trigger("focus");
    }
  });

  // Buka/tutup detail perawatan dengan animasi slideToggle
  $("#menu-perawatan").on("click", ".tombol-detail", function () {
    const $tombol = $(this);
    const terbuka = $tombol.attr("aria-expanded") === "true";
    $tombol.attr("aria-expanded", String(!terbuka)).text(terbuka ? "Detail" : "Tutup detail");
    $tombol.closest(".item-perawatan").find(".item-perawatan__detail").stop(true, true).slideToggle(200);
  });

  // Pilih atau batalkan perawatan
  $("#menu-perawatan").on("click", ".tombol-pilih", function () {
    const $item = $(this).closest(".item-perawatan");
    const id = $item.data("id");
    const layanan = cariLayanan(id);

    if (state.pilihan.includes(id)) {
      state.pilihan = state.pilihan.filter(function (x) { return x !== id; });
      aturTombolPilih($item, false);
      tampilkanToast(layanan.nama + " dihapus dari pilihan");
    } else {
      state.pilihan.push(id);
      aturTombolPilih($item, true);
      tampilkanToast(layanan.nama + " ditambahkan ke pilihan");
    }

    Store.simpanPilihan(state.pilihan);
    perbaruiBar();
  });

  // Kosongkan semua pilihan
  $("#kosongkan-pilihan").on("click", function () {
    state.pilihan = [];
    Store.simpanPilihan([]);
    $(".item-perawatan").each(function () {
      aturTombolPilih($(this), false);
    });
    perbaruiBar();
    tampilkanToast("Pilihan perawatan dikosongkan");
  });

  // Tampilan awal
  tampilkanChip();
  tampilkanDaftar();
  perbaruiBar();
});
