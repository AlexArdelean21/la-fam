# Bine baaaa

Aplicația de weekend a găștii: parolă, selfie sau avatar + nume, activități pe zile, like-uri, „Merg și eu”, comentarii.

- `index.html` – pagina și stilul
- `app.js` – logica (Firebase: conturi, date live)
- `bg.jpg` – poza găștii
- `firestore.rules` – regulile de securitate pentru Firestore (se copiază manual în Firebase → Firestore → Rules)

Hosting: Netlify, legat de acest repo. Orice push pe `main` publică automat.

Conturi: utilizator + parolă (parola e hash-uită SHA-256 înainte să plece din telefon) sau Google. Un cont făcut cu utilizator se poate lega de Google din Profil.
Admin: ardelean.alex2003@gmail.com, logat cu Google.

## Grupuri
Aplicația are mai multe grupuri, complet separate: membri, profiluri, like-uri, „Merg și eu”, comentarii și activitățile adăugate de oameni stau în `groups/{id}/...`.
Evenimentele din `acts/` (rădăcină) sunt comune pentru toate grupurile și le scrie doar adminul.
Intri într-un grup cu parola lui (`joinCodes/{sha256}` → id-ul grupului). Grupuri noi: Admin → Grupuri → + Grup nou.
Link direct către un grup: `https://binebaaa.netlify.app/#id-grup`.

## Lista săptămânală (`events.json`)
Un agent programat rulează în fiecare miercuri: caută petreceri de joi până duminică și rescrie complet `events.json` (lista veche dispare).
Aplicația citește fișierul la fiecare deschidere; zilele din tab-uri vin din datele evenimentelor, iar tot ce e în trecut e ascuns (și șters din baza de date când intră adminul).

Format:
```json
{
  "updatedAt": "2026-12-02T10:00:00+02:00",
  "weekend": {"from": "2026-12-04", "to": "2026-12-06"},
  "events": [
    {"id": "2026-12-04-diurnique-loft", "date": "2026-12-04", "time": "23:00", "title": "...",
     "place": "LOFT", "city": "București", "price": "50–80 lei", "desc": "...", "link": "https://...", "order": 1}
  ]
}
```
- `id`: doar litere mici, cifre și cratimă (3–80 caractere), stabil pentru același eveniment (de el țin like-urile).
- `date`: AAAA-LL-ZZ. `link`: doar https. `order`: ordinea în listă înainte de like-uri.

## Grupuri fără evenimente comune
La crearea sau editarea unui grup (Admin → Grupuri) există bifa „Evenimente comune”. Debifată (`defaultEvents: false` în `groups/{id}`), grupul nu vede lista săptămânală și nici evenimentele „pentru toate grupurile”, doar ce adaugă membrii lui (de exemplu un grup de Revelion).


## Unde stă lista săptămânală

`events.json` se citește de pe ramura `data` (raw.githubusercontent.com), deci agentul de miercuri împinge acolo și Netlify nu face deploy. Copia din `main` e doar rezervă.

## Dec 2026: telefon, filtre, share, PWA
- Petrecerile pot avea `tags` (techno, house, comercial, latino, manele, retro, rock, live, ieftin). Agentul le pune în `events.json`, oamenii le aleg când adaugă ceva; în app apar ca filtre pe zi.
- `addr` (opțional) = adresa pentru butonul Hartă.
- „Trimite” deschide meniul de share al telefonului (WhatsApp etc.).
- Adminul poate ieși dintr-un grup (`users/{uid}.hidden`): nu mai apare acolo, dar îl vede în Admin → Grupuri și poate intra „doar să se uite” sau înapoi în grup.
- `users/{uid}.label` = utilizatorul sau Google-ul fiecăruia, ca adminul să-i deosebească.
- `manifest.webmanifest` + `icon-*.png`: aplicația se poate pune pe ecranul telefonului.


## Avatare
`av/01.webp` … `av/20.webp` (320×320). În loc de selfie, profilul poate avea `photo: "av/07.webp"`; `okImg` acceptă doar căi de forma `av/NN.webp`. Pentru avatare noi: adaugi fișierul și încă un buton în `#avGrid` din `index.html`.
