# Staff System

Staff and teacher management for a private school, hosted on Firebase
(project `eis-staff-2026`). Plain HTML and JavaScript using Firebase Hosting,
Auth and Firestore on the free Spark plan. No build step.

## What it does

| Area | Everyone | HR | Admin |
|---|---|---|---|
| Dashboard | Clock in/out, own leave balance, latest announcements | + today's numbers (present, late, on leave, leave to approve) | same as HR |
| Attendance | Own monthly history | Daily sheet for all staff, fix/add records by hand, monthly report, Excel export | same as HR |
| Leave | Request leave, cancel pending requests, see balance | Approve/reject, record leave for someone, Excel export | same as HR |
| Staff | — | Add/edit/delete staff, search and filter, Excel import/export | same as HR |
| Teachers | — | Subjects, classes, homeroom, hours, qualification; filter by subject | same as HR |
| Announcements | Read | Post and delete | same as HR |
| My profile | Own record (read only) | | |
| KPI | Self-assessment, see own results | Templates (English + Khmer), start reviews, score, Excel import/export | same as HR |
| Job descriptions | Read all, see own in My profile | Add/edit (English + Khmer), Excel import/export, print | same as HR |
| Org chart | View | Edit who reports to whom | same as HR |
| Settings | — | — | School name, work hours, late rule, working days, departments, leave types and days, who is HR/admin |

Roles live in the `roles` collection, keyed by email. Anyone who signs in without a
role is regular staff. A person's staff record is linked to their login by the
**Email** field on the record, so HR must type the same email the person signs in with.

Clock-in uses the server's clock (the phone's time can't be faked) and staff can only
clock in once a day and out once. HR can correct records on the Attendance page.
School time is fixed to UTC+7 (Cambodia / Thailand).

## First run

1. In the [Firebase console](https://console.firebase.google.com/project/eis-staff-2026):
   - **Build > Authentication > Sign-in method**: turn on **Email/Password** and **Google**.
   - **Build > Firestore Database**: create the database (any region near you, e.g. `asia-southeast1`).
2. Deploy (below).
3. Open the site and sign in. The **first person to sign in** sees a "Make me the admin" screen.
   Do this yourself before sharing the link.
4. In **Settings**, add HR people by email. In **Staff**, add everyone (or import from Excel)
   with the email they will sign in with.

Email/password users must confirm their email before they can see any data.

## Run and deploy

You need Node.js and the Firebase CLI once:

```
npm install -g firebase-tools
firebase login
```

Then, from this folder:

```
firebase deploy                     # publish site + database rules + indexes
firebase emulators:start            # local copy with fake data
```

With the emulators running, open http://localhost:5000/?emulator=1 to use the local
fake database instead of the live one.

The live site is at https://eis-staff-2026.web.app

## Automatic deploy (GitHub)

Every commit to `main` runs the rule tests and then publishes the site, database
rules and indexes (`.github/workflows/deploy.yml`). Pull requests only run the tests.
It needs one secret, set up once:

1. Firebase console > Project settings (gear icon) > **Service accounts** > **Generate new private key**. A `.json` file downloads.
2. Open [Google Cloud IAM for eis-staff-2026](https://console.cloud.google.com/iam-admin/iam?project=eis-staff-2026),
   find the `firebase-adminsdk-...@eis-staff-2026.iam.gserviceaccount.com` row, click the pencil, and add the roles
   **Firebase Admin** and **Service Usage Consumer**. Save.
3. GitHub repo > Settings > Secrets and variables > Actions > **New repository secret**.
   Name: `FIREBASE_SERVICE_ACCOUNT`. Value: paste the whole contents of the `.json` file. Save.
4. Delete the `.json` file from your computer. Anyone with it can change your Firebase project.

To deploy again without a new commit: GitHub > Actions > Deploy to Firebase > Run workflow.

## Profile self-service

New staff fill in their own personal details (phone, address, emergency contact…) from
**My profile**, then press **Submit to HR**. After that the profile is locked; HR can
re-open it by ticking "Employee can fill in / edit their own profile" on the staff record.

## Telegram notifications

Sent by `.github/workflows/telegram.yml` (runs every 5 minutes, keeps checking for about
4.5 minutes, so messages usually arrive within a minute). The website never sees the bot token.

Messages: leave request → HR/admins; leave approved/rejected → the employee; new
announcement → everyone connected; KPI self-assessment due / submitted / final result.

Setup, once:
1. In Telegram, talk to **@BotFather**, send `/newbot`, pick a name and a username ending in `bot`. Copy the token.
2. GitHub repo > Settings > Secrets and variables > Actions > New repository secret:
   `TELEGRAM_BOT_TOKEN` = the token. (`FIREBASE_SERVICE_ACCOUNT` must also be set, see above.)
3. In the app, Settings > **Telegram bot username** = the bot's username. Save.
4. Each person opens **My profile > Connect Telegram** and presses Start in Telegram.

GitHub pauses scheduled workflows after 60 days with no commits; re-enable it under Actions if that happens.

## Layout

- `public/index.html`, `public/styles.css` — page shell and styles
- `public/js/firebase.js` — Firebase config and setup
- `public/js/app.js` — sign-in check, roles, menu and page routing, default settings
- `public/js/data.js` — shared attendance and leave logic
- `public/js/i18n.js` — English / Khmer switch and all Khmer translations (edit here to fix wording)
- `public/js/pages/*.js` — one file per page
- `firestore.rules` — who can read and write what
- `firestore.indexes.json` — database index for personal attendance history
- `.github/workflows/deploy.yml` — automatic test and deploy on GitHub
- `.github/workflows/telegram.yml`, `scripts/telegram/send.mjs` — Telegram sender
- `tests/` — security rule tests (`cd tests && npm install && npm test`)

Excel import/export loads [SheetJS](https://sheetjs.com) from its CDN only when used.
