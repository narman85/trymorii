import { Language } from '@/i18n/translations';

// Simple product content translation mappings
export const productTranslations: Record<Language, Record<string, string>> = {
  EN: {
    // Product names
    "Sencha": "Sencha",
    "Matcha": "Matcha", 
    "Gyokuro": "Gyokuro",
    "Hojicha": "Hojicha",
    "Genmaicha": "Genmaicha",
    "Kukicha": "Kukicha",
    "Shincha": "Shincha",
    "Bancha": "Bancha",
    
    // Common descriptions
    "A premium Japanese green tea with a delicate flavor": "A premium Japanese green tea with a delicate flavor",
    "Traditional powdered green tea used in tea ceremony": "Traditional powdered green tea used in tea ceremony",
    "Finest shade-grown green tea with umami richness": "Finest shade-grown green tea with umami richness",
    "Roasted green tea with nutty aroma": "Roasted green tea with nutty aroma",
    "Green tea mixed with roasted rice": "Green tea mixed with roasted rice",
    "Twig tea with mild, sweet flavor": "Twig tea with mild, sweet flavor",
    "First flush spring tea, fresh and vibrant": "First flush spring tea, fresh and vibrant",
    "Everyday green tea, mild and refreshing": "Everyday green tea, mild and refreshing",
    
    // Generic terms
    "Premium Japanese Tea": "Premium Japanese Tea",
    "High Quality Green Tea": "High Quality Green Tea", 
    "Organic Tea": "Organic Tea",
    "Japanese Green Tea": "Japanese Green Tea",
    
    // Taste descriptions
    "Smooth and grassy": "Smooth and grassy",
    "Rich and creamy": "Rich and creamy", 
    "Sweet and umami": "Sweet and umami",
    "Nutty and roasted": "Nutty and roasted",
    "Fresh and vegetal": "Fresh and vegetal",
    "Delicate and refreshing": "Delicate and refreshing",
  },
  
  EST: {
    // Product names (keep original + Estonian description)
    "Sencha": "Sencha",
    "Matcha": "Matcha",
    "Gyokuro": "Gyokuro", 
    "Hojicha": "Hojicha",
    "Genmaicha": "Genmaicha",
    "Kukicha": "Kukicha",
    "Shincha": "Shincha",
    "Bancha": "Bancha",
    
    // Descriptions in Estonian
    "A premium Japanese green tea with a delicate flavor": "Premium Jaapani roheline tee delikaatse maitsega",
    "Traditional powdered green tea used in tea ceremony": "Traditsiooniline pulbrirohelise tee teeseremoonial kasutamiseks",
    "Finest shade-grown green tea with umami richness": "Parim varju all kasvatatud roheline tee umami rikkusega", 
    "Roasted green tea with nutty aroma": "Röstitud roheline tee pähklise aromiga",
    "Green tea mixed with roasted rice": "Roheline tee segatud röstitud riisiga",
    "Twig tea with mild, sweet flavor": "Okste tee leebe, magusa maitsega",
    "First flush spring tea, fresh and vibrant": "Esimese lõikuse kevadtee, värske ja elav",
    "Everyday green tea, mild and refreshing": "Igapäevane roheline tee, leebe ja värsendav",
    
    // Generic terms
    "Premium Japanese Tea": "Premium Jaapani Tee",
    "High Quality Green Tea": "Kõrgekvaliteediline Roheline Tee",
    "Organic Tea": "Orgaaniline Tee", 
    "Japanese Green Tea": "Jaapani Roheline Tee",
    
    // Taste descriptions
    "Smooth and grassy": "Sile ja roheline",
    "Rich and creamy": "Rikas ja kreemjas",
    "Sweet and umami": "Magus ja umami", 
    "Nutty and roasted": "Pähkline ja röstitud",
    "Fresh and vegetal": "Värske ja taimne",
    "Delicate and refreshing": "Delikaatne ja värsendav",
  },
  
  RU: {
    // Product names (keep original + Russian description)
    "Sencha": "Сенча",
    "Matcha": "Матча",
    "Gyokuro": "Гёкуро",
    "Hojicha": "Ходзича", 
    "Genmaicha": "Генмайча",
    "Kukicha": "Кукича",
    "Shincha": "Синча",
    "Bancha": "Банча",
    
    // Descriptions in Russian
    "A premium Japanese green tea with a delicate flavor": "Премиальный японский зеленый чай с деликатным вкусом",
    "Traditional powdered green tea used in tea ceremony": "Традиционный порошковый зеленый чай для чайной церемонии",
    "Finest shade-grown green tea with umami richness": "Лучший зеленый чай, выращенный в тени, с богатым вкусом умами",
    "Roasted green tea with nutty aroma": "Обжаренный зеленый чай с ореховым ароматом",
    "Green tea mixed with roasted rice": "Зеленый чай, смешанный с обжаренным рисом", 
    "Twig tea with mild, sweet flavor": "Чай из веточек с мягким, сладким вкусом",
    "First flush spring tea, fresh and vibrant": "Весенний чай первого сбора, свежий и яркий",
    "Everyday green tea, mild and refreshing": "Повседневный зеленый чай, мягкий и освежающий",
    
    // Generic terms
    "Premium Japanese Tea": "Премиальный Японский Чай",
    "High Quality Green Tea": "Высококачественный Зеленый Чай",
    "Organic Tea": "Органический Чай",
    "Japanese Green Tea": "Японский Зеленый Чай",
    
    // Taste descriptions  
    "Smooth and grassy": "Гладкий и травянистый",
    "Rich and creamy": "Насыщенный и кремовый",
    "Sweet and umami": "Сладкий с умами",
    "Nutty and roasted": "Ореховый и обжаренный", 
    "Fresh and vegetal": "Свежий и растительный",
    "Delicate and refreshing": "Деликатный и освежающий",
  }
};

