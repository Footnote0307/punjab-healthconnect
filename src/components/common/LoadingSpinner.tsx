import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';

interface LoadingSpinnerProps {
  message?: string;
  size?: 'small' | 'large';
  color?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message,
  size = 'large',
  color = '#6200ea'
}) => {
  const { t } = useTranslation();
  
  return (
    <View style={styles.container}>
      <ActivityIndicator 
        size={size} 
        color={color}
        style={styles.spinner}
      />
      <Text variant="bodyMedium" style={styles.text}>
        {message || t('common.loading')}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  spinner: {
    marginBottom: 16,
  },
  text: {
    textAlign: 'center',
    color: '#666',
  },
});
