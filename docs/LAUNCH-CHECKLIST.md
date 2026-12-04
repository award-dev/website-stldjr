# Launch checklist (owner)

Purple **OWNER** notes on the site mark what's still missing. When the list
below is done, set `showOwnerNotes` to `false` in `config/business.json`.

## Done (entered from the owner's answers)

- [x] Prices: $205 / $375 / $525 / $690 (changed 2026-12-04; must match Haul-off Ops online booking), shown as "From $X"
- [x] Pricing conditions: heavy material ~$75 per quarter load, Freon $25/item,
      no tires, batteries, liquid paint or hazardous materials
- [x] Hours: Mon–Fri 7am–5pm, closed weekends (matches Google Business Profile)
- [x] Service area confirmed as listed
- [x] Policies: not home required (price confirmed by phone), same-day bookable online with 2 hours notice when
      the schedule allows, free estimates, permits handled, 24-hour notice preferred
- [x] Arrival windows 9–11, 11–1, 1–3, 3–5; jobs can run past 5pm
- [x] Licensed & insured ($3M), founded 2023, 1,000+ jobs, founder Aaron Ward
- [x] Google Business Profile + Facebook links; About story
- [x] Company notification email: award@stlouishjr.com

## Still to do

- [ ] **Netlify project** + point the Squarespace domain's nameservers at Netlify DNS.
- [x] **Bookings → Haul-off Ops** (2026-09-28; see `docs/BOOKING.md`). Superseded:
- [x] **Google Calendar** (award@stlouishjr.com) — see `docs/BOOKING.md`. If
      stlouishjr.com is Google Workspace, the admin must allow sharing
      calendars with external users so the service account can be added.
- [ ] **Netlify env vars:** `GOOGLE_CALENDAR_ID`, `GOOGLE_CALENDAR_CREDENTIALS`,
      `BOOKING_SIGNING_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`.
- [ ] **Resend** — verify stlouishjr.com (add its DNS records in Netlify DNS
      after the nameserver move). `EMAIL_FROM` e.g. `bookings@stlouishjr.com`.
- [ ] **Quote notifications** — Netlify → Forms → `quote` → email to award@stlouishjr.com.
- [x] **Google Analytics** — Measurement ID (`G-…`) into
      `config/business.json → analytics.ga4MeasurementId`.
- [x] **Photos** — truck/crew/work photos in `src/assets/jobs/` (`src/data/projects.ts`).
- [ ] **Before/after photos** — real pairs of the same space (the illustrated sliders were removed in
      the rebuild; the section appears once a pair is added to `src/data/projects.ts`).
- [ ] **Videos** — phone walkthroughs of real jobs turn on the hero stories and reels (README → Photos and videos).
- [ ] **Share previews** — og:image and canonicals point at stlouishjr.com. Until the domain serves this
      site, shared links preview the old site; build with `SITE_URL=<netlify host>` for a preview.
- [ ] **Review text** — paste real Google reviews into `config/reviews.json`, or
      enable live reviews with `GOOGLE_PLACES_API_KEY` + `GOOGLE_PLACE_ID`.
- [ ] **Instagram / Nextdoor** links, if any.
- [ ] **Legal review** of `/privacy` and `/terms`.
