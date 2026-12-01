# Portfolio

Personal portfolio of Somesh S Golabhanvi, a Full Stack Developer (MERN). It is a real full-stack app, not a static page: visitors see a React site, and I manage everything on it from a private admin page backed by an Express API and MongoDB.

**Live site:** https://somesh-golabhanvi-portfolio.vercel.app

## Features

**Public site**
- Animated hero with an interactive diagram of a request travelling through the MERN stack
- Light and dark themes, scroll reveals, count-up numbers, a scroll progress bar, and a scrolling skills strip
- Respects the "reduce motion" system setting
- Experience, projects, skills, and About text loaded from the API, with built-in fallbacks if the server is asleep
- Contact form that saves messages and emails them to me
- "Ask about Somesh" AI assistant that streams answers from the portfolio's own content, with per-visitor and daily limits
- Animated career timeline and testimonials, both managed from the admin page
- Command palette (Ctrl+K), recent GitHub repositories, light tilt and magnetic hover effects
- Link preview image, canonical and structured data tags for sharing and search

**Admin page (`/admin`)**
- JWT login with bcrypt-hashed password, login rate limiting, and password reset by emailed one-time link
- Tabs for Projects, Experience, Messages, Site content (About text and skills), and Stats
- Privacy-friendly stats: daily page views and resume downloads, with no cookies, IP addresses or personal data
- Live preview while adding a project, tech chips, and two-step delete
- Resume upload: replace the downloadable PDF from the admin page, with a fallback to the built-in file
- Unanswered-questions list: shows what visitors asked the assistant that my content could not answer, so I can fill the gaps

## Architecture

```mermaid
flowchart LR
    V[Visitor] --> C[React site on Vercel]
    C -->|public reads, contact form| A[Express API on Render]
    AD[Admin page] -->|JWT, writes| A
    A --> M[(MongoDB Atlas)]
    A -->|reset and contact emails| R[Resend]
    AI[AI chatbot, RAG] -.->|planned| A
```

Solid lines are built. Dashed lines are planned.

## Tech stack

| Layer | Tools |
|---|---|
| Front end | React 19, Vite, TypeScript, Tailwind CSS v4 |
| Back end | Node.js, Express, TypeScript, Zod validation |
| Database | MongoDB Atlas with Mongoose |
| Auth | JWT, bcrypt, express-rate-limit |
| Email | Resend |
| Hosting | Vercel (front end), Render (API), MongoDB Atlas (database) |

## API

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/health` | public | Server and database status |
| `POST /api/auth/login` | public, rate limited | Returns a JWT |
| `POST /api/auth/forgot`, `/api/auth/reset` | public, rate limited | Password reset by emailed link |
| `GET /api/projects`, `/api/experience`, `/api/settings` | public | Content shown on the site |
| `POST`, `PUT`, `DELETE /api/projects`, `/api/experience` | admin | Manage content |
| `PUT /api/settings` | admin | Edit About text and skills |
| `POST /api/contact` | public, rate limited | Save a message and email it to me |
| `POST /api/track` | public, rate limited | Count a page view or resume download (daily totals only) |
| `GET /api/stats` | admin | Daily totals for the last 30 days |
| `GET /api/github` | public | Recent public repositories, cached for an hour |
| `POST /api/chat` | public, rate limited | Streams an AI answer built from the portfolio content |
| `GET` public, write admin: `/api/timeline`, `/api/testimonials` | mixed | Timeline and testimonials |
| `GET /api/unanswered`, `DELETE /api/unanswered/:id` | admin | Questions the assistant could not answer (deleted automatically after 90 days) |
| `GET /api/resume` | public | The uploaded resume PDF (the site falls back to a built-in file if none) |
| `PUT`, `DELETE /api/resume` | admin | Replace or remove the uploaded resume (PDF, up to 2 MB) |
| `GET /api/messages`, `DELETE /api/messages/:id` | admin | Read and remove messages |

## Design decisions

- **Input validation on every write.** Zod schemas reject unknown fields and oversized values before anything reaches the database.
- **Password reset tokens are stored only as a SHA-256 hash** and expire after 15 minutes. Passwords use bcrypt.
- **Contact form abuse protection:** a hidden bot-trap field, server-side validation, and a per-visitor rate limit.
- **Centralised error handling.** Async routes forward errors to one handler, so a failed database call returns a clean error and the server keeps running.
- **Graceful fallbacks.** If the API is unreachable, the site still shows its built-in content.
- **Secrets only in server environment variables.** The browser receives nothing but the public API address.

## Folder structure

```
client/            React + Vite + TypeScript
  src/App.tsx            public site
  src/Admin.tsx          admin shell, login, projects tab
  src/ExperienceAdmin.tsx, MessagesAdmin.tsx, SettingsAdmin.tsx
  src/data/profile.ts    built-in fallback content
  public/                resume, icons
