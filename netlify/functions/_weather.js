// Live Fort McMurray weather from Environment Canada's public city forecast service (api.weather.gc.ca).
// Fails soft: any problem returns null, and Nomad falls back to the forecast button.
const URL_ = 'https://api.weather.gc.ca/collections/citypageweather-realtime/items?f=json&lang=en&limit=10&bbox=-111.6,56.55,-111.1,56.85';
let cache = null;

const en = v => (v && typeof v === 'object' ? (v.en !== undefined ? v.en : v.value !== undefined ? en(v.value) : '') : v);
const str = v => { const x = en(v); return x === undefined || x === null ? '' : String(x).trim(); };

function parse(data) {
  const feats = (data && Array.isArray(data.features)) ? data.features : [];
  const f = feats.find(x => /mcmurray/i.test(str(x && x.properties && x.properties.name))) || null;
  if (!f) return null;
  const p = f.properties || {};
  const cc = p.currentConditions || {};
  const temp = str(cc.temperature && cc.temperature.value), chill = str(cc.windChill && cc.windChill.value);
  const wind = cc.wind || {};
  const cur = {
    condition: str(cc.condition),
    temperatureC: temp !== '' ? Number(temp) : null,
    windChillC: chill !== '' && !isNaN(Number(chill)) ? Number(chill) : null,
    windKmh: str(wind.speed && wind.speed.value) !== '' ? Number(str(wind.speed.value)) : null,
    windFrom: str(wind.direction && wind.direction.value),
    gustKmh: str(wind.gust && wind.gust.value) !== '' ? Number(str(wind.gust.value)) : null,
    humidityPct: str(cc.relativeHumidity && cc.relativeHumidity.value) !== '' ? Number(str(cc.relativeHumidity.value)) : null,
    observedAt: str(cc.timestamp)
  };
  const fg = p.forecastGroup && Array.isArray(p.forecastGroup.forecasts) ? p.forecastGroup.forecasts : [];
  const forecast = fg.slice(0, 6).map(x => ({ period: str(x.period && (x.period.textForecastName || x.period.value || x.period)), summary: str(x.textSummary) })).filter(x => x.period && x.summary);
  const w = p.warnings;
  const warnings = (Array.isArray(w) ? w : []).map(x => str(x && (x.description || x.type || x.eventIssue))).filter(Boolean).slice(0, 3);
  if (cur.temperatureC === null && !cur.condition && !forecast.length) return null;
  return { place: str(p.name) || 'Fort McMurray', current: cur, forecast, warnings, source: 'Environment Canada', issuedAt: str(p.forecastGroup && p.forecastGroup.timestamp) };
}

async function getWeather(fetchFn) {
  const now = Date.now();
  if (cache && now - cache.at < 10 * 60 * 1000) return cache.v;
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 4000) : null;
    const r = await (fetchFn || fetch)(URL_, { headers: { Accept: 'application/geo+json, application/json' }, signal: ctl ? ctl.signal : undefined });
    if (t) clearTimeout(t);
    if (!r.ok) return null;
    const v = parse(await r.json());
    if (v) cache = { at: now, v };
    return v;
  } catch (e) { return null; }
}
module.exports = { getWeather, parse };
