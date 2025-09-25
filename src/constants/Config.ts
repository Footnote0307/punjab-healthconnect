import Constants from 'expo-constants';

export const SUPABASE_CONFIG = {
  url: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
  anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
};

export const API_ENDPOINTS = {
  SYMPTOM_CHECKER: 'https://api.endlessmedical.com/v1',
  PHARMACY_FINDER: 'https://overpass-api.de/api/interpreter',
  MAPS_TILE: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
};

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
];

export const BIOMETRIC_CONFIG = {
  promptMessage: 'Authenticate with biometric',
  cancelButtonText: 'Use Password',
  disableDeviceFallback: false,
  fallbackPromptMessage: 'Use Password Authentication',
};

export const JITSI_CONFIG = {
  serverURL: 'https://meet.jit.si',
  room: 'punjab-healthconnect-',
  subject: 'Telemedicine Consultation',
  configOverrides: {
    startWithAudioMuted: true,
    startWithVideoMuted: false,
    enableChat: true,
    enableSharedDocument: false,
  },
};
