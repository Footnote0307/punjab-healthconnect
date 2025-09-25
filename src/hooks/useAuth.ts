import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

import { supabase, authService, dbService } from '@/services/supabase';
import { biometricService } from '@/services/biometric';
import { UserProfile } from '@/types';


interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, userData: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  signInWithBiometric: () => Promise<{ success: boolean; error?: string }>;
  setupBiometric: () => Promise<{ success: boolean; error?: string }>;
  removeBiometric: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
  isBiometricEnabled: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);

  useEffect(() => {
    initializeAuth();
  }, []);

  useEffect(() => {
    if (user) {
      loadUserProfile();
      checkBiometricSetup();
    } else {
      setProfile(null);
      setIsBiometricEnabled(false);
    }
  }, [user]);

  const initializeAuth = async () => {
    try {
      // Get initial session
      const { data: { session: initialSession } } = await supabase.auth.getSession();
      setSession(initialSession);
      setUser(initialSession?.user ?? null);

      // Listen for auth changes
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        async (event, session) => {
          console.log('Auth event:', event);
          setSession(session);
          setUser(session?.user ?? null);
          
          if (event === 'SIGNED_OUT') {
            await handleSignOut();
          }
        }
      );

      return () => subscription.unsubscribe();
    } catch (error) {
      console.error('Auth initialization error:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await dbService.getProfile(user.id);
      if (error) {
        console.error('Profile loading error:', error);
        return;
      }
      setProfile(data);
    } catch (error) {
      console.error('Profile loading error:', error);
    }
  };

  const checkBiometricSetup = async () => {
    if (!user) return;

    try {
      const token = await biometricService.getBiometricToken(user.id);
      setIsBiometricEnabled(!!token);
    } catch (error) {
      console.error('Biometric check error:', error);
      setIsBiometricEnabled(false);
    }
  };

  const signIn = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setLoading(true);
      const { data, error } = await authService.signIn(email, password);
      
      if (error) {
        return { success: false, error: error.message };
      }

      if (data.user) {
        setUser(data.user);
        setSession(data.session);
        return { success: true };
      }

      return { success: false, error: 'Sign in failed' };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (
    email: string, 
    password: string, 
    userData: Partial<UserProfile>
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      setLoading(true);
      const { data, error } = await authService.signUp(email, password, userData);
      
      if (error) {
        return { success: false, error: error.message };
      }

      if (data.user) {
        // Profile will be created automatically by database trigger
        return { success: true };
      }

      return { success: false, error: 'Sign up failed' };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      setLoading(true);
      await authService.signOut();
      await handleSignOut();
    } catch (error) {
      console.error('Sign out error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async (): Promise<void> => {
    try {
      // Clear local storage
      await AsyncStorage.multiRemove([
        'user-language',
        'biometric_enabled',
        'last_sync',
      ]);
      
      // Clear biometric data if user exists
      if (user) {
        await biometricService.removeBiometricToken(user.id);
      }

      // Reset state
      setUser(null);
      setProfile(null);
      setSession(null);
      setIsBiometricEnabled(false);
    } catch (error) {
      console.error('Sign out cleanup error:', error);
    }
  };

  const signInWithBiometric = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      // Check if biometric is available
      const isSupported = await biometricService.isBiometricSupported();
      const isEnrolled = await biometricService.isBiometricEnrolled();
      
      if (!isSupported || !isEnrolled) {
        return { 
          success: false, 
          error: 'Biometric authentication is not available on this device' 
        };
      }

      // Get stored biometric token
      const storedCredentials = await AsyncStorage.getItem('biometric_credentials');
      if (!storedCredentials) {
        return { 
          success: false, 
          error: 'Biometric login not set up' 
        };
      }

      // Authenticate with biometric
      const biometricResult = await biometricService.authenticate(
        'Authenticate to sign in to Punjab HealthConnect'
      );

      if (!biometricResult.success) {
        return { 
          success: false, 
          error: biometricResult.error || 'Biometric authentication failed' 
        };
      }

      // Parse stored credentials and sign in
      const { email, encryptedPassword } = JSON.parse(storedCredentials);
      
      // In a real implementation, you'd decrypt the password here
      // For now, we'll use session restoration
      const { data: { session: storedSession } } = await supabase.auth.getSession();
      
      if (storedSession) {
        setSession(storedSession);
        setUser(storedSession.user);
        return { success: true };
      }

      return { 
        success: false, 
        error: 'Biometric session expired. Please sign in with password.' 
      };
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Biometric authentication error';
      return { success: false, error: errorMessage };
    }
  };

  const setupBiometric = async (): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      // Check if biometric is available
      const isSupported = await biometricService.isBiometricSupported();
      const isEnrolled = await biometricService.isBiometricEnrolled();
      
      if (!isSupported) {
        return { 
          success: false, 
          error: 'Biometric authentication is not supported on this device' 
        };
      }

      if (!isEnrolled) {
        return { 
          success: false, 
          error: 'Please set up biometric authentication in your device settings first' 
        };
      }

      // Authenticate to confirm biometric works
      const biometricResult = await biometricService.authenticate(
        'Authenticate to enable biometric login'
      );

      if (!biometricResult.success) {
        return { 
          success: false, 
          error: biometricResult.error || 'Biometric authentication failed' 
        };
      }

      // Store biometric token
      const token = `biometric_token_${user.id}_${Date.now()}`;
      await biometricService.storeBiometricToken(user.id, token);
      
      // Store credentials for biometric login (encrypted in real implementation)
      const credentials = {
        email: user.email,
        encryptedPassword: 'encrypted_password_placeholder', // Implement proper encryption
        userId: user.id
      };
      
      await AsyncStorage.setItem('biometric_credentials', JSON.stringify(credentials));
      setIsBiometricEnabled(true);

      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Setup biometric error';
      return { success: false, error: errorMessage };
    }
  };

  const removeBiometric = async (): Promise<void> => {
    if (!user) return;

    try {
      await biometricService.removeBiometricToken(user.id);
      await AsyncStorage.removeItem('biometric_credentials');
      setIsBiometricEnabled(false);
    } catch (error) {
      console.error('Remove biometric error:', error);
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      setLoading(true);
      const { data, error } = await dbService.updateProfile(user.id, updates);
      
      if (error) {
        return { success: false, error: error.message };
      }

      if (data && data[0]) {
        setProfile(data[0]);
        return { success: true };
      }

      return { success: false, error: 'Profile update failed' };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Profile update error';
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = async (): Promise<void> => {
    if (user) {
      await loadUserProfile();
    }
  };

  const value: AuthContextType = {
    user,
    profile,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    signInWithBiometric,
    setupBiometric,
    removeBiometric,
    updateProfile,
    refreshProfile,
    isBiometricEnabled,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
