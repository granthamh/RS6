import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const listing = JSON.parse((await readFile('content/listing.json', 'utf8')).replace(/^\uFEFF/, ''));
const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const upload = (path) => typeof path === 'string' && /^\/uploads\/(?!.*(?:\.\.|%|\\))[^?#]+$/.test(path);
const repo = process.env.CMS_REPO || '';
const branch = process.env.CMS_BRANCH || 'main';
if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('CMS_REPO must be OWNER/REPOSITORY.');
if (!/^[\w./-]+$/.test(branch)) throw new Error('Invalid CMS_BRANCH.');

async function copyStatic(source, target) {
  await cp(source, target, { recursive: true });
}

await mkdir('dist', { recursive: true });
await copyStatic('static', 'dist');
// Netlify supplies the primary site URL, including during preview builds.
if (process.env.URL) {
  const home = new URL('/', process.env.URL).href;
  const rules = await readFile('static/robots.txt', 'utf8');
  await writeFile('dist/robots.txt', rules.trimEnd() + '\n\nSitemap: ' + home + 'sitemap.xml\n');
  await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${escape(home)}</loc></url>
</urlset>
`);
}
const config = await readFile('static/admin/config.yml', 'utf8');
await writeFile('dist/admin/config.yml', config.replace('__CMS_REPO__', JSON.stringify(repo)).replace('__CMS_BRANCH__', JSON.stringify(branch)));

const facts = Object.entries({
  'Asking price': listing.price, 'Model year': listing.year, Mileage: listing.mileage,
  Location: listing.location, Exterior: listing.exterior, Interior: listing.interior, VIN: listing.vin
}).filter(([, value]) => value);
const board = (listing.questions || []).map(({ question, answer }) =>
  `<details><summary>${escape(question)}</summary><p class="prose">${escape(answer)}</p></details>`
).join('');
const photos = (listing.photos || []).filter(photo => upload(photo.image)).map(photo =>
  `<figure><a href="${escape(photo.image)}"><img src="${escape(photo.image)}" alt="${escape(photo.alt)}" loading="lazy"></a><figcaption>${escape(photo.alt)}</figcaption></figure>`
).join('');

function youtubeId(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return '';
    if (url.hostname === 'youtu.be') return url.pathname.slice(1);
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
      return url.searchParams.get('v') || /^\/(?:shorts|embed)\/([^/]+)$/.exec(url.pathname)?.[1] || '';
    }
  } catch {
    return '';
  }
  return '';
}

const videos = (listing.videos || []).map(video => {
  const id = youtubeId(video.url);
  const title = escape(video.title);
  if (upload(video.file) && /\.(mp4|webm)$/i.test(video.file)) {
    const poster = upload(video.poster) && /\.(jpe?g|png|webp|avif)$/i.test(video.poster) ? ` poster="${escape(video.poster)}"` : '';
    const youtubeLink = /^[\w-]{11}$/.test(id) ? ` · <a href="https://youtu.be/${id}">Watch in 4K on YouTube</a>` : '';
    return `<figure><video src="${escape(video.file)}"${poster} controls playsinline preload="metadata" aria-label="${title}"></video><figcaption>${title}${youtubeLink}</figcaption></figure>`;
  }
  if (/^[\w-]{11}$/.test(id)) {
    return `<figure><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${title}" loading="lazy" allowfullscreen></iframe><figcaption>${title}</figcaption></figure>`;
  }
  if (video.file || video.url) throw new Error(`Invalid video source for "${video.title}".`);
  return '';
}).join('');
const records = (listing.records || []).filter(record => upload(record.file)).map(record =>
  `<li><a href="${escape(record.file)}">${escape(record.title)}</a></li>`
).join('');
const exhaustAudio = upload(listing.exhaustAudio) && /\.(mp3|m4a|ogg|wav)$/i.test(listing.exhaustAudio) ? escape(listing.exhaustAudio) : '';
const windowSticker = '/uploads/rs6/window-sticker-cleaned.png';
const animatedHeroes = new Map([
  ['/uploads/rs6/santa-rs6-snow-loop.png', { video: '/uploads/rs6/santa-rs6-snow-loop.mp4', poster: '/uploads/rs6/santa-rs6-hero.jpg' }],
  ['/uploads/rs6/rs6-fireworks-hero.jpg', { video: '/uploads/rs6/rs6-fireworks-loop.mp4', poster: '/uploads/rs6/rs6-fireworks-hero.jpg', fit: 'contain' }],
]);
const animatedHero = animatedHeroes.get(listing.hero);
const heroImage = animatedHero?.poster ?? listing.hero;
const hero = animatedHero
  ? `<video class="hero-photo hero-video${animatedHero.fit === 'contain' ? ' hero-video-contain' : ''}" src="${escape(animatedHero.video)}" poster="${escape(heroImage)}" autoplay muted loop playsinline preload="metadata" role="img" aria-label="${escape(listing.heroAlt || listing.headline)}"></video>`
  : upload(listing.hero)
  ? `<img class="hero-photo" src="${escape(listing.hero)}" alt="${escape(listing.heroAlt || listing.headline)}" fetchpriority="high">`
  : '<div class="hero-art" aria-hidden="true">RS<span>6</span></div>';
