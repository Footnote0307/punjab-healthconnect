import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  TextInput,
  Button,
  Text,
  Divider,
} from 'react-native-paper';
import { useTranslation } from 'react-i18next';

import { useAuth } from '../../hooks/useAuth';
import { useBiometric } from '../../hooks/useBiometric';
import { BiometricAuth } from '../../components/auth/BiometricAuth';

const LoginScreen: React.FC = () => {
  const { t } = useTranslation();
  const { signIn, signInWithBiometric, isBiometricEnabled } = useAuth();
  const { isSupported, isEnrolled } = useBiometric();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showBiometric, setShowBiometric] = useState(
    isBiometricEnabled && isSupported && isEnrolled
  );

  const handleEmailSignIn = async () => {
    if (!email || !password) {
      Alert.alert(t('auth.error'), t('auth.fillAllFields'));
      return;
    }

    setLoading(true);
    const result = await signIn(email, password);
    
    if (!result.success) {
      Alert.alert(t('auth.signInFailed'), result.error);
    }
    
    setLoading(false);
  };

  const handleBiometricSignIn = async () => {
    const result = await signInWithBiometric();
    
    if (!result.success) {
      Alert.alert(t('auth.biometric.failed'), result.error);
      setShowBiometric(false); // Fall back to password
    }
  };

  if (showBiometric) {
    return (
      <View style={styles.container}>
        <BiometricAuth
          onSuccess={handleBiometricSignIn}
          onFallback={() => setShowBiometric(false)}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.title}>
              {t('auth.welcome')}
            </Title>
            
            <TextInput
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              disabled={loading}
            />
            
            <TextInput
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
              disabled={loading}
            />
            
            <Button
              mode="contained"
              onPress={handleEmailSignIn}
              loading={loading}
              disabled={loading}
              style={styles.button}
            >
              {t('auth.signIn')}
            </Button>
            
            {isBiometricEnabled && (
              <>
                <Divider style={styles.divider} />
                <Button
                  mode="outlined"
                  onPress={() => setShowBiometric(true)}
                  style={styles.button}
                  icon="fingerprint"
                >
                  {t('auth.biometric.authenticate')}
                </Button>
              </>
            )}
          </Card.Content>
        </Card>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    elevation: 4,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
    fontSize: 24,
  },
  input: {
    marginBottom: 12,
  },
  button: {
    marginTop: 12,
  },
  divider: {
    marginVertical: 16,
  },
});

export default LoginScreen;
