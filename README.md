# 🚀 Startify: Empowering Innovation and Investment

Welcome to **Startify** — where innovation meets investment. Startify isn’t just a platform; it’s a **catalyst for collaboration, growth, and groundbreaking ideas**.

---

## 🌟 Introduction

**Startify** is designed to streamline the interaction between **startup founders** and **investors**, offering a seamless and dynamic experience. Whether you're pitching the next big idea or searching for your next great investment, Startify is the bridge that connects vision to value.

---

## 🔑 Key Features

### 🎤 Pitch Perfect
Startup owners can effortlessly upload their pitches using our intuitive interface. Investors can explore a diverse range of projects, view detailed information, and make informed decisions with ease.

### 💬 Engage & Empower
Startify fosters vibrant, productive conversations between stakeholders. Collaborate on ideas, offer feedback, and negotiate deals — all in one place.

### 🔍 Discover Opportunities
Explore a curated selection of innovative projects. From pitch materials to market insights, find everything you need to identify the next big thing.

### 📊 Insights & Intelligence
Stay ahead of the curve with our powerful analytics dashboard. Uncover trends, track investment patterns, and make data-driven decisions with confidence.

---


## ⚙️ Run it locally

You need Node 18+ and a free [Appwrite Cloud](https://cloud.appwrite.io) account.

1. **Create a project** in Appwrite Cloud. Copy its **Project ID** (Settings) and note the **API endpoint** (e.g. `https://fra.cloud.appwrite.io/v1`, shown in Settings → "API Endpoint").
2. **Add a web platform:** Overview → *Add platform* → *Web* → hostname `localhost`.
3. **Create an API key:** Overview → *API keys* → *Create API key*. Give it these scopes: `databases.read`, `databases.write`, `collections.read`, `collections.write`, `attributes.read`, `attributes.write`, `indexes.read`, `indexes.write`, `buckets.read`, `buckets.write`. Copy the secret.
4. **Create the database, collections and storage bucket** (safe to re-run; also writes your `.env`):

```bash
npm install
APPWRITE_ENDPOINT=<endpoint> APPWRITE_PROJECT_ID=<project id> APPWRITE_API_KEY=<api key> npm run setup:appwrite
```

5. `npm run dev` and open http://localhost:5173

The API key is only used by the setup script and is never put in `.env` or the app.

### What gets created
| Item | Permissions |
|---|---|
| `users` collection (profile, `role` = founder/investor) | signed-in users can read/create; owners edit |
| `pitches` collection | signed-in users can read/create/update (update is needed for likes); owners delete |
| `saves` collection (bookmarks) | each user sees only their own |
| `messages` collection | signed-in users can read/create; sender edits/deletes |
| `media` bucket (videos + profile photos, max 30 MB) | public read (so `<video>` works), signed-in users upload, owners delete |

### Known limitations
- **Messages are not private at the API level.** Appwrite does not let a browser client grant another user access to a document, so any signed-in user could read messages by calling the API directly. The app only ever shows people their own conversations. For real privacy, add an Appwrite Function that writes messages with a server key.
- Any signed-in user can technically edit another user's pitch through the API (needed so anyone can like a pitch).
- Search/filter run in the browser over the 100 newest pitches.
- Videos are limited to 30 MB (the self-hosted Appwrite default; Cloud allows more if you raise the bucket limit).

### Checking the backend
`npm run check:backend` runs an automated test of signup, login, pitches, saves, likes, messages and permissions against whatever Appwrite is in your `.env`. It creates a few test users there.

---

## 🛣️ Future Roadmap

We’re just getting started. Upcoming enhancements include:

- Advanced feature rollouts
- Robust security improvements
- Seamless third-party integrations

Together, we’ll build a smarter, safer, and more empowering platform for entrepreneurs and investors.

---
