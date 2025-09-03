-- Update product descriptions with proper tea descriptions
UPDATE products SET 
  description = 'A premium Japanese green tea with a delicate flavor and smooth texture. Perfect for daily drinking and excellent for beginners.',
  short_description = 'Premium Japanese green tea with delicate flavor'
WHERE name LIKE '%Sencha%' OR name LIKE '%Green Tea%' OR id = '1';

UPDATE products SET 
  description = 'Traditional ceremonial grade matcha powder made from shade-grown green tea leaves. Rich and creamy texture with umami richness.',
  short_description = 'Traditional ceremonial grade matcha powder'
WHERE name LIKE '%Matcha%' OR id = '2';

UPDATE products SET 
  description = 'Roasted green tea with nutty aroma and mild refreshing taste. Green tea mixed with roasted rice for a unique flavor profile.',
  short_description = 'Roasted green tea with nutty aroma'
WHERE name LIKE '%Genmaicha%' OR name LIKE '%Rice%' OR id = '3';

UPDATE products SET 
  description = 'High quality organic green tea with fresh and vibrant taste. First flush spring tea with natural sweetness.',
  short_description = 'High quality organic green tea'
WHERE name LIKE '%Organic%' OR id = '4';

UPDATE products SET 
  description = 'Finest shade-grown green tea with umami richness and smooth grassy flavor. Authentic Japanese tea with beautiful aroma.',
  short_description = 'Finest shade-grown green tea with umami richness'
WHERE id = '5';