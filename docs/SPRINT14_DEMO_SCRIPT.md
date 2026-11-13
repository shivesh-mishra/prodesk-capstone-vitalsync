# Sprint 14 QA Demo (3 min max, voiceover REQUIRED)

**Before recording:** open the live health URL once to wake Render; have Atlas logged in and the `users` collection open in another tab; terminal + browser DevTools (Network tab) ready; use a fresh email.

**0:00-0:20 Intro**
"This is VitalSync, my healthcare capstone. This sprint is the walking skeleton: secure registration, login with JWT, and a protected dashboard. React is on Vercel, Express on Render, MongoDB on Atlas."

**0:20-1:00 Register**
Open the live Vercel URL, go to Register, create a doctor (or patient). Say: "The server hashes the password with bcrypt before saving and returns a signed JWT." Land on the dashboard. DevTools -> Application -> Local Storage: show `vitalsync_token`.

**1:00-1:50 Prove hashing in Atlas**
Switch to Atlas -> Browse Collections -> `vitalsync.users`. Point to the new document: "My password was `<what you typed>`, but the database stores this `$2a$10$...` bcrypt hash. It is salted, so it's not plain text and not reversible."

**1:50-2:30 Protected routes**
- Click Log out, then type `/dashboard` in the URL bar -> redirected to `/login` ("unauthorized URL access is blocked").
- Log in with the same user -> dashboard shows the protected API response ("the Authorization Bearer header is verified by my Express middleware"). Show the request in the Network tab.
- Optional: delete the token in Local Storage, refresh `/dashboard` -> redirected to `/login`.

**2:30-3:00 Close**
"Wrong passwords return a generic error, CORS only allows my Vercel origin, and routes are guarded by role. Next sprint: appointments, availability and the medical timeline. Note: Render's free tier can cold-start, so the first request may be slow."
