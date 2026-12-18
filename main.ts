// Boost X entry for make.fun bounty boost-x-daily-20261217-2000 (Node 22, stdlib only, no network).
// Reads POSTS.json beside this program, validates 1-4 distinct X status URLs from one account,
// and writes a canonical copy to the output directory. Deterministic: same input, same bytes.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const raw = readFileSync(join(botDir, 'POSTS.json'), 'utf8');
const parsed = JSON.parse(raw) as { posts?: unknown };
if (!Array.isArray(parsed.posts) || parsed.posts.length < 1 || parsed.posts.length > 4) {
  console.error('POSTS.json must list between 1 and 4 posts');
  process.exit(1);
}

const pattern = /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)\/?$/;
const seenIds = new Set<string>();
let handle: string | null = null;
const posts: string[] = [];
for (const item of parsed.posts) {
  if (typeof item !== 'string') {
    console.error('each post must be a URL string');
    process.exit(1);
  }
  const match = pattern.exec(item.trim());
  if (!match) {
    console.error(`not an X status URL: ${item}`);
    process.exit(1);
  }
  const [, account, id] = match;
  if (handle === null) handle = account.toLowerCase();
  if (account.toLowerCase() !== handle) {
    console.error('all posts must come from one X account');
    process.exit(1);
  }
  if (seenIds.has(id)) {
    console.error(`duplicate post id: ${id}`);
    process.exit(1);
  }
  seenIds.add(id);
  posts.push(`https://x.com/${account}/status/${id}`);
}

mkdirSync(outputDir, { recursive: true });
const canonical = JSON.stringify({ posts }, null, 2) + '\n';
writeFileSync(join(outputDir, 'POSTS.json'), canonical);
const readBack = readFileSync(join(outputDir, 'POSTS.json'), 'utf8');
if (readBack !== canonical) {
  console.error('output read-back mismatch');
  process.exit(1);
}
console.log(`validated ${posts.length} distinct post(s) from @${handle}: ${[...seenIds].join(', ')}`);
