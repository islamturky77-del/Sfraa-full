# Cinema data source decision (2026-12-18)

Requirement: usable in a published app that may carry ads; no false
personal-use attestation; no scraping against a source's terms; no leaked keys.

Compared:
- TMDB free API: non-commercial only; commercial licence is paid/on request. Rejected.
- OMDb: CC BY-NC / personal non-commercial. Rejected.
- MovieGlu / International Showtimes / EveryScreening: legitimate commercial
  showtime APIs, but paid licences (International Showtimes from EUR 149/month
  per market; EveryScreening from $190/month or pay-as-you-go with $50 prepay).
  Revisit when revenue justifies it — they are the upgrade path for real
  per-cinema showtimes.
- Apple iTunes Search API: no key, but promotional store content only, artwork
  must sit by a store badge; it lists store catalogue, not cinema screenings.
  Rejected as misleading for "now showing".
- Local chains (VOX/Muvi/AMC/Reel/Novo/elCinema): no public developer API or
  licence found; scraping their sites would breach the no-scraping rule, so we
  only deep-link to their official booking sites.
- Wikidata: CC0 structured data, public SPARQL endpoint, no key, commercial
  use permitted. CHOSEN.

Implementation: /api/cinema queries films (Q11424) with publication dates in
[-75d, +120d], place-of-publication qualifier (P291) and country of origin
(P495) matched against the country, genres (P136), duration (P2047), Commons
image (P18), popularity by sitelink count. Films are labelled country/local/
global honestly; global means a recent worldwide release whose local screening
must be confirmed through the official booking links. No showtimes invented.
Cached 6h server-side; descriptive User-Agent per Wikimedia policy.
