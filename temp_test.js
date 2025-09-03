console.log('Fetching products...'); fetch('https://cc4900e9.tea-store-frontend.pages.dev/api/products').then(r=>r.json()).then(d=>console.log('Products:', d)).catch(e=>console.log('Error:', e));
