-- VERSI 4. Aman dijalankan ulang, juga di atas database versi 3.
-- Jalankan di Supabase > SQL Editor > Run. Setelah itu jalankan jadwal_kuliah.sql.
create extension if not exists btree_gist;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  purpose text not null check (char_length(purpose) between 1 and 300),
  booking_date date not null,
  start_hour int not null,
  end_hour int not null,
  created_at timestamptz not null default now()
);
alter table public.bookings add column if not exists status text not null default 'pending';
alter table public.bookings add column if not exists start_ts timestamptz;
alter table public.bookings add column if not exists confirm_deadline timestamptz;
delete from public.bookings where start_ts is null;  -- data uji versi lama dibersihkan
alter table public.bookings alter column start_ts set not null;
alter table public.bookings alter column confirm_deadline set not null;

alter table public.bookings drop constraint if exists bookings_check;
alter table public.bookings drop constraint if exists bookings_hours_check;
alter table public.bookings add constraint bookings_hours_check check (start_hour >= 7 and end_hour <= 21 and start_hour < end_hour);
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check check (status in ('pending','confirmed','checked_in','expired'));
-- tidak boleh tumpang tindih; booking yang kedaluwarsa tidak lagi menghalangi
alter table public.bookings drop constraint if exists no_overlap;
alter table public.bookings add constraint no_overlap exclude using gist (
  room_id with =, booking_date with =, int4range(start_hour, end_hour) with &&
) where (status in ('pending','confirmed','checked_in'));

-- tabel jadwal dibuat ulang agar strukturnya pasti benar; isinya dimuat dari jadwal_kuliah.sql
drop table if exists public.class_schedule;
create table public.class_schedule (
  id bigint generated always as identity primary key,
  room_id text not null,
  weekday int not null check (weekday between 1 and 7),  -- 1 = Senin
  start_min int not null,
  end_min int not null check (end_min > start_min),
  course text
);
create index if not exists class_schedule_room_idx on public.class_schedule (room_id, weekday);

alter table public.bookings enable row level security;
alter table public.class_schedule enable row level security;
drop policy if exists "lihat semua booking" on public.bookings;
drop policy if exists "buat booking sendiri" on public.bookings;
drop policy if exists "hapus booking sendiri" on public.bookings;
drop policy if exists "lihat jadwal kuliah" on public.class_schedule;
create policy "lihat semua booking" on public.bookings for select to authenticated using (true);
create policy "buat booking sendiri" on public.bookings for insert to authenticated with check (user_id = auth.uid());
create policy "hapus booking sendiri" on public.bookings for delete to authenticated using (user_id = auth.uid());
create policy "lihat jadwal kuliah" on public.class_schedule for select to authenticated using (true);

do $$ begin alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; end $$;

-- Aturan waktu: konfirmasi 10 menit setelah booking; check-in dibuka 1 menit sebelum mulai
-- dan ditutup 10 menit setelah mulai. Yang terlewat otomatis dilepas.
create or replace function public.expire_bookings() returns void
language sql security definer set search_path = '' as $$
  update public.bookings set status = 'expired'
  where (status = 'pending' and now() > confirm_deadline)
     or (status = 'confirmed' and now() > start_ts + interval '10 minutes');
$$;

create or replace function public.guard_booking() returns trigger
language plpgsql security definer set search_path = '' as $$
declare st timestamptz;
begin
  perform public.expire_bookings();
  st := (new.booking_date + make_interval(hours => new.start_hour)) at time zone 'Asia/Jakarta';
  if st < now() then raise exception 'Jam tersebut sudah lewat'; end if;
  if exists (select 1 from public.class_schedule c
             where c.room_id = new.room_id and c.weekday = extract(isodow from new.booking_date)::int
               and c.start_min < new.end_hour * 60 and c.end_min > new.start_hour * 60) then
    raise exception 'Ruangan dipakai jadwal kuliah pada jam tersebut';
  end if;
  new.status := 'pending';
  new.start_ts := st;
  new.confirm_deadline := least(now() + interval '10 minutes', st);
  return new;
end $$;
drop trigger if exists guard_booking on public.bookings;
create trigger guard_booking before insert on public.bookings for each row execute function public.guard_booking();

create or replace function public.confirm_booking(b uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.expire_bookings();
  update public.bookings set status = 'confirmed' where id = b and user_id = auth.uid() and status = 'pending';
  if not found then raise exception 'Booking sudah kedaluwarsa dan dilepas otomatis'; end if;
end $$;

create or replace function public.check_in_booking(b uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.expire_bookings();
  update public.bookings set status = 'checked_in'
  where id = b and user_id = auth.uid() and status = 'confirmed'
    and now() >= start_ts - interval '1 minute' and now() <= start_ts + interval '10 minutes';
  if not found then raise exception 'Check-in hanya bisa 1 menit sebelum sampai 10 menit setelah jam mulai'; end if;
end $$;

revoke all on function public.expire_bookings(), public.confirm_booking(uuid), public.check_in_booking(uuid) from public, anon;
grant execute on function public.expire_bookings(), public.confirm_booking(uuid), public.check_in_booking(uuid) to authenticated;

-- hanya email mahasiswa President University yang boleh mendaftar
create or replace function public.enforce_campus_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is null or lower(new.email) !~ '@student\.president\.ac\.id$' then
    raise exception 'Hanya email mahasiswa President University yang diizinkan';
  end if;
  return new;
end $$;
drop trigger if exists enforce_campus_email on auth.users;
create trigger enforce_campus_email before insert on auth.users for each row execute function public.enforce_campus_email();