// Function to translate product content
export const translateProductContent = (text: string, language: Language): string => {
  if (!text || language === 'EN') return text;
  
  const translations = productTranslations[language];
  if (!translations) return text;
  
  // First, clean the text
  const cleanText = text.trim();
  
  // Direct translation lookup (exact match)
  const directTranslation = translations[cleanText];
  if (directTranslation && directTranslation !== cleanText) {
    console.log(`Direct translation found: "${cleanText}" -> "${directTranslation}"`);
    return directTranslation;
  }
  
  // Partial/fuzzy translation for compound descriptions
  let translatedText = cleanText;
  Object.entries(translations).forEach(([original, translated]) => {
    if (original !== translated) {
      // Case insensitive partial match
      const regex = new RegExp(original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      if (regex.test(translatedText)) {
        translatedText = translatedText.replace(regex, translated);
        console.log(`Partial translation: "${original}" -> "${translated}" in text: "${cleanText}"`);
      }
    }
  });
  
  // If no translation found, try common generic translations
  if (translatedText === cleanText) {
    // Generic fallbacks for common words
    if (language === 'EST') {
      translatedText = translatedText
        .replace(/premium/gi, 'premium')
        .replace(/japanese/gi, 'jaapani')
        .replace(/green tea/gi, 'roheline tee')
        .replace(/tea/gi, 'tee')
        .replace(/delicate/gi, 'delikaatne')
        .replace(/flavor/gi, 'maitse')
        .replace(/fresh/gi, 'värske');
    } else if (language === 'RU') {
      translatedText = translatedText
        .replace(/premium/gi, 'премиальный')
        .replace(/japanese/gi, 'японский')
        .replace(/green tea/gi, 'зеленый чай')
        .replace(/tea/gi, 'чай')
        .replace(/delicate/gi, 'деликатный')
        .replace(/flavor/gi, 'вкус')
        .replace(/fresh/gi, 'свежий');
    }
    
    if (translatedText !== cleanText) {
      console.log(`Generic translation applied: "${cleanText}" -> "${translatedText}"`);
    }
  }
  
  return translatedText;
};