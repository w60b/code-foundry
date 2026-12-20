# Code Foundry

**Code Foundry** to gra typu **AFK / Idle Simulator**, w której prowadzisz własne studio AI budujące i publikujące aplikacje.

## O grze
- **Ponad 1152 unikalne modele AI** (24 rodziny × 8 skal × 6 tagów + kolejne generacje `R1`, `R2`... aż do `10,000,000` tierów).
- **Pełna automatyzacja AFK**:
  - `Auto-Publish` — automatyczne publikowanie ukończonych projektów.
  - `Auto-Buy` — automatyczne odblokowywanie kolejnych modeli.
  - `Auto-Cascade` — tani model `Flash` na pierwsze 80% kodu, mocniejszy model na końcowy polish.
  - `Auto-Debugger` (z perkiem *Spec-Driven Prompts*) i `Auto-Overclock` (z *Local GPU* poz. 3+).
  - Pasywny przychód z opublikowanych aplikacji + liczenie postępu offline.
- **Eventy i rozwój**: losowe wydarzenia (m.in. *Viral Post*, *Zero-Day Exploit*, *AI Hackathon*, *Tech Media Feature*), system *Prestige* oraz ulepszenia.

## Pobieranie (Windows & Linux)
Gotowe paczki budują się automatycznie w zakładce **Actions** → **Build Windows & Linux**:
- **Windows**: artefakt `CodeFoundry-Windows` (`CodeFoundry.exe`)
- **Linux**: artefakt `CodeFoundry-Linux` (binarka + `run.sh` dla nakładki GTK)

## Uruchomienie lokalne
- **Przeglądarka (Windows / Linux / macOS)**: otwórz `index.html`.
- **Linux (nakładka desktopowa GTK)**:
  ```bash
  ./run.sh --overlay
  ```
