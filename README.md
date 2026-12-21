# Οδηγός Pylon Hybrid

Απλό HTML + Tailwind CSS + JavaScript. Δεν χρειάζεται εγκατάσταση ή build.

| Αρχείο / φάκελος | Περιεχόμενο |
|---|---|
| `index.html` | Όλα τα εγχειρίδια και οι οδηγίες, μαζί με τα χρώματα και τα στυλ (στο `<style>` πάνω πάνω) |
| `js/app.js` | Αναζήτηση, accordion, θέμα, μεγέθυνση εικόνας, λήψη αρχείου |
| `img/` | Εικόνες |
| `files/` | Αρχεία για λήψη |

## Προβολή

Διπλό κλικ στο `index.html`. Το κουμπί λήψης αρχείου δουλεύει μόνο όταν το site είναι ανεβασμένο (π.χ. GitHub Pages).

## GitHub Pages

1. Ανεβάστε όλα τα αρχεία σε ένα repository.
2. Settings › Pages › Source: **Deploy from a branch**, Branch: **main**, φάκελος **/ (root)** › Save.

## Προσθήκη οδηγίας

Αντιγράψτε ένα ολόκληρο `<article ... data-task> ... </article>` μέσα στην ίδια κατηγορία και αλλάξτε τα κείμενα.

- Κουμπί ή μενού: `<span class="ui">Αποθήκευση</span>`
- Βέλος ανάμεσα σε μενού: `<span class="arrow" aria-hidden="true">›</span>`
- Νέο βήμα: μια ακόμα γραμμή `<li>...</li>` μέσα στο `<ol class="steps">`
- Εικόνα: αντιγράψτε ένα `<figure>` και αλλάξτε τα `data-shot` και `src` στο νέο αρχείο του φακέλου `img/`

Νέα κατηγορία: αντιγράψτε ένα ολόκληρο `<div class="acc" id="..." data-cat>` και δώστε του νέο `id`. Οι αριθμοί δίπλα στις κατηγορίες μετριούνται αυτόματα.

## Εφαρμογή Android

Με κάθε αλλαγή που ανεβαίνει στο GitHub φτιάχνεται αυτόματα και η εφαρμογή Android (.apk), μαζί με το site.

### Πρώτη φορά

1. **Settings › Pages › Source**: GitHub Actions.
2. **Settings › Secrets and variables › Actions › New repository secret**: όνομα `ANDROID_DEBUG_KEYSTORE`, τιμή όλο το κείμενο του αρχείου `ANDROID_DEBUG_KEYSTORE.txt`. Χωρίς αυτό, κάθε νέα έκδοση θέλει απεγκατάσταση της παλιάς.

### Πού βρίσκω το .apk

- Στο site: `https://<όνομα>.github.io/<repository>/pylon-odigos.apk`
- Ή στο tab **Actions** › τελευταίο build › **Artifacts** › `pylon-odigos-apk`

### Εγκατάσταση στο κινητό

Ανοίξτε τον σύνδεσμο του .apk από το κινητό › άνοιγμα αρχείου › επιτρέψτε την εγκατάσταση από άγνωστες πηγές όταν το ζητήσει › Εγκατάσταση.

Η εφαρμογή δουλεύει και χωρίς internet. Για νέα έκδοση, κατεβάστε ξανά το .apk και εγκαταστήστε το από πάνω.

| Αρχείο | Τι κάνει |
|---|---|
| `capacitor.config.json` | Όνομα και αναγνωριστικό της εφαρμογής |
| `assets/` | Εικονίδιο και οθόνη έναρξης |
| `scripts/build-app.mjs` | Φτιάχνει την έκδοση χωρίς internet (στυλ και γραμματοσειρές μέσα στην εφαρμογή) |
| `.github/workflows/deploy.yml` | Ανεβάζει το site και φτιάχνει το .apk |
