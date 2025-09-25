import { useState, useEffect, useCallback } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { Alert } from 'react-native';

import { biometricService, BiometricResult } from '@/services/biometric';
import { useAuth } from '@/hooks/useAuth';

interface UseBiometricReturn {
  isSupported: boolean;
  isEnrolled: boolean;
  isEnabled: boolean;
  biometricTypes: LocalAuthentication.AuthenticationType[];
  loading: boolean;
  authenticate: (promptMessage?: string) => Promise<BiometricResult>;
  enable: () => Promise<{ success: boolean; error?: string }>;
  disable: () => Promise<void>;
  checkAvailability: () => Promise<void>;
  getBiometricTypeString: () => string;
}

export const useBiometric = (): UseBiometricReturn => {
  const { user, setupBiometric, removeBiometric, isBiometricEnabled } = useAuth();
  
  const [isSupported, setIsSupported] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [biometricTypes, setBiometricTypes] = useState<LocalAuthentication.AuthenticationType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAvailability();
  }, []);

  const checkAvailability = useCallback(async () => {
    try {
      setLoading(true);
      
      // Check hardware support
      const supported = await biometricService.isBiometricSupported();
      setIsSupported(supported);
      
      if (supported) {
        // Check if biometric is enrolled
        const enrolled = await biometricService.isBiometricEnrolled();
        setIsEnrolled(enrolled);
        
        // Get available biometric types
        const types = await biometricService.getBiometricTypes();
        setBiometricTypes(types);
      }
    } catch (error) {
      console.error('Biometric availability check error:', error);
      setIsSupported(false);
      setIsEnrolled(false);
      setBiometricTypes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const authenticate = useCallback(async (promptMessage?: string): Promise<BiometricResult> => {
    try {
      if (!isSupported) {
        return {
          success: false,
          error: 'Biometric authentication is not supported on this device'
        };
      }

      if (!isEnrolled) {
        return {
          success: false,
          error: 'No biometric data is enrolled on this device'
        };
      }

      const result = await biometricService.authenticate(promptMessage);
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Authentication error'
      };
    }
  }, [isSupported, isEnrolled]);

  const enable = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    try {
      if (!user) {
        return { success: false, error: 'User not authenticated' };
      }

      if (!isSupported) {
        return { 
          success: false, 
          error: 'Biometric authentication is not supported on this device' 
        };
      }

      if (!isEnrolled) {
        Alert.alert(
          'Setup Required',
          'Please set up biometric authentication (Face ID, Touch ID, or Fingerprint) in your device settings first.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Settings', 
              onPress: () => {
                // In a real app, you might want to deep link to settings
                LocalAuthentication.authenticateAsync();
              }
            }
          ]
        );
        return { 
          success: false, 
          error: 'Biometric authentication not set up on device' 
        };
      }

      // Use the auth context's setup method
      const result = await setupBiometric();
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to enable biometric';
      return { success: false, error: errorMessage };
    }
  }, [user, isSupported, isEnrolled, setupBiometric]);

  const disable = useCallback(async (): Promise<void> => {
    try {
      await removeBiometric();
      Alert.alert('Success', 'Biometric authentication has been disabled');
    } catch (error) {
      console.error('Disable biometric error:', error);
      Alert.alert('Error', 'Failed to disable biometric authentication');
    }
  }, [removeBiometric]);

  const getBiometricTypeString = useCallback((): string => {
    if (!isSupported || biometricTypes.length === 0) {
      return 'None';
    }

    const typeStrings = biometricTypes.map(type => {
      switch (type) {
        case LocalAuthentication.AuthenticationType.FINGERPRINT:
          return 'Fingerprint';
        case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
          return 'Face Recognition';
        case LocalAuthentication.AuthenticationType.IRIS:
          return 'Iris';
        default:
          return 'Biometric';
      }
    });

    return typeStrings.join(', ');
  }, [isSupported, biometricTypes]);

  return {
    isSupported,
    isEnrolled,
    isEnabled: isBiometricEnabled,
    biometricTypes,
    loading,
    authenticate,
    enable,
    disable,
    checkAvailability,
    getBiometricTypeString,
  };
};
