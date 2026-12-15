# Seruni Beauty Salon: aplikasi booking layanan salon

Proyek Ujian Akhir Semester (UAS) **Pemrograman Web 1**, Program Studi Sistem Informasi S-1, Universitas Pamulang Kampus Serang, Semester Ganjil 2026/2027 (Jenis ujian D).

| | |
|---|---|
| Nama | Muhamad Ibnu Wijaya |
| NIM | _(isi NIM)_ |
| Tema | Service Booking Management |
| Studi kasus | Salon kecantikan (absen 13) |
| Website | https://astronuutss.github.io/seruni-salon/ |
| Repository | https://github.com/astronuutss/seruni-salon |

**Deskripsi:** aplikasi pemesanan layanan salon untuk menampilkan jenis perawatan, memilih layanan, menentukan jadwal, dan mencatat data pelanggan. Dibuat dengan HTML, CSS, JavaScript, dan jQuery. Data disimpan di LocalStorage browser, jadi tidak perlu backend atau database.

---

## Halaman

| File | Halaman | Isi |
|---|---|---|
| `index.html` | Beranda | Jadwal hari ini per stylist (bisa diklik untuk booking), daftar harga, cara booking, stylist, info lokasi |
| `layanan.html` | Perawatan | Katalog 18 jenis perawatan, dengan filter kategori, pencarian, urutan, detail, dan tombol pilih |
| `booking.html` | Booking | Form data pelanggan, pilih perawatan, stylist, tanggal, dan jam, lengkap dengan nota ringkasan |
| `data-booking.html` | Data booking | Statistik, tabel booking (cari, filter, ubah status, detail, hapus), rekap pelanggan, unduh CSV |

Keempat halaman saling terhubung lewat navigasi di header.

## Fitur utama

1. **Katalog jenis perawatan.** 18 perawatan dalam 5 kategori. Bisa difilter per kategori (lengkap dengan jumlahnya), dicari (tekan `/` untuk langsung mengetik), diurutkan, dibuka detailnya, dan disaring dengan slider "waktu yang kamu punya".
2. **Memilih layanan.** Pengguna bisa memilih beberapa perawatan sekaligus. Total harga dan durasi dihitung otomatis. Jumlah perawatan terpilih tampil sebagai badge di tombol Booking di semua halaman.
3. **Menentukan jadwal.** Pengguna memilih tanggal (ada pilihan cepat: hari ini, besok, dan seterusnya), stylist, dan jam mulai. Tiap stylist menampilkan jumlah pilihan jam yang masih kosong. Jam otomatis tidak bisa dipilih bila bentrok, sudah lewat, atau selesainya melewati jam tutup.
4. **Mencatat data pelanggan + validasi form.** Semua kolom divalidasi dengan pesan error di bawah kolom yang salah. Progress bar dan tanda centang di nomor langkah menunjukkan langkah yang sudah lengkap. Isian data diri tersimpan otomatis sebagai draf, jadi tidak hilang saat halaman di-refresh.
5. **Kode booking & bukti booking.** Setiap booking mendapat kode unik (contoh `SRN-1213-047`) dan bukti booking yang bisa dicetak.
6. **Cek status booking.** Di beranda, pelanggan bisa memasukkan kode booking untuk melihat statusnya beserta pelacak alur Menunggu → Dikonfirmasi → Selesai.
7. **Manajemen data booking (CRUD).** Booking bisa dicari, difilter lewat chip status (lengkap dengan jumlahnya) atau waktu, diurutkan dengan klik judul kolom, diubah statusnya, dilihat detailnya, dan dihapus. Penghapusan bisa diurungkan selama 5 detik.
8. **Rekap pelanggan & statistik.** Data pelanggan dikelompokkan per nomor HP (jumlah booking, total belanja). Ada juga statistik pendapatan, jadwal hari ini, dan perawatan terlaris.
9. **Jadwal stylist di beranda.** Tabel ketersediaan tiap stylist per jam untuk 7 hari ke depan, dengan penanda jam sekarang dan info rentang waktu saat kursor diarahkan ke slot terisi. Klik jam kosong untuk langsung booking.

Semua interaksi dibuat dengan JavaScript dan jQuery yang sudah ada, tanpa library tambahan.

## Pemenuhan ketentuan UAS