server/            Express + TypeScript
  src/index.ts           routes, models, validation
  src/auth.ts            login, JWT, password reset
  src/mail.ts            email sending
  src/seed-admin.ts      creates the admin account
```

## Run locally

```
cd server
npm install
cp .env.example .env     # fill in the values below
npm run seed:admin       # once, then remove ADMIN_PASSWORD from .env
npm run dev              # http://localhost:4000/api/health

cd client
npm install
npm run dev              # http://localhost:5173
```

## Environment variables (server)

| Name | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string, including the database name |
| `JWT_SECRET` | Long random string (32+ characters) for signing tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Used once by `seed:admin`; remove the password afterwards |
| `CORS_ORIGIN` | Website addresses allowed to call the API, comma separated |
| `SITE_URL` | Site address used in reset email links |
| `CHAT_API_KEY`, `CHAT_BASE_URL`, `CHAT_MODEL`, `CHAT_DAILY_LIMIT` | AI assistant: key for any OpenAI-compatible provider (defaults to Google's free Gemini tier), optional endpoint and model overrides, and a daily question cap (default 200) |
| `RESEND_API_KEY`, `MAIL_FROM`, `CONTACT_TO` | Email sending; without a key, emails are printed to the terminal in development |

The client needs one variable, `VITE_API_URL`, set to the API address in production.

## What I learned building this

- **Front end:** React 19 with TypeScript, Tailwind v4 theme tokens for light and dark mode, accessible animation (reduced motion, keyboard focus, ARIA), a command palette, and scroll and pointer effects
- **API design:** Express middleware, an async route wrapper with centralised error handling, schema validation with Zod, and reusable CRUD routes
- **Security:** JWT auth, bcrypt, SHA-256 hashed one-time reset tokens, rate limiting, CORS allow-lists, trust-proxy settings behind a host's proxy, and keeping secrets out of the browser and out of Git
- **MongoDB:** Atlas network access and database users, Mongoose models, upserts, and TTL indexes for automatic cleanup
- **AI features:** calling an OpenAI-compatible LLM API, streaming a response to the browser, prompt design with guardrails, and doing date arithmetic on the server because models have no clock and are unreliable at it
- **Cost and abuse control:** per-visitor and daily limits, input size caps, and short-lived caching of the content sent to the model
- **Deployment:** Vercel with build-time environment variables, Render, uptime monitoring against free-tier sleep, transactional email with Resend, and debugging real build errors (TypeScript config, dev dependencies, database allow-lists)
- **Sharing and search:** Open Graph tags, structured data, `robots.txt`, and a sitemap

## Roadmap

- [x] Responsive animated site with light and dark themes
- [x] Express API with MongoDB
- [x] Admin login, password reset, and content management
- [x] Contact form with email notifications
- [x] Deployed on Vercel, Render, and MongoDB Atlas
- [x] "Ask about Somesh" AI assistant
- [x] Career timeline and testimonials
- [x] Unanswered-questions list for the assistant
- [x] Public repository