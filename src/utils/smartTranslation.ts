import { Language } from '@/i18n/translations';

// Simple translation service using common tea terminology
export class SmartTranslationService {
  
  // Tea-specific terminology translations
  private static teaTerminology: Record<Language, Record<string, string>> = {
    EN: {
      // Keep English as base
    },
    EST: {
      'premium': 'premium',
      'japanese': 'jaapani',
      'green tea': 'roheline tee',
      'tea': 'tee',
      'delicate': 'delikaatne',
      'flavor': 'maitse',
      'fresh': 'värske',
      'organic': 'orgaaniline',
      'high quality': 'kõrgekvaliteediline',
      'traditional': 'traditsiooniline',
      'ceremonial': 'tseremoniaal',
      'smooth': 'sile',
      'rich': 'rikas',
      'creamy': 'kreemjas',
      'sweet': 'magus',
      'nutty': 'pähkline',
      'roasted': 'röstitud',
      'mild': 'leebe',
      'refreshing': 'värsendav',
      'vibrant': 'elav',
      'grassy': 'roheline',
      'vegetal': 'taimne',
      'umami': 'umami',
      'aroma': 'aromm',
      'leaves': 'lehed',
      'blend': 'segu',
      'harvest': 'lõikus',
      'spring': 'kevad',
      'first flush': 'esimene lõikus',
      'shade grown': 'varju all kasvatatud',
      'steamed': 'aurutatud',
      'pan fired': 'pannis röstitud',
      'with': 'koos',
      'and': 'ja',
      'from': 'alates',
      'perfect for': 'sobilik',
      'ideal': 'ideaalne',
      'excellent': 'suurepärane',
      'amazing': 'hämmastav',
      'wonderful': 'imeline',
      'beautiful': 'ilus',
      'authentic': 'autentne',
      'genuine': 'ehtne',
      'pure': 'puhas',
      'natural': 'loomulik'
    },
    RU: {
      'premium': 'премиальный',
      'japanese': 'японский',
      'green tea': 'зеленый чай',
      'tea': 'чай',
      'delicate': 'деликатный',
      'flavor': 'вкус',
      'fresh': 'свежий',
      'organic': 'органический',
      'high quality': 'высококачественный',
      'traditional': 'традиционный',
      'ceremonial': 'церемониальный',
      'smooth': 'гладкий',
      'rich': 'насыщенный',
      'creamy': 'кремовый',
      'sweet': 'сладкий',
      'nutty': 'ореховый',
      'roasted': 'обжаренный',
      'mild': 'мягкий',
      'refreshing': 'освежающий',
      'vibrant': 'яркий',
      'grassy': 'травянистый',
      'vegetal': 'растительный',
      'umami': 'умами',
      'aroma': 'аромат',
      'leaves': 'листья',
      'blend': 'смесь',
      'harvest': 'урожай',
      'spring': 'весенний',
      'first flush': 'первый сбор',
      'shade grown': 'выращенный в тени',
      'steamed': 'пропаренный',
      'pan fired': 'обжаренный на сковороде',
      'with': 'с',
      'and': 'и',
      'from': 'из',
      'perfect for': 'идеален для',
      'ideal': 'идеальный',
      'excellent': 'превосходный',
      'amazing': 'удивительный',
      'wonderful': 'замечательный',
      'beautiful': 'красивый',
      'authentic': 'аутентичный',
      'genuine': 'настоящий',
      'pure': 'чистый',
      'natural': 'натуральный'
    }
  };

  // Complete phrase translations for common tea descriptions
  private static phraseTranslations: Record<Language, Record<string, string>> = {
    EN: {},
    EST: {
      'A premium Japanese green tea with a delicate flavor': 'Premium jaapani roheline tee delikaatse maitsega',
      'Traditional powdered green tea used in tea ceremony': 'Traditsiooniline pulber roheline tee teeseremoonial kasutamiseks',
      'Finest shade-grown green tea with umami richness': 'Parim varju all kasvatatud roheline tee umami rikkusega',
      'Roasted green tea with nutty aroma': 'Röstitud roheline tee pähklise aromiga',
      'Green tea mixed with roasted rice': 'Roheline tee segatud röstitud riisiga',
      'First flush spring tea, fresh and vibrant': 'Esimese lõikuse kevadtee, värske ja elav',
      'Everyday green tea, mild and refreshing': 'Igapäevane roheline tee, leebe ja värsendav',
      'High quality organic green tea': 'Kõrgekvaliteediline orgaaniline roheline tee',
      'Smooth and grassy with sweet notes': 'Sile ja roheline magusate nootidega',
      'Rich and creamy texture': 'Rikas ja kreemjas tekstuur',
      'Perfect for daily drinking': 'Sobilik igapäevaseks joomiseks',
      'Excellent for beginners': 'Suurepärane algajatele'
    },
    RU: {
      'A premium Japanese green tea with a delicate flavor': 'Премиальный японский зеленый чай с деликатным вкусом',
      'Traditional powdered green tea used in tea ceremony': 'Традиционный порошковый зеленый чай для чайной церемонии',
      'Finest shade-grown green tea with umami richness': 'Лучший зеленый чай, выращенный в тени, с богатым вкусом умами',
      'Roasted green tea with nutty aroma': 'Обжаренный зеленый чай с ореховым ароматом',
      'Green tea mixed with roasted rice': 'Зеленый чай, смешанный с обжаренным рисом',
      'First flush spring tea, fresh and vibrant': 'Весенний чай первого сбора, свежий и яркий',
      'Everyday green tea, mild and refreshing': 'Повседневный зеленый чай, мягкий и освежающий',
      'High quality organic green tea': 'Высококачественный органический зеленый чай',
      'Smooth and grassy with sweet notes': 'Гладкий и травянистый со сладкими нотами',
      'Rich and creamy texture': 'Насыщенная и кремовая текстура',
      'Perfect for daily drinking': 'Идеален для ежедневного употребления',
      'Excellent for beginners': 'Превосходен для начинающих'
    }
  };

  public static translateDescription(text: string, targetLanguage: Language): string {
    if (!text || targetLanguage === 'EN') return text;

    const cleanText = text.trim();
    
    // First try exact phrase match
    const phraseTranslations = this.phraseTranslations[targetLanguage];
    if (phraseTranslations && phraseTranslations[cleanText]) {
      return phraseTranslations[cleanText];
    }

    // Then try word-by-word translation
    const terminology = this.teaTerminology[targetLanguage];
    if (!terminology) return text;

    let translatedText = cleanText;
    
    // Sort terms by length (longest first) to avoid partial matches
    const sortedTerms = Object.entries(terminology).sort((a, b) => b[0].length - a[0].length);
    
    for (const [english, translated] of sortedTerms) {
      const regex = new RegExp(`\\b${english}\\b`, 'gi');
      translatedText = translatedText.replace(regex, translated);
    }

    return translatedText;
  }

  // Generate description suggestions based on language
  public static getDescriptionSuggestions(language: Language): string[] {
    const suggestions = {
      EN: [
        'Premium Japanese green tea with delicate flavor',
        'Traditional ceremonial grade matcha powder',
        'Organic shade-grown green tea with umami richness', 
        'Roasted green tea with nutty aroma',
        'Fresh spring harvest with vibrant taste',
        'Mild everyday green tea, perfect for beginners',
        'Rich and creamy texture with sweet notes'
      ],
      EST: [
        'Premium jaapani roheline tee delikaatse maitsega',
        'Traditsiooniline tseremoniaal kvaliteedi matcha pulber',
        'Orgaaniline varju all kasvatatud roheline tee umami rikkusega',
        'Röstitud roheline tee pähklise aromiga', 
        'Värske kevadlõikus elava maitsega',
        'Leebe igapäevane roheline tee, sobilik algajatele',
        'Rikas ja kreemjas tekstuur magusate nootidega'
      ],
      RU: [
        'Премиальный японский зеленый чай с деликатным вкусом',
        'Традиционный церемониальный матча порошок',
        'Органический зеленый чай, выращенный в тени, с богатым вкусом умами',
        'Обжаренный зеленый чай с ореховым ароматом',
        'Свежий весенний урожай с ярким вкусом', 
        'Мягкий повседневный зеленый чай, идеален для начинающих',
        'Насыщенная и кремовая текстура со сладкими нотами'
      ]
    };

    return suggestions[language] || suggestions.EN;
  }
}