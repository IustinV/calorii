# Calorii – jurnal alimentar pentru telefon

Aplicație web instalabilă (PWA): calorii, carbohidrați, proteine, grăsimi.
Datele se salvează doar pe telefon (în browser). Fă din când în când o copie din **Setări → Exportă**.

## Ce face
- Obiective implicite + obiective diferite pentru o anumită zi (🎯 Obiectivele zilei).
- Calculator de obiective (Mifflin-St Jeor): sex, vârstă, înălțime, greutate, activitate, obiectiv → calorii și macronutrienți; propune recalcularea când greutatea se schimbă cu peste 2 kg.
- Jurnal pe zile și pe mese (Mic dejun, Prânz, Cină, Gustări), cu navigare între zile.
- Scanare cod de bare → caută produsul în [Open Food Facts](https://world.openfoodfacts.org).
- Produs negăsit → îl adaugi manual cu valorile la 100 g; e salvat după codul de bare, deci data viitoare e recunoscut.
- Introduci gramele mâncate → valorile se calculează direct proporțional (valoare la 100 g × grame / 100).
- Căutare după nume: în produsele tale, într-o listă de ~110 alimente de bază (valori medii USDA) și online, în produsele de marcă din Open Food Facts.
- Greutate: obiectiv, cântărire zilnică, grafic de evoluție, ritm pe săptămână și estimarea datei la care atingi obiectivul.
- Editare și ștergere, copiere a zilei anterioare, grafic pe 7 zile.
- Sală: 4 programe (Full Body, Split pe grupe, Push/Pull/Legs, Upper/Lower), 47 de exerciții pe 7 grupe musculare cu indicații de execuție, jurnal de antrenament cu serii (kg × repetări), cronometru de pauză, greutățile de data trecută, recorduri și grafic de progres.

## Cum o pui pe telefon
Camera merge doar prin **HTTPS**, deci aplicația trebuie publicată pe un hosting gratuit:

**Varianta GitHub Pages**
1. Creează un repository pe github.com și încarcă toate fișierele din acest folder.
2. Settings → Pages → Branch: `main` / root → Save.
3. Deschide pe telefon adresa primită (`https://<user>.github.io/<repo>/`).

**Varianta Netlify**: intră pe app.netlify.com/drop și trage folderul în pagină.

Apoi pe telefon:
- **Android (Chrome)**: meniul ⋮ → *Adaugă pe ecranul de pornire* / *Instalează aplicația*.
- **iPhone (Safari)**: butonul Partajare → *Adaugă pe ecranul principal*.

## Test pe calculator
```
python -m http.server 8765
```
apoi deschide http://localhost:8765
