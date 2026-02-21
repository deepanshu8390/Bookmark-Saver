# Smart Bookmark Saver

Save, organize, and pin your favourite links. **Sign in with Google** or **Sign up / Login** with email (name, email, username, password). OTP verification and welcome emails via Nodemailer. Real-time sync across tabs. Maximum 500 bookmarks per user.

---

## Prerequisites

- Node.js 18 or higher
- MongoDB (local or Atlas)
- Google Cloud project with OAuth 2.0 Web client
- Gmail with App Password for email notifications

---

## Part 1: Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Go to APIs & Services → Credentials
4. Click Create Credentials → OAuth client ID
5. Choose Web application
6. Add Authorized JavaScript origins:
   - `http://localhost:5173`
   - `http://localhost:5174`
   - `http://localhost:5175`
7. Copy the Client ID and Client Secret

---

## Part 2: MongoDB Setup

1. Create a cluster at [MongoDB Atlas](https://cloud.mongodb.com/) or use local MongoDB
2. Get the connection string
3. Replace the password placeholder with your actual password

---

## Part 3: Backend Setup

1. Open a terminal and go to the backend folder

```
cd backend
```

2. Install dependencies

```
npm install
```

3. Create environment file

```
copy .env.example .env
```

4. Edit `.env` and add your values

```
PORT=5000
MONGODB_URI=your-mongodb-connection-string
JWT_SECRET=any-random-long-string
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
FRONTEND_URL=http://localhost:5173
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-gmail-app-password
```

5. For Gmail App Password: Google Account → Security → 2-Step Verification → App passwords

6. Start the backend

```
npm run dev
```

Backend runs on port 5000.

---

## Part 4: Frontend Setup

1. Open a new terminal and go to the frontend folder

```
cd frontend
```

2. Install dependencies

```
npm install
```

3. Create environment file

```
copy .env.example .env
```

4. Edit `.env` and add your Google Client ID

```
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

5. Start the frontend

```
npm run dev
```

Frontend runs on port 5173. If busy, it may use 5174 or 5175.

---

## Part 5: Use the App

1. Open `http://localhost:5173` in your browser.
2. **Sign in** using either:
   - **Google:** Click “Continue with Google” and sign in with your Google account.
   - **Email / Username:** Use the **Login** tab with your email or username and password.
3. **New users:** Use the **Sign up** tab: enter name, email, username, and password. A 6-digit OTP is sent to your email (Nodemailer). Enter the OTP to verify; a welcome email is sent and you’re signed in.
4. Add bookmarks using Title and URL.
5. Pin up to 3 bookmarks for quick access.
6. Use Search, Filter (All/Pinned), and Sort (Newest/Oldest/Title).
7. Edit or delete bookmarks as needed.
8. Open in new tab or copy link from the action buttons.

---

## Problems Faced & Solutions

**1. Google OAuth – "Missing required parameter: client_id"**  
- **Problem:** Frontend had no `.env`, so `VITE_GOOGLE_CLIENT_ID` was empty and Google Sign-In failed.  
- **Solution:** Added frontend `.env` with `VITE_GOOGLE_CLIENT_ID` set to the Google OAuth Client ID.

**2. Google OAuth – "no registered origin" / "Error 401: invalid_client"**  
- **Problem:** App ran on `localhost:5175` but only `localhost:5173` was in Authorized JavaScript origins.  
- **Solution:** Added `localhost:5174` and `localhost:5175` to Google Cloud Console → Credentials → Authorized JavaScript origins.

**3. "Failed to fetch" after Google login**  
- **Problem:** CORS blocked requests when frontend ran on a different port than backend expected.  
- **Solution:** For local dev, left `VITE_API_URL` empty so Vite proxy forwards `/auth`, `/bookmarks`, `/user` to the backend. Set backend CORS to allow all origins.

**4. Loading and bookmarks flickering repeatedly**  
- **Problem:** `fetchList` called `refreshProfile()`, which updated auth state and caused re-renders and an infinite loop.  
- **Solution:** Removed `refreshProfile()` from `fetchList`. Profile/bookmark count updates only on add/delete.

**5. Duplicate bookmarks ("youtube" and "Youtube" both saved)**  
- **Problem:** Duplicate check was case-sensitive.  
- **Solution:** Made title and URL comparison case-insensitive in the backend (check-duplicate and create).

**6. Vercel login failed in production**  
- **Problem:** Either `VITE_API_URL` was missing, or Vercel URL was not in Google origins, or env change was not applied.  
- **Solution:** Set `VITE_API_URL` to the Render backend URL in Vercel env vars, added the Vercel production URL to Google Authorized JavaScript origins, and redeployed after saving env vars.

**7. Render not redeploying after env change**  
- **Problem:** Changing `FRONTEND_URL` did not trigger a new deploy.  
- **Solution:** Used "Save and Redeploy" or "Manual Deploy" on Render to redeploy after env updates.

**8. Vercel env vars not taking effect**  
- **Problem:** New env vars did not reflect in the live app.  
- **Solution:** Redeploy the Vercel project after adding or changing environment variables, since they are only applied during build.

---

## Project Structure

```
backend/
  src/
    config/      database connection
    models/      User (googleId, email, username, password), Bookmark schemas
    routes/      auth (signup, verify-otp, login, google), bookmarks, user APIs
    middleware/  JWT and Google token verification
    services/    Nodemailer (OTP, welcome, delete confirmation emails)
    validators/  Zod schemas
frontend/
  src/
    api/         API client
    components/  Toast, ConfirmModal
    context/     Auth, Theme
    hooks/       useSocket
    pages/       Landing, Dashboard
```

---

## Features

- **Sign in with Google** (OAuth) or **Sign up / Login with email**
- Sign up: name, email, username, password → OTP sent to email (Nodemailer) → verify OTP → account created → welcome email (Nodemailer)
- Login: email or username + password
- Add, edit, delete bookmarks
- Pin up to 3 bookmarks
- Search by title or URL
- Filter by All or Pinned
- Sort by Newest, Oldest, or Title A–Z
- Pagination
- Bulk delete with confirmation
- Copy link and open in new tab
- Duplicate check (case-insensitive for title and URL)
- Maximum 500 bookmarks per user
- Real-time updates via Socket.io
- Dark and light theme
- OTP verification on sign up (Nodemailer)
- Welcome email on sign up (Nodemailer)
- Delete confirmation email (Nodemailer)

---

## Dependencies (what’s in the project)

**Backend** (`backend/package.json`):  
`bcryptjs`, `cookie-parser`, `cors`, `dotenv`, `express`, `google-auth-library`, `jsonwebtoken`, `mongoose`, `nodemailer`, `socket.io`, `zod`.  
Dev: `nodemon`.

**Frontend** (`frontend/package.json`):  
`react`, `react-dom`, `react-router-dom`, `@react-oauth/google`, `socket.io-client`.  
Dev: `vite`, `@vitejs/plugin-react`.

Everything described in this README (auth, OTP, Nodemailer, Google login, etc.) uses only these packages. No extra dependencies are required.

---

## Deployment Notes

### Backend (Render / Railway / etc.)

- Deploy the **backend** folder (Node.js server).
- Set env: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `FRONTEND_URL`, `SMTP_USER`, `SMTP_PASS`.

### Frontend (Vercel) – avoids “package missing” errors

1. In Vercel, set **Root Directory** to **`frontend`** (not the repo root).  
   So Vercel runs `npm install` and `npm run build` inside `frontend/`, where the correct `package.json` and all dependencies are.
2. Build Command: `npm run build` (default for Vite).
3. Output Directory: `dist` (Vite default).
4. Environment variables: `VITE_GOOGLE_CLIENT_ID`, `VITE_API_URL` (your backend URL, e.g. `https://your-backend.onrender.com`).

If Root Directory is the repo root, Vercel won’t find a root `package.json` or will use the wrong one, and you can get “package not found” or build errors. Using **Root Directory = `frontend`** fixes that.

- Set `FRONTEND_URL` on the backend to your Vercel URL.
- Add your production frontend URL to Google Cloud **Authorized JavaScript origins** (and redirect URIs if needed).
