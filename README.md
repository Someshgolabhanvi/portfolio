# Portfolio

Personal portfolio of Somesh S Golabhanvi, a MERN stack developer. The site is a React app with an Express and MongoDB backend that is being built in stages.

## Architecture

```mermaid
flowchart LR
    V[Visitor] --> C[React + Vite site]
    C -->|reads| D[(profile.ts data file)]
    C -.->|planned: /api/projects| A[Express API]
    A -.-> M[(MongoDB)]
    AD[Admin login, JWT] -.->|planned| A
    AI[AI chatbot, RAG] -.->|planned| A
```

Solid lines are built. Dashed lines are planned.

**Today:** the site reads everything it shows from one data file, `client/src/data/profile.ts`. The server has a health route and a projects route backed by MongoDB, ready to take over from the data file.

**Next:** projects and experience move into MongoDB, a private admin login (JWT) lets me edit them from a screen, and an "Ask my portfolio" chatbot answers questions from that content.

## Folder structure

```
client/   React 19, Vite, TypeScript, Tailwind CSS v4
  src/
    App.tsx           page layout and sections
    data/profile.ts   all content shown on the site
    index.css         theme colors and animations
  public/resume.pdf
server/   Node.js, Express, Mongoose, TypeScript
  src/index.ts        API routes and database connection
```

## Design decisions

- **Content lives in one data file.** Updating the site means editing text, not layout code. The same shape of data will later come from the API.
- **Light and dark themes** use CSS variables, so every color changes from one place.
- **Animations respect reduced motion.** Visitors who turn motion off in their system settings get a still page.
- **Accessible by default.** Visible keyboard focus, semantic headings, and labelled interactive elements.
- **Backend added in stages.** The site works without the server, so it can be deployed first and upgraded later.

## Run locally

```
cd client
npm install
npm run dev        # http://localhost:5173

cd server
npm install
cp .env.example .env
npm run dev        # http://localhost:4000/api/health
```

## Roadmap

- [x] Responsive site with animated MERN request-flow diagram
- [x] Express API with a projects route
- [ ] Projects and experience served from MongoDB
- [ ] Admin login with JWT
- [ ] AI chatbot answering from portfolio content
- [ ] Deployment with a custom domain