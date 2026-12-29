-- 001 Basis: clubs, accounts, rollen, kinderen, uitnodigingen en de scheiding tussen clubs.
-- Uitvoeren in een LEEG Supabase-project: SQL Editor > plakken > Run. Alles of niets.
--
-- Uitgangspunten
--  * De app mag tabellen alleen LEZEN. Elke wijziging loopt via een functie die zelf de rechten controleert.
--  * Wat je mag lezen, bepaalt de database per rij (RLS), nooit het scherm.
--  * Elke rij van een club draagt club_id.
begin;

create schema if not exists prive;               -- hulpfuncties, niet bereikbaar via de API
revoke all on schema prive from public, anon;
grant usage on schema prive to authenticated;

create type public.club_rol as enum ('lid','docent','beheerder','eigenaar');   -- volgorde = oplopende rechten

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  naam text not null check (char_length(btrim(naam)) between 2 and 80),
  status text not null default 'actief' check (status in ('actief','gepauzeerd')),
  hulp_tot timestamptz,                          -- tot dan mag de platformbeheerder meekijken
  aangemaakt_op timestamptz not null default now()
);

create table public.profielen (
  id uuid primary key references auth.users(id) on delete cascade,
  naam text not null check (char_length(btrim(naam)) between 1 and 80),
  email text not null,
  telefoon text check (telefoon is null or telefoon ~ '^[0-9+() -]{6,20}$'),
  aangemaakt_op timestamptz not null default now()
);

create table public.platform_beheerders (
  account_id uuid primary key references public.profielen(id) on delete cascade
);

-- restrict: een account met een lidmaatschap verdwijnt niet per ongeluk
create table public.lidmaatschappen (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete restrict,
  account_id uuid not null references public.profielen(id) on delete restrict,
  rol public.club_rol not null default 'lid',
  status text not null default 'actief' check (status in ('actief','gestopt')),
  sinds timestamptz not null default now(),
  unique (club_id, account_id)
);
create index on public.lidmaatschappen (account_id);

-- Een deelnemer is wie er meedoet: de accounthouder zelf of een kind
create table public.deelnemers (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.profielen(id) on delete cascade,
  naam text not null check (char_length(btrim(naam)) between 1 and 80),
  zelf boolean not null default false,
  geboortejaar int check (geboortejaar between 1900 and 2100)
);
create index on public.deelnemers (account_id);
create unique index een_zelf_per_account on public.deelnemers (account_id) where zelf;

create table public.club_deelnemers (
  club_id uuid not null references public.clubs(id) on delete restrict,
  deelnemer_id uuid not null references public.deelnemers(id) on delete cascade,
  primary key (club_id, deelnemer_id)
);
create index on public.club_deelnemers (deelnemer_id);

create table public.uitnodigingen (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete restrict,
  code_hash bytea not null unique,               -- de code zelf wordt nergens bewaard
  rol public.club_rol not null,
  email text,                                    -- gevuld: alleen voor dit adres
  max_gebruik int not null check (max_gebruik between 1 and 5000),
  gebruikt int not null default 0,
  verloopt_op timestamptz not null,
  ingetrokken boolean not null default false,
  door uuid references public.profielen(id) on delete set null,
  aangemaakt_op timestamptz not null default now()
);
create index on public.uitnodigingen (club_id);

create table public.logboek (
  id bigint generated always as identity primary key,
  club_id uuid not null references public.clubs(id) on delete restrict,
  door uuid references public.profielen(id) on delete set null,
  wat text not null,
  details jsonb not null default '{}',
  op timestamptz not null default now()
);
create index on public.logboek (club_id, op desc);

-- ---------- Hulpfuncties ----------
create function prive.is_platform() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.platform_beheerders where account_id = (select auth.uid())) $$;

-- Mijn rol in een club. Niets als ik er niet (meer) bij hoor, of als de club gepauzeerd is en ik geen eigenaar ben.
create function prive.mijn_rol(c uuid) returns public.club_rol language sql stable security definer set search_path = '' as
$$ select l.rol from public.lidmaatschappen l join public.clubs k on k.id = l.club_id
   where l.club_id = c and l.account_id = (select auth.uid()) and l.status = 'actief'
     and (k.status = 'actief' or l.rol = 'eigenaar') $$;

