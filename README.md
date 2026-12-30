# DEAR S — Wishing Garden (setup from a phone)
Use your phone's browser. Turn on "Desktop site" if a button is hidden.

## 1. Database
1. supabase.com > your project > SQL Editor > New query.
2. Paste all of supabase.sql. Change `change-this-to-your-own-phrase` to your own
   (16+ letters, numbers, hyphens). Keep a copy of it. Press Run: "Success".
3. If Settings > Data API shows the Data API as off, turn it on with schema `public` exposed.

## 2. Get two values
* Project URL: the **Connect** button at the top of the project (https://xxxx.supabase.co).
* Publishable key: Project Settings > API Keys > Publishable key (create one if none).
Never use the secret key or service_role key.

## 3. GitHub
1. New repository (e.g. dear-s-garden), Public.
2. "uploading an existing file" > choose index.html, style.css, garden.js, config.js, README.md.
   **Do not upload supabase.sql**: it would publish your phrase. Commit.
3. Open config.js > pencil icon > paste the URL and key between the quotes > Commit.
4. Settings > Pages > Deploy from a branch > main, / (root) > Save.

## 4. Open and share
https://YOURNAME.github.io/dear-s-garden/#your-phrase
Send Siddu that full link. Anyone holding it can read and add wishes, so keep it between you.
The buttons choose whose wish it is; they are labels, not logins.

## 5. Test
1. The line above the box says "Connected".
2. Release a test wish on your phone. In Supabase > Table Editor > wishes, see the row.
3. Open the full link on the second phone (try mobile data). The lantern appears.
4. Release one there; yours shows it within about 10 seconds.
5. Open the address with a wrong phrase after #: it must refuse.
6. Delete test rows in Table Editor. (The website cannot delete.)

A free Supabase project pauses after a while without use; restore it from the dashboard. Wishes stay saved.

## Problems
* "401": wrong key.  * "404": SQL not run, URL wrong, or Data API off.
* "permission denied": run the SQL again in a fresh project, whole file.
* Phrase refused: it must match the line in the SQL exactly. To change it later, run only the
  `create function` block again, with `create or replace function`.
