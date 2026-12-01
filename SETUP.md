# Setup Supabase (booking bersama + login)

1. Buat proyek gratis di https://supabase.com (catat password database).
2. Buka **SQL Editor** > New query > tempel isi `supabase/schema.sql` > **Run**.
3. Buka **Authentication > Sign In / Providers > Email**, matikan **Confirm email** (untuk uji coba tanpa SMTP). Untuk pemakaian resmi, aktifkan kembali dan pasang SMTP sendiri karena email bawaan Supabase dibatasi sangat kecil.
4. Buka **Project Settings > API**, salin *Project URL* dan *anon public key*.
5. Salin `.env.example` menjadi `.env`, isi kedua nilai tadi.
6. `npm install` lalu `npm run dev`.
7. Agar bisa diakses bersama: `npm run build`, lalu seret folder `dist` ke https://app.netlify.com/drop.

Catatan: nama dan keperluan booking terlihat oleh semua pengguna yang sudah login.

## Update versi 4 (data ruangan, jadwal kuliah, konfirmasi otomatis)
1. Supabase > SQL Editor: jalankan `supabase/schema.sql`, lalu `supabase/jadwal_kuliah.sql` (keduanya aman dijalankan ulang).
2. GitHub: unggah isi folder proyek ini (timpa file lama). Netlify otomatis deploy.
3. Mengganti jadwal kuliah: edit/unggah ulang `jadwal_kuliah.sql`, atau ubah baris di Table Editor > class_schedule.
4. Mengganti daftar ruangan: edit `src/rooms.ts`.
Aturan: konfirmasi 10 menit setelah booking; check-in 1 menit sebelum sampai 10 menit setelah jam mulai.
