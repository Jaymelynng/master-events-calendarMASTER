# 📤 Export & Copy

**Last Updated:** December 1, 2026 (new **Copy all data** button on the calendar)
**Files:** `src/components/EventsDashboard/ExportModal.js` (the window) · `src/lib/exportData.js` (every section + every way out) · `src/lib/eventRow.js` (the event columns, shared with the dashboard's copy buttons) · `src/components/EventsDashboard/copyVisible.js` (the calendar's two copy buttons)

Rebuilt 2026-11-07. Jayme: *"the export needs to be totally redone to include everything we have just done and also i want the option that whatever is chosen to download can also be bulk copied"*. The guide that was here (Dec 2025) described the old window - presets, a Price column, a SPECIAL EVENT bucket - none of which exist now.

---

## How to use it

Redone again 2026-11-07 (night). Jayme: *"its flat its like a spreadsheet with zero filters for programs - so many words zero visual communication everything's off center ... there's no way i can export school year camps only? or specific programs?"*

One screen, three steps left to right (dark shell, white page floating on it, the calendar's rose as the one accent):

1. Calendar -> **Export**. Top bar: This month · Next month · Today on · Everything (first to last event date in the database) · or type From / To. Every event that *touches* the dates is in.
2. **1 Filter** (left). Every filter shows a live count that follows the other filters, so a number is what you get by ticking it:
   - **Search event names**
   - **Gyms** (every gym in the `gyms` table always listed, even with 0)
   - **Bucket** - ONE list (2026-11-23; before, Bucket, iClass Event Type and iClass Program were three separate lists of the same events. Jayme: *"i donot udnerstand to export how and why awe need bucket, iclasse event type iClass Program to have to go and filter through?"*). Tick a bucket for all of it. The number button with ▸ opens that bucket to the iClass Event Types the gyms filed under it (from the Buckets tab), each with its own tick and count, so you can take part of a bucket (CAMP -> only SCHOOL YEAR CAMP - HALF DAY). A half-ticked bucket shows –. The search box finds bucket or iClass names: type *school* and press **Only these** to keep every match at every gym. Hover a row for **only**. **iClass Program is no longer a filter** (it was the gyms' own spellings again: SCHOOL YEAR CAMPS / School-Year Camps); it is still an export column.
   - **Spots**: Open / Almost full (3 or fewer) / FULL / No count · **Live on the portal**: Live (on by default) / Not live yet (camps built in iClass but not on the portal).
   - **All / None** on every filter, **Clear all** at the top. After typing in a list's search box: **Only these N** (keep just the matches), **+ Add these** (tick every match), **− Drop these** (untick every match, e.g. type *care* to drop every care type at once). Every value comes from the data (the setup read first, else what the sync saved) - nothing typed in the code.
   - Bulk added 2026-11-08. Jayme: *"each section i have to click or unclick one at a time absolutely nothing bulk action about that"*. Also: **All / None** in front of the section tabs, **All columns / None** and a box on each column group (Event, Spots & sign-up, ...) to tick or untick the whole group.
3. **2 See it** (middle): the count, the filters in play as chips (x removes one), then a tab per section with a box that puts it in the file / copy. Events show as **Cards** grouped by gym in the gym's color (date, name, event type, ages, hours, prices, spots left) or as **Columns** - exactly what the file will hold (x on a header drops it).
4. **3 Take it** (right): Event columns (Basics · Spots · Prices · Live? · iClass setup · Everything, or **Pick columns one by one**), what is in the file / copy, CSV / JSON / Printable, **Copy**, **Download**.

**Copy and Download give the same thing.** Copy puts every ticked section on the clipboard: tables (each under its title) for Gmail / Outlook / Docs, cells for Sheets / Excel. The file's first line lists the filters used.

Your picks (sections, columns) are remembered on this computer; filters start fresh each time.

## Copying straight from the calendar (no Export window)

Added 2026-12-01. Jayme: *"if i am here and example i pick a gym to look at or a few i should be able to copy the data ... all the data for the events"*.

Calendar -> **View & copy** box, two buttons. Both copy exactly what the calendar is showing: the gyms picked in the logo row, the bucket chip, the search box, On the portal, and the days in view (Full month, Days 1–15, a week, Today -> end). In Table view, every row.

- **Copy what's shown (N)**: a short list, one row per event (gym, bucket, event, dates, hours, ages, link, spots left, sign-up). For pasting into an email.
- **Copy all data (N)**: everything the Export window has about those events, in one copy: **Events** with every column (33 on 2026-12-01: spots and sign-ups by day, prices, iClass Event Type / Program / charge category, live or not, data errors, AI flags), then **Camp days**, **Price tables**, **Audit findings**, **Dismissed warnings**, and **iClass setup read per gym** (so a blank means "not read yet", never "fine"). Built by the same section code as the Export window, so the two always agree. Left out: Monthly requirements (per gym per month, not per event) and the Sync log (admin only). Weekly classes are not in this database, so they are not in the copy.
- The button says **Copying…** while it reads (a few seconds for many gyms), then **Copied N ✓**. Paste into Gmail / Outlook / Docs for tables, or Sheets / Excel for cells.
- Tested 2026-12-01 with OAS, December 2026: 18 events, 26 camp days, 6 price tables, 19 audit findings, 1 setup-read row. The KNO on Dec 4 matched the database: 7 signed up of 20, 13 left.

Tested on the test copy 2026-11-07: December 2026, Event Type search "school" -> Only these 5 -> 48 events (database: 48 events of the same 5 Event Types); then Program "SCHOOL YEAR CAMPS" only -> 39, and Copy started "Events (39)" with 39 rows. "school" also matches AAG's "School Vacation Week Camp" (Whoville) - untick it if not wanted.

Bulk buttons tested on the test copy 2026-11-08 (November 2026, 123 events = 102 in `events` + 21 already past in `events_archive`, which holds 23 with 2 deleted): sections All -> all 6 in the file, None -> 0 and Copy greys out; Gyms None -> 0 events, All -> 123; Event Type "care" -> − Drop these -> 118 (database: 5 November events with a care type); columns None -> 0 of 32, All columns -> 32, untick the Event group -> 20, tick it -> 32.

---

## The sections

| Section | One row per | Where the data comes from |
|---|---|---|
| **Events** | event (the columns you pick) | `events` + the signed-in iClass setup read |
| **Price tables** | price table those events use (once each) | `iclass_price_cells` (camps) · `iclass_appointment_price_cells` (appointments) |
| **Monthly requirements** | gym × month in the dates | `monthly_requirements` (only buckets with a number) · counts events live on the portal by the month they start, every bucket, whatever buckets are ticked |
| **Audit findings** | thing to fix (data error, no description, flyer only, AI review flag) | `events.validation_errors`, `description_status`, `ai_review_flags` - dismissed ones left out, sold-out is not an error |
| **Dismissed warnings** | dismissed warning, with its note | `events.acknowledged_errors` |
| **iClass setup read per gym** | gym | latest `iclass_setup_reads` row - a gym never read says **never read** |
| **Sync log** (admin: press `*` + PIN) | sync | `sync_log`, last 100 |

**Not live yet** (Live on the portal filter): adds the faded calendar camps as rows marked **Not live**, with **Why Not Live** (Show on portal off / registration opens later / registration closed / not synced yet). Off by default. They never count toward requirements.

## The event columns

- **Event:** Gym · Gym Name · Bucket · Event · Start · End · Day · Hours · Ages · Description · Description Status · Link
- **Spots & sign-up:** Spots Left (the fullest day, same as the calendar) · **Signed Up by Day** (added 2026-11-23: kids signed up each day of that day's max, e.g. "Mon 11/23: 30 of 30 (4 waitlist)"; the day's max is the gym's own per-day max from the camp schedule when set - 122 of 953 camps at 8 gyms have one that differs from the camp max - else the camp max; matched to Jayme's TIG roster recording: Mon 30 + 4 waitlist, Tue 29 + 4) · Spots Left by Day · Status · **Sign-up** on EVERY event (2026-11-23): One day / Per day / Whole camp only / Not read - from the camp's own iClass setting `allowParentsToChooseDays` (setup read), else what the sync saved. Section **Camp days** (2026-11-23): EVERY event, rows by how parents sign up (Jayme: *"if a gyms camp does not allow single day signups there is no daily to scan"*) - **Per day** = one row per day, the same grid iClass shows on a camp (Day, Date, Start Time, Active, Max, Openings, Pending, Request, Wait List); **Whole camp only / One day** = ONE row (fullest day; if iClass's days still differ the Note lists each day - e.g. HGA Thanksgiving, whole camp only, Mon 93 · Tue 102 · Wed 76 · Fri 62); **iClass appointment** (Planet Open Gym / KNO / tryouts) = one row with its max and portal openings, Note: no camp day grid, sign-up count not read. Matched to Jayme's TIG Girls Gymnastics Thanksgiving screen: 37/38/1/0/0/12 · 30/30/0/0/0/12 · 22/20/−2/0/0/9. iClass camps have no minimum-kids setting (only minimum age), so there is no min column (FULL / Almost full ≤3 / Open) · Max Kids · Sign-up (Per day / Whole camp only; blank for a one-day event) · Registration Opens · Registration Closes
- **Live on the portal:** Live on Portal · Why Not Live · Show on Web · Online Registration
- **Price:** Price Table · Prices · Due at Sign-up
- **Where it lives in iClass:** iClass Event Type (an appointment shows its service) · iClass Program · Charge Category (says EXPIRED with the date when it is) · iClass Setup Read (date, or "not read")
- **Errors:** Data Errors · AI Review Flags (dismissed ones left out)

**Prices** read the price table iClass itself uses, in its own grid: rows = number of days (camps) or time slots (appointments), across = 1st / 2nd / 3rd child. A row where every child pays the same shows once (`1 day $120`); otherwise `1 day: 1st $35, 2nd+ $30`. A blank box in iClass says **BLANK**. Never read from a title or description (`docs/OPERATIONS/PRICING_SOURCE_OF_TRUTH.md`).

**Blank = not read, never a guess.** An event whose camp or appointment setup has not been read (e.g. a camp that ended before the first setup read on Nov 4, 2026) has blank setup columns and "not read"; the Price tables section says how many.

---

## Checked on the test copy, 2026-11-07 (November 2026, every gym, every bucket)

- Events 123 (128 with the 5 not-live camps) × 32 columns · Price tables 70 (72) · Monthly requirements 14 · Audit findings 89 · Dismissed warnings 0 · iClass setup read 14.
- CSV: 6 sections in one file, each under its title. JSON: the same 6 sections + every event's saved fields. Printable page: the same 6 tables. Copy: the same 6 tables (317 rows) - checked by catching what Copy hands the clipboard.
- Spot checks: PLG Rocket Cheer Prep Team Tryouts → Tiny/Mini Tryouts, `1 slot $65`, Max Kids 30; PLG Kids Night Out (Nov) → `1 slot: 1st $35, 2nd+ $30`; CCP Kids Night Out Nov 13 → `1 day: 1st $40, 2nd+ $35` + data error "iClass max age is 12 but title says 13".
- Not read: CCP School Year Camp Nov 2–3 and EST clinic Nov 3 (both ended before the first setup read).
- Not tested in a real paste: Copy was checked by what it hands the clipboard, not by pasting into Gmail / Sheets in this round (the clipboard code itself was pasted in Chrome on 2026-11-06).

## Known, not changed here

- The `*` unlock PIN has a fallback typed in the code (`ExportModal.js`, `AdminDashboard.js`, `AdminPortalModal.js`) when `REACT_APP_ADMIN_PIN` is not set. Any PIN in a React app ships inside the page, so it hides the Sync log; it does not protect it.