const active = listing.status !== 'Sold';
const template = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escape(listing.intro)}">
<meta property="og:title" content="${escape(listing.headline)}">
<meta property="og:description" content="${escape(listing.intro)}">
${upload(listing.hero) && /^https:\/\//.test(process.env.URL || '') ? `<meta property="og:image" content="${escape(new URL(heroImage, process.env.URL).href)}">` : ''}
<title>${escape(listing.headline)} | Private sale</title>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<header class="bar"><a class="brand" href="/">RS<span>6</span> <small>PRIVATE SALE</small></a><nav aria-label="Main navigation"><a href="#details">Details</a>${records ? '<a href="#history">History</a>' : ''}${exhaustAudio ? '<a href="#exhaust">Exhaust</a>' : ''}<a href="#gallery">Gallery</a><a href="#questions">Q&amp;A</a>${active ? '<a class="nav-contact" href="#contact">Contact</a>' : ''}</nav></header>
<main id="main">
<section class="hero">
  ${hero}
  <div class="hero-copy">
    <p class="eyebrow"><span class="status-dot"></span>${escape(listing.status)}</p>
    <h1>${escape(listing.headline)}</h1>
    <p class="hero-intro">${escape(listing.intro)}</p>
    ${listing.price ? `<p class="price">${escape(listing.price)}</p>` : ''}
    <a class="button" href="#${active ? 'contact' : 'details'}">${active ? 'Contact seller' : 'View details'}</a>
  </div>
</section>
<section class="section" id="details"><h2>Vehicle details</h2>
  ${facts.length ? `<dl class="facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>` : '<p class="muted">Specifications and asking price will appear here when available.</p>'}
  ${listing.overview ? `<p class="prose">${escape(listing.overview)}</p>` : ''}
</section>
<section class="section" id="window-sticker">
  <h2>Window Sticker</h2>
  <a class="window-sticker-link" href="${windowSticker}">
    <img src="${windowSticker}" alt="Original 2024 Audi RS 6 Avant performance window sticker" width="2120" height="1280" loading="lazy">
    <span>View full-size image</span>
  </a>
</section>
${records ? `<section class="section" id="history">
  <h2>Vehicle history</h2>
  <ul class="records">${records}</ul>
</section>` : ''}
<section class="section" id="doing-the-deal">
  <h2>Doing the Deal</h2>
  <p class="prose">I plan to use <a href="https://www.keysavvy.com/">KeySavvy</a> to handle payment and title transfer for this RS6.</p>
  <ul class="deal-benefits">
    <li><strong>Verified ownership.</strong> KeySavvy verifies the seller’s identity and ownership, checks for liens that could prevent registration, and discloses title brands before you pay.</li>
    <li><strong>Clear-title protection.</strong> KeySavvy guarantees a clear title and says it will refund you in full if it misses an undisclosed lien. If a loan payoff is needed, KeySavvy coordinates it with the lender.</li>
    <li><strong>Payment through a licensed dealer.</strong> You pay through KeySavvy. It verifies payment and confirms when the car can be handed over. Sales over $50,000 require a wire transfer.</li>
    <li><strong>Simpler paperwork.</strong> We both sign the bill of sale electronically. Once KeySavvy receives the title, it reassigns it and ships it to you with tracking.</li>
    <li><strong>A temporary driving permit.</strong> KeySavvy can issue a temporary permit so you can drive the car while the title is in transit.</li>
  </ul>
  <p class="prose">KeySavvy lists a standard $99 buyer fee, charged at closing. We can agree on who covers it. The RS6 is sold as-is, and you’re welcome to arrange an independent pre-purchase inspection.</p>
  <p><a href="https://www.keysavvy.com/how-it-works">How KeySavvy works</a> · <a href="https://www.keysavvy.com/trust">KeySavvy’s title guarantee</a></p>
</section>
${exhaustAudio ? `<section class="section" id="exhaust" aria-labelledby="exhaust-title">
  <h2 id="exhaust-title">Hear the RS6</h2>
  <div class="exhaust-player"><div><h3>Exhaust under acceleration</h3></div>
  <audio controls preload="metadata" aria-label="RS6 acceleration audio" src="${exhaustAudio}"><a href="${exhaustAudio}">Play or download the acceleration recording</a></audio></div>
</section>` : ''}
<section class="section" id="gallery"><h2>Photos and video</h2>
  ${photos || videos ? `<div class="media">${photos}${videos}</div>` : '<p class="muted">Photos and videos of the actual car will appear here.</p>'}
</section>
<section class="section split" id="questions">
  <div><h2>Buyer Q&amp;A</h2>${board || '<p class="muted">There are no published questions yet.</p>'}</div>
  ${active ? `<form name="buyer-questions" method="post" action="/thanks.html" data-netlify="true" netlify-honeypot="website">
    <h3>Ask a public question</h3><p class="muted">The seller reviews questions before publishing them with an answer. Your email stays private.</p>
    <input type="hidden" name="form-name" value="buyer-questions"><p hidden><label>Leave blank <input name="website"></label></p>
    <label>Email <input name="email" type="email" autocomplete="email" maxlength="254" required></label>
    <label>Question <textarea name="question" maxlength="1200" required></textarea></label>
    <button type="submit">Submit question</button>
  </form>` : ''}
</section>
${active ? `<section class="section split contact" id="contact">
  <div><h2>Contact the seller</h2><p class="muted">Send a private inquiry about the car or arrange a viewing.</p></div>
  <form name="private-inquiries" method="post" action="/thanks.html" data-netlify="true" netlify-honeypot="website">
    <input type="hidden" name="form-name" value="private-inquiries"><p hidden><label>Leave blank <input name="website"></label></p>
    <label>Name <input name="name" autocomplete="name" maxlength="100" required></label>
    <label>Email <input name="email" type="email" autocomplete="email" maxlength="254" required></label>
    <label>Message <textarea name="message" maxlength="2000" required></textarea></label>
    <button type="submit">Send inquiry</button>
  </form>
</section>` : ''}
</main>
<footer class="bar"><span>Private vehicle listing</span><a href="/admin/">Seller login</a></footer>
</body>
</html>`;

await writeFile('dist/index.html', template);
console.log('Built dist/index.html and the listing editor.');
