import fs from 'node:fs/promises';
import path from 'node:path';

// Public handles only. Each source is independent: if one fails, its last known data is kept.
const LEETCODE = process.env.LEETCODE_USER || 'gladson_k';
const CODEFORCES = process.env.CODEFORCES_USER || 'gladson-k';
const OUT = path.join(process.cwd(), 'src/data/coding.json');

async function getJSON(url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function leetcode() {
  const query = `query($u:String!){matchedUser(username:$u){
    submitStatsGlobal{acSubmissionNum{difficulty count}}
    languageProblemCount{languageName problemsSolved}
    userCalendar{totalActiveDays}
    tagProblemCounts{advanced{tagName problemsSolved} intermediate{tagName problemsSolved} fundamental{tagName problemsSolved}}
  }}`;
  const body = await getJSON('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com/' },
    body: JSON.stringify({ query, variables: { u: LEETCODE } }),
  });
  const user = body.data?.matchedUser;
  if (!user) throw new Error('profile not found');
  const count = d => user.submitStatsGlobal.acSubmissionNum.find(x => x.difficulty === d)?.count ?? 0;
  return {
    handle: LEETCODE,
    solved: count('All'),
    easy: count('Easy'),
    medium: count('Medium'),
    hard: count('Hard'),
    activeDays: user.userCalendar?.totalActiveDays ?? 0,
    languages: user.languageProblemCount.map(l => l.languageName),
    topics: Object.values(user.tagProblemCounts).flat()
      .map(t => ({ name: t.tagName, solved: t.problemsSolved }))
      .sort((a, b) => b.solved - a.solved || a.name.localeCompare(b.name))
      .slice(0, 6),
    updatedAt: new Date().toISOString(),
  };
}

async function codeforces() {
  const api = async call => {
    const body = await getJSON(`https://codeforces.com/api/${call}`);
    if (body.status !== 'OK') throw new Error(body.comment || 'API error');
    return body.result;
  };
  const handle = encodeURIComponent(CODEFORCES);
  const [user] = await api(`user.info?handles=${handle}`);
  const submissions = await api(`user.status?handle=${handle}`);
  const contests = await api(`user.rating?handle=${handle}`);
  const solved = new Set(submissions.filter(s => s.verdict === 'OK').map(s => `${s.problem.contestId}-${s.problem.index}`));
  return {
    handle: CODEFORCES,
    rating: user.rating ?? null,
    rank: user.rank ?? null,
    solved: solved.size,
    contests: contests.length,
    updatedAt: new Date().toISOString(),
  };
}

const previous = await fs.readFile(OUT, 'utf8').then(JSON.parse).catch(() => ({}));
const next = {};
for (const [name, load] of Object.entries({ leetcode, codeforces })) {
  try {
    next[name] = await load();
    console.log(`${name}: updated`);
  } catch (err) {
    if (!previous[name]) throw new Error(`${name} failed and there is no saved data: ${err.message}`, { cause: err });
    next[name] = previous[name];
    console.warn(`${name}: ${err.message}. Keeping data from ${previous[name].updatedAt}.`);
  }
}
await fs.writeFile(OUT, JSON.stringify(next, null, 2) + '\n');
