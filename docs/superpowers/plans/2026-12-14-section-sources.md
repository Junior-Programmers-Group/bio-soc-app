# Section Sources Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each section of a plant profile can list its sources behind a chip.

**Architecture:** One JSON field `sources` on the PocketBase `details` collection, read and written with the other detail texts. Pure helpers in `src/lib/sources.ts`, one display component, one admin editor.

**Tech Stack:** React 19, TypeScript, CSS modules, PocketBase, Vitest + Testing Library (call `afterEach(cleanup)` in component tests).

**Spec:** `docs/superpowers/specs/2026-12-14-section-sources-design.md`

## Global Constraints

- Branch `profile-references`. Never merge or push to `main` without asking: it deploys the live site.
- Sections, in order: Overview, Morphology, Ecology, Distribution, Uses (keys `overview`, `morphology`, `ecology`, `distribution`, `uses`).
- A source is a required title and an optional `http`/`https` link.
- No new dependencies. No preview text, thumbnails, favicons or numbered citations.
- Do not write to the live PocketBase from tests or scripts.
- Commit only when the user asks; the commit steps below wait for that.

## Review Focus

1. The live database has no `sources` field yet: saving entered sources shows an error instead of losing them silently (Task 1).
2. A link typed without `https://`, or `javascript:`: the form rejects it, and a stored one is shown unlinked (Tasks 1, 2, 3).
3. A half-filled row: blank rows are dropped, a link without a title blocks the save (Task 3).
4. Stored JSON that is null, a string or the wrong shape: ignored, the page still renders (Task 1).
5. A section with sources but no text still shows its chip; a long title wraps on a phone (Task 2).

---

### Task 1: Data: read, clean and save sources

**Files:**
- Create: `src/lib/sources.ts`, `src/lib/sources.test.ts`
- Modify: `src/types/records.ts`, `src/types/plant.ts`, `src/services/plantService.ts` (`toPlant`), `src/services/plantAdmin.ts`
- Test: `src/services/plantAdmin.test.ts` (extend if present, else create with a mocked `../back-end/db`)

**Interfaces — Produces:**
- `SOURCE_KEYS = ["overview", ...SECTION_KEYS] as const`, `type SourceKey`
- `interface Source { title: string; url?: string }`, `type SectionSources = Partial<Record<SourceKey, Source[]>>`
- `sourcesOf(value: unknown): SectionSources` — trims; drops entries with no title; drops empty sections
- `siteName(source: Source): string | null` — hostname without `www.` for web links (use `isWebUrl`), else null
- `Plant.sources?: SectionSources`, `DetailsRecord.sources?: unknown`, `PlantDetailsInput.sources?: SectionSources`

- [ ] **Step 1: Write the failing tests**

```ts
expect(sourcesOf(null)).toEqual({});
expect(sourcesOf("x")).toEqual({});
expect(sourcesOf({ uses: "x", ecology: [null, { url: "https://a.org" }], junk: [{ title: "t" }] })).toEqual({});
expect(sourcesOf({ overview: [{ title: " Flora ", url: " " }] })).toEqual({ overview: [{ title: "Flora" }] });
expect(siteName({ title: "t", url: "https://www.worldagroforestry.org/x" })).toBe("worldagroforestry.org");
expect(siteName({ title: "t", url: "javascript:alert(1)" })).toBeNull();
expect(siteName({ title: "t" })).toBeNull();
```

In `plantAdmin.test.ts`: `updatePlant` sends `sources` to `details`; rejects with a message containing `sources` when the saved record has no `sources` property and sources were non-empty; resolves when the property is missing but sources are empty; a failed `deletePlant` recreates the row with its `sources`.

- [ ] **Step 2: Run** `npx vitest run sources plantAdmin` — Expected: FAIL
- [ ] **Step 3: Implement.** `detailsOf` includes `sources` only when defined; `detailsBody` sends it with `JSON.stringify` in the `FormData` path (other fields unchanged); `saveDetails` checks the record returned by `create`/`update`; `toPlant` sets `sources: sourcesOf(details?.sources)`; `deletePlant` restores `row.sources`.
- [ ] **Step 4: Run** `npx vitest run sources plantAdmin` — Expected: PASS

### Task 2: Plant page: source chip

**Files:**
- Create: `src/pages/DiscoverPlants/PlantDetail/SourceChip.tsx`, `SourceChip.module.css`, `SourceChip.test.tsx`
- Modify: `src/pages/DiscoverPlants/PlantDetail/PlantDetail.tsx` (`sections`, phone accordion, desktop content)

**Interfaces — Consumes:** `Source`, `siteName`, `Plant.sources`. **Produces:** `SourceChip({ sources }: { sources?: Source[] })`, rendering nothing when empty.

- [ ] **Step 1: Write the failing tests**
  - no sources → empty container
  - summary text is `worldagroforestry.org +1` for two sources; a single source without a link uses its title
  - a linked entry is a link with that `href`, `target="_blank"`, `rel="noopener noreferrer"`
  - an entry with no link, or `javascript:alert(1)`, is not a link
- [ ] **Step 2: Run** `npx vitest run SourceChip` — Expected: FAIL
- [ ] **Step 3: Implement** with native `<details>`/`<summary>` (tap and keyboard work with no state). Titles use `overflow-wrap: anywhere`. Render after each section's text and photos, on phone and desktop, taking `plant.sources?.[title.toLowerCase()]`. A section with sources but no text keeps its "No … information available" line and shows the chip.
- [ ] **Step 4: Run** `npx vitest run SourceChip` — Expected: PASS

### Task 3: Admin form: edit sources

**Files:**
- Create: `src/components/Admin/SectionSources.tsx`, `SectionSources.test.tsx`
- Modify: `src/components/Admin/plantForm.ts`, `plantForm.test.ts`, `PlantModal.tsx`, `PlantModal.module.css`

**Interfaces — Produces:** `PlantFormData.sources: Record<SourceKey, Array<{ title: string; url: string }>>`; `SectionSources({ title, sources, onChange })` with "Add source" and per-row Remove buttons; inputs labelled `<Section> source <n> title` and `<Section> source <n> link`.

- [ ] **Step 1: Write the failing tests**
  - `formFromPlant` fills rows; `payloadFromForm` drops blank rows and trims
  - `validatePlantForm` returns `Ecology source 1 needs a title.` for a link without a title
  - and `Ecology source 1: the link must start with http:// or https://.` for `worldagroforestry.org/x`
  - component: "Add source" calls `onChange` with one empty row; Remove drops that row
- [ ] **Step 2: Run** `npx vitest run plantForm SectionSources` — Expected: FAIL
- [ ] **Step 3: Implement.** Put the Overview editor under the Overview textarea, the other four inside their existing section blocks. `EMPTY_FORM.sources` must not share arrays that get mutated.
- [ ] **Step 4: Run** `npx vitest run plantForm SectionSources` — Expected: PASS

### Task 4: Docs and full check

**Files:**
- Modify: `docs/07-pocketbase-setup.md`, `docs/02-erd-notes.md`, `docs/09-manual-test.md`

- [ ] **Step 1:** Document: add field `sources`, type JSON, not required, on `details`, before deploying. It is additive, so the current live site is unaffected. Add one manual test for the chip.
- [ ] **Step 2: Run** `npm test` then `npm run build` — Expected: all pass, exit 0
- [ ] **Step 3:** Commit when the user asks.
