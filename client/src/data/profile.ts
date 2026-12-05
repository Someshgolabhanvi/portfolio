export type Project = { title: string; problem: string; stack: string[]; live?: string; repo?: string };

export const profile = {
  name: "Somesh S Golabhanvi",
  headline: "Full-stack developer building fast, reliable products.",
  intro:
    "I work across the whole stack: APIs, databases, integrations and interfaces. Right now I am adding AI features to real products.",
  location: "Bengaluru, India",
  availability: "Available immediately",
  links: { email: "someshsg02@gmail.com", linkedin: "https://www.linkedin.com/in/somesh-golabhanvi-b02b21226", github: "https://github.com/Someshgolabhanvi", resume: "/resume.pdf" }, // TODO: replace "#"
  metrics: [
    { value: "4", text: "tool integrations built end to end" },
    { value: "80%", text: "faster data sync" },
    { value: "70%", text: "fewer repeated requests" },
    { value: "40,000+", text: "test cases supported" },
  ],
  job: {
    role: "Product Development Engineer", company: "AVO Automation", dates: "August 2024 – Present",
    points: [
      "Part of the integration team for a test automation tool, building integrations with Jira, Zephyr Scale, Xray and Azure DevOps. Delivered each end to end: login, project and item selection, test case to automation script mapping, execution, bug logging and PDF report download.",
      "Built REST APIs with Node.js and Express to map, save and delete one-to-one mappings between test cases and automation scripts, saved in the database.",
      "Implemented JWT/OAuth authentication and role-based access control (RBAC); external API calls carry bearer tokens kept in the Redux store.",
      "Built a Chrome extension that calls external tool APIs directly from the browser, so those calls skip the Node server.",
      "Improved sync performance for Zephyr Scale (40,000+ test cases): batched API requests within the 200-records-per-call limit, cutting full sync from 6–7 minutes to 1–1.5 (about 80% faster), and used database-first retrieval with local caching to cut repeated API calls by up to 70%.",
      "Built auto bug logging: the user sets the required fields once, then the first failed step triggers a bug whose payload is built from those fields and posted back to Jira with the step details.",
      "Built React screens with reusable, modular components and Redux for state management to avoid prop drilling. Used lazy loading on scroll, debounced search inputs and memoization to keep large projects responsive.",
      "Built the front-end screens for Bitbucket test case push, pull and comparison.",
      "Wrote Jest unit and API/integration tests, ran load tests, documented APIs with Postman and Swagger, and worked with Docker and CI/CD pipelines in Agile/Scrum sprints.",
    ],
  },
  about: [
    "Software Development Engineer with 2.5 years of experience designing, developing, testing and maintaining enterprise SaaS applications using React, TypeScript, Node.js and Express.js. Strong in REST API integration, JWT-based authentication, third-party enterprise integrations (Jira,Zephyr Scale, Xray, Azure DevOps), API performance optimization and production troubleshooting. Experienced in building scalable frontendand backend solutions, writing unit and integration tests, and working in Agile/Scrum teams with end-to-end ownership of feature delivery andproduction support.",
    "Currently expanding into AI-powered application development (RAG, LangChain, LangGraph, embeddings, vector databases)"
  ],
  skills: {
    Backend: ["JavaScript", "Node.js", "Express.js", "REST", "GraphQL", "WebSockets", "Caching"],
    Data: ["MongoDB", "Schema design", "Query optimisation"],
    "Also know": ["PostgreSQL", "SQL"],
    Security: ["JWT", "OAuth", "RBAC"],
    Frontend: ["React.js", "Redux", "Tailwind CSS", "Material UI","Prime React"],
    Tooling: ["Jest", "Postman", "Swagger", "Docker", "CI/CD", "Git"],
  } as Record<string, string[]>,
  projects: [] as Project[], // add yours here, or load from the API in phase 2
};