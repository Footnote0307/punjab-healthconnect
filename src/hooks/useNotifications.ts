import { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { useAuth } from '@/hooks/useAuth';
import { dbService } from '@/services/supabase';


interface UseNotificationsReturn {
  expoPushToken: string | null;
  notifications: Notifications.Notification[];
  loading: boolean;
  requestPermissions: () => Promise<boolean>;
  sendNotification: (title: string, body: string, data?: any) => Promise<void>;
  clearNotifications: () => void;
  markAsRead: (notificationId: string) => Promise<void>;
}

export const useNotifications = (): UseNotificationsReturn => {
  const { user, updateProfile } = useAuth();
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notifications.Notification[]>([]);
  const [loading, setLoading] = useState(true);
  
  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();

  useEffect(() => {
    registerForPushNotificationsAsync();
    
    // Listen for incoming notifications
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setNotifications(prev => [notification, ...prev]);
    });

    // Listen for notification responses (when user taps notification)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification tapped:', response);
      // Handle notification tap here
    });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  const registerForPushNotificationsAsync = async () => {
    try {
      setLoading(true);
      
      if (!Device.isDevice) {
        console.log('Must use physical device for push notifications');
        setLoading(false);
        return;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        setLoading(false);
        return;
      }
      
      const token = (await Notifications.getExpoPushTokenAsync()).data;
      console.log('Expo push token:', token);
      setExpoPushToken(token);

      // Update user profile with push token
      if (user && token) {
        await updateProfile({ expo_push_token: token });
      }

      // Configure notification channel for Android
      if (Platform.OS === 'android') {
        Notifications.setNotificationChannelAsync('default', {
          name: 'Punjab HealthConnect',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }
    } catch (error) {
      console.error('Error registering for push notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  };

  const sendNotification = async (title: string, body: string, data?: any): Promise<void> => {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
        },
        trigger: null, // Send immediately
      });
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
    Notifications.dismissAllNotificationsAsync();
  };

  const markAsRead = async (notificationId: string): Promise<void> => {
    try {
      // Remove notification from local state
      setNotifications(prev => prev.filter(n => n.request.identifier !== notificationId));
      
      // Dismiss the notification
      await Notifications.dismissNotificationAsync(notificationId);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  return {
    expoPushToken,
    notifications,
    loading,
    requestPermissions,
    sendNotification,
    clearNotifications,
    markAsRead,
  };
};
