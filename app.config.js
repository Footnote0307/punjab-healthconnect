import 'dotenv/config';

export default {
  expo: {
    name: "Punjab HealthConnect",
    slug: "punjab-healthconnect",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.punjabgov.healthconnect",
      infoPlist: {
        NSFaceIDUsageDescription: "This app uses Face ID for secure authentication",
        NSLocationWhenInUseUsageDescription: "This app needs location access to find nearby pharmacies",
        NSLocationAlwaysUsageDescription: "This app needs location access to find nearby pharmacies",
        NSCameraUsageDescription: "This app needs camera access for telemedicine consultations",
        NSMicrophoneUsageDescription: "This app needs microphone access for telemedicine consultations"
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.punjabgov.healthconnect",
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "CAMERA",
        "RECORD_AUDIO",
        "USE_FINGERPRINT",
        "USE_BIOMETRIC"
      ]
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission: "Allow Punjab HealthConnect to use your location to find nearby healthcare services."
        }
      ],
      [
        "expo-local-authentication",
        {
          faceIDPermission: "Allow Punjab HealthConnect to use Face ID for secure authentication."
        }
      ],
      [
        "expo-notifications",
        {
          icon: "./assets/notification-icon.png",
          color: "#ffffff",
          defaultChannel: "default"
        }
      ],
      [
        "expo-camera",
        {
          cameraPermission: "Allow Punjab HealthConnect to access your camera for telemedicine consultations."
        }
      ]
    ],
    extra: {
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
      endlessMedicalApiUrl: process.env.EXPO_PUBLIC_ENDLESS_MEDICAL_API_URL,
      eas: {
        projectId: "your-eas-project-id"
      }
    },
    updates: {
      fallbackToCacheTimeout: 0
    },
    runtimeVersion: {
      policy: "sdkVersion"
    }
  }
};
