-- ropros 18c copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- A clean nickname, or an error. At most 4 digits, so a phone number does not fit, and no at sign, so an email does not.
create or replace function public.clean_nickname(p_nickname text) returns text
language plpgsql immutable security definer set search_path = '' as $clean_nickname$
declare
  nick text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
begin
  if char_length(nick) not between 2 and 20
     or nick ~ '[@/\\<>[:cntrl:]\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]'
     or char_length(regexp_replace(nick, '[^0-9]', '', 'g')) > 4 then
    raise exception 'invalid nickname' using errcode = '22023';
  end if;
  return nick;
end $clean_nickname$;
revoke execute on function public.clean_nickname(text) from public, anon, authenticated;

-- Hash of the caller network address. Cloudflare, in front of Supabase, sets cf-connecting-ip itself, so a client cannot
-- choose it. IPv6 is cut to its /64 network, because one customer owns all of it.
create or replace function public.class_caller_addr() returns bytea
language plpgsql stable security definer set search_path = '' as $class_caller_addr$
declare
  h json;
  raw text;
  a inet;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
    raw := btrim(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1)));
    a := raw::inet;
    if family(a) = 6 then
      a := network(set_masklen(a, 64));
    end if;
  exception when others then
    a := null;
  end;
  return sha256(convert_to(coalesce(a::text, 'unknown'), 'UTF8'));
end $class_caller_addr$;
revoke execute on function public.class_caller_addr() from public, anon, authenticated;
