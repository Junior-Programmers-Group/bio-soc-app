# Manual Test Script

Run this before every release, on a **production build** (`npm run build`, then `npm run preview`) or on the live site. Use a real phone for sections 2, 3 and 4b. The camera only works over `https` (or on `localhost`). The app uses the **live database**, so remove everything you add. Record the result of each step. Anything marked **FAIL** blocks the release.

Tester: __________  Date: __________  Build / commit: __________  Site: __________

Test accounts needed: one **admin** and one **non-admin** account. Use a throwaway plant name such as `ZZ Test Plant` for the admin tests and delete it at the end.

## 1. Public site (laptop)

| # | Do this | Expect | Result |
| :-- | :-- | :-- | :-- |
| 1.1 | Open the home page. | Page loads. The hero says "Browse all N plant species" with the right N. The header is clear over the photo. | |
| 1.2 | Scroll down on the home page. | The header turns dark green and its links stay readable. | |
| 1.3 | Open the browser console (F12). | No red errors. | |
| 1.4 | Type the first letters of a plant name in the home search. | A drop-down with matching plants and thumbnails; clicking one opens its page. | |
| 1.5 | Open **Discover**. | All plants appear with photos; the count matches the home page. | |
| 1.6 | Search with **All fields**, **Common** and **Scientific**. | Results narrow to names with a word **starting** with what you typed ("pine" finds Fern Pine; "ine" finds nothing); clearing the box restores all. | |
| 1.7 | Open **Filters**, pick a family or genus, then a category from **Global conservation status**, then one from **National conservation status**, then one or more **Growth habit** buttons. With several habits on, plants with any of them show. Choosing **Origin** "Native" includes endemic plants, and "Introduced" includes all four kinds. | Only matching plants remain, with a chip for each filter ("Global status", "National status", "Growth habit"). The two status filters work independently. Removing the chips restores the plants. Dropdowns open as styled lists and work with the arrow keys and Esc. | |
| 1.7b | On Discover, look at a card, a list row and (on a phone) a card. | The author and the year described show under the scientific name, and nothing extra shows for a plant with neither. | |
| 1.8 | Switch A–Z / Z–A, then grid / list. | Order flips; the layout changes. | |
| 1.9 | Open a plant. Use each **On this page** item and scroll to **Classification**. | Overview, Morphology, Ecology, Distribution and Uses each show text (or "No ... information available"). Classification lists kingdom to species. | |
| 1.9a | On the same page, look at **Global Status** and **National Status**, and the **Growth habit** row. | Two separate blocks. A plant with no value shows "Not available" in grey, and the year, link, DAO and listing lines are hidden. A plant with values shows the category badge, the year, a **View IUCN assessment** link that opens in a new tab, the DENR classification, the DAO and the listing. A real **Not Evaluated (NE)** shows as a badge, not as "Not available". | |
| 1.9b | Click the main photo, then a section photo. Zoom with the buttons and the wheel, drag, and press Esc. | The photo opens full screen, zooms and moves; Esc closes it. | |
| 1.9c | As an admin, add a source with a link and one without to **Overview** and **Ecology**, save, then open the plant (laptop and phone). | A chip under each of those sections; clicking or tapping it lists both, and only the linked one opens a new tab. Sections without sources have no chip. | |
| 1.10 | Press **Share** on a plant page. | The share sheet opens, or the button says "Link copied". | |
| 1.11 | **Refresh** on a plant URL, and paste the URL into a new tab. | The plant still loads (not a 404). | |
| 1.12 | Open `/discover/abcdefghijklmno` (a made-up id). | "Plant not found" and **Back to Discover**. | |
| 1.13 | Open `/anything-else`. | "We couldn't find that page", with links to Discover, Scan and Home. | |

## 2. Scanning (phone, mobile data, not campus Wi-Fi)

Printed tags point to the live site. When testing a preview build, scan them from the preview's `/scan` page and skip 2.1.

| # | Do this | Expect | Result |
| :-- | :-- | :-- | :-- |
| 2.1 | Scan a **printed tag** with the phone's normal camera app. | The link opens the right plant page. | |
| 2.2 | Open `/scan`, allow the camera, point at a printed tag. | A card shows the plant; **Open profile** opens its page. | |
| 2.3 | On `/scan`, **deny** the camera permission. | A message about camera access, with **Try again**. | |
| 2.4 | Use **Choose from photos** (phone) or **Upload an image** (laptop) with a picture of a tag. | The plant is found. | |
| 2.5 | Upload a photo with no QR code. | "No QR code found in the image"; **Try again** restarts the camera. | |
| 2.6 | Scan any other QR code (a website, a Wi-Fi code). | "This QR code isn't a Flora tag." The page does not freeze or flicker. | |

## 3. Phone layout

On a phone (or browser device mode at 360 px and 390 px wide), check Home, Discover, a plant page and Scan.

| # | Expect | Result |
| :-- | :-- | :-- |
| 3.1 | No sideways scrolling on any page. | |
| 3.2 | Buttons and links are easy to tap; text is readable. | |
| 3.3 | Images are not stretched or cut off. | |

## 4. Admin (laptop)

