# Smart Bookmark Saver – API Reference

**Base URL (local):** `http://localhost:5000`  
**Base URL (prod):** `https://your-backend.onrender.com`

**Auth:** All routes except 1 require `Authorization: Bearer <JWT_TOKEN>` header.

---

## 1. Google Sign-In

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/auth/google` |
| **Auth** | ❌ Not required |
| **Frontend** | `src/api/client.js` → `auth.google(token)` |

**Request Body:**
```json
{
  "token": "google-id-token-from-frontend"
}
```

**Response (200):**
```json
{
  "token": "jwt-token",
  "user": {
    "id": "user_id",
    "email": "user@email.com",
    "name": "User Name",
    "photo": "https://..."
  },
  "isNewUser": true
}
```

**Backend Logic:** `backend/src/routes/auth.js` → `router.post('/google', ...)`

---

## 2. Get User Profile

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/user/profile` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `user.profile()` |

**Request Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response (200):**
```json
{
  "user": {
    "id": "user_id",
    "email": "user@email.com",
    "name": "User Name",
    "photo": "https://..."
  },
  "bookmarkCount": 5
}
```

**Backend Logic:** `backend/src/routes/user.js` → `router.get('/profile', ...)`

---

## 3. List Bookmarks (with search, filter, sort, pagination)

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/bookmarks?page=1&limit=10&search=&filter=all&sort=newest` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `bookmarks.list(params)` |

**Query Params:**
| Param | Type | Values |
|-------|------|--------|
| page | number | 1, 2, 3... |
| limit | number | 1-50 (default 10) |
| search | string | search in title/url |
| filter | string | `all` \| `pinned` |
| sort | string | `newest` \| `oldest` \| `title` |

**Response (200):**
```json
{
  "bookmarks": [
    {
      "_id": "bookmark_id",
      "userId": "user_id",
      "title": "Title",
      "url": "https://...",
      "pinned": false,
      "createdAt": "2026-02-14T..."
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

**Backend Logic:** `backend/src/routes/bookmarks.js` → `router.get('/', ...)`

---

## 4. Check Duplicate Bookmark

| | |
|---|---|
| **Method** | `GET` |
| **URL** | `/bookmarks/check-duplicate?title=...&url=...` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `bookmarks.checkDuplicate(title, url)` |

**Query Params:**
| Param | Type |
|-------|------|
| title | string |
| url | string |

**Response (200):**
```json
{
  "duplicate": true
}
```

**Backend Logic:** `backend/src/routes/bookmarks.js` → `router.get('/check-duplicate', ...)`

---

## 5. Create Bookmark

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/bookmarks` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `bookmarks.create(body)` |

**Request Body:**
```json
{
  "title": "Bookmark Title",
  "url": "https://example.com"
}
```

**Response (201):**
```json
{
  "_id": "bookmark_id",
  "userId": "user_id",
  "title": "Bookmark Title",
  "url": "https://example.com",
  "pinned": false,
  "createdAt": "2026-02-14T..."
}
```

**Backend Logic:** `backend/src/routes/bookmarks.js` → `router.post('/', ...)`

---

## 6. Update Bookmark

| | |
|---|---|
| **Method** | `PATCH` |
| **URL** | `/bookmarks/:id` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `bookmarks.update(id, body)` |

**Request Body:**
```json
{
  "title": "New Title",
  "url": "https://new-url.com"
}
```

**Response (200):** Updated bookmark object

**Backend Logic:** `backend/src/routes/bookmarks.js` → `router.patch('/:id', ...)`

---

## 7. Toggle Pin

| | |
|---|---|
| **Method** | `PATCH` |
| **URL** | `/bookmarks/:id/pin` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `bookmarks.pin(id, pinned)` |

**Request Body:**
```json
{
  "pinned": true
}
```

**Response (200):** Updated bookmark object (max 3 pinned)

**Backend Logic:** `backend/src/routes/bookmarks.js` → `router.patch('/:id/pin', ...)`

---

## 8. Delete Bookmark

| | |
|---|---|
| **Method** | `DELETE` |
| **URL** | `/bookmarks/:id` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `bookmarks.delete(id)` |

**Response (200):**
```json
{
  "deleted": true
}
```

**Backend Logic:** `backend/src/routes/bookmarks.js` → `router.delete('/:id', ...)`

---

## 9. Bulk Delete Bookmarks

| | |
|---|---|
| **Method** | `POST` |
| **URL** | `/bookmarks/bulk-delete` |
| **Auth** | ✅ Required |
| **Frontend** | `src/api/client.js` → `bookmarks.bulkDelete(ids)` |

**Request Body:**
```json
{
  "ids": ["id1", "id2", "id3"]
}
```

**Response (200):**
```json
{
  "deleted": 3
}
```

**Backend Logic:** `backend/src/routes/bookmarks.js` → `router.post('/bulk-delete', ...)`

---

## Postman Quick Reference

| # | Method | Endpoint |
|---|--------|----------|
| 1 | POST | `/auth/google` |
| 2 | GET | `/user/profile` |
| 3 | GET | `/bookmarks?page=1&limit=10&filter=all&sort=newest` |
| 4 | GET | `/bookmarks/check-duplicate?title=youtube&url=https://youtube.com` |
| 5 | POST | `/bookmarks` |
| 6 | PATCH | `/bookmarks/:id` |
| 7 | PATCH | `/bookmarks/:id/pin` |
| 8 | DELETE | `/bookmarks/:id` |
| 9 | POST | `/bookmarks/bulk-delete` |
