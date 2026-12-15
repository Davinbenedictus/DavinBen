/* =========================================================
   booking.js — Halaman Booking (booking.html)
   Memakai DOM murni + addEventListener:
   - Menampilkan pilihan perawatan, stylist, dan slot jam
   - Menghitung total harga & durasi otomatis (nota)
   - VALIDASI FORM sebelum data disimpan ke LocalStorage
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  /* ---------- Ambil elemen DOM ---------- */
  const form = document.getElementById("form-booking");
  const inputNama = document.getElementById("nama");
  const inputHp = document.getElementById("hp");
  const inputEmail = document.getElementById("email");
  const inputCatatan = document.getElementById("catatan");
  const inputTanggal = document.getElementById("tanggal");
  const inputJam = document.getElementById("jam");
  const wadahLayanan = document.getElementById("daftar-layanan-cek");
  const wadahStylist = document.getElementById("pilihan-stylist");
  const gridSlot = document.getElementById("grid-slot");

  const BATAS_HARI = 60; // booking paling lambat 60 hari ke depan
  const POLA_NAMA = /^[A-Za-z\s.'-]+$/;
  const POLA_HP = /^08[1-9][0-9]{7,10}$/;
  const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let jamDariUrl = null; // jam yang dipilih dari halaman beranda

  /* ---------- 1. Menampilkan pilihan perawatan (checkbox) ---------- */
  function tampilkanPilihanLayanan() {
    const pilihanTersimpan = Store.ambilPilihan();
    let html = "";

    for (const kat of KATEGORI) {
      html += '<div class="grup-cek"><h3>' + kat.nama + '</h3><div class="daftar-cek">';
      LAYANAN.forEach(function (l) {
        if (l.kategori !== kat.id) return;
        const tercentang = pilihanTersimpan.includes(l.id) ? " checked" : "";
        html +=
          '<label class="opsi-cek">' +
            '<input type="checkbox" name="layanan" value="' + l.id + '"' + tercentang + ">" +
            '<span class="opsi-cek__teks">' + l.nama + "<small>" + formatDurasi(l.durasi) + "</small></span>" +
            '<span class="opsi-cek__harga">' + formatRupiah(l.harga) + "</span>" +
          "</label>";
      });
      html += "</div></div>";
    }
    wadahLayanan.innerHTML = html;
  }

  /* ---------- 2. Menampilkan pilihan stylist (radio) ---------- */
  function tampilkanPilihanStylist() {
    wadahStylist.innerHTML = STYLIST.map(function (s) {
      return (
        '<label class="kartu-stylist">' +
          '<input type="radio" name="stylist" value="' + s.id + '">' +
          '<span class="inisial" aria-hidden="true">' + s.nama.charAt(0) + "</span>" +
          "<strong>" + s.nama + "</strong>" +
          "<small>" + s.keterangan + "</small>" +
          '<span class="cocok" hidden>Cocok</span>' +
          '<span class="ketersediaan"></span>' +
        "</label>"
      );
    }).join("");
  }

  /* ---------- Helper membaca nilai form ---------- */
  function ambilLayananDipilih() {
    const tercentang = wadahLayanan.querySelectorAll('input[name="layanan"]:checked');
    const hasil = [];
    tercentang.forEach(function (cb) { hasil.push(cb.value); });
    return hasil;
  }

  function ambilStylistDipilih() {
    const radio = wadahStylist.querySelector('input[name="stylist"]:checked');
    return radio ? radio.value : "";
  }

  // Tandai stylist yang keahliannya cocok dengan perawatan yang dipilih
  function perbaruiStylistCocok() {
    const kategoriDipilih = ambilLayananDipilih().map(function (id) {
      return cariLayanan(id).kategori;
    });

    wadahStylist.querySelectorAll(".kartu-stylist").forEach(function (kartu) {
      const stylist = cariStylist(kartu.querySelector("input").value);
      const cocok = stylist.keahlian.some(function (k) { return kategoriDipilih.includes(k); });
      kartu.querySelector(".cocok").hidden = !cocok;
    });
  }

  // Menampilkan berapa pilihan jam yang masih kosong untuk tiap stylist
  function perbaruiKetersediaan() {
    const tanggal = inputTanggal.value;
    const layanan = ambilLayananDipilih();
    const durasi = layanan.length ? hitungTotal(layanan).durasi : 30;

    wadahStylist.querySelectorAll(".kartu-stylist").forEach(function (kartu) {
      const info = kartu.querySelector(".ketersediaan");
      if (!tanggal || !tanggalDalamBatas(tanggal)) {
        info.textContent = "";
        kartu.classList.remove("penuh");
        return;
      }
      const kosong = daftarSlot(kartu.querySelector("input").value, tanggal, durasi)
        .filter(function (s) { return s.tersedia; }).length;
      info.textContent = kosong === 0 ? "Penuh" : kosong + " pilihan jam";
      kartu.classList.toggle("penuh", kosong === 0);
    });
  }

  // Chip tanggal cepat: hari ini sampai 5 hari ke depan
  function tampilkanChipTanggal() {
    const wadah = document.getElementById("chip-tanggal");
    let html = "";
    for (let i = 0; i < 6; i++) {
      const iso = tanggalISO(i);
      let label;
      switch (i) {
        case 0: label = "Hari ini"; break;
        case 1: label = "Besok"; break;
        default: label = formatTanggal(iso, true).replace(",", "");
      }
      html += '<button type="button" class="chip" data-tanggal="' + iso + '" aria-pressed="' +
        (iso === inputTanggal.value) + '">' + label + "</button>";
    }
    wadah.innerHTML = html;
  }

  function tandaiChipTanggal() {
    document.querySelectorAll("#chip-tanggal .chip").forEach(function (c) {
      c.setAttribute("aria-pressed", String(c.dataset.tanggal === inputTanggal.value));
    });
  }

  // Mengecek kelengkapan tiap langkah TANPA menampilkan pesan error
  function statusLangkah() {
    const nama = inputNama.value.trim();
    const hp = rapikanHp(inputHp.value.trim());
    const email = inputEmail.value.trim();
    const layanan = ambilLayananDipilih();
    const durasiMaks = jamKeMenit(SALON.jamTutup) - jamKeMenit(SALON.jamBuka);

    return [
      nama.length >= 3 && POLA_NAMA.test(nama) && POLA_HP.test(hp) && (email === "" || POLA_EMAIL.test(email)),
      layanan.length > 0 && hitungTotal(layanan).durasi <= durasiMaks,
      ambilStylistDipilih() !== "",
      inputTanggal.value !== "" && tanggalDalamBatas(inputTanggal.value) && inputJam.value !== ""
    ];
  }

  // Progress bar di nota + tanda centang di nomor langkah
  function perbaruiProgres() {
    const status = statusLangkah();
    let lengkap = 0;
    for (let i = 0; i < status.length; i++) {
      if (status[i]) lengkap++;
      form.querySelector('[data-langkah="' + (i + 1) + '"]').classList.toggle("lengkap", status[i]);
    }
    document.getElementById("progres-isi").style.width = (lengkap / status.length) * 100 + "%";
    document.getElementById("progres-teks").textContent = lengkap === status.length
      ? "Semua langkah lengkap. Siap disimpan."
      : lengkap + " dari " + status.length + " langkah lengkap";
  }

  /* ---------- 3. Menampilkan slot jam ---------- */
  function tampilkanSlot() {
    perbaruiKetersediaan();
    const layanan = ambilLayananDipilih();
    const stylistId = ambilStylistDipilih();
    const tanggal = inputTanggal.value;

    // SELECTION: slot hanya tampil jika perawatan, stylist, dan tanggal sudah dipilih
    if (layanan.length === 0 || stylistId === "" || tanggal === "" || !tanggalDalamBatas(tanggal)) {
      inputJam.value = "";
      gridSlot.className = "";
      gridSlot.innerHTML = '<p class="info-slot">Pilih perawatan, stylist, dan tanggal dulu untuk melihat jam yang tersedia.</p>';
      return;
    }

    const durasi = hitungTotal(layanan).durasi;
    const slot = daftarSlot(stylistId, tanggal, durasi);
    const tersedia = slot.filter(function (s) { return s.tersedia; });

    // Pertahankan jam yang sudah dipilih jika masih tersedia
    let jamTerpilih = inputJam.value || jamDariUrl;
    const masihAda = tersedia.some(function (s) { return s.jam === jamTerpilih; });
    if (!masihAda) jamTerpilih = "";
    inputJam.value = jamTerpilih;
    if (jamTerpilih) jamDariUrl = null;

    if (tersedia.length === 0) {
      gridSlot.className = "";
      gridSlot.innerHTML = '<p class="info-slot">Tidak ada jam kosong untuk ' + cariStylist(stylistId).nama +
        " di tanggal ini dengan durasi " + formatDurasi(durasi) + ". Coba stylist atau tanggal lain.</p>";
      return;
    }

    gridSlot.className = "grid-slot";
    gridSlot.innerHTML = "";
    slot.forEach(function (s) {
      const tombol = document.createElement("button");
      tombol.type = "button";
      tombol.className = "slot";
      tombol.textContent = s.jam;
      tombol.dataset.jam = s.jam;
      tombol.setAttribute("aria-pressed", String(s.jam === jamTerpilih));
      if (!s.tersedia) {
        tombol.disabled = true;
        tombol.title = s.alasan;
        tombol.setAttribute("aria-label", s.jam + ", " + s.alasan.toLowerCase());
      }
      gridSlot.appendChild(tombol);
    });
  }

  /* ---------- 4. Memperbarui nota / ringkasan ---------- */
  function perbaruiNota() {
    const layanan = ambilLayananDipilih();
    const total = hitungTotal(layanan);
    const daftar = document.getElementById("nota-daftar");

    if (layanan.length === 0) {
      daftar.innerHTML = '<li class="nota__kosong">Belum ada perawatan dipilih.</li>';
    } else {
      daftar.innerHTML = layanan.map(function (id) {
        const l = cariLayanan(id);
        return "<li><span>" + l.nama + "</span><span>" + formatRupiah(l.harga) + "</span></li>";
      }).join("");
    }

    const stylist = cariStylist(ambilStylistDipilih());
    document.getElementById("nota-nama").textContent = inputNama.value.trim() || "-";
    document.getElementById("nota-stylist").textContent = stylist ? stylist.nama : "-";
    document.getElementById("nota-tanggal").textContent =
      inputTanggal.value && tanggalDalamBatas(inputTanggal.value) ? formatTanggal(inputTanggal.value, true) : "-";
    document.getElementById("nota-jam").textContent = inputJam.value
      ? inputJam.value + "–" + menitKeJam(jamKeMenit(inputJam.value) + total.durasi)
      : "-";
    document.getElementById("nota-durasi").textContent = total.durasi ? formatDurasi(total.durasi) : "-";
    document.getElementById("nota-total").textContent = formatRupiah(total.harga);
    perbaruiProgres();
  }

  /* ---------- 5. VALIDASI FORM ---------- */

  function tandaiError(namaKolom, pesan) {
    const kolom = form.querySelector('[data-kolom="' + namaKolom + '"]');
    kolom.classList.add("tidak-valid");
    kolom.querySelector(".pesan-error").textContent = pesan;
    const input = kolom.querySelector("input:not([type=hidden]), textarea");
    if (input && input.type !== "checkbox" && input.type !== "radio") {
      input.setAttribute("aria-invalid", "true");
    }
    return false;
  }

  function hapusError(namaKolom) {
    const kolom = form.querySelector('[data-kolom="' + namaKolom + '"]');
    kolom.classList.remove("tidak-valid");
    kolom.querySelector(".pesan-error").textContent = "";
    const input = kolom.querySelector("input, textarea");
    if (input) input.removeAttribute("aria-invalid");
    return true;
  }

  // Menghapus spasi/tanda hubung dan menyeragamkan awalan +62 menjadi 0
  function rapikanHp(hp) {
    let bersih = hp.replace(/[\s-]/g, "");
    if (bersih.startsWith("+62")) bersih = "0" + bersih.slice(3);
    else if (bersih.startsWith("62")) bersih = "0" + bersih.slice(2);
    return bersih;
  }

  function tanggalDalamBatas(tanggal) {
    return tanggal >= tanggalISO(0) && tanggal <= tanggalISO(BATAS_HARI);
  }

  function validasiNama() {
    const nama = inputNama.value.trim();
    if (nama === "") return tandaiError("nama", "Nama lengkap wajib diisi.");
    if (nama.length < 3) return tandaiError("nama", "Nama minimal 3 huruf.");
    if (!POLA_NAMA.test(nama)) return tandaiError("nama", "Nama hanya boleh berisi huruf, spasi, titik, atau tanda petik.");
    return hapusError("nama");
  }

  function validasiHp() {
    const hp = rapikanHp(inputHp.value.trim());
    if (hp === "") return tandaiError("hp", "Nomor WhatsApp wajib diisi.");
    if (!/^[0-9]+$/.test(hp)) return tandaiError("hp", "Nomor hanya boleh berisi angka.");
    if (!POLA_HP.test(hp)) return tandaiError("hp", "Gunakan nomor HP Indonesia 10–13 digit yang diawali 08.");
    return hapusError("hp");
  }

  function validasiEmail() {
    const email = inputEmail.value.trim();
    // email opsional: kosong dianggap valid
    if (email !== "" && !POLA_EMAIL.test(email)) {
      return tandaiError("email", "Format email belum benar, contoh: nama@gmail.com.");
    }
    return hapusError("email");
  }

  function validasiLayanan() {
    const layanan = ambilLayananDipilih();
    const durasiMaks = jamKeMenit(SALON.jamTutup) - jamKeMenit(SALON.jamBuka);
    if (layanan.length === 0) return tandaiError("layanan", "Pilih minimal satu perawatan.");
    if (hitungTotal(layanan).durasi > durasiMaks) {
      return tandaiError("layanan", "Total durasi melebihi jam buka salon. Kurangi perawatan atau bagi menjadi dua booking.");
    }
    return hapusError("layanan");
  }

  function validasiStylist() {
    if (ambilStylistDipilih() === "") return tandaiError("stylist", "Pilih salah satu stylist.");
    return hapusError("stylist");
  }

  function validasiTanggal() {
    const tanggal = inputTanggal.value;
    if (tanggal === "") return tandaiError("tanggal", "Tanggal datang wajib diisi.");
    if (tanggal < tanggalISO(0)) return tandaiError("tanggal", "Tanggal sudah lewat. Pilih hari ini atau setelahnya.");
    if (tanggal > tanggalISO(BATAS_HARI)) return tandaiError("tanggal", "Booking paling lambat " + BATAS_HARI + " hari dari sekarang.");
    return hapusError("tanggal");
  }

  function validasiJam() {
    if (inputJam.value === "") return tandaiError("jam", "Pilih jam mulai yang tersedia.");
    return hapusError("jam");
  }

  // Menjalankan semua validasi; mengembalikan true jika semua lolos
  function validasiSemua() {
    const hasil = [
      validasiNama(),
      validasiHp(),
      validasiEmail(),
      validasiLayanan(),
      validasiStylist(),
      validasiTanggal(),
      validasiJam()
    ];
    return hasil.every(function (h) { return h === true; });
  }

  /* ---------- 6. Event listener ---------- */

  // Validasi saat kolom ditinggalkan (blur), dan ulangi saat diketik bila sebelumnya salah
  const pasanganValidasi = [
    { input: inputNama, fungsi: validasiNama },
    { input: inputHp, fungsi: validasiHp },
    { input: inputEmail, fungsi: validasiEmail }
  ];

  pasanganValidasi.forEach(function (p) {
    p.input.addEventListener("blur", function () {
      if (p.input.value.trim() !== "" || p.input === inputEmail) p.fungsi();
    });
    p.input.addEventListener("input", function () {
      if (p.input.closest(".kolom").classList.contains("tidak-valid")) p.fungsi();
      perbaruiNota();
    });
  });

  // Penghitung karakter catatan
  inputCatatan.addEventListener("input", function () {
    document.getElementById("penghitung-catatan").textContent = inputCatatan.value.length + "/200";
  });

  // Simpan draf data diri otomatis (ditunda 400 ms setelah berhenti mengetik)
  let timerDraf;
  [inputNama, inputHp, inputEmail, inputCatatan].forEach(function (input) {
    input.addEventListener("input", function () {
      clearTimeout(timerDraf);
      timerDraf = setTimeout(function () {
        Store.simpanDraf({
          nama: inputNama.value,
          hp: inputHp.value,
          email: inputEmail.value,
          catatan: inputCatatan.value
        });
      }, 400);
    });
  });

  // Chip tanggal cepat
  document.getElementById("chip-tanggal").addEventListener("click", function (e) {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    inputTanggal.value = chip.dataset.tanggal;
    inputTanggal.dispatchEvent(new Event("change"));
  });

  // Centang / batal centang perawatan
  wadahLayanan.addEventListener("change", function () {
    Store.simpanPilihan(ambilLayananDipilih());
    if (form.querySelector('[data-kolom="layanan"]').classList.contains("tidak-valid")) validasiLayanan();
    perbaruiStylistCocok();
    tampilkanSlot();
    perbaruiNota();
  });

  // Pilih stylist
  wadahStylist.addEventListener("change", function () {
    hapusError("stylist");
    tampilkanSlot();
    perbaruiNota();
  });

  // Ganti tanggal
  inputTanggal.addEventListener("change", function () {
    tandaiChipTanggal();
    validasiTanggal();
    tampilkanSlot();
    perbaruiNota();
  });

  // Klik slot jam (event delegation)
  gridSlot.addEventListener("click", function (e) {
    const tombol = e.target.closest(".slot");
    if (!tombol || tombol.disabled) return;

    gridSlot.querySelectorAll(".slot").forEach(function (s) {
      s.setAttribute("aria-pressed", "false");
    });
    tombol.setAttribute("aria-pressed", "true");
    inputJam.value = tombol.dataset.jam;
    hapusError("jam");
    perbaruiNota();
  });

  // Kosongkan form
  document.getElementById("tombol-kosongkan").addEventListener("click", function () {
    kosongkanForm();
    tampilkanToast("Form dikosongkan");
  });

  function kosongkanForm() {
    form.reset();
    // reset() mengembalikan centang awal dari halaman katalog, jadi hapus manual
    wadahLayanan.querySelectorAll('input[name="layanan"]').forEach(function (cb) {
      cb.checked = false;
    });
    inputJam.value = "";
    jamDariUrl = null;
    inputTanggal.value = tanggalISO(0);
    Store.simpanPilihan([]);
    ["nama", "hp", "email", "layanan", "stylist", "tanggal", "jam"].forEach(hapusError);
    document.getElementById("penghitung-catatan").textContent = "0/200";
    clearTimeout(timerDraf);
    Store.hapusDraf();
    tandaiChipTanggal();
    perbaruiStylistCocok();
    tampilkanSlot();
    perbaruiNota();
  }

  // SUBMIT: validasi lalu simpan
  form.addEventListener("submit", function (e) {
    e.preventDefault();

    if (!validasiSemua()) {
      const pertama = form.querySelector(".tidak-valid");
      pertama.scrollIntoView({ behavior: "smooth", block: "center" });
      const fokus = pertama.querySelector("input:not([type=hidden]), textarea, button:not([disabled])");
      if (fokus) fokus.focus({ preventScroll: true });
      tampilkanToast("Periksa lagi kolom yang ditandai merah.", "error");
      return;
    }

    const layanan = ambilLayananDipilih();
    const total = hitungTotal(layanan);
    const stylistId = ambilStylistDipilih();

    // Cek ulang bentrok, siapa tahu jadwal baru saja terisi di tab lain
    if (cekBentrok(stylistId, inputTanggal.value, inputJam.value, total.durasi)) {
      tandaiError("jam", "Jam ini baru saja terisi. Pilih jam lain.");
      tampilkanSlot();
      return;
    }

    // Membuat OBJECT booking
    const booking = {
      kode: buatKodeBooking(inputTanggal.value),
      nama: inputNama.value.trim().replace(/\s+/g, " "),
      hp: rapikanHp(inputHp.value.trim()),
      email: inputEmail.value.trim(),
      catatan: inputCatatan.value.trim(),
      layanan: layanan,
      stylistId: stylistId,
      tanggal: inputTanggal.value,
      jam: inputJam.value,
      durasi: total.durasi,
      total: total.harga,
      status: "Menunggu",
      dibuat: new Date().toISOString()
    };

    Store.tambahBooking(booking);
    tampilkanKonfirmasi(booking);
    kosongkanForm();
  });

  // Modal konfirmasi setelah booking tersimpan
  function tampilkanKonfirmasi(b) {
    const namaLayanan = b.layanan.map(function (id) { return cariLayanan(id).nama; }).join(", ");
    const isi =
      "<p>Tunjukkan kode ini ke kasir saat datang. Kami akan mengonfirmasi lewat WhatsApp.</p>" +
      '<span class="kode-besar">' + b.kode + "</span>" +
      '<dl class="rincian">' +
        "<div><dt>Nama</dt><dd>" + escapeHtml(b.nama) + "</dd></div>" +
        "<div><dt>Perawatan</dt><dd>" + namaLayanan + "</dd></div>" +
        "<div><dt>Stylist</dt><dd>" + cariStylist(b.stylistId).nama + "</dd></div>" +
        "<div><dt>Jadwal</dt><dd>" + formatTanggal(b.tanggal) + ", " + b.jam + "–" +
          menitKeJam(jamKeMenit(b.jam) + b.durasi) + "</dd></div>" +
        "<div><dt>Total</dt><dd>" + formatRupiah(b.total) + "</dd></div>" +
      "</dl>";
    const tombol =
      '<button type="button" class="tombol tombol--teks tombol--kecil" id="tombol-cetak">Cetak bukti</button>' +
      '<a href="data-booking.html" class="tombol tombol--garis tombol--kecil">Lihat data booking</a>' +
      '<button type="button" class="tombol tombol--utama tombol--kecil" id="tombol-lagi">Booking lagi</button>';

    const modal = bukaModal("Booking tersimpan", isi, tombol);
    modal.querySelector("#tombol-cetak").addEventListener("click", function () { window.print(); });
    modal.querySelector("#tombol-lagi").addEventListener("click", function () {
      tutupModal();
      window.scrollTo({ top: 0, behavior: "smooth" });
      inputNama.focus({ preventScroll: true });
    });
  }

  /* ---------- 7. Tampilan awal ---------- */
  tampilkanPilihanLayanan();
  tampilkanPilihanStylist();

  inputTanggal.min = tanggalISO(0);
  inputTanggal.max = tanggalISO(BATAS_HARI);
  inputTanggal.value = tanggalISO(0);

  // Pulihkan draf data diri bila ada
  const draf = Store.ambilDraf();
  if (draf && (draf.nama || draf.hp || draf.email || draf.catatan)) {
    inputNama.value = draf.nama || "";
    inputHp.value = draf.hp || "";
    inputEmail.value = draf.email || "";
    inputCatatan.value = draf.catatan || "";
    document.getElementById("penghitung-catatan").textContent = inputCatatan.value.length + "/200";
    tampilkanToast("Isian data dirimu sebelumnya dipulihkan.", "ok", {
      label: "Hapus",
      fungsi: function () {
        inputNama.value = inputHp.value = inputEmail.value = inputCatatan.value = "";
        document.getElementById("penghitung-catatan").textContent = "0/200";
        Store.hapusDraf();
        perbaruiNota();
      }
    });
  }

  // Isi otomatis dari tautan jadwal di beranda: booking.html?stylist=rina&tanggal=...&jam=13:00
  const param = new URLSearchParams(window.location.search);
  const stylistUrl = param.get("stylist");
  const tanggalUrl = param.get("tanggal");
  const jamUrl = param.get("jam");

  if (stylistUrl && cariStylist(stylistUrl)) {
    const radio = wadahStylist.querySelector('input[value="' + stylistUrl + '"]');
    radio.checked = true;
  }
  if (tanggalUrl && /^\d{4}-\d{2}-\d{2}$/.test(tanggalUrl) && tanggalDalamBatas(tanggalUrl)) {
    inputTanggal.value = tanggalUrl;
  }
  if (jamUrl && /^\d{2}:\d{2}$/.test(jamUrl)) {
    jamDariUrl = jamUrl;
  }
  if (stylistUrl && jamUrl && cariStylist(stylistUrl)) {
    tampilkanToast(cariStylist(stylistUrl).nama + " jam " + jamUrl + " dipilih. Tinggal isi data dan perawatan.");
  }

  tampilkanChipTanggal();
  perbaruiStylistCocok();
  tampilkanSlot();
  perbaruiNota();
});
