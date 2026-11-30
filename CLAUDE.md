# Driv – arbetsregler

- Inför större förändringar (ny design av en vy, omskrivningar, ny datastruktur): spara en kopia av nuvarande version
  innan main ändras: en gren `kopia/ÅÅÅÅ-MM-DD-<kort namn>` på den commit som ligger ute, pushad till GitHub.
  (Taggar går inte att pusha från molnmiljön, därför grenar.) Att gå tillbaka: återställ main till kopians innehåll
  med en vanlig commit, aldrig force-push.
- Visuella förändringar byggs på en egen gren; skicka skärmdumpar och vänta på "kör" innan main ändras.
- Kör `python3 tools/sw-version.py` efter varje ändring av appens filer, och testerna
  (`CHROMIUM_PATH=/opt/pw-browsers/chromium python3 -m pytest tests -q`) före push.
- main publiceras direkt till https://driv.driveify.se (GitHub Pages).

- Uppdatera alltid `docs/kommande.md` när något färdigställs och publiceras. Markera verifierat klara punkter som Klar; lägg till en avslutad punkt om ändringen saknas i listan.
- Varje uppgift finns på ett enda ställe i appen. Samma sak (t.ex. vikt, BMI, kalorimål, rutiner) får aldrig gå att
  mata in eller ändra på flera sidor, och visas inte som dubblett. Andra sidor får högst en länk dit. Kontrollera
  detta i varje mockup innan den visas.

- Nyheter: docs/nyheter.md är användarnas lista (vardagsspråk, en punkt per nyhet som användaren märker), docs/kommande.md
  är hela listan. Ny rad i kommande.md får kolumnen Visas: Alla om användarna ska se den under På gång, annars Intern.
- Före lansering: publicera som nu, och lägg varje publicerad ändring som användaren märker som en punkt under senaste
  versionen i nyheter.md (eller en ny version per dag).
- Efter lansering (när användaren säger att appen är live): main ändras bara vid ett släpp. Ändringar samlas på grenen
  `nasta-version`, och varje ändring får en punkt under `## Nästa version` i nyheter.md. När användaren säger "släpp":
  kopia-gren av main, rubriken blir `## Version X.Y · datum`, en ny tom `## Nästa version` överst, sw-version, tester,
  merge till main i en klump. Akuta buggfixar får gå direkt som en egen liten version.
