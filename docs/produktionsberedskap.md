# DRIV - Produktionsberedskap

Datum: 2026-10-29, uppdaterad 2026-12-02. Kodgranskning, inte genomfört belastningstest.

## Befintlig grund
- Supabase med ägarstyrd RLS för användardokument.
- Inställningar och månadsvisa träningsloggar.
- Revisionskontroll och sammanfogning vid synkkonflikter.
- Offlinecache och automatiska kontroller via GitHub Actions.

## Återstående tester
1. Synk mellan två enheter, även offline: **testad automatiskt** (tests/test_tva_enheter.py, två webbläsare mot ett simulerat
   Supabase med samma revisionskontroll). Kvar: samma test mot den riktiga testmiljön (DRIV Test) och med två olika konton.
2. Import, export och återställning av syntetisk träningshistorik.
3. Test av lagringsgränser och felhantering vid nätavbrott.
4. Mätning av datastorlek, synkfrekvens och svarstid.
5. Kapacitetstester i separat testmiljö för 500, 5 000 och 50 000 registrerade användare.
6. Kontroll av driftlarm, säkerhetskopiering och åtkomstregler.
7. Kontroll av automatisk uppdatering av service worker-cacheversion.

## Mätetal
Rapportera p95 svarstid, felfrekvens, genomsnittlig och största datastorlek per konto, synkförsök per användare och konfliktfrekvens.

## Viktigt
Inga kapacitetsgränser är verifierade ännu. Belasta inte produktionsmiljön och använd inte riktiga användaruppgifter i testerna.
