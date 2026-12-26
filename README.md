# St. Vincent de Ferrer College of Camarin: homepage prototype

## Run it
Keep the three files in one folder and open `index.html`, or serve the folder with `python3 -m http.server 8000` and visit http://localhost:8000. You need an internet connection for fonts and photos.

No animation libraries are used (no GSAP or Lenis).

## Confirm with the school before publishing
- **College programs.** CHED ordered the phase-out of BEEd, BSEd, BSA, BSIT and BSHM, and in September 2025 said no new students may be admitted (https://mb.com.ph/2025/09/30/ched-warns-students-avoid-phased-out-programs-at-caloocan-city-school). The school challenged the order in court; no ruling in its favour was found. The page shows an advisory and does not promote these programs. Get the current status from the school and CHED.
- **Email.** The website lists none. `svfccamarin@svfc-edu.com` appears on school curriculum documents posted on third-party sites, and `svfc@svfc.com.ph` on the Facebook page. Confirm one, then replace the placeholder.
- **Admission requirements, fees, dates, procedure.** Marked `[Placeholder]`.
- **Program descriptions** are new draft copy. Grade ranges follow the usual K to 12 structure.
- **Philosophy, vision, mission, story** are summaries. Paste the official wording.
- **Photos** are linked from svfc-edu.com by their facility folder. They were not visually checked: confirm each suits its caption and alt text, and that students shown have consented to publication.
- **Colours** (navy and gold) are provisional. Sample the official seal and edit the tokens at the top of `styles.css`.
- **News** uses video titles and dates from the school homepage (2023–2024) and the first issue of The Dharbinger. The video cards link to the channel, not to each video.
- **Historical figures** (32 pupils; more than 2,000 in June 2006) come from the school's history page.
- **Inquiry form** sends nothing. It prepares a text the visitor sends by SMS or copies.

## Moving to Next.js and TypeScript

| Prototype | Component | Type |
|---|---|---|
| header | `SiteHeader`, `MegaMenu`, `MobileNav` | client |
| `.hero` | `Hero` + `Parallax` wrapper | server + client |
| `#about` | `Mission`, `WordReveal`, `Counter` | server + client |
| `#programs` | `ProgramCatalog` | client |
| `#life` | `HorizontalGallery` | client |
| `#clubs` | `ClubTabs` | client |
| `#why`, `#news`, `#admissions`, footer | one component each | server |
| `#contact` | `InquiryForm`, `CampusMap` | client |

```ts
// app/_data/types.ts
export interface Program { id: string; name: string; level: string; description: string; image: string }
export interface Slide { image: string; alt: string; title: string; caption: string }
export interface ClubGroup { id: string; label: string; clubs: string[] }
export interface Story { date: string; kind: string; title: string; href: string }
```

1. Move repeated content into typed arrays under `app/_data/`.
2. Split `styles.css` by its numbered comments into CSS Modules; keep tokens and base in `globals.css`.
3. Turn each `init*` function in `script.js` into a `useEffect` hook. The prototype never removes listeners or observers, so **add cleanup** (`removeEventListener`, `observer.disconnect()`, `cancelAnimationFrame`).
4. Use `next/image` (allow `svfc-edu.com` in `images.remotePatterns`, or host the files yourself) and `next/font`.
5. Send the form through a Server Action with server-side validation, spam protection and a privacy notice under the Data Privacy Act.
