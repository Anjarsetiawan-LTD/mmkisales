-- Jalankan sekali di Supabase: SQL Editor > New query > Run

create table if not exists public.rekon_runs (
  id            uuid primary key default gen_random_uuid(),
  created_by    uuid not null default auth.uid() references auth.users(id),
  created_at    timestamptz not null default now(),
  label         text,
  file_customer text,
  file_intac    text,
  ref_date      text,
  po_total      int,
  po_ok         int,
  po_gap        int,
  po_wait       int,
  amt_intac     numeric,
  amt_cust      numeric,
  data          jsonb not null   -- baris mentah {c:[...], i:[...]} agar rekon bisa dibuka ulang
);

create index if not exists rekon_runs_created_at_idx on public.rekon_runs (created_at desc);

alter table public.rekon_runs enable row level security;

-- Semua user yang sudah login (tim) boleh melihat dan menambah rekon.
create policy "tim lihat rekon" on public.rekon_runs
  for select to authenticated using (true);
create policy "tim simpan rekon" on public.rekon_runs
  for insert to authenticated with check (created_by = auth.uid());
-- Hanya pembuat yang boleh menghapus rekonnya sendiri.
create policy "hapus rekon sendiri" on public.rekon_runs
  for delete to authenticated using (created_by = auth.uid());
