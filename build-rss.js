// build-rss.js — генерирует rss.xml из news-data.js
const fs = require('fs');
const path = require('path');

const SITE = 'https://rakurs-news.github.io';
const FEED_TITLE = 'Ракурс News — происшествия и криминал России';
const FEED_DESC = 'Происшествия и криминал в России: ДТП, пожары, ЧП, уголовные дела и суды. Свежие новости дня.';
const MAX_ITEMS = 50;

// Загружаем news-data.js и достаём из него массив news
const src = fs.readFileSync(path.join(__dirname, 'news-data.js'), 'utf8');
let news;
try {
  news = new Function(src + '\n;return news;')();
} catch (e) {
  console.error('Не удалось прочитать news-data.js:', e.message);
  process.exit(1);
}
if (!Array.isArray(news) || !news.length) {
  console.error('Массив news не найден или пуст');
  process.exit(1);
}

// «9 декабря 2026, 14:30» -> «Wed, 09 Dec 2026 14:30:00 +0300» (формат для RSS)
function toMs(s) {
  const m = (s || '').match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4}),?\s*(\d{1,2}):(\d{2})/i);
  if (!m) return 0;
  const mon = { 'января':0,'февраля':1,'марта':2,'апреля':3,'мая':4,'июня':5,'июля':6,'августа':7,'сентября':8,'октября':9,'ноября':10,'декабря':11 }[m[2].toLowerCase()];
  return Date.UTC(+m[3], mon, +m[1], +m[4], +m[5]) - 3 * 3600 * 1000;
}
function toPubDate(s) {
  return new Date(toMs(s) || Date.now()).toUTCString();
}

const esc = s => String(s || '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const absolute = link => String(link || '').startsWith('http')
  ? link : SITE + '/' + String(link).replace(/^\//, '');

// Свежие — наверх, независимо от порядка в news-data.js
const sorted = [...news].sort((a, b) => toMs(b.date) - toMs(a.date));

const items = sorted.slice(0, MAX_ITEMS).map(n => {
  const link = absolute(n.link);
  return `    <item>
      <title>${esc(n.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${toPubDate(n.date)}</pubDate>
      <description>${esc(n.excerpt || n.title)}</description>
${n.cat ? '      <category>' + esc(n.cat) + '</category>\n' : ''}    </item>`;
}).join('\n');

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(FEED_TITLE)}</title>
    <link>${SITE}/</link>
    <description>${esc(FEED_DESC)}</description>
    <language>ru</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

fs.writeFileSync(path.join(__dirname, 'rss.xml'), rss, 'utf8');
console.log('rss.xml готов:', Math.min(sorted.length, MAX_ITEMS), 'записей');
