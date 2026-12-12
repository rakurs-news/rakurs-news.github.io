const fs = require('fs');
const raw = fs.readFileSync('news-data.js', 'utf8');
const MONTHS = { 'января':1,'февраля':2,'марта':3,'апреля':4,'мая':5,'июня':6,
  'июля':7,'августа':8,'сентября':9,'октября':10,'ноября':11,'декабря':12 };

const objs = raw.match(/\{[^{}]+\}/g) || [];
let n = 0;
for (const o of objs) {
  const pick = (k) => {
    const m = o.match(new RegExp(k + ":\\s*'((?:[^'\\\\]|\\\\.)*)'"));
    return m ? m[1] : '';
  };
  const unesc = (s) => (s || '').replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\n/g, '\n');
  const link = pick('link');
  if (!link) continue;
  const slug = link.replace(/^news\//, '').replace(/\.html$/, '');
  const card = {
    cat: unesc(pick('cat')),
    region: unesc(pick('region')),
    title: unesc(pick('title')),
    excerpt: unesc(pick('excerpt')),
    img: pick('img'),
    video: unesc(pick('video')),
    date: unesc(pick('date')),
    author: unesc(pick('author')),
    link: link
  };
  if (/\bhero:true/.test(o)) card.hero = true;
  if (/\blive:true/.test(o)) card.live = true;
  if (/\burgent:true/.test(o)) card.urgent = true;
  fs.writeFileSync('news/' + slug + '.json', JSON.stringify(card, null, 2) + '\n');
  n++;
}
console.log('Создано json-файлов:', n);
