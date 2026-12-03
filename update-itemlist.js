const fs = require('fs');

// Читаем новости из news-data.js
const src = fs.readFileSync('news-data.js', 'utf8');
const m = src.match(/const\s+news\s*=\s*(\[[\s\S]*?\]);/);
if (!m) { console.error('Массив news не найден'); process.exit(1); }
const news = eval(m[1]); // массив литералов из файла

// Hero ставим первым, остальное — по порядку
const heroNews = news.find(n => n.hero);
const rest = news.filter(n => !n.hero);
const top = [heroNews, ...rest].filter(Boolean).slice(0, 5);

const BASE = 'https://rakurs-news.github.io/';
const items = top.map((n, i) => ({
  '@type': 'ListItem',
  position: i + 1,
  url: n.link.startsWith('http') ? n.link : BASE + n.link.replace(/^\//, ''),
  name: n.title
}));

const json = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Главные новости Ракурс News',
  itemListElement: items
}, null, 2);

const block = '<!-- ITEM-LIST-START -->\n<script type="application/ld+json">\n'
  + json + '\n</script>\n<!-- ITEM-LIST-END -->';

let html = fs.readFileSync('index.html', 'utf8');
const rx = /<!-- ITEM-LIST-START -->[\s\S]*?<!-- ITEM-LIST-END -->/;
if (!rx.test(html)) {
  console.error('Маркеры ITEM-LIST не найдены в index.html');
  process.exit(1);
}
html = html.replace(rx, block);
fs.writeFileSync('index.html', html);
console.log('ItemList обновлён: ' + items.length + ' новостей');
