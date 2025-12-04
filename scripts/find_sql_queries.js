const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (let file of list) {
    const p = path.join(dir, file);
    const stat = fs.statSync(p);
    if (stat.isDirectory()) results = results.concat(walk(p));
    else if (p.endsWith('.ts')) results.push(p);
  }
  return results;
}

function analyzeSQL(sql) {
  if (!sql) return { len: 0, score: 0, reasons: [] };
  const s = sql.toLowerCase();
  const reasons = [];
  let score = 0;
  // heuristics
  const joins = (s.match(/\bjoin\b/g) || []).length;
  if (joins) {
    score += joins * 2;
    reasons.push(`joins:${joins}`);
  }
  const subqueries = (s.match(/\(\s*select\b/g) || []).length;
  if (subqueries) {
    score += subqueries * 3;
    reasons.push(`subqueries:${subqueries}`);
  }
  const inCount = (s.match(/\bin\s*\(/g) || []).length;
  if (inCount) {
    score += inCount * 2;
    reasons.push(`in:${inCount}`);
  }
  const likeCount = (s.match(/\blike\b/g) || []).length;
  if (likeCount) {
    score += likeCount * 2;
    reasons.push(`like:${likeCount}`);
  }
  const order = s.includes('order by') ? ((score += 1), reasons.push('order_by')) : null;
  const group = s.includes('group by') ? ((score += 1), reasons.push('group_by')) : null;
  const union = s.includes('union') ? ((score += 2), reasons.push('union')) : null;
  const star = s.includes('select *') ? ((score += 1), reasons.push('select_*')) : null;
  const limit = s.includes('limit') ? ((score -= 1), reasons.push('limit')) : null;
  const forUpdate = s.includes('for update') ? ((score += 2), reasons.push('for_update')) : null;
  const len = sql.length;
  // bigger length increases score a bit
  score += Math.floor(len / 300);
  return { len, score, reasons };
}

const srcRoot = path.resolve(__dirname, '../src');
const files = walk(srcRoot);
const rx = /\.query\s*\(\s*(`([\s\S]*?)`|'([^']*)'|\"([^\"]*)\")/g;
const results = [];

for (const file of files) {
  const content = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = rx.exec(content))) {
    const raw = m[2] || m[3] || m[4] || '';
    const start = m.index;
    const upto = content.slice(0, start);
    const line = upto.split('\n').length;
    const analysis = analyzeSQL(raw);
    results.push({
      file,
      path: file,
      line,
      sql: raw,
      len: analysis.len,
      score: analysis.score,
      reasons: analysis.reasons,
    });
  }
}

results.sort((a, b) => b.score - a.score || b.len - a.len);
const top = results.slice(0, 20);
fs.writeFileSync(
  path.resolve(__dirname, '..', 'docs', 'sql_candidates.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), count: results.length, top }, null, 2)
);
console.log(
  'WROTE docs/sql_candidates.json with',
  top.length,
  'entries (total candidates',
  results.length,
  ')'
);
