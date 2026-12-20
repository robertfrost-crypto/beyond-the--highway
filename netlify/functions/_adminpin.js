// Checks the admin PIN against the database (the PIN itself is never stored in the code).
const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
async function pinOk(pin) {
  try {
    const r = await fetch(`${SB}/rest/v1/rpc/bth_pin_ok`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_pin: String(pin || '') })
    });
    if (!r.ok) return false;
    return (await r.json()) === true;
  } catch (e) { return false; }
}
module.exports = { pinOk };
