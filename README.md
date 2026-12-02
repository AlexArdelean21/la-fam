# Bine baaaa

Aplicația de weekend a găștii: parolă, selfie + nume, activități pe zile, like-uri, „Merg și eu”, comentarii.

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
Link direct către un grup: `https://la-fam.netlify.app/#id-grup`.
