import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Translation files
import en from '../../assets/locales/en.json';
import hi from '../../assets/locales/hi.json';
import pa from '../../assets/locales/pa.json';

const LANGUAGE_DETECTOR = {
  type: 'languageDetector' as const,
  async: true,
  detect: async (callback: (lng: string) => void) => {
    try {
      const savedLanguage = await AsyncStorage.getItem('user-language');
      callback(savedLanguage || 'en');
    } catch (error) {
      console.error('Language detection error:', error);
      callback('en');
    }
  },
  init: () => {},
  cacheUserLanguage: async (lng: string) => {
    try {
      await AsyncStorage.setItem('user-language', lng);
    } catch (error) {
      console.error('Language caching error:', error);
    }
  },
};

i18next
  .use(LANGUAGE_DETECTOR)
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v3',
    fallbackLng: 'en',
    debug: false, // Set to true for development
    
    resources: {
      en: { 
        translation: en 
      },
      hi: { 
        translation: hi 
      },
      pa: { 
        translation: pa 
      },
    },
    
    interpolation: {
      escapeValue: false, // React already escapes values
    },
    
    react: {
      useSuspense: false, // Disable suspense for React Native
    },
    
    // Load synchronously to avoid loading screens
    lng: 'en',
    
    // Namespace configuration
    defaultNS: 'translation',
    ns: ['translation'],
  });

export default i18next;

// Language change utility
export const changeLanguage = async (language: 'en' | 'hi' | 'pa') => {
  try {
    await i18next.changeLanguage(language);
    await AsyncStorage.setItem('user-language', language);
  } catch (error) {
    console.error('Language change error:', error);
  }
};

// Get current language
export const getCurrentLanguage = (): string => {
  return i18next.language || 'en';
};

// Get available languages
export const getAvailableLanguages = () => [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
];
