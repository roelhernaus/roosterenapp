-- Bootst na wat Supabase zelf al heeft. Alleen voor de test, NOOIT in Supabase uitvoeren.
do $$ begin
 if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; end if; end $$;
create schema auth; grant usage on schema auth, public to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, wachtwoord text, email_confirmed_at timestamptz default now(), raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true),'')::jsonb->>'sub')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
-- ongunstigste geval: een project dat nieuwe tabellen en functies nog vanzelf openzet
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
