# Improvements

Open ideas for Serval, roughly in order of value. Effort: **S** = under an hour, **M** = a few hours.

## Fixes

### Prefilled form values get saved (S)

"Neues Aufgabenbuch" and "z.B. Mathe" are real values instead of placeholders, so they end up in the data
(topics "z.B. Mathe" ×2, "z.B. NMG", "z.B.NMG").

- Use placeholders instead of default values
- Require title and topic
- Don't save questions without text. Two exercises end with an empty question, which students hear as
  silence and can't answer wrong: "Haustiere - welches Tier bin ich?" (question 13, "VS Fis Her") and
  "Addieren im 20er Raum" (question 12, "Antje")

### Clean up empty exercises (S)

Before the creation bug was fixed, saving an exercise with more than ~20 questions failed silently and left an
empty exercise behind. Production has 13 exercises without questions (as of 2026-11-27, fix deployed that day):

| Exercise | Empty copies | Copy with questions? |
|---|---|---|
| Haustiere | 5 | Maybe "Haustiere - welches Tier bin ich?" (13 questions, account "VS Fis Her") |
| Paul ist mein Freund | 3 | No |
| Schule allgemein | 2 | Yes (1 question) |
| Peppa Wutz - die Musikstunde | 1 | Yes |
| Additionen Zahlenraum 10 | 1 | Yes, as "Addition im Zehnerraum" |
| Additionen im 10er-Raum | 1 | Yes, as "Addition im Zehnerraum" |

The teacher worked around the bug by creating a small exercise and adding the rest on the edit page. Only
"Paul ist mein Freund" is clearly lost; ask whether "Haustiere - welches Tier bin ich?" replaces "Haustiere".
Tell them large exercises can be created directly now, then delete the empty copies.

### "Leave without saving" on the edit page (S)

- Goes to the exercise list instead of back to the exercise
- Asks even when nothing was changed

### Saving an edited exercise isn't atomic (S)

`PUT /api/exercises/:id` runs one query per question. A failure halfway leaves a partially saved exercise,
and large exercises need many round trips. Use one D1 batch, like creating an exercise does.

On the Workers Free plan D1 allows 50 queries per request, so saving fails from about 46 questions
(deleted questions count too) and keeps failing for that exercise. The largest exercise has 33 questions
(as of 2026-11-27).

## Speech output

### Generate audio in advance (S–M)

All audio was generated once on 2026-11-27 after deploying. New or changed questions still wait about a
second on their first play, and the exercise page requests audio for all questions at once, which counts
against the limit of 300 new clips per user and hour.

- Generate the audio when an exercise is saved
- Preload the next question's audio on the solve page
- Count only successful generations against the limit (failed requests count too)

### Delete unused audio in R2 (S)

Audio from before the speech settings (315 files, 5.4 MB, keyed by text only) is no longer used. The old
deployment still needs it for a rollback, so delete it once the new version has run for a while. Changing
an exercise's speech settings or a question's text also leaves the old audio behind.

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

### Icon buttons without labels (S)

The delete and edit buttons on the exercise page are icons only, so screen readers announce them as
"button". Add an `aria-label` (and a tooltip).

### Clean up after the NuxtHub migration (S)

Once the new version has run for a while (deployed 2026-11-27):

- Pages secrets `TTS_RELAY_SECRET_KEY` and `NUXT_HUB_PROJECT_DEPLOY_TOKEN`
- GitHub environment secrets and variables `TTS_RELAY_SECRET_KEY`, `NUXT_HUB_ENV`, `NUXT_HUB_PROJECT_KEY`
  (production and preview)
- Switch off the tts-relay server
