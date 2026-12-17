# Rekon MMKI

Aplikasi web untuk rekonsiliasi PO customer MMKI dengan penjualan Intac: status Sesuai, Selisih (GAP), Belum GR, detail per PO dan item (termasuk No. DO dan No. GR), serta ekspor Excel.

Situs statis (HTML + JavaScript), tanpa proses build. File Excel diproses di browser, tidak dikirim ke server mana pun kecuali Anda menekan "Simpan" (Supabase).

## Isi paket
| File | Fungsi |
|---|---|
| `index.html` | Aplikasi |
| `config.js` | URL dan anon key Supabase (opsional) |
| `supabase.sql` | Tabel dan aturan akses untuk riwayat rekon |
| `vercel.json` | Pengaturan Vercel |

## Format file yang dibaca
- Customer: kolom `PO No.`, `Material No`, `Material Name`, `Qty`, `Amount`, `Price`, `GR No.`, `GR Date`, `Delivery Note`
- Intac: kolom `DONo`, `DODate`, `PO No`, `Part No`, `Part Name`, `Qty`, `Amount`

Pencocokan per PO + Part No. Amount kedua sisi sebelum PPN. Selisih = Customer − Intac. Toleransi Rp 1.

## Langkah pasang
1. **GitHub**: buat repo baru, upload semua isi folder ini (tarik file ke halaman repo, atau `git init && git add . && git commit && git push`).
2. **Supabase** (opsional, untuk riwayat):
   1. Buat project di supabase.com.
   2. SQL Editor, tempel isi `supabase.sql`, Run.
   3. Authentication > Users > Add user (isi email dan password tim). Matikan pendaftaran bebas di Authentication > Sign In / Providers (Allow new users to sign up: off).
   4. Project Settings > API, salin Project URL dan anon public key ke `config.js`, lalu commit.
3. **Vercel**: Add New > Project > import repo GitHub tadi. Framework Preset: Other. Build Command dan Output Directory dikosongkan. Deploy.

Tanpa Supabase, biarkan `config.js` kosong; bagian riwayat otomatis tersembunyi.

## Catatan keamanan
Data rekon adalah data bisnis. Aplikasi tidak memuat data contoh. Jika Vercel Anda publik, siapa pun yang tahu alamatnya bisa membuka aplikasi (tetapi tidak bisa melihat riwayat tanpa login Supabase). Aktifkan Vercel Authentication atau Password Protection bila perlu membatasi akses halaman.
