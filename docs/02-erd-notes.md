# Phase 2: Data Model (ERD, as built)

Diagram: [diagrams/02-erd.drawio](diagrams/02-erd.drawio)

The backend is PocketBase (`https://jpg-services.nddu.edu.ph/pb-biosoc`). Each entity below is a PocketBase collection. This ERD was derived from how the code reads and writes the collections, not from an export of the live schema (see "Please verify").

## Entities and relationships

| Entity | Parent (FK) | Cardinality | Key fields |
| :--- | :--- | :--- | :--- |
| DOMAIN | none | 1:N Kingdom | name, description, date_discovered |
| KINGDOM | domain | N:1 Domain | name, description |
| PHYLUM | kingdom | N:1 Kingdom | name, description |
| CLASS | phylum | N:1 Phylum | name, description |
| ORDER | class | N:1 Class | name, description |
| FAMILY | order | N:1 Order | name, description, date_discovered |
| GENUS | family | N:1 Family | name, description |
| SPECIES | genus | N:1 Genus | commonName, scientificName, author, year, conservationStatus (old), growthHabit, iucnCategory, iucnYear, iucnUrl, denrClassification, denrDao, denrListing, notes, field (image file) |
| DETAILS | species | 1:1 Species | morphology, ecology, distribution, uses, sources (JSON: title and optional link per section, including the overview) |
| USERS | none | none | email, password, verified, isAdmin (the legacy `role` field is no longer used) |

Taxonomy is a strict chain: Domain, Kingdom, Phylum, Class, Order, Family, Genus, Species. Each level has one parent. The app walks this chain with a single nested expand when loading plants (`species.genus.family.order.class.phylum.kingdom.domain`).

## Conservation status and growth habit (added 2026-12)

The single `conservationStatus` text field is split into a global (IUCN) and a national (DENR) classification. The two are independent: neither is worked out from the other, and the app never copies one into the other.

| Field on `species` | Holds | Notes |
| :--- | :--- | :--- |
| `iucnCategory` | IUCN code: EX, EW, CR, EN, VU, NT, LC, DD, NE | Empty means **not recorded**, which is not the same as NE (Not Evaluated). |
| `iucnYear` | Year of the IUCN assessment | Optional. Four digits, from 1964 (the first Red List) to the current year. Never filled in automatically. |
| `iucnUrl` | Link to the IUCN assessment | Optional. Only `http` or `https` addresses. |
| `denrClassification` | DENR code: CR, EN, VU, OTS, OWS | Empty means not recorded. |
| `denrDao` | DENR Administrative Order the classification comes from, e.g. `DAO 2017-11` | Optional free text. Not assigned automatically, and the newest DAO is not assumed to apply to a plant. |
| `denrListing` | Page, annex, section or entry in that order | Optional free text. |
| `origin` | `Native`, `Endemic`, `Introduced`, `Cultivated`, `Casual`, `Naturalised`, `Invasive` | Optional text, one word. The last four are kinds of introduced plant. |
| `growthHabit` | `Tree`, `Shrub`, `Grass`, `Vine`, `Herbaceous` | Optional text. A plant can have several, comma separated (`Shrub, Vine`). Empty means not recorded. |
| `conservationStatus` | The old single status text | **Kept, no longer read or shown.** The admin form shows it as a read-only note while the BioSociety re-enters each plant. Remove it once every plant has been checked. |

- All of these were added by hand in the PocketBase admin and are in `schema/pb_schema.json`. Every one is an optional plain **text** field (the year and the link are text too, not a number or URL field). The checks (codes, year, link) live in the app (`src/lib/conservation.ts`, `plantForm.ts`) and are **not** enforced by PocketBase field rules.
- Everything that showed the old status (Discover filter, cards, plant page, admin Plants tab, Overview chart) now reads `iucnCategory`. The national status has its own filter, dropdown and Overview panel, read from `denrClassification`.
- The plant list is loaded in pages of 3 (`src/services/fetchAll.ts`), because the web server in front of PocketBase cuts replies over about 32 KB.

## Changes from the original ERD

- **Added DOMAIN** above Kingdom.
- **Renamed** the flat `speciesID` / `genusID` style keys to PocketBase relation fields (`genus`, `family`, ...). PocketBase generates the string `id` itself.
- **Added DETAILS** (morphology, ecology, distribution, uses), a separate 1:1 table shown on the plant profile tabs. It is created and updated together with the species.
- **Added to SPECIES:** the `field` image file. QR codes are not stored: they are generated on demand from the plant id and encode `https://flora.nddu.edu.ph/discover/plants/<speciesId>` (see `qrCodeService.ts`).
- **Added USERS** (PocketBase auth collection). It is not related to plant data.

## Verified against the live server (2026-10-14) and the current code

- `species` had only: author, commonName, conservationStatus, field, genus, notes, scientificName, year (the six conservation fields and `growthHabit` above were added later, and `code`, `botanicalAbbreviation` before them). There is **no** `qr_code` field. The old legacy columns (`kingdom`, `phylum`, `klass`, `order`, `family`, `species`, `phylum_id`, ...) do not exist either, and the code no longer sends them.
- Taxonomy parent fields are the named relations shown above (`family.order`, `order.class`, `class.phylum`, ...).
- `users.isAdmin` is the only admin flag the app reads. `role` is unused.
- The schema export in `schema/pb_schema.json` was refreshed on 2026-12 and lists the seven fields above.
