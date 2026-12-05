import { useEffect, useState } from "react";
import { profile } from "./data/profile";

type Repo = { name: string; description: string | null; url: string; stars: number; language: string | null };

const user = /github\.com\/([^/]+)/.exec(profile.links.github)?.[1] ?? "Someshgolabhanvi";
const direct = (): Promise<Repo[]> =>
  fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=30`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d: any[]) => d.filter((x) => !x.fork && !x.archived).map((x) => ({
      name: x.name, description: x.description, url: x.html_url, stars: x.stargazers_count, language: x.language,
    })));

export default function GitHubStrip() {
  const [repos, setRepos] = useState<Repo[]>([]);
  useEffect(() => {
    // Try the server first; if it returns nothing, ask GitHub directly from the visitor's browser
    fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/github`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Repo[]) => (Array.isArray(d) && d.length ? d : Promise.reject()))
      .catch(direct)
      .then((d) => setRepos(d.slice(0, 3)))
      .catch(() => {});
  }, []);
  if (!repos.length) return null;
  return (
    <div className="mt-10">
      <h3 className="mb-4 font-display text-lg font-medium">Recently on GitHub</h3>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {repos.map((r) => (
          <li key={r.name}>
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="block h-full rounded-lg bg-card p-4 shadow-sm transition hover:-translate-y-0.5">
              <p className="font-display font-medium">{r.name}</p>
              <p className="mt-1 text-sm text-mute">{r.description ?? "No description"}</p>
              <p className="mt-3 text-xs text-mute">{[r.language, r.stars ? `★ ${r.stars}` : ""].filter(Boolean).join("  ·  ")}</p>
            </a>
          </li>
        ))}
      </ul>
      <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-medium text-cobalt hover:underline">See all repositories on GitHub</a>
    </div>
  );
}