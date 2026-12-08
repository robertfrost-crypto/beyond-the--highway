// Runs every few hours (and can be opened by hand) to read any new picture ads in the Local News emails.
const feedLib = require('./places-feed.js');
const newsLib = require('./_news-core.js');
const adsLib = require('./_news-ads.js');

async function run() {
  const raw = await feedLib.getKey('local_news_content');
  const news = newsLib.buildNews(raw);
  const total = news.reduce((n, x) => n + (x.ads || []).length, 0);
  const cache = await adsLib.ensureAds(news, { max: 12, timeoutMs: 20000 });
  const read = Object.keys(cache).length;
  return { issues: news.length, adsFound: total, adsSaved: read, error: read ? undefined : adsLib.lastError() || (process.env.ANTHROPIC_API_KEY ? 'none' : 'no API key') };
}

exports.handler = async function () {
  try { return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(await run()) }; }
  catch (e) { return { statusCode: 500, body: 'scan failed' }; }
};
exports.config = { schedule: '0 */3 * * *' };
