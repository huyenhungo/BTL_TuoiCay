-- Bảng xếp hạng cho trang học (GitHub Pages).
-- Cách dùng: Supabase > SQL Editor > New query > dán toàn bộ file này > Run.
-- Chạy lại nhiều lần vẫn an toàn (không mất dữ liệu).
--
-- Nguyên tắc an toàn:
--  * Trang web dùng khoá "anon" (công khai). Khoá này KHÔNG được đọc/ghi thẳng vào bảng nào.
--  * Nó chỉ được gọi 3 hàm bên dưới: lb_submit (gửi điểm), lb_top (xem top), lb_delete (xoá mình).
--  * Điểm được giới hạn theo bảng điểm tối đa của từng mục, nên không thể nhập 999999.

create table if not exists lb_rules (
  prefix  text primary key,
  max_xp  int  not null check (max_xp >= 0)
);

create table if not exists lb_players (
  player_id  uuid primary key,
  nickname   text not null,
  xp         int  not null default 0,
  items      int  not null default 0,
  updated_at timestamptz not null default now()
);

alter table lb_rules   enable row level security;
alter table lb_players enable row level security;
-- Không tạo policy nào: vai trò anon/authenticated không đọc/ghi trực tiếp được.
revoke all on lb_rules, lb_players from anon, authenticated;

-- Bảng điểm tối đa theo tiền tố của mã mục (khớp tiền tố dài nhất).
insert into lb_rules(prefix, max_xp) values
  ('term:', 2), ('met:', 5), ('cast:q:', 10), ('mail:', 10),
  ('story:', 10), ('order:', 20), ('codeq:', 10),
  ('typed:', 5), ('typedlab:', 25),
  ('deep:', 15), ('lab:', 15), ('ask:', 5),
  ('build:m:', 3), ('build:l:', 4), ('build:s', 20), ('build:cap:', 5),
  ('predict:', 10), ('gen:', 25), ('gen:open', 20),
  ('m-pump', 30), ('m-timeout', 30), ('m-maxrun', 30), ('m-auto', 30),
  ('m-null', 20), ('m-user', 20), ('m-ap', 30), ('m-recover', 20),
  ('m-wbad', 30), ('m-wgood', 20), ('m-broker', 20)
on conflict (prefix) do update set max_xp = excluded.max_xp;

create or replace function lb_submit(p_id uuid, p_name text, p_done text[], p_xp int)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_cap  int;
  v_cnt  int;
  v_last timestamptz;
begin
  if p_id is null then raise exception 'thieu ma nguoi choi'; end if;
  v_name := btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]]', '', 'g'));
  if char_length(v_name) < 2 or char_length(v_name) > 20 then
    raise exception 'ten phai dai tu 2 den 20 ky tu';
  end if;
  if p_done is null then p_done := '{}'; end if;
  if array_length(p_done, 1) > 400 then raise exception 'qua nhieu muc'; end if;

  select updated_at into v_last from lb_players where player_id = p_id;
  if v_last is not null and v_last > now() - interval '5 seconds' then
    raise exception 'gui qua nhanh, doi vai giay';
  end if;
  if v_last is null then
    select count(*) into v_cnt from lb_players;
    if v_cnt >= 500 then raise exception 'bang xep hang da day'; end if;
  end if;

  -- Điểm tối đa có thể có = tổng điểm tối đa của các mục (không trùng) mà người chơi đã làm.
  select coalesce(sum(m.max_xp), 0), count(*) filter (where m.max_xp is not null)
    into v_cap, v_cnt
  from (
    select (select r.max_xp from lb_rules r
             where d.id like r.prefix || '%'
             order by length(r.prefix) desc limit 1) as max_xp
    from (select distinct left(x, 64) as id from unnest(p_done) as x) d
  ) m;

  insert into lb_players(player_id, nickname, xp, items, updated_at)
  values (p_id, v_name, least(greatest(coalesce(p_xp, 0), 0), v_cap), v_cnt, now())
  on conflict (player_id) do update
    set nickname = excluded.nickname, xp = excluded.xp,
        items = excluded.items, updated_at = excluded.updated_at;
end $$;

create or replace function lb_top(p_limit int default 50, p_me uuid default null)
returns table (nickname text, xp int, items int, updated_at timestamptz, me boolean)
language sql
security definer
set search_path = public
as $$
  select p.nickname, p.xp, p.items, p.updated_at, (p.player_id = p_me) as me
  from lb_players p
  order by p.xp desc, p.items desc, p.updated_at asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;

create or replace function lb_delete(p_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from lb_players where player_id = p_id;
$$;

revoke all on function lb_submit(uuid, text, text[], int) from public;
revoke all on function lb_top(int, uuid)                  from public;
revoke all on function lb_delete(uuid)                    from public;
grant execute on function lb_submit(uuid, text, text[], int) to anon, authenticated;
grant execute on function lb_top(int, uuid)                  to anon, authenticated;
grant execute on function lb_delete(uuid)                    to anon, authenticated;

-- Yêu cầu Supabase (PostgREST) nạp lại danh sách hàm để trang web gọi được ngay.
notify pgrst, 'reload schema';
