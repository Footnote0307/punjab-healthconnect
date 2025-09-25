import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { BIOMETRIC_CONFIG } from '@/constants/Config';


export interface BiometricResult {
  success: boolean;
  error?: string;
  biometricType?: LocalAuthentication.AuthenticationType[];
}

export const biometricService = {
  // Check if device supports biometrics
  isBiometricSupported: async (): Promise<boolean> => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    return compatible;
  },

  // Check if biometric records are enrolled
  isBiometricEnrolled: async (): Promise<boolean> => {
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    return enrolled;
  },

  // Get available biometric types
  getBiometricTypes: async (): Promise<LocalAuthentication.AuthenticationType[]> => {
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    return types;
  },

  // Authenticate with biometrics
  authenticate: async (promptMessage?: string): Promise<BiometricResult> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage || BIOMETRIC_CONFIG.promptMessage,
        cancelLabel: BIOMETRIC_CONFIG.cancelButtonText,
        disableDeviceFallback: BIOMETRIC_CONFIG.disableDeviceFallback,
        fallbackLabel: BIOMETRIC_CONFIG.fallbackPromptMessage,
      });

      if (result.success) {
        return { success: true };
      } else {
        return { 
          success: false, 
          error: result.error || 'Authentication failed' 
        };
      }
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Biometric authentication error' 
      };
    }
  },

  // Store biometric token securely
  storeBiometricToken: async (userId: string, token: string): Promise<void> => {
    await SecureStore.setItemAsync(`biometric_token_${userId}`, token, {
      requireAuthentication: true,
    });
  },

  // Retrieve biometric token
  getBiometricToken: async (userId: string): Promise<string | null> => {
    const token = await SecureStore.getItemAsync(`biometric_token_${userId}`, {
      requireAuthentication: true,
    });
    return token;
  },

  // Remove biometric token
  removeBiometricToken: async (userId: string): Promise<void> => {
    await SecureStore.deleteItemAsync(`biometric_token_${userId}`);
  },
};
