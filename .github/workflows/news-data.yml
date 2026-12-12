// Собирает news-data.js из всех news/*.json. Запускается роботом.
const fs = require('fs');
const path = require('path');

const MONTHS = { 'января':1,'февраля':2,'марта':3,'апреля':4,'мая':5,'июня':6,
  'июля':7,'августа':8,'сентября':9,'октября':10,'ноября':11,'декабря':12 };

// «12 декабря 2026, 13:35» -> «2026-12-12T13:35» для сортировки
function toKey(d) {
  const m = (d || '').match(/(\d{1,2})\s+([а-яё]+)\s+(\d{4}),?\s*(\d{1,2})?:?(\d{2})?/i);
  if (!m || !MONTHS[m[2].toLowerCase()]) return '';
  const p = x => String(x).padStart(2, '0');
  return m[3] + '-' + p(MONTHS[m[2].toLowerCase()]) + '-' + p(+m[1])
    + 'T' + p(+(m[4] || 0)) + ':' + (m[5] || '00');
}

function jsEsc(s) {
  return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n');
}

const cards = [];
const files = fs.readdirSync('news').filter(f => f.endsWith('.json'));
for (const f of files) {
  try {
    const j = JSON.parse(fs.readFileSync(path.join('news', f), 'utf8'));
    if (!j.link) j.link = 'news/' + f.replace(/\.json$/, '.html');
    cards.push(j);
  } catch (e) {
    console.error('Сломанный json, пропускаю:', f, '-', e.message);
  }
}

// Новые сверху: сортируем по дате из карточки
cards.sort((a, b) => {
  const ka = toKey(a.date), kb = toKey(b.date);
  if (ka === kb) return 0;
  if (!ka) return 1;
  if (!kb) return -1;
  return kb > ka ? 1 : -1;
});

let out = '// АВТОГЕНЕРАЦИЯ — не править руками!\n';
out += '// Файл собирается из news/*.json скриптом build-news.js (workflow news-data.yml)\n';
out += 'window.news = [\n';
for (const c of cards) {
  out += '  {\n';
  out += "    cat:'" + jsEsc(c.cat) + "',\n";
  if (c.hero) out += '    hero:true,\n';
  out += "    region:'" + jsEsc(c.region || '') + "',\n";
  out += "    title:'" + jsEsc(c.title) + "',\n";
  out += "    excerpt:'" + jsEsc(c.excerpt) + "',\n";
  out += "    img:'" + jsEsc(c.img || '/img/no-photo.jpg') + "',\n";
  out += "    video:'" + jsEsc(c.video) + "',\n";
  out += "    date:'" + jsEsc(c.date) + "',\n";
  if (c.live) out += '    live:true,\n';
  if (c.urgent) out += '    urgent:true,\n';
  out += "    author:'" + jsEsc(c.author || 'Редакция Ракурс News') + "',\n";
  out += "    link:'" + jsEsc(c.link) + "'\n";
  out += '  },\n';
}
out += '];\n';

fs.writeFileSync('news-data.js', out);
console.log('news-data.js собран, карточек:', cards.length);
