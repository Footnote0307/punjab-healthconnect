import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Button, Text, Card } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { MaterialIcons } from '@expo/vector-icons';

import { biometricService } from '../../services/biometric';
import { useAuth } from '../../hooks/useAuth';

interface BiometricAuthProps {
  onSuccess: () => void;
  onFallback: () => void;
}

export const BiometricAuth: React.FC<BiometricAuthProps> = ({ onSuccess, onFallback }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [isSupported, setIsSupported] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [biometricTypes, setBiometricTypes] = useState<string[]>([]);

  useEffect(() => {
    checkBiometricSupport();
  }, []);

  const checkBiometricSupport = async () => {
    const supported = await biometricService.isBiometricSupported();
    const enrolled = await biometricService.isBiometricEnrolled();
    const types = await biometricService.getBiometricTypes();
    
    setIsSupported(supported);
    setIsEnrolled(enrolled);
    setBiometricTypes(types.map(type => type.toString()));
  };

  const handleBiometricAuth = async () => {
    if (!isSupported || !isEnrolled) {
      Alert.alert(
        t('auth.biometric.notAvailable'),
        t('auth.biometric.setupRequired'),
        [{ text: t('common.ok'), onPress: onFallback }]
      );
      return;
    }

    setIsLoading(true);
    const result = await biometricService.authenticate(t('auth.biometric.prompt'));
    
    if (result.success) {
      onSuccess();
    } else {
      Alert.alert(
        t('auth.biometric.failed'),
        result.error || t('auth.biometric.tryAgain'),
        [
          { text: t('common.tryAgain'), onPress: handleBiometricAuth },
          { text: t('auth.usePassword'), onPress: onFallback },
        ]
      );
    }
    setIsLoading(false);
  };

  const getBiometricIcon = () => {
    if (biometricTypes.includes('1')) return 'fingerprint'; // TouchID/Fingerprint
    if (biometricTypes.includes('2')) return 'face'; // FaceID
    return 'security';
  };

  return (
    <Card style={styles.container}>
      <Card.Content style={styles.content}>
        <MaterialIcons 
          name={getBiometricIcon() as any} 
          size={80} 
          color="#6200ea" 
          style={styles.icon} 
        />
        <Text variant="headlineSmall" style={styles.title}>
          {t('auth.biometric.title')}
        </Text>
        <Text variant="bodyMedium" style={styles.description}>
          {t('auth.biometric.description')}
        </Text>
      </Card.Content>
      <Card.Actions style={styles.actions}>
        <Button 
          mode="outlined" 
          onPress={onFallback}
          style={styles.button}
        >
          {t('auth.usePassword')}
        </Button>
        <Button 
          mode="contained" 
          onPress={handleBiometricAuth}
          loading={isLoading}
          disabled={!isSupported || !isEnrolled}
          style={styles.button}
        >
          {t('auth.biometric.authenticate')}
        </Button>
      </Card.Actions>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 20,
    elevation: 4,
  },
  content: {
    alignItems: 'center',
    padding: 30,
  },
  icon: {
    marginBottom: 20,
  },
  title: {
    marginBottom: 10,
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    marginBottom: 20,
  },
  actions: {
    justifyContent: 'space-around',
    padding: 20,
  },
  button: {
    minWidth: 120,
  },
});
