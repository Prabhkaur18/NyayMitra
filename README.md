# NyayMitra — Sach ka saathi

A legal consultation platform for India. Describe your problem to an AI guide, find the right lawyer by category, city or language, and chat with them live. **Your first chat is free.**

**Live demo:** https://nyay-mitra-three.vercel.app — click **Try the demo**, no sign-up needed.

> **Demo project.** The lawyers you see are fictional sample profiles, payments are simulated and calls are simulated. NyayMitra is not a real law firm or lawyer directory. The AI guide gives general information only, not legal advice. Please do not enter real personal or case details.
>
> The backend runs on free tiers, so the first request after a quiet period can take a few seconds.

## Screenshots

<p align="center">
  <img src="docs/home.png" width="230" alt="Home screen with search, free-chat banner and online lawyers">
  &nbsp;
  <img src="docs/disha.png" width="230" alt="Disha, the AI guide, explaining a security deposit problem">
  &nbsp;
  <img src="docs/chat.png" width="230" alt="Live chat room between a user and a lawyer">
</p>

<p align="center"><sub>Home &nbsp;·&nbsp; Disha, the AI guide &nbsp;·&nbsp; Live chat with a lawyer</sub></p>

## Features

- **Two sides, one app.** Separate sign-up for users and lawyers. Lawyers give a Bar Council enrollment number and manage their own fee, languages, practice areas and online status.
- **One-click demo.** The landing page explains the product and a **Try the demo** button opens a fresh visitor account, so anyone can try every feature without signing up.
- **Disha, the AI guide.** Describe your problem in plain words (English or Hindi). Disha explains which area of law it likely falls under, suggests a next step, and shows matching lawyers right inside the conversation. Replies stream in word by word. Using Disha is optional, and you can always browse or search lawyers directly.
- **Search and filters.** Find lawyers by name, category, city or language, and filter by who is online.
- **First chat free.** One free chat per account. After that, each lawyer's own fee applies (payment is simulated in this demo).
- **Live chat room.** Messages reach the other person within moments over WebSockets. Either the user or the lawyer can end the chat, and the other side sees it straight away.
- **Consultation history** for users and lawyers.

## How it works

```
Browser (React + Vite)
   |  REST + Server-Sent Events (Disha)      WebSocket (chat)
   v
FastAPI backend (Vercel Functions)  -->  Groq LLM (Disha)
   |
   v
Postgres (Neon): users, lawyers, bookings, messages
```

1. A user signs up, then either asks Disha or searches for a lawyer.
2. Booking a chat creates a consultation. The first chat on an account is free, and later ones use the lawyer's fee.
3. Both people open the chat room. Every message is saved to the database, so history is never lost.
4. Either side ends the chat, and the room closes for both.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 18, Vite, React Router |
| Backend | FastAPI, SQLAlchemy 2 |
| Database | PostgreSQL (Neon). SQLite for local development |
| AI | Groq API, model set by the `GROQ_MODEL` environment variable |
| Auth | Email and password (bcrypt), JWT access tokens |
| Live chat | WebSockets, with messages stored in the database |
| Hosting | Vercel (two projects: frontend and backend) |

## Project structure

```
NyayMitra/
├── backend/
│   ├── main.py             # app, CORS, router setup
│   ├── auth.py             # password hashing and JWT helpers
│   ├── models.py           # User, Lawyer, Booking, Message
│   ├── routes_auth.py      # sign-up, login
│   ├── routes_lawyers.py   # list, search, profile, lawyer self-update
│   ├── routes_disha.py     # streaming AI guide
│   ├── routes_bookings.py  # bookings, free-chat rule, messages, WebSocket
│   └── seed.py             # sample lawyers
└── frontend/
    └── src/pages/          # Landing, Signup, Login, Home, Disha, Lawyers, ...
```

## Try it in two minutes

**Quickest:** open the live demo, click **Try the demo**, ask Disha about a problem, then start the free chat with one of the lawyers it suggests. Sample lawyers send one automatic, clearly labelled reply so the chat is never silent.

**To see both sides of a live chat:**

1. Open the live demo in one window and sign up as **I need a lawyer**.
2. Open a second (private) window and sign up as **I am a lawyer**. Any Bar Council number works in the demo. Go to the dashboard, tick **I am online**, set a fee, and save.
3. In the first window, search for your new lawyer, open the profile and click **Chat now**.
4. In the second window, open **View consultations**, and start chatting. Click **End chat** in either window.

## Run it locally

You need Python 3.10+ and Node 18+.

**Backend**

```bash
cd backend
python -m venv venv
source venv/Scripts/activate      # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env              # then fill in the values
python seed.py                    # loads the sample lawyers
python -m uvicorn main:app --reload --port 8000
```

**Frontend** (second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

### Backend environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. Leave empty to use a local SQLite file |
| `JWT_SECRET` | Long random string used to sign login tokens |
| `GROQ_API_KEY` | Key for the Disha AI guide |
| `GROQ_MODEL` | Model name, for example `openai/gpt-oss-20b` |
| `CORS_ORIGINS` | Comma-separated list of allowed frontend addresses |
| `AUTO_VERIFY_LAWYERS` | `true` lists new lawyers straight away (demo). `false` means you verify them by hand |
| `DEMO_LAWYER_PASSWORD` | Password given to the sample lawyers by `seed.py` |

The frontend needs one variable in production: `VITE_API_URL`, the address of the deployed backend.

## Design decisions

- **Chat is stored first, delivered second.** Serverless functions can end a connection at any time and can run as several instances. Every message is written to Postgres, and each connection reads new messages from there. The browser reconnects automatically and reloads the history, so nothing is lost and no extra service like Redis is needed.
- **The AI model is configuration, not code.** Hosted models get retired. Changing `GROQ_MODEL` fixes it without a code change.
- **Disha asks when it is unsure.** It is told to say so and ask a question instead of guessing, and to stay away from promises, outcomes and invented legal details.
- **Reasoning-model safeguard.** If the model returns an empty reply, the backend reports it clearly instead of showing a blank message.

## Limitations and next steps

- Lawyers are not verified against the Bar Council in this demo.
- Payments and calls are simulated.
- No email or phone verification.
- No rate limiting on the AI endpoint yet.
- Hindi/English switch for the whole app (CoachIQ, a sibling project, already has one).
- Lawyer availability schedules and reviews.

## Author

Built by Prabhleen Kaur ([@Prabhkaur18](https://github.com/Prabhkaur18)).