create function prive.beheert(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(prive.mijn_rol(c) >= 'beheerder', false) $$;

create function prive.helpt(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select prive.is_platform() and exists (select 1 from public.clubs where id = c and hulp_tot > now()) $$;

create function prive.mag_leden_zien(c uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select prive.beheert(c) or prive.helpt(c) $$;

create function prive.mag_profiel_zien(p uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.lidmaatschappen l where l.account_id = p and prive.mag_leden_zien(l.club_id)) $$;

create function prive.mag_deelnemer_zien(d uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.club_deelnemers x where x.deelnemer_id = d and prive.mag_leden_zien(x.club_id)) $$;

create function prive.mijn_deelnemer(d uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.deelnemers where id = d and account_id = (select auth.uid())) $$;

create function prive.log(c uuid, wat text, details jsonb default '{}') returns void language sql security definer set search_path = '' as
$$ insert into public.logboek (club_id, door, wat, details) values (c, (select auth.uid()), wat, details) $$;

create function prive.eis(ok boolean, melding text) returns void language plpgsql set search_path = '' as
$$ begin if ok is not true then raise exception '%', melding using errcode = 'P0001'; end if; end $$;

create function prive.ingelogd() returns uuid language plpgsql stable set search_path = '' as
$$ begin if auth.uid() is null then raise exception 'Log eerst in.' using errcode = 'P0001'; end if; return auth.uid(); end $$;

-- ---------- Nieuw account ----------
create function prive.nieuw_account() returns trigger language plpgsql security definer set search_path = '' as $$
declare n text := left(coalesce(nullif(btrim(new.raw_user_meta_data->>'naam'), ''), split_part(new.email, '@', 1), 'Naamloos'), 80);
begin
  insert into public.profielen (id, naam, email) values (new.id, n, coalesce(new.email, ''));
  insert into public.deelnemers (account_id, naam, zelf) values (new.id, n, true);
  return new;
end $$;
create trigger na_nieuw_account after insert on auth.users for each row execute function prive.nieuw_account();

create function prive.nieuw_adres() returns trigger language plpgsql security definer set search_path = '' as
$$ begin update public.profielen set email = coalesce(new.email, '') where id = new.id; return new; end $$;
create trigger na_nieuw_adres after update of email on auth.users for each row execute function prive.nieuw_adres();

-- ---------- Wie mag wat lezen ----------
alter table public.clubs               enable row level security;
alter table public.profielen           enable row level security;
alter table public.platform_beheerders enable row level security;
alter table public.lidmaatschappen     enable row level security;
alter table public.deelnemers          enable row level security;
alter table public.club_deelnemers     enable row level security;
alter table public.uitnodigingen       enable row level security;
alter table public.logboek             enable row level security;

create policy lezen on public.clubs for select to authenticated
  using (prive.mijn_rol(id) is not null or (select prive.is_platform()));
create policy lezen on public.profielen for select to authenticated
  using (id = (select auth.uid()) or prive.mag_profiel_zien(id));
create policy lezen on public.platform_beheerders for select to authenticated
  using (account_id = (select auth.uid()));
create policy lezen on public.lidmaatschappen for select to authenticated
  using (account_id = (select auth.uid()) or prive.mag_leden_zien(club_id));
create policy lezen on public.deelnemers for select to authenticated
  using (account_id = (select auth.uid()) or prive.mag_deelnemer_zien(id));
create policy lezen on public.club_deelnemers for select to authenticated
  using (prive.mag_leden_zien(club_id) or prive.mijn_deelnemer(deelnemer_id));
create policy lezen on public.uitnodigingen for select to authenticated
  using (prive.beheert(club_id));
create policy lezen on public.logboek for select to authenticated
  using (coalesce(prive.mijn_rol(club_id) = 'eigenaar', false));

-- ---------- Handelingen ----------
create function public.bewaar_profiel(naam text, telefoon text) returns void language plpgsql security definer set search_path = '' as $$
declare ik uuid := prive.ingelogd();
begin
  perform prive.eis(char_length(btrim(coalesce(naam,''))) between 1 and 80, 'Vul je naam in.');
  perform prive.eis(nullif(btrim(telefoon),'') is null or btrim(telefoon) ~ '^[0-9+() -]{6,20}$', 'Dit telefoonnummer klopt niet.');
  update public.profielen p set naam = btrim(bewaar_profiel.naam), telefoon = nullif(btrim(bewaar_profiel.telefoon),'') where p.id = ik;
  update public.deelnemers d set naam = btrim(bewaar_profiel.naam) where d.account_id = ik and d.zelf;
end $$;

create function prive.nodig_uit(c uuid, r public.club_rol, adres text, dagen int, aantal int) returns text
language plpgsql security definer set search_path = '' as $$
declare code text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.uitnodigingen (club_id, code_hash, rol, email, max_gebruik, verloopt_op, door)
  values (c, sha256(convert_to(code, 'UTF8')), r, nullif(lower(btrim(adres)),''), aantal, now() + make_interval(days => dagen), auth.uid());
  perform prive.log(c, 'Uitnodiging gemaakt', jsonb_build_object('rol', r, 'dagen', dagen, 'aantal', aantal));
  return code;
end $$;

create function public.maak_club(naam text, email_eigenaar text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  perform prive.ingelogd();
  perform prive.eis(prive.is_platform(), 'Alleen de platformbeheerder kan een club aanmaken.');
  perform prive.eis(char_length(btrim(coalesce(naam,''))) between 2 and 80, 'Vul de naam van de club in.');
  perform prive.eis(btrim(coalesce(email_eigenaar,'')) ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$', 'Vul een geldig e-mailadres in.');
  insert into public.clubs (naam) values (btrim(maak_club.naam)) returning id into c;
  perform prive.log(c, 'Club aangemaakt');
  return jsonb_build_object('club_id', c, 'code', prive.nodig_uit(c, 'eigenaar', email_eigenaar, 14, 1));
end $$;

create function public.maak_uitnodiging(club uuid, rol public.club_rol, email text default null, dagen int default 30, aantal int default 1)
returns text language plpgsql security definer set search_path = '' as $$
declare mijn public.club_rol;
begin
  perform prive.ingelogd();
  mijn := prive.mijn_rol(club);
  perform prive.eis(mijn >= 'beheerder', 'Je mag hier niemand uitnodigen.');
  perform prive.eis(mijn = 'eigenaar' or rol < 'beheerder', 'Alleen de eigenaar kan beheerders en eigenaren uitnodigen.');
  perform prive.eis((select status from public.clubs where id = club) = 'actief', 'Deze club is gepauzeerd.');
  perform prive.eis(dagen between 1 and 365 and aantal between 1 and 5000, 'Kies 1 tot 365 dagen en 1 tot 5000 personen.');
  -- een link die je kunt doorsturen mag nooit teamrechten geven aan meer dan een persoon
  perform prive.eis(rol = 'lid' or aantal = 1, 'Een uitnodiging voor het team geldt voor 1 persoon.');
  perform prive.eis(rol = 'lid' or btrim(coalesce(email,'')) ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$', 'Vul voor een teamlid het e-mailadres in.');
  return prive.nodig_uit(club, rol, email, dagen, aantal);
end $$;

-- Mag zonder login: laat alleen zien bij welke club een geldige code hoort
create function public.bekijk_uitnodiging(code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('club', k.naam, 'rol', u.rol, 'voor_email', u.email is not null)
  from public.uitnodigingen u join public.clubs k on k.id = u.club_id
  where u.code_hash = sha256(convert_to(coalesce(code,''), 'UTF8')) and not u.ingetrokken and u.verloopt_op > now()
    and u.gebruikt < u.max_gebruik and k.status = 'actief' $$;

create function public.accepteer_uitnodiging(code text) returns uuid language plpgsql security definer set search_path = '' as $$
declare ik uuid := prive.ingelogd(); u public.uitnodigingen; l public.lidmaatschappen;
begin
  select * into u from public.uitnodigingen where code_hash = sha256(convert_to(coalesce(code,''), 'UTF8')) for update;
  perform prive.eis(u.id is not null and not u.ingetrokken and u.verloopt_op > now()
    and (select status from public.clubs where id = u.club_id) = 'actief', 'Deze uitnodiging is niet meer geldig. Vraag de club om een nieuwe.');
  if u.email is not null then
    perform prive.eis(exists (select 1 from auth.users a where a.id = ik and lower(a.email) = u.email and a.email_confirmed_at is not null),
      'Deze uitnodiging is voor een ander e-mailadres.');
  end if;
  select * into l from public.lidmaatschappen where club_id = u.club_id and account_id = ik for update;
  -- al lid met dezelfde of hogere rol: niets te doen, en de link wordt niet verbruikt
  if l.id is not null and l.status = 'actief' and l.rol >= u.rol then return u.club_id; end if;
  perform prive.eis(u.gebruikt < u.max_gebruik, 'Deze uitnodiging is al gebruikt. Vraag de club om een nieuwe.');
  insert into public.lidmaatschappen (club_id, account_id, rol) values (u.club_id, ik, u.rol)
    on conflict (club_id, account_id) do update set rol = case when public.lidmaatschappen.status = 'gestopt' then excluded.rol
      else greatest(public.lidmaatschappen.rol, excluded.rol) end, status = 'actief';
  insert into public.club_deelnemers select u.club_id, d.id from public.deelnemers d where d.account_id = ik and d.zelf on conflict do nothing;
  update public.uitnodigingen set gebruikt = gebruikt + 1 where id = u.id;
  perform prive.log(u.club_id, 'Lid geworden', jsonb_build_object('rol', u.rol));
  return u.club_id;
end $$;

create function public.trek_uitnodiging_in(uitnodiging uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u public.uitnodigingen;
begin
  perform prive.ingelogd();
  select * into u from public.uitnodigingen where id = uitnodiging;
  perform prive.eis(u.id is not null and prive.beheert(u.club_id), 'Je mag dit niet aanpassen.');
  perform prive.eis(u.rol < 'beheerder' or prive.mijn_rol(u.club_id) = 'eigenaar', 'Alleen de eigenaar kan dit intrekken.');
  update public.uitnodigingen set ingetrokken = true where id = u.id;
  perform prive.log(u.club_id, 'Uitnodiging ingetrokken', jsonb_build_object('rol', u.rol));
end $$;

-- Een club houdt altijd een actieve eigenaar. De vergrendeling op de club voorkomt dat twee eigenaren elkaar tegelijk weghalen.
create function prive.pas_lid_aan(lid uuid, nieuwe_rol public.club_rol, nieuwe_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare l public.lidmaatschappen; c uuid;
begin
  select club_id into c from public.lidmaatschappen where id = lid;
  perform 1 from public.clubs where id = c for update;
  select * into l from public.lidmaatschappen where id = lid for update;
  if l.rol = 'eigenaar' and l.status = 'actief' and (nieuwe_rol <> 'eigenaar' or nieuwe_status <> 'actief') then
    perform prive.eis(exists (select 1 from public.lidmaatschappen where club_id = c and rol = 'eigenaar' and status = 'actief' and id <> l.id),
      'Een club heeft altijd een eigenaar nodig. Wijs eerst iemand anders aan.');
  end if;
  update public.lidmaatschappen set rol = nieuwe_rol, status = nieuwe_status where id = l.id;
  perform prive.log(c, 'Lid aangepast', jsonb_build_object('lid', l.account_id, 'rol_was', l.rol, 'rol', nieuwe_rol, 'status_was', l.status, 'status', nieuwe_status));
end $$;

create function public.wijzig_rol(lid uuid, rol public.club_rol) returns void language plpgsql security definer set search_path = '' as $$
declare l public.lidmaatschappen;
begin
  perform prive.ingelogd();
  select * into l from public.lidmaatschappen where id = lid;
  perform prive.eis(l.id is not null and prive.mijn_rol(l.club_id) = 'eigenaar', 'Alleen de eigenaar kan rollen wijzigen.');
  perform prive.pas_lid_aan(l.id, rol, l.status);
end $$;

create function public.zet_lid_status(lid uuid, status text) returns void language plpgsql security definer set search_path = '' as $$
declare l public.lidmaatschappen; mijn public.club_rol;
begin
  perform prive.ingelogd();
  select * into l from public.lidmaatschappen where id = lid;
  mijn := prive.mijn_rol(l.club_id);
  perform prive.eis(l.id is not null and mijn >= 'beheerder', 'Je mag dit niet aanpassen.');
  perform prive.eis(mijn = 'eigenaar' or l.rol < 'beheerder', 'Alleen de eigenaar kan dit aanpassen.');
  perform prive.eis(status in ('actief','gestopt'), 'Onbekende status.');
  perform prive.pas_lid_aan(l.id, l.rol, status);
end $$;

create function public.verlaat_club(club uuid) returns void language plpgsql security definer set search_path = '' as $$
declare ik uuid := prive.ingelogd(); l public.lidmaatschappen;
begin
  select * into l from public.lidmaatschappen where club_id = club and account_id = ik and status = 'actief';
  perform prive.eis(l.id is not null, 'Je bent geen lid van deze club.');
  perform prive.pas_lid_aan(l.id, l.rol, 'gestopt');
end $$;

-- Kinderen: alleen de ouder kan ze aanmaken en bepaalt bij welke club ze horen
create function public.bewaar_kind(kind uuid, naam text, geboortejaar int default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare ik uuid := prive.ingelogd(); k uuid;
begin
  perform prive.eis(char_length(btrim(coalesce(naam,''))) between 1 and 80, 'Vul de naam van je kind in.');
  perform prive.eis(geboortejaar is null or geboortejaar between extract(year from now())::int - 21 and extract(year from now())::int, 'Dit geboortejaar klopt niet.');
  if kind is null then
    perform 1 from public.profielen where id = ik for update;
    perform prive.eis((select count(*) from public.deelnemers d where d.account_id = ik) < 13, 'Je kunt maximaal 12 kinderen toevoegen.');
    insert into public.deelnemers (account_id, naam, geboortejaar) values (ik, btrim(bewaar_kind.naam), bewaar_kind.geboortejaar) returning id into k;
  else
    update public.deelnemers d set naam = btrim(bewaar_kind.naam), geboortejaar = bewaar_kind.geboortejaar
      where d.id = kind and d.account_id = ik and not d.zelf returning d.id into k;
    perform prive.eis(k is not null, 'Dit kind hoort niet bij jouw account.');
  end if;
  return k;
end $$;

create function public.koppel_kind(club uuid, kind uuid, doet_mee boolean) returns void language plpgsql security definer set search_path = '' as $$
declare ik uuid := prive.ingelogd();
begin
  perform prive.eis(exists (select 1 from public.deelnemers d where d.id = kind and d.account_id = ik and not d.zelf), 'Dit kind hoort niet bij jouw account.');
  if doet_mee then
    perform prive.eis(prive.mijn_rol(club) is not null, 'Je bent geen lid van deze club.');
    insert into public.club_deelnemers values (club, kind) on conflict do nothing;
  else delete from public.club_deelnemers x where x.club_id = club and x.deelnemer_id = kind; end if;
end $$;

create function public.verwijder_kind(kind uuid) returns void language plpgsql security definer set search_path = '' as $$
declare ik uuid := prive.ingelogd();
begin
  delete from public.deelnemers d where d.id = kind and d.account_id = ik and not d.zelf;
  perform prive.eis(found, 'Dit kind hoort niet bij jouw account.');
end $$;

-- Hulp: alleen de eigenaar zet de deur open, en die gaat vanzelf weer dicht
create function public.geef_hulp_toegang(club uuid, uren int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform prive.ingelogd();
  perform prive.eis(prive.mijn_rol(club) = 'eigenaar', 'Alleen de eigenaar kan toegang geven.');
  perform prive.eis(uren between 0 and 72, 'Kies 0 tot 72 uur.');
  update public.clubs set hulp_tot = case when uren = 0 then null else now() + make_interval(hours => uren) end where id = club;
  perform prive.log(club, case when uren = 0 then 'Hulptoegang gesloten' else 'Hulptoegang gegeven' end, jsonb_build_object('uren', uren));
end $$;

-- Platform: aantallen, geen namen
create function public.platform_overzicht() returns table (id uuid, naam text, status text, hulp_tot timestamptz, aangemaakt_op timestamptz, leden bigint, team bigint, heeft_eigenaar boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform prive.ingelogd();
  perform prive.eis(prive.is_platform(), 'Geen toegang.');
  return query select k.id, k.naam, k.status, k.hulp_tot, k.aangemaakt_op,
    count(l.id) filter (where l.rol = 'lid'), count(l.id) filter (where l.rol > 'lid'), coalesce(bool_or(l.rol = 'eigenaar'), false)
    from public.clubs k left join public.lidmaatschappen l on l.club_id = k.id and l.status = 'actief' group by k.id order by k.naam;
end $$;

create function public.zet_club_status(club uuid, status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform prive.ingelogd();
  perform prive.eis(prive.is_platform(), 'Geen toegang.');
  perform prive.eis(status in ('actief','gepauzeerd'), 'Onbekende status.');
  update public.clubs k set status = zet_club_status.status where k.id = club;
  perform prive.log(club, 'Status club: ' || status);
end $$;

-- Nieuwe uitnodiging als de eerste verlopen is. Kan alleen zolang de club nog geen eigenaar heeft.
create function public.nodig_eigenaar_uit(club uuid, email text) returns text language plpgsql security definer set search_path = '' as $$
begin
  perform prive.ingelogd();
  perform prive.eis(prive.is_platform(), 'Geen toegang.');
  perform prive.eis(btrim(coalesce(email,'')) ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$', 'Vul een geldig e-mailadres in.');
  perform 1 from public.clubs where id = club for update;
  perform prive.eis(not exists (select 1 from public.lidmaatschappen l where l.club_id = club and l.rol = 'eigenaar'), 'Deze club heeft al een eigenaar.');
  update public.uitnodigingen u set ingetrokken = true where u.club_id = club and u.rol = 'eigenaar';
  return prive.nodig_uit(club, 'eigenaar', email, 14, 1);
end $$;

-- ---------- Rechten: alles dicht, daarna alleen openzetten wat nodig is ----------
revoke all on all tables    in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema prive  from public, anon, authenticated;
alter default privileges in schema public revoke all on tables    from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

grant select on public.clubs, public.profielen, public.platform_beheerders, public.lidmaatschappen, public.deelnemers, public.club_deelnemers, public.logboek to authenticated;
grant select (id, club_id, rol, email, max_gebruik, gebruikt, verloopt_op, ingetrokken, aangemaakt_op) on public.uitnodigingen to authenticated;

-- alleen wat de leesregels zelf aanroepen
grant execute on function prive.is_platform(), prive.mijn_rol(uuid), prive.beheert(uuid), prive.helpt(uuid), prive.mag_leden_zien(uuid),
  prive.mag_profiel_zien(uuid), prive.mag_deelnemer_zien(uuid), prive.mijn_deelnemer(uuid) to authenticated;

grant execute on function public.bekijk_uitnodiging(text) to anon, authenticated;
grant execute on function public.bewaar_profiel(text,text), public.maak_club(text,text), public.maak_uitnodiging(uuid,public.club_rol,text,int,int),
  public.accepteer_uitnodiging(text), public.trek_uitnodiging_in(uuid), public.wijzig_rol(uuid,public.club_rol), public.zet_lid_status(uuid,text),
  public.verlaat_club(uuid), public.bewaar_kind(uuid,text,int), public.koppel_kind(uuid,uuid,boolean), public.verwijder_kind(uuid),
  public.geef_hulp_toegang(uuid,int), public.platform_overzicht(), public.zet_club_status(uuid,text), public.nodig_eigenaar_uit(uuid,text) to authenticated;

commit;
