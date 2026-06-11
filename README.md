# College Hoop Explorer

Standalone static site for men's college basketball player RAPM and shot-profile tables.

Intended Pages URL: `https://hundredguaranteed.github.io/college-hoop-explorer-site`

## Data

Source folder:

```powershell
C:\Users\anu5c\Projects\hoop_explorer_players_all_2018plus\enrichedPlayers
```

Included files:

- `players_all_Men_2018-2025_{High,Medium,Low}.json`
- `players_t100_Men_2018-2025_{High,Medium,Low}.json`

Women's files and non-`all`/`t100` scopes are intentionally ignored.

## Rebuild

```powershell
node scripts\build-college-hoop-bundle.mjs
```

The build emits a generated config plus multipart CSV scripts under `data/vendor/`.

## Run Locally

```powershell
python -m http.server 4175 --bind 127.0.0.1
```

Open `http://127.0.0.1:4175/`.
