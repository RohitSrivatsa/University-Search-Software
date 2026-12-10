# NS Program Finder

One search for every program at Nova Scotia's 10 universities. Type a subject (for example "computer science") to see:
- which universities offer it
- what credentials each one awards (bachelor's, master's, PhD, diploma)
- which experiential options come with it: co-op, internship, exchange, service learning, research or practicum

Features:
- **Search** with synonyms ("cs", "psych", "co-op"), and an availability matrix showing which universities offer the subject.
- **Advanced filters**: level, experiential learning, credential, field, university, city, format (honours, thesis, online…) and maximum tuition.
- **Campus map** of Nova Scotia: select a pin to filter by city.
- **A page per university**: summary, tuition, admissions, experiential opportunities, every program grouped by field, and its sources.
- **Compare** up to 4 programs side by side. The list is saved in the browser.
- **Program detail panel** with a link to the official page.

A static site with no build tools or dependencies: open `index.html`, or serve the folder.

## Data

- `data/schools/<id>.json`: one file per university, following `data/SCHEMA.md`. `dal.grad.json` adds Dalhousie's graduate programs.
- `node scripts/build-data.mjs` validates the files and writes `data/data.js`. Run it after any data edit.

### Coverage (compiled 2026-12-10)

All data was compiled from search-engine summaries of official university pages and calendars. The research session could not open the university websites directly. Every program links to an official page, but **treat details as unverified until checked**.

| University | Programs | Domestic tuition | University-wide experiential entries |
|---|---|---|---|
| Acadia University | 53 | missing | 0 |
| Atlantic School of Theology | 7 | yes (calculated per course × 10) | 2 |
| Cape Breton University | 63 | missing | 0 |
| Dalhousie University | 98 undergrad + 62 grad | missing | 6 |
| University of King's College | 8 | missing (international only) | 4 |
| Mount Saint Vincent University | 49 | missing | 6 |
| NSCAD University | 27 | missing | 3 |
| Saint Mary's University | 87 | yes (calculated per course × 10) | 3 |
| St. Francis Xavier University | 64 | missing | 5 |
| Université Sainte-Anne | 23 | missing | 2 |

### Known gaps for the next pass

- **Tuition**: missing for 8 universities.
- **Experiential offices**: university-wide co-op, exchange, service learning and research pages are missing for Acadia and CBU, and thin for Dal, SMU and NSCAD.
- **Dalhousie graduate programs**: 62 of about 135. Not yet added: Physiotherapy, Health Administration, Speech-Language Pathology and Audiology, Pharmacy, MPH, Food Science, Biomedical Engineering, Medical Physics, Electronic Commerce, Gender and Women's Studies, and the Interdisciplinary PhD.
- **Dalhousie undergraduate programs not yet added**: Journalism, undergraduate certificates, and other Agricultural Campus technical programs.
- **Acadia programs not yet added**: Comparative Religion, Spanish, Film Studies, Art History, Data Analytics, and certificates.
- **Generic links**: many entries link to a program list instead of the program's own page.
- **Enrolment**: missing for most universities.
- **Founding years and map coordinates**: come from general knowledge, not a source.
- **Not included**: Nova Scotia Community College (NSCC).
