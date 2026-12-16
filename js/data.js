// ---- Brickform data layer ----
// Everything the site reads or writes goes through the two functions below.
// When you add Supabase, change only these two functions.

const PROPERTIES = [
  { title: '4-bedroom detached duplex', location: 'Magodo Brooks GRA, Lagos', price: '₦220,000,000', bedrooms: 4, status: 'For sale', image: 'images/house-1.jpg' },
  { title: '3-bedroom town house', location: 'Magodo Phase 1, Lagos', price: '₦145,000,000', bedrooms: 3, status: 'For sale', image: 'images/house-2.jpg' },
  { title: '2-bedroom apartment', location: 'Opebi, Ikeja, Lagos', price: '₦3,500,000 a year', bedrooms: 2, status: 'For lease', image: 'images/house-2.jpg' },
  { title: '5-bedroom contemporary home', location: 'Lekki, Lagos', price: '₦380,000,000', bedrooms: 5, status: 'For sale', image: 'images/hero.jpg' },
  { title: '3-bedroom bungalow', location: 'GRA, Ilaro, Ogun State', price: '₦65,000,000', bedrooms: 3, status: 'For sale', image: 'images/house-1.jpg' },
  { title: '2-bedroom serviced apartment', location: 'Alpha Beach, Lagos', price: '₦6,000,000 a year', bedrooms: 2, status: 'For lease', image: 'images/house-2.jpg' }
];

// Used by index.html (featured) and properties.html (full list).
async function getProperties() {
  // Supabase later:
  // const { data, error } = await supabase.from('properties').select('*').order('created_at', { ascending: false });
  // if (error) throw error;
  // return data;   // columns: title, location, price, bedrooms, status, image
  return PROPERTIES;
}

// Used by the form on contact.html. d = { name, phone, email, interest, message }
async function submitEnquiry(d) {
  // Supabase later:
  // const { error } = await supabase.from('enquiries').insert(d);
  // if (error) throw error;
  // return;
  const a = document.createElement('a');
  a.href = 'mailto:brickformng@gmail.com?subject=' + encodeURIComponent('Enquiry: ' + d.interest) +
    '&body=' + encodeURIComponent('Name: ' + d.name + '\nPhone: ' + d.phone + '\nEmail: ' + d.email + '\n\n' + d.message);
  a.click();
}
