import { profile as p } from "./data/profile";

// Shown until the first timeline entry is saved from the admin page
export const timelineSeed = [
  { kind: "work", title: p.job.role, org: p.job.company, dates: p.job.dates, text: "", order: 0 },
  { kind: "education", title: "B.E. Electronics & Communication Engineering", org: "Nitte Meenakshi Institute of Technology", dates: "2020 – 2024", text: "", order: 1 },
];