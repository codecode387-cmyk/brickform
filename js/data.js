// ---- Brickform data layer (Supabase) ----
const SUPABASE_URL = 'https://aysbeobsgmaglrywozhs.supabase.co';
const SUPABASE_KEY = 'sb_publishable__rRAHuSEtqDTtBoqZR6oMg_f92O4Nup';
const ADMIN_EMAILS = ['dben61168@gmail.com', 'ikezuechi@gmail.com'];
window.sb = (window.supabase && window.supabase.createClient) ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

async function getProperties(o = {}) {
  if (!sb) return [];
  let q = sb.from('properties').select('*').eq('published', true).order('created_at', { ascending: false });
  if (o.limit) q = q.limit(o.limit);
  const { data, error } = await q;
  if (error) { console.warn(error.message); return []; }
  return data || [];
}
async function getProperty(id) {
  if (!sb) return null;
  const { data } = await sb.from('properties').select('*').eq('id', id).eq('published', true).maybeSingle();
  return data;
}
async function getPosts() {
  if (!sb) return [];
  const { data, error } = await sb.from('posts').select('id,title,slug,excerpt,cover_url,created_at').eq('published', true).order('created_at', { ascending: false });
  if (error) { console.warn(error.message); return []; }
  return data;
}
async function getPost(slug) {
  if (!sb) return null;
  const { data } = await sb.from('posts').select('*').eq('slug', slug).eq('published', true).maybeSingle();
  return data;
}
async function submitEnquiry(d) {
  if (!sb) throw new Error('offline');
  const { error } = await sb.from('enquiries').insert(d);
  if (error) throw error;
}