| # | Do this | Expect | Result |
| :-- | :-- | :-- | :-- |
| 4.1 | Open `/admin` logged out. | The login form, not the dashboard. | |
| 4.2 | Log in with a **wrong password**. | "Incorrect email or password." | |
| 4.3 | Log in with the **non-admin** account. | "This account does not have admin access." and you stay on the login form. | |
| 4.4 | Log in with the admin account, then reload. | The **Overview** tab opens and you stay logged in. | |
| 4.5 | **Overview**: compare the numbers with the Plants and Users tabs, including the **Global conservation status** and **National conservation status** charts. Click a category that has plants in each. | Numbers match; the Plants tab opens showing only that category. "Not recorded" appears only when some plant has no value. "Threatened species" counts the global VU, EN and CR only. | |
| 4.6 | **New plant**: fill in the form, add a JPG or PNG under 5 MB, **Save plant**. | "Plant saved". It appears under Plants with the next NDDU code, and on Discover. | |
| 4.6b | In the same form, check the **Global Conservation Status** and **National Conservation Status** sections: choose an IUCN category and a DENR classification, type an assessment year, a link, a DAO such as `DAO 2017-11` and a listing, choose a **Growth habit**, and save. Open the plant on the public site. | A new plant starts with every one of these empty ("Not recorded"). The saved values show on the plant page and in the right filters. The old single status is not shown or filled in. | |
| 4.6c | Edit a plant that still has an old status. | A note says "Previous single status, kept until it is checked" and the value is not copied into either section. Saving keeps it. | |
| 4.7 | Save a new plant with common name, genus or photo missing. | A message naming what is missing. | |
| 4.7b | Save a plant with the year `1900` or a link such as `iucnredlist.org` (no `https://`). | A message about the year (1964 to now) or the web address, and the plant is not saved. Empty year and link are fine. | |
| 4.8 | Try a photo over 5 MB, and drag a non-image file onto the photo box. | A clear error for each. | |
| 4.9 | Edit the test plant: change the Overview text and the photo, **Save plant**. | The change shows on the public page **without waiting 5 minutes**. | |
| 4.9b | Edit the test plant: add a **Botanical abbreviation** and two photos under Morphology, **Save plant**. Edit again, add one more and save. | The abbreviation shows beside the scientific name and all three photos under Morphology, on laptop and phone. | |
| 4.9c | Edit again, press the **x** on one of those photos, save. | That photo is gone; the other two and the text stay. | |
| 4.10 | Press the QR button; **Download**, then **Print tag**. | A PNG downloads; the print page shows the plant name and QR. The printed QR, scanned, opens the plant. | |
| 4.11 | **Plants**: search by name and by code, and use the two status dropdowns (the nine IUCN categories and the five DENR classifications). | The list narrows correctly, and the two filters can be combined. | |
| 4.12 | Delete the test plant and confirm. | It disappears from the admin list and from Discover. | |
| 4.13 | **Taxonomy**: create a test entry under a parent (try a genus). | A success message; a new genus appears in the New plant form. For a family, the **Date described** you type is saved. (Remove test entries in the PocketBase admin.) | |
| 4.14 | As an **Admin**, **Users > Invite user**: create an account with a temporary password. Then sign in as that account. | The account appears as **User** and can sign in and manage plants. It has no **Invite user** button, its role dropdowns are greyed out and **Delete user** is disabled. | |
| 4.15 | Look at your own row. | It shows "(you)"; its role and **Delete user** are disabled. | |
| 4.16 | Make the test user an admin, remove it again, then delete the user. | A confirmation each time; changes stick after a refresh. | |
| 4.17 | Log out (bottom of the sidebar). | Back to the login form. | |
| 4.18 | Log in, then in the PocketBase admin delete or demote that account, and reload `/admin`. | You are sent to the login form. | |

## 4b. Admin (phone)

| # | Do this | Expect | Result |
| :-- | :-- | :-- | :-- |
| 4b.1 | Log in at `/admin` and open all four tabs. | Everything fits; the bottom tabs work. | |
| 4b.2 | Add or edit a plant, and open a QR tag. | The form and the tag open and can be closed. (Deleting plants is laptop only.) | |
| 4b.3 | Press the log-out button at the top right. | Back to the login form. | |

## 5. Failure handling

| # | Do this | Expect | Result |
| :-- | :-- | :-- | :-- |
| 5.1 | In browser dev tools, set Network to **Offline**, reload Discover. | A "couldn't load" message with **Try again**, not "0 Results". Going online and pressing Try again loads the plants. | |
| 5.2 | Same on the home page. | A message instead of a plant count of 0. | |
| 5.3 | Offline, open a plant page. | An error with **Try again** (not "Plant not found"). | |
| 5.4 | Reload Discover 10 times in a row on the live site. | The plants load every time. If a load fails, the message says the server sent an incomplete reply and offers **Try again**; it never shows "No plants found" for a failed load. (The web server sometimes cuts long replies, see `07-pocketbase-setup.md` section 8.) | |

## 6. Security spot checks

| # | Do this | Expect | Result |
| :-- | :-- | :-- | :-- |
| 6.1 | Run `scripts/check-api-rules.sh` from a terminal. | No `FAIL` lines. | |
| 6.2 | Logged out, open `<PocketBase URL>/api/collections/users/records`. | No user records are returned. | |

## Sign-off

All steps pass: ☐ yes  ☐ no (list failures below)

Failures and notes:
