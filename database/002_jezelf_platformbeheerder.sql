-- Eenmalig, NADAT je zelf een account hebt. Vul je eigen e-mailadres in.
insert into public.platform_beheerders (account_id)
select id from public.profielen where email = 'VUL-HIER-JE-EMAIL-IN';
-- Er moet precies 1 regel uitkomen:
select p.naam, p.email from public.platform_beheerders b join public.profielen p on p.id = b.account_id;
