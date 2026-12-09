// A listing's "source" link is often a directory or tourism page (fmwb.ca, a delivery app) that sends visitors in a circle.
// Researched links for the business itself live in the bth_content key "business_links": { "<normalized title>": { site, facebook, instagram, address, phone } }.
const SOURCE_ONLY = /(^|\.)(fmwb\.ca|skipthedishes\.com|ubereats\.com|doordash\.com|tripadvisor\.[a-z.]+|yelp\.[a-z.]+|yellowpages\.ca|google\.[a-z.]+|goo\.gl|wikipedia\.org|exploringalberta\.com|travelalberta\.com|restaurantji\.com|opentable\.[a-z.]+)$/i;
function host(u) { try { return new URL(String(u)).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } }
const isFb = u => /(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host(u));
const isIg = u => /(^|\.)instagram\.com$/.test(host(u));
const web = u => /^https?:\/\//i.test(String(u || '')) ? String(u).trim() : '';
// item: the listing (its website is the source link). L: the researched entry for it, or undefined.
function resolve(item, L) {
  L = L || {};
  const src = web(item && item.website);
  const own = src && !SOURCE_ONLY.test(host(src)) && !isFb(src) && !isIg(src) ? src : '';
  return {
    source: src, sourceOnly: !!src && !own && !isFb(src) && !isIg(src),
    site: web(L.site) || own,
    facebook: web(L.facebook) || (isFb(src) ? src : ''),
    instagram: web(L.instagram) || (isIg(src) ? src : ''),
    address: String(L.address || '').trim(), phone: String(L.phone || '').trim()
  };
}
// Same rule the directory uses to match a listing by title, so a business_links key is the title run through this.
function key(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, ' ').replace(/&/g, ' and ').replace(/['\u2019]/g, '')
    .replace(/\bthe\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
}
module.exports = { SOURCE_ONLY, host, resolve, key };
