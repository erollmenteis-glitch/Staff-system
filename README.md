# Staff System

Web app for staff and HR, hosted on Firebase (project `eis-staff-2026`).
Plain HTML and JavaScript, using Firebase Hosting, Auth, Firestore and Analytics
on the free Spark plan. No build step.

## Layout

- `public/` — the site Firebase Hosting serves
- `public/js/firebase.js` — Firebase config and setup (`app`, `auth`, `db`)
- `firestore.rules` — database security rules (signed-in users only, for now)
- `firebase.json`, `.firebaserc` — Hosting config pointing at `eis-staff-2026`

## Run and deploy

You need Node.js and the Firebase CLI once:

```
npm install -g firebase-tools
firebase login
```

Then, from this folder:

```
firebase emulators:start --only hosting   # preview at http://localhost:5000
firebase deploy                           # publish Hosting + Firestore rules
```

The live site will be at https://eis-staff-2026.web.app

Before deploying the rules the first time, create the Firestore database in the
Firebase console (Build > Firestore Database > Create database).
