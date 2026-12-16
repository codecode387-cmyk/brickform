Brickform website - separate pages

Pages: index.html, about.html, services.html, properties.html, projects.html, contact.html, privacy.html, terms.html
Shared files: css/style.css, js/main.js, js/data.js, images/

Supabase: edit only js/data.js.
- getProperties() feeds the featured properties on index.html and the list on properties.html.
- submitEnquiry() handles the form on contact.html.
Both have commented Supabase examples. Load the Supabase client script in each page before js/data.js.

Sample content to replace: the property listings, the testimonials (index.html, about.html), the footer social links, and the privacy/terms text.
