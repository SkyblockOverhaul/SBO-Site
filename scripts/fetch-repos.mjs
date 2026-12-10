import { writeFile } from 'node:fs/promises';
const API = 'https://api.github.com/orgs/SkyblockOverhaul/repos?type=public&per_page=100&sort=pushed';
const OUT = new URL('../public/repos.json', import.meta.url);
const trim = r => ({ name: r.name, description: r.description, html_url: r.html_url, language: r.language,
  stargazers_count: r.stargazers_count, pushed_at: r.pushed_at, archived: r.archived, fork: r.fork });
try {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'sbo-site-build' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(API, { headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Unexpected response');
  const repos = data.filter(r => !r.fork).map(trim);
  await writeFile(OUT, JSON.stringify(repos, null, 2) + '\n');
  console.log(`fetch-repos: wrote ${repos.length} repos to public/repos.json`);
} catch (err) {
  console.warn(`fetch-repos: skipped (${err.message}); keeping existing public/repos.json`);
}
process.exit(0);
