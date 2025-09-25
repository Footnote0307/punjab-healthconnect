import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

// Punjab Government Colors
export const Colors = {
  primary: '#6200ea', // Punjab Government Purple
  primaryVariant: '#3700b3',
  secondary: '#03dac6',
  secondaryVariant: '#018786',
  background: '#ffffff',
  surface: '#ffffff',
  error: '#b00020',
  onPrimary: '#ffffff',
  onSecondary: '#000000',
  onBackground: '#000000',
  onSurface: '#000000',
  onError: '#ffffff',
  
  // Healthcare specific colors
  success: '#4caf50',
  warning: '#ff9800',
  info: '#2196f3',
  
  // Status colors
  emergency: '#d32f2f',
  high: '#ff9800',
  medium: '#ffc107',
  low: '#4caf50',
  
  // Text colors
  textPrimary: '#212121',
  textSecondary: '#757575',
  textHint: '#9e9e9e',
  
  // Background variations
  backgroundLight: '#f5f5f5',
  backgroundDark: '#303030',
  
  // Border colors
  border: '#e0e0e0',
  borderLight: '#f0f0f0',
  
  // Punjab specific
  punjabOrange: '#ff6d00',
  punjabGreen: '#388e3c',
  punjabBlue: '#1976d2',
};

// Light Theme
export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: Colors.primary,
    primaryContainer: Colors.primaryVariant,
    secondary: Colors.secondary,
    secondaryContainer: Colors.secondaryVariant,
    tertiary: Colors.punjabOrange,
    surface: Colors.surface,
    background: Colors.background,
    error: Colors.error,
    onPrimary: Colors.onPrimary,
    onSecondary: Colors.onSecondary,
    onSurface: Colors.onSurface,
    onBackground: Colors.onBackground,
    onError: Colors.onError,
  },
};

// Dark Theme
export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: Colors.primary,
    primaryContainer: Colors.primaryVariant,
    secondary: Colors.secondary,
    secondaryContainer: Colors.secondaryVariant,
    tertiary: Colors.punjabOrange,
    surface: Colors.backgroundDark,
    background: '#121212',
    error: Colors.error,
    onPrimary: Colors.onPrimary,
    onSecondary: Colors.onSecondary,
    onSurface: '#ffffff',
    onBackground: '#ffffff',
    onError: Colors.onError,
  },
};

// Export default theme (light)
export const theme = lightTheme;

// Color utility functions
export const getStatusColor = (severity: 'low' | 'medium' | 'high' | 'emergency'): string => {
  switch (severity) {
    case 'emergency':
      return Colors.emergency;
    case 'high':
      return Colors.high;
    case 'medium':
      return Colors.medium;
    case 'low':
      return Colors.low;
    default:
      return Colors.info;
  }
};

export const getRoleColor = (role: 'patient' | 'doctor' | 'pharmacist' | 'government_admin'): string => {
  switch (role) {
    case 'patient':
      return Colors.punjabBlue;
    case 'doctor':
      return Colors.punjabGreen;
    case 'pharmacist':
      return Colors.punjabOrange;
    case 'government_admin':
      return Colors.primary;
    default:
      return Colors.textSecondary;
  }
};