| Ketentuan | Letak di kode |
|---|---|
| Minimal 3 halaman HTML saling terhubung | 4 halaman: `index.html`, `layanan.html`, `booking.html`, `data-booking.html` |
| Minimal 5 fitur utama | Lihat daftar **Fitur utama** di atas (9 fitur) |
| HTML5 & semantic HTML | `<header>`, `<nav>`, `<main>`, `<section>`, `<aside>`, `<footer>`, `<fieldset>`/`<legend>`, `<dl>`, `<table>` + `<caption>`, atribut ARIA |
| CSS responsif | `css/style.css`: grid & flexbox, `clamp()`, media query `1000px`, `760px`, `420px`; tabel berubah jadi kartu di HP |
| JavaScript: **function** | Contoh: `formatRupiah()`, `hitungTotal()`, `cekBentrok()`, `daftarSlot()` di `js/app.js`; `validasiNama()`, `validasiHp()` di `js/booking.js` |
| JavaScript: **selection** | `if/else` di `daftarSlot()` (alasan slot tidak tersedia), semua fungsi `validasi...()`, dan `tampilkanHasilCek()` (`beranda.js`); `switch` di `kelasStatus()` (`app.js`), pengurutan katalog (`layanan.js`), `tampilkanChipTanggal()` (`booking.js`), `bandingkan()` dan filter waktu (`data-booking.js`) |
| JavaScript: **looping** | `for` di `hitungTotal()`, `daftarSlot()`, `tampilkanStripHari()`, `perbaruiProgres()`; `for...of` di `cekBentrok()`; `for...in` di `tampilkanRingkasan()`; `forEach`, `map`, `filter` di semua file halaman |
| JavaScript: **object** | `js/data.js`: object `SALON`, array of object `LAYANAN`, `KATEGORI`, `STYLIST`; object `Store` berisi method LocalStorage (`app.js`); object `booking` saat submit (`booking.js`); object `state` (`layanan.js`), `urutan` dan penghitung `hitungLayanan` (`data-booking.js`) |
| DOM | `getElementById`, `querySelector(All)`, `createElement`, `appendChild`, `innerHTML`, `textContent`, `classList`, `dataset` (terutama `beranda.js` dan `booking.js`) |
| EventListener | `addEventListener` untuk `DOMContentLoaded`, `submit`, `input`, `blur`, `change`, `click`, `keydown`, dan event buatan `pilihanberubah` (`booking.js`, `app.js`, `beranda.js`) |
| jQuery (minimal 1 fitur) | Seluruh katalog di `js/layanan.js` (chip kategori, cari, slider durasi, urut, pintasan `/`, `slideToggle` detail, `fadeIn`); chip status, urutkan kolom, tab, dan hapus dengan urungkan di `js/data-booking.js`; menu HP (`slideToggle`), badge pilihan, dan toast (`fadeIn`/`fadeOut`) di `js/app.js` |
| Validasi form | `js/booking.js` bagian **5. VALIDASI FORM**: wajib isi, panjang minimal, pola huruf, nomor HP Indonesia (regex), format email, tanggal tidak lampau, batas 60 hari, durasi tidak melewati jam tutup, cek bentrok ulang saat submit. Form cek status di beranda juga memvalidasi format kode (`tampilkanHasilCek()`) |
| LocalStorage | Object `Store` di `js/app.js` (`seruni_bookings`, `seruni_pilihan`, `seruni_draf`) |
| Dapat dijalankan di browser | Cukup buka `index.html`. jQuery dan font disimpan lokal, jadi tetap jalan tanpa internet |

## Struktur folder

```
seruni-salon/
├── index.html            Beranda
├── layanan.html          Daftar perawatan
├── booking.html          Form booking
├── data-booking.html     Data booking & pelanggan
├── favicon.svg
├── css/
│   └── style.css         Semua gaya tampilan + responsif
├── js/
│   ├── data.js           Data master (object & array of object)
│   ├── app.js            Fungsi bersama, Store (LocalStorage), logika jadwal, toast, modal, navigasi
│   ├── beranda.js        Jadwal 7 hari, cek status booking, daftar harga (DOM)
│   ├── layanan.js        Katalog perawatan (jQuery)
│   ├── booking.js        Form booking & validasi (DOM + addEventListener)
│   ├── data-booking.js   Tabel booking, rekap pelanggan, CSV (jQuery + DOM)
│   └── vendor/
│       └── jquery-3.7.1.min.js
└── fonts/                Bodoni Moda & Plus Jakarta Sans (lisensi OFL)
```

Urutan script di setiap halaman: `jquery` → `data.js` → `app.js` → script halaman.

## Alur data

1. Saat pertama dibuka, `app.js` mengisi **data contoh** (11 booking) supaya jadwal dan tabel tidak kosong. Data contoh bisa dimuat ulang atau dihapus dari halaman Data booking.
2. Di halaman Perawatan, id perawatan yang dipilih disimpan ke `seruni_pilihan`.
3. Di halaman Booking, pilihan itu otomatis tercentang. Data diri yang sedang diketik disimpan sementara di `seruni_draf`. Setelah lolos validasi, object booking ditambahkan ke array `seruni_bookings` dan draf dihapus.
4. Beranda dan halaman Data booking membaca `seruni_bookings` untuk menampilkan jadwal, cek status, tabel, statistik, dan rekap pelanggan.

Contoh object booking yang tersimpan:

```js
{
  kode: "SRN-1214-310",
  nama: "Muhamad Ibnu",
  hp: "081234567890",
  email: "ibnu@contoh.id",
  catatan: "Kulit sensitif",
  layanan: ["L06", "L08"],
  stylistId: "dewi",
  tanggal: "2026-12-14",
  jam: "10:00",
  durasi: 90,
  total: 150000,
  status: "Menunggu",
  dibuat: "2026-12-13T03:41:00.000Z"
}
```

## Cara menjalankan

- **Lokal:** buka file `index.html` di browser (Chrome, Edge, atau Firefox).
- **Online:** lewat GitHub Pages, di alamat yang tertera di tabel identitas di atas.

Data LocalStorage tersimpan per browser. Booking yang dibuat di laptop tidak akan muncul di HP.

## Kredit

- [jQuery 3.7.1](https://jquery.com/), lisensi MIT
- Font [Bodoni Moda](https://fonts.google.com/specimen/Bodoni+Moda) dan [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), lisensi SIL Open Font License (lihat folder `fonts/`)
- Nama salon, alamat, nomor telepon, stylist, dan data pelanggan contoh adalah fiktif untuk keperluan tugas.
