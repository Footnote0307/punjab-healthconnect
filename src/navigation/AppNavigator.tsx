import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/hooks/useAuth';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

// Auth Screens
import LoginScreen from '@/screens/auth/LoginScreen';
// Patient Screens
import PatientDashboard from '@/screens/patient/PatientDashboard';
import SymptomChecker from '@/screens/patient/SymptomChecker';
import PharmacyFinder from '@/screens/patient/PharmacyFinder';
import AppointmentBooking from '@/screens/patient/AppointmentBooking';

// Doctor Screens
import DoctorDashboard from '@/screens/doctor/DoctorDashboard';
import PatientList from '@/screens/doctor/PatientList';
import TelemedicineCall from '@/screens/doctor/TelemedicineCall';

// Pharmacist Screens
import PharmacistDashboard from '@/screens/pharmacist/PharmacistDashboard';
import StockManagement from '@/screens/pharmacist/StockManagement';
// Government Screens
import GovernmentDashboard from '@/screens/government/GovernmentDashboard';
const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Patient Tab Navigator
const PatientTabs = () => {
  const { t } = useTranslation();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof MaterialIcons.glyphMap;

          switch (route.name) {
            case 'Dashboard':
              iconName = 'dashboard';
              break;
            case 'Symptoms':
              iconName = 'health-and-safety';
              break;
            case 'Pharmacy':
              iconName = 'local-pharmacy';
              break;
            case 'Appointments':
              iconName = 'calendar-today';
              break;
            default:
              iconName = 'home';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6200ea',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={PatientDashboard}
        options={{ tabBarLabel: t('dashboard.title') }}
      />
      <Tab.Screen 
        name="Symptoms" 
        component={SymptomChecker}
        options={{ tabBarLabel: t('symptomChecker.title') }}
      />
      <Tab.Screen 
        name="Pharmacy" 
        component={PharmacyFinder}
        options={{ tabBarLabel: t('pharmacy.finder') }}
      />
      <Tab.Screen 
        name="Appointments" 
        component={AppointmentBooking}
        options={{ tabBarLabel: t('appointment.book') }}
      />
    </Tab.Navigator>
  );
};

// Doctor Tab Navigator
const DoctorTabs = () => {
  const { t } = useTranslation();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof MaterialIcons.glyphMap;

          switch (route.name) {
            case 'Dashboard':
              iconName = 'dashboard';
              break;
            case 'Patients':
              iconName = 'people';
              break;
            case 'Telemedicine':
              iconName = 'video-call';
              break;
            default:
              iconName = 'home';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6200ea',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={DoctorDashboard}
        options={{ tabBarLabel: t('dashboard.title') }}
      />
      <Tab.Screen 
        name="Patients" 
        component={PatientList}
        options={{ tabBarLabel: t('doctor.patients') }}
      />
      <Tab.Screen 
        name="Telemedicine" 
        component={TelemedicineCall}
        options={{ tabBarLabel: t('telemedicine.title') }}
      />
    </Tab.Navigator>
  );
};

// Pharmacist Tab Navigator
const PharmacistTabs = () => {
  const { t } = useTranslation();
  
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof MaterialIcons.glyphMap;

          switch (route.name) {
            case 'Dashboard':
              iconName = 'dashboard';
              break;
            case 'Stock':
              iconName = 'inventory';
              break;
            default:
              iconName = 'home';
          }

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6200ea',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Dashboard" 
        component={PharmacistDashboard}
        options={{ tabBarLabel: t('dashboard.title') }}
      />
      <Tab.Screen 
        name="Stock" 
        component={StockManagement}
        options={{ tabBarLabel: t('pharmacy.stock') }}
      />
    </Tab.Navigator>
  );
};

// Government Stack Navigator
const GovernmentStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="GovernmentDashboard" component={GovernmentDashboard} />
    </Stack.Navigator>
  );
};

// Auth Stack Navigator
const AuthStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
    </Stack.Navigator>
  );
};

// Main App Navigator
const AppNavigator = () => {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!user || !profile) {
    return <AuthStack />;
  }

  // Route based on user role
  switch (profile.role) {
    case 'patient':
      return <PatientTabs />;
    case 'doctor':
      return <DoctorTabs />;
    case 'pharmacist':
      return <PharmacistTabs />;
    case 'government_admin':
      return <GovernmentStack />;
    default:
      return <AuthStack />;
  }
};

export default AppNavigator;
