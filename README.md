# Smart Bookmark Saver

Save, organize, and pin your favourite links. Sign in with Google. Real-time sync across tabs. Maximum 500 bookmarks per user.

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

1. Open `http://localhost:5173` in your browser
2. Click Continue with Google and sign in
3. Add bookmarks using Title and URL
4. Pin up to 3 bookmarks for quick access
5. Use Search, Filter (All/Pinned), and Sort (Newest/Oldest/Title)
6. Edit or delete bookmarks as needed
7. Open in new tab or copy link from the action buttons

---

## Project Structure

```
backend/
  src/
    config/      database connection
    models/      User, Bookmark schemas
    routes/      auth, bookmarks, user APIs
    middleware/  JWT and Google token verification
    services/    Nodemailer emails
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

- Google OAuth sign-in only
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
- Welcome email on signup
- Delete confirmation email

---

## Deployment Notes

- Deploy backend to Railway, Render, or similar
- Deploy frontend to Vercel
- Set FRONTEND_URL to your Vercel URL in backend env
- Add production URLs to Google Authorized JavaScript origins
- Add production URLs to Google Authorized redirect URIs if needed
