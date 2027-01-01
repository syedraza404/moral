# The Constellations of Islam (`islam.syedraza.com`)

Self-contained static interactive scholarly atlas ready for GitHub Pages and offline local browsing.

## Files Included
- `index.html` — Main web application with clean unnumbered navigation tabs preserving all seven foundational chapters plus **Controversies & Fault Lines**.
- `css/styles.css` — Manuscript-inspired editorial stylesheet (warm parchment, deep lapis, burnished gold, muted teal, crimson).
- `js/chapters-data.js` — All seven preserved foundational chapters and interactive datasets (Shahab Ahmed's Triad, Universal Legal Maxims, Boundary Cases, Prophetic Reality Decision Tree, Arabia & Prophetic Revolution, Saqifah Matrix, Four Sunni Madhhabs & Kalam Schools, Shi‘i Constellations, and Global Regional Worlds).
- `js/controversies-data.js` — Complete dataset of 80 scholarly controversies with multi-sentence paragraphs, competing poles, institutional stakes, historical trajectories, anchor readings, Era/Geography tags, and cross-chapter links.
- `js/app.js` — Zero-dependency interactive application logic with multi-axis filters, instant full-text search, deep-link URL hashes (`#controversies/<id>`), and one-click JSON/CSV export.
- `data/controversies.json` & `data/controversies.csv` — Standalone structured data exports for research, syllabus handouts, or spreadsheet editing in Excel.
- `CNAME` — Preconfigured for `islam.syedraza.com`.

## How to Upload to GitHub Pages

### Option A: GitHub Web Interface (Fastest)
1. Unzip `constellations-of-islam-upload.zip` on your computer.
2. Open your repository for `islam.syedraza.com` on GitHub.
3. Click **Add file → Upload files**, then drag and drop **all contents inside the unzipped folder** (`index.html`, `CNAME`, `README.md`, `css/`, `js/`, `data/`) into the repository root.
4. Click **Commit changes**. GitHub Pages will publish automatically within 1–2 minutes.

### Option B: Git Command Line
```bash
git add index.html CNAME README.md css js data
git commit -m "Update Constellations of Islam atlas with exhaustive Controversies & Fault Lines"
git push origin main
```

### Local Preview
Double-click `index.html` directly on Windows/macOS—no local web server or build step required.
