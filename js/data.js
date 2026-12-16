// ---- Brickform data layer (Supabase) ----
const SUPABASE_URL = 'https://aysbeobsgmaglrywozhs.supabase.co';
const SUPABASE_KEY = 'sb_publishable__rRAHuSEtqDTtBoqZR6oMg_f92O4Nup';
const ADMIN_EMAIL = 'dben61168@gmail.com';
window.sb = (window.supabase && window.supabase.createClient) ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

// Shown only until the SQL has been run or if Supabase cannot be reached.
const SAMPLE = [
  { id: 's1', title: '4-bedroom detached duplex', location: 'Magodo Brooks GRA, Lagos', price: '₦220,000,000', bedrooms: 4, bathrooms: 5, status: 'For sale', image_url: 'images/house-1.jpg', description: 'Sample listing.' },
  { id: 's2', title: '3-bedroom town house', location: 'Magodo Phase 1, Lagos', price: '₦145,000,000', bedrooms: 3, bathrooms: 3, status: 'For sale', image_url: 'images/house-2.jpg', description: 'Sample listing.' },
  { id: 's3', title: '2-bedroom apartment', location: 'Opebi, Ikeja, Lagos', price: '₦3,500,000 a year', bedrooms: 2, bathrooms: 2, status: 'For lease', image_url: 'images/house-2.jpg', description: 'Sample listing.' }
];

async function getProperties(o = {}) {
  if (!sb) return SAMPLE.slice(0, o.limit || 99);
  let q = sb.from('properties').select('*').eq('published', true).order('featured', { ascending: false }).order('created_at', { ascending: false });
  if (o.limit) q = q.limit(o.limit);
  const { data, error } = await q;
  if (error) { console.warn(error.message); return SAMPLE.slice(0, o.limit || 99); }
  return data;
}
async function getProperty(id) {
  if (sb && !String(id).startsWith('s')) { const { data } = await sb.from('properties').select('*').eq('id', id).maybeSingle(); if (data) return data; }
  return SAMPLE.find(p => p.id === id) || null;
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
