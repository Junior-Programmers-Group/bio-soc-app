# Sources on plant profile sections

Status: approved in conversation, 2026-12-14.

## Intent
The BioSociety wants plant profiles to show where each section's information comes from, like the source chips in an AI search answer.

## Goals
- A chip at the end of Overview, Morphology, Ecology, Distribution and Uses, naming the first source and how many more ("worldagroforestry.org +2").
- Click or tap opens the list (no hover on phones). Each entry shows the site name and the title; an entry with a link opens it in a new tab.
- Admins enter a title and an optional link for each source. Books and journals work without a link.
- A section without sources shows no chip.

## Not included
Numbered `[1]` citations.

## Approaches
1. One numbered list per plant: shared sources typed once, but admins manage `[n]` numbers in the text.
2. **A list per section (picked):** matches BioSoc's example, nothing to number; a shared source is typed again.

For entry: **title and optional link (picked)** over link only, which would show bare addresses unless server code fetched titles.

## How
- One new JSON field `sources` on the PocketBase `details` collection: `{ "overview": [{ "title": "...", "url": "..." }], "morphology": [], ... }`. Overview text stays in `species.notes`; only its sources live in `details`. (Not named `references`, which is an SQL keyword.)
- Links are only used when they are `http` or `https`.
- The field must be added to the live PocketBase before admins can save sources. PocketBase silently drops unknown fields, so the app reports an error if sources were entered but not stored.

## Added 2026-12-14: logo, summary and thumbnail
- The site icon comes from Google's favicon service.
- A "Fetch details" button in the admin form asks Jina Reader (`r.jina.ai`) for the title, summary and thumbnail; the admin can edit them. Microlink was considered but its free tier allows 5 requests a day.
- Stored in the same `sources` JSON: `description` (up to 200 characters) and `image` (https only). Thumbnails are linked from the other site, not copied.
- The plant list loads `details` 2 rows at a time, to stay under the web server's ~32 KB reply cut-off.

## Addendum: a less crowded admin form (approved 2026-12-14)

The source boxes made the plant form too long.

**Approaches:** (a) compact source lines only: small change, form still one long scroll; (b) tabs only: easier to move around, sources still bulky; (c) both. Chosen: (c).

- A saved source is one line: picture or logo, title, site, edit, remove. Its boxes open only on edit.
- One "Paste a link" box adds a source and fetches its details by itself. Text that is not a link becomes a source title (books). "Add" with an empty box opens blank boxes.
- The form has three tabs: Basics, Conservation, Content. Content shows one section at a time and marks the sections that have something.
- A save that is refused opens the tab holding the problem. Saving waits for details still being fetched.
- The public plant page does not change.

## Addendum: text formatting in the sections (approved 2026-12-14)

Admins want bold, italics and lists in Overview, Morphology, Ecology, Distribution and Uses.

**Approaches:** (a) a toolbar that puts simple markers in plain text: no database change, no new library, no HTML stored; admins see the markers. (b) a Word-style editor: friendlier, but adds a library and stores HTML that must be cleaned. Chosen: (a).

- `**bold**`, `*italic*`, lines starting `- ` (or `• `) and `1. `. No underline, fonts, colours or sizes.
- Buttons: Bold, Italic, Bulleted list, Numbered list, Preview. Ctrl+B and Ctrl+I work.
- Line breaks show as typed; a blank line starts a new paragraph.
- Asterisks with a space beside them stay as asterisks.
- The page builds the formatting as React elements, never as raw HTML.

## Addendum: titles without typing (2026-12-14)

The admin should not have to type a source's title. Pasting a link fetches at once, in the add box and in the opened boxes. A page that cannot be read is named after its link (and a later successful fetch replaces that name). Saving a link with no title fills it instead of refusing.
There is no Fetch details button: a new or changed link is fetched by itself, and Try again shows only after a failure.

## Addendum: see the formatting while typing (approved 2026-12-14)

The markers made long descriptions hard to read. The section box is now a Tiptap editor limited to bold, italic, the two lists and line breaks. It loads from and saves to the same plain text, so no HTML is stored and the plant page is unchanged. There is no Preview button. The editor's code is in its own file that only the admin screen loads.
