# Sprint 14 Submission Checklist

## Code (done in this repo)
- [x] Mongoose User schema (name, email, password, role)
- [x] bcryptjs salt + hash before save
- [x] /api/auth/register, /api/auth/login -> JWT
- [x] JWT verify middleware + protected routes
- [x] React forms, localStorage token, redirect to /login when token missing/expired
- [x] Prompts.md updated

## You must do
- [ ] Atlas cluster + DB user + Network Access 0.0.0.0/0
- [ ] Run locally; register a user; confirm `$2a$10$...` hash in Atlas
- [ ] Push to GitHub (check `git status` shows NO .env)
- [ ] Deploy backend on Render, frontend on Vercel (docs/DEPLOYMENT_GUIDE.md)
- [ ] Fix `CLIENT_URL` on Render to your Vercel origin
- [ ] Replace placeholders in README (Vercel URL, Render URL, video URL)
- [ ] Replace `<...>` outcomes in Prompts.md with your own real prompts/notes
- [ ] Record 3-min demo WITH VOICEOVER, Atlas console on screen
- [ ] Submit: GitHub URL + Live URL + Demo video URL on the portal
- [ ] If stuck on JWT/CORS > a few hours: call Mr. Nakul (8851407750, 9-6 IST) with terminal + network logs open
