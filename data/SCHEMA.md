# School data schema

One file per school: `data/schools/<id>.json`. All facts must come from official
university pages (or official PDFs / calendars / viewbooks). Put the page URL on every
program (`url`) and in `sources`. Never invent: use `null` or omit when unknown.

```jsonc
{
  "id": "stfx",                         // fixed, given to you
  "name": "St. Francis Xavier University",
  "shortName": "StFX",
  "city": "Antigonish",
  "lat": 45.6196, "lng": -61.9946,      // main campus
  "campuses": ["Antigonish"],           // all NS campuses
  "founded": 1853,
  "language": "English",                // or "French", "English & French"
  "enrolment": 5000,                    // approx total students, number or null
  "website": "https://www.stfx.ca",
  "programsUrl": "https://...",         // official program finder / list
  "summary": "2-3 factual sentences: size, character, what it is known for.",
  "highlights": ["short factual bullet", "..."],   // 3-6 items, e.g. "Canada's first university service learning program"
  "tuition": {
    "year": "2025-26",
    "domesticUndergrad": 9500,          // CAD per year, typical full-time Arts/Science, tuition only (no fees). null if unknown
    "internationalUndergrad": 21000,
    "domesticGrad": null,
    "internationalGrad": null,
    "note": "Nova Scotia residents may receive ... / fees extra / program differentials",
    "url": "https://..."
  },
  "admissions": {
    "undergradMinimum": "Minimum 70% average in five academic Grade 12 courses",
    "gradMinimum": "Typically a four-year honours degree with B (3.0) average",
    "englishRequirement": "IELTS 6.5 overall ...",
    "applicationDeadline": "e.g. March 1 for September entry (rolling after)",
    "url": "https://..."
  },
  "experiential": [                     // school-wide opportunities, as many as are real
    {
      "type": "coop",                   // one of: coop | internship | exchange | study-abroad | service-learning | research | practicum | field-school | entrepreneurship | work-study | mentorship
      "name": "Co-operative Education",
      "description": "1-3 sentences: how it works, length, who is eligible, numbers (e.g. 'exchange partners in 30+ countries').",
      "url": "https://..."
    }
  ],
  "programs": [
    {
      "name": "Computer Science",       // subject/program name, without the credential
      "level": "undergraduate",         // undergraduate | graduate | diploma | certificate
      "credentials": ["BSc", "BSc Honours", "BA"],   // every credential this program leads to (BA, BSc, BBA, BEd, MSc, MA, MBA, PhD, MEd, Diploma, Certificate, Minor ...)
      "faculty": "Faculty of Science",
      "field": "Computer Science & Technology",  // EXACTLY one of the FIELDS list below
      "keywords": ["software", "programming", "AI"],  // 3-8 search synonyms a student might type
      "duration": "4 years",            // or "2 years", "12-16 months" ...
      "description": "1-2 factual sentences on what the program covers / what is distinctive.",
      "experiential": ["coop", "research"], // types (from list above) available IN THIS PROGRAM specifically, only if the school says so
      "options": ["Major", "Honours", "Minor"],   // structures offered: Major, Advanced Major, Honours, Minor, Joint, Concentration, Thesis, Course-based, Project-based, Online, Part-time
      "admission": "Grade 12 English, Pre-Calculus; 70% average",  // program-specific requirement if published, else null
      "url": "https://..."              // official program page
    }
  ],
  "sources": ["https://...", "..."],
  "lastVerified": "2026-12"
}
```

## FIELDS (use exactly)
- Arts & Humanities
- Social Sciences
- Business & Economics
- Science & Mathematics
- Computer Science & Technology
- Engineering
- Health Sciences
- Nursing
- Medicine & Dentistry
- Education
- Law
- Fine Arts & Design
- Music & Performing Arts
- Agriculture & Environment
- Theology & Religious Studies
- Interdisciplinary

## Rules
- Cover EVERY undergraduate major/program and EVERY graduate program the school lists. One entry per subject per level
  (e.g. "Biology" undergraduate with credentials [BSc, BSc Honours, BA] and "Biology" graduate with [MSc, PhD]).
- Minors-only subjects: include with credentials ["Minor"].
- Diplomas/certificates the school offers for credit: include with level diploma/certificate.
- Experiential tags on a program only when an official page connects them (e.g. the co-op page lists that major).
- Valid JSON (no comments). Check with: `python3 -m json.tool data/schools/<id>.json > /dev/null`
