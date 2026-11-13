# Deployment Guide (Atlas -> Render -> Vercel)

Do this in order. The order matters because each step needs a URL from the previous one.

## 1. MongoDB Atlas (database)
1. cloud.mongodb.com -> create a free **M0** cluster.
2. **Database Access** -> Add user (username + password, "Read and write to any database"). Avoid `@ : / ?` in the password, or URL-encode it.
3. **Network Access** -> Add IP Address -> **Allow access from anywhere (0.0.0.0/0)**. Render's free tier has no fixed IP, so this is required. (This is the "Database Whitelist" issue the brief mentions.)
4. **Connect -> Drivers** -> copy the connection string. Replace `<password>` and add the DB name:
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/vitalsync?retryWrites=true&w=majority`

## 2. Run locally first
```bash
cd server && cp .env.example .env     # fill MONGODB_URI and JWT_SECRET
npm install && npm run dev            # "MongoDB connected" + "API listening on port 5000"

cd ../client && cp .env.example .env
npm install && npm run dev            # http://localhost:5173
```
Register a user, then check Atlas -> Browse Collections -> `vitalsync.users`. The `password` field must start with `$2a$10$`.

Optional backend self-test (no DB needed): `cd server && npm test`

## 3. Push to GitHub
Root `.gitignore` already excludes `.env` and `node_modules`. Check with `git status` that no `.env` is listed.

## 4. Render (backend)
1. render.com -> New -> **Web Service** -> connect the GitHub repo.
2. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance:** Free
3. **Environment variables**
   | Key | Value |
   |-----|-------|
   | `MONGODB_URI` | Atlas string from step 1 |
   | `JWT_SECRET` | long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `JWT_EXPIRES_IN` | `1d` |
   | `CLIENT_URL` | leave `http://localhost:5173` for now, update in step 6 |
4. Deploy. Open `https://<your-service>.onrender.com/api/health` -> should show `{"status":"ok"}`.

## 5. Vercel (frontend)
1. vercel.com -> Add New Project -> import the repo.
2. **Root Directory:** `client` (framework auto-detects Vite).
3. **Environment Variables:** `VITE_API_URL` = your Render URL (no trailing slash).
4. Deploy. `client/vercel.json` makes `/login` and `/dashboard` work on page refresh.

## 6. Close the CORS loop
Go back to Render -> Environment -> set
`CLIENT_URL=https://<your-app>.vercel.app,http://localhost:5173`
(no trailing slash, comma-separated). Render redeploys automatically.

## Troubleshooting
| Symptom | Cause | Fix |
|---------|-------|-----|
| Browser console: `blocked by CORS policy` | `CLIENT_URL` missing/typo, or trailing `/` | Exact Vercel origin, no slash; redeploy Render |
| `MongooseServerSelectionError` in Render logs | Atlas IP whitelist | Add `0.0.0.0/0` in Network Access |
| `bad auth` / `Authentication failed` | Wrong DB user/password in URI | Re-copy URI; URL-encode special characters |
| Login hangs ~50 s on first try | Render free tier cold start | Normal. Mention it in the demo; hit `/api/health` before recording |
| `Missing MONGODB_URI or JWT_SECRET` | Env vars not set on Render | Add them, redeploy |
| Requests go to `localhost:5000` in production | `VITE_API_URL` not set on Vercel, or set after build | Set it, then **Redeploy** (Vite bakes env at build time) |
| 404 on refresh of `/dashboard` | Missing SPA rewrite | `client/vercel.json` must be committed |
| Always 401 after login | Token not sent / `JWT_SECRET` changed | Check Network tab -> Authorization header; log in again |
