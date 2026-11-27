-- Chạy đoạn SQL này trong Supabase Dashboard -> SQL Editor -> New Query
-- Hoàn toàn miễn phí trên Supabase Free Tier, an toàn cho GitHub Pages (RLS bật sẵn).

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(sender_name) between 1 and 80),
  hint text default '',
  wax_color text default '#C93428',
  pass_salt text not null,
  pass_hash text not null,
  iv text not null,
  ciphertext text not null,
  created_at timestamptz not null default now()
);

alter table public.wishes enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert on public.wishes to anon, authenticated;

-- Cho phép mọi người đọc danh sách phong bì đã mã hóa (nội dung vẫn bị khóa bởi MK pass)
drop policy if exists "Public read encrypted wishes" on public.wishes;
create policy "Public read encrypted wishes"
  on public.wishes
  for select
  to anon
  using (true);

-- Cho phép bạn bè gửi lời chúc mới (chỉ cho phép INSERT, không cho phép sửa/xóa lời chúc của người khác)
drop policy if exists "Public insert new wish" on public.wishes;
create policy "Public insert new wish"
  on public.wishes
  for insert
  to anon
  with check (
    char_length(sender_name) between 1 and 80
    and char_length(pass_hash) = 64
    and char_length(ciphertext) > 0
  );
