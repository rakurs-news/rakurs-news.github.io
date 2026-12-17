// update-itemlist.js — заполняет блок ItemList в index.html первыми 5 статьями
// Запускается при коммите news-data.js (GitHub Action / локально: node update-itemlist.js)

const fs = require('fs');
const vm = require('vm');

const SITE = 'https://rakurs-news.github.io';
const FILE = 'index.html';
const DATA = 'news-data.js';
const START = '<!-- ITEM-LIST-START -->';
const END = '<!-- ITEM-LIST-END -->';

// 1. Читаем news-data.js и достаём массив news
let news = [];
try {
  const src = fs.readFileSync(DATA, 'utf8');
  news = vm.runInNewContext(src + '\nnews', {});
} catch (e) {
  console.error('Не удалось прочитать news-data.js:', e.message);
  process.exit(0); // не роняем сборку, просто не обновляем блок
}

if (!Array.isArray(news) || !news.length) {
  console.log('news-data.js пуст или не содержит массив news — блок не обновлён');
  process.exit(0);
}

// 2. Берём первые 5 статей (лента уже отсортирована: свежие сверху)
const items = news.slice(0, 5).map((n, i) => {
  let link = String(n.link || '');
  if (!link) return null;
  if (!/^https?:\/\//.test(link)) {
    if (!link.startsWith('/')) link = '/' + link;
    link = SITE + link;
  }
  return {
    '@type': 'ListItem',
    position: i + 1,
    url: link,
    name: String(n.title || 'Новость')
  };
}).filter(Boolean);

if (!items.length) {
  console.log('У статей нет поля link — блок не обновлён');
  process.exit(0);
}

// 3. Собираем JSON-LD
const jsonld = [
  '<script type="application/ld+json">',
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Главные новости Ракурс News',
    itemListElement: items
  }, null, 2),
  '</script>'
].join('\n');

// 4. Вставляем блок в index.html между маркерами
let html = fs.readFileSync(FILE, 'utf8');

if (!html.includes(START)) {
  console.log('Маркер ' + START + ' не найден в index.html — блок не обновлён');
  process.exit(0);
}

// Закрывающий маркер добавляем, если его ещё нет
if (!html.includes(END)) {
  html = html.replace(START, START + '\n' + END);
}

// Регэксп: всё между START и END заменяем свежим блоком
const re = new RegExp(START + '[\\s\\S]*?' + END, 'g');
html = html.replace(re, START + '\n' + jsonld + '\n' + END);

fs.writeFileSync(FILE, html, 'utf8');

console.log('ItemList обновлён: ' + items.length + ' статей');
items.forEach(it => console.log('  ' + it.position + '. ' + it.url + ' — ' + it.name));
