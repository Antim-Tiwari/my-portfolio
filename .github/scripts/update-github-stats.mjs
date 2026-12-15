import fs from "node:fs";

const username = process.env.GITHUB_USERNAME || "Antim-Tiwari";
const token = process.env.GITHUB_TOKEN || "";
const sourceFileRe = /\.(c|cc|cpp|cs|css|dart|go|gql|graphql|h|hpp|html|java|js|jsx|kt|kts|m|mm|php|pl|prisma|proto|py|r|rb|rs|sass|scala|scss|sh|sql|swift|tf|toml|ts|tsx|vue|xml|ya?ml)$/i;
const ignoredDirRe = /(^|\/)(?:\.cache|\.git|\.next|\.nuxt|\.output|bin|build|coverage|dist|generated|node_modules|obj|out|playwright-report|pods|storybook-static|target|test-results|vendor|__generated__|__pycache__)(\/|$)/i;

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "portfolio-github-stats",
  ...(token ? { Authorization: `Bearer ${token}` } : {})
};

async function ghFetch(url, accepted = []) {
  const res = await fetch(url, { headers });
  if (!res.ok && !accepted.includes(res.status)) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res;
}

async function fetchAllRepos() {
  const repos = [];
  for (let page = 1; ; page += 1) {
    const res = await ghFetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?type=owner&per_page=100&page=${page}`);
    const batch = await res.json();
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos.filter((r) => !r.fork);
}

async function countCurrentLines(repo) {
  if (!repo.default_branch || repo.size === 0) return 0;
  const owner = encodeURIComponent(repo.owner.login);
  const name = encodeURIComponent(repo.name);
  const branch = encodeURIComponent(repo.default_branch);
  const treeRes = await ghFetch(`https://api.github.com/repos/${owner}/${name}/git/trees/${branch}?recursive=1`);
  const tree = await treeRes.json();
  if (!Array.isArray(tree.tree)) return 0;

  const files = tree.tree.filter((e) =>
    e.type === "blob" &&
    (!Number.isFinite(e.size) || e.size <= 1048576) &&
    !ignoredDirRe.test(e.path) &&
    sourceFileRe.test(e.path) &&
    !/\.(min\.(js|css)|map|lock|d\.ts)$/i.test(e.path)
  );

  let total = 0;
  for (let i = 0; i < files.length; i += 10) {
    const counts = await Promise.all(files.slice(i, i + 10).map(async (e) => {
      const filePath = e.path.split("/").map(encodeURIComponent).join("/");
      const rawUrl = `https://raw.githubusercontent.com/${owner}/${name}/${branch.replace(/%2F/gi, "/")}/${filePath}`;
      const res = await fetch(rawUrl, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
      if (!res.ok) return 0;
      const text = await res.text();
      return text ? (text.match(/\n/g) || []).length + (text.endsWith("\n") ? 0 : 1) : 0;
    }));
    total += counts.reduce((sum, n) => sum + n, 0);
  }
  return total;
}

async function countHistoricalAdded(repo) {
  if (!repo.default_branch || repo.size === 0) return 0;
  const url = `https://api.github.com/repos/${encodeURIComponent(repo.owner.login)}/${encodeURIComponent(repo.name)}/stats/contributors`;
  let res = await ghFetch(url, [202, 204]);
  for (let attempt = 0; res.status === 202 && attempt < 4; attempt += 1) {
    await new Promise((r) => setTimeout(r, 2000));
    res = await ghFetch(url, [202, 204]);
  }
  if (res.status !== 200) return 0;
  const contributors = await res.json();
  const me = Array.isArray(contributors) && contributors.find((c) => c.author?.login?.toLowerCase() === username.toLowerCase());
  return Array.isArray(me?.weeks) ? me.weeks.reduce((sum, w) => sum + (Number(w.a) || 0), 0) : 0;
}

const repos = await fetchAllRepos();
let currentLinesOfCode = 0;
let historicalLinesAdded = 0;

for (const repo of repos) {
  const [curr, hist] = await Promise.all([countCurrentLines(repo), countHistoricalAdded(repo)]);
  currentLinesOfCode += curr;
  historicalLinesAdded += hist;
}

const languages = [...new Set(repos.map((r) => r.language).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const snapshot = {
  updatedAt: new Date().toISOString(),
  repositories: repos.length,
  currentLinesOfCode,
  historicalLinesAdded,
  languages
};

fs.writeFileSync("github-stats.json", `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
console.log("Wrote github-stats.json:", snapshot);
