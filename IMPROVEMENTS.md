# Improvements

Open ideas for Serval, roughly in order of value. Effort: **S** = under an hour, **M** = a few hours.

## Fixes

### Prefilled form values get saved (S)

"Neues Aufgabenbuch" and "z.B. Mathe" are real values instead of placeholders, so they end up in the data
(topics "z.B. Mathe" ×2, "z.B. NMG", "z.B.NMG").

- Use placeholders instead of default values
- Require title and topic

### Clean up empty exercises (S)

Before the creation bug was fixed, saving an exercise with more than ~20 questions failed silently and left an
empty exercise behind. Production has 13 exercises without questions (as of 2026-10-26):

| Exercise | Empty copies | Copy with questions? |
|---|---|---|
| Haustiere | 5 | No |
| Paul ist mein Freund | 3 | No |
| Schule allgemein | 2 | Yes |
| Peppa Wutz - die Musikstunde | 1 | Yes |
| Additionen Zahlenraum 10 | 1 | No |
| Additionen im 10er-Raum | 1 | No |

For four of them no copy with questions exists, so the teacher apparently gave up. Once the fix is deployed,
tell them they can create these again, then delete the empty copies.

### "Leave without saving" on the edit page (S)

- Goes to the exercise list instead of back to the exercise
- Asks even when nothing was changed

### Saving an edited exercise isn't atomic (S)

`PUT /api/exercises/:id` runs one query per question. A failure halfway leaves a partially saved exercise,
and large exercises need many round trips. Use one D1 batch, like creating an exercise does.

## Speech output

### Generate audio in advance (S–M)

All audio is regenerated once with the new speech settings, so the first play of every question waits
about a second.

- Generate the audio when an exercise is saved
- Warm the cache for all exercises once after deploying
- Preload the next question's audio on the solve page

### Delete unused audio in R2 (S)

Audio from before the speech settings (about 5 MB, keyed by text only) is no longer used.

## Features

### Teachers can reset student passwords (S)

There is no way to recover a forgotten password, so students have to register again.

### Duplicate an exercise (S)

Teachers already work in variants of the same exercise (e.g. two "Peppa Wutz - die Musikstunde").

### Search and filter the exercise list (S)

Search by name and topic, filter "Meine Aufgabenbücher", sort newest first.

### Topic suggestions (S)

Topics are free text and inconsistent ("NMG", "nmg", "NMG ", "z.B.NMG"). Suggest existing topics while
typing and trim whitespace.

### Better results for teachers (S–M)

- Show what the student answered and when, not only right or wrong
- CSV export

### Students see their progress (M)

Which exercises they have completed and how many answers were correct.

## Maintenance and security

### Update vulnerable dependencies (S)

`bun audit fix`, plus an override for `lodash`/`lodash-es` 4.18.1 (pulled in by naive-ui). The remaining
findings are in build and dev tooling only.

### Tab titles (S)

Exercise pages show "Serval" in the browser tab instead of the exercise name.

### Login tokens never expire (M)

Each user has one permanent token, logging out doesn't invalidate it and it's stored in plain text.
Rotate or expire tokens and store only a hash.

### Lists update slightly after a delete (S)

After deleting a user or access key, the dialog closes before the list has reloaded, so the row stays
visible for a moment. Reload the list before closing the dialog.
