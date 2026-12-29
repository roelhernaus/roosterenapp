# RoosterenApp, stap 1: de basis

Clubs, accounts, rollen, kinderen, uitnodigingen en de scheiding tussen clubs.

| Map | Wat |
|---|---|
| `docs/` | De app. Deze map wordt de website (GitHub Pages) |
| `database/` | De scripts voor Supabase, op volgorde uitvoeren |
| `test/` | Test die als elke rol probeert in te breken. Niet nodig om te draaien |

## Neerzetten

1. **Supabase:** maak een nieuw, leeg project in een EU-regio, los van AppVoorVeiligheid.
2. **Database:** open SQL Editor, plak `database/001_basis.sql` en klik Run. Het script doet alles of niets.
3. **Inloggen instellen**, onder Authentication:
   - URL Configuration: zet het adres van de app (met `/` aan het eind) bij Site URL en bij Redirect URLs.
   - E-mail: laat "Confirm email" aan en zet de minimale wachtwoordlengte op 10.
4. **Koppelen:** vul in `docs/config.js` het projectadres en de **publishable** key in. Zet daar nooit de secret key neer.
5. **GitHub:** maak een nieuwe repository, upload alles, en kies bij Settings > Pages de branch `main` met map `/docs`.
6. **Jouw account:** maak in de app een account en bevestig je e-mail. Vul je adres in `database/002_jezelf_platformbeheerder.sql` in en voer dat uit in de SQL Editor. Vernieuw de app: je ziet nu Platformbeheer.

## E-mail

Zonder eigen mailserver stuurt Supabase alleen mail naar leden van je Supabase-team, en maar 2 per uur. Voor echte gebruikers stel je onder Authentication > Emails > SMTP een eigen mailbox of verzenddienst in.

Testen kan ook zonder mail: Authentication > Users > Add user, met "Auto Confirm User" aan.

## Zelf nalopen

1. Maak twee clubs aan met twee verschillende eigenaren.
2. Open elke link in een apart privévenster en maak het account met het uitgenodigde adres.
3. Nodig bij beide clubs een lid uit en controleer dat club 1 niets van club 2 ziet.
4. Kijk als platformbeheerder: je ziet aantallen, geen namen. Dat verandert pas als een eigenaar bij Beheer toegang geeft.

## Test draaien (optioneel)

Heeft een lege, lokale Postgres 16 nodig, **nooit** je Supabase-project:
`npm install pg` en daarna `DB=postgres://gebruiker@localhost/lege_database node test/scheiding.test.js`

## Bekend in deze stap

- Rooster, boeken en betalen zitten er nog niet in.
- Kleuren, logo en functies per club komen in stap 2.
- Een account volledig verwijderen kan nog niet vanuit de app.
