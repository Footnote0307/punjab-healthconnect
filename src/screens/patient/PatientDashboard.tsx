import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  Avatar,
  Chip,
  FAB,
} from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../hooks/useAuth';
import { dbService } from '../../services/supabase';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export const PatientDashboard: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [recentPrescriptions, setRecentPrescriptions] = useState([]);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load user profile
      const { data: profileData } = await dbService.getProfile(user.id);
      setProfile(profileData);

      // Load upcoming appointments
      const { data: appointmentsData } = await dbService.getAppointments(user.id, 'patient');
      const upcoming = appointmentsData?.filter(
        app => new Date(app.appointment_date) >= new Date() && app.status === 'scheduled'
      ) || [];
      setUpcomingAppointments(upcoming.slice(0, 3));

      // Load recent prescriptions
      const { data: prescriptionsData } = await dbService.getPrescriptions(user.id);
      setRecentPrescriptions(prescriptionsData?.slice(0, 3) || []);

    } catch (error) {
      console.error('Dashboard data loading error:', error);
      Alert.alert(t('common.error'), t('dashboard.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Welcome Card */}
        <Card style={styles.welcomeCard}>
          <Card.Content style={styles.welcomeContent}>
            <View style={styles.welcomeHeader}>
              <Avatar.Text
                size={50}
                label={profile?.full_name?.charAt(0) || 'P'}
              />
              <View style={styles.welcomeText}>
                <Title>{t('dashboard.welcome')}</Title>
                <Paragraph>{profile?.full_name || user?.email}</Paragraph>
              </View>
            </View>
            <Chip
              icon="heart-pulse"
              mode="outlined"
              style={styles.healthChip}
            >
              {t('dashboard.healthStatus')}
            </Chip>
          </Card.Content>
        </Card>

        {/* Quick Actions */}
        <Card style={styles.actionCard}>
          <Card.Content>
            <Title style={styles.sectionTitle}>{t('dashboard.quickActions')}</Title>
            <View style={styles.actionGrid}>
              <Button
                mode="contained"
                icon="calendar-plus"
                onPress={() => navigation.navigate('AppointmentBooking')}
                style={styles.actionButton}
              >
                {t('dashboard.bookAppointment')}
              </Button>
              
              <Button
                mode="contained"
                icon="stethoscope"
                onPress={() => navigation.navigate('SymptomChecker')}
                style={[styles.actionButton, styles.symptomButton]}
              >
                {t('dashboard.checkSymptoms')}
              </Button>
              
              <Button
                mode="contained"
                icon="pharmacy"
                onPress={() => navigation.navigate('PharmacyFinder')}
                style={[styles.actionButton, styles.pharmacyButton]}
              >
                {t('dashboard.findPharmacy')}
              </Button>
              
              <Button
                mode="outlined"
                icon="file-document"
                onPress={() => navigation.navigate('MedicalRecords')}
                style={styles.actionButton}
              >
                {t('dashboard.viewRecords')}
              </Button>
            </View>
          </Card.Content>
        </Card>

        {/* Upcoming Appointments */}
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>
              {t('dashboard.upcomingAppointments')}
            </Title>
            {upcomingAppointments.length === 0 ? (
              <Paragraph>{t('dashboard.noAppointments')}</Paragraph>
            ) : (
              upcomingAppointments.map((appointment, index) => (
                <View key={appointment.id} style={styles.appointmentItem}>
                  <View style={styles.appointmentInfo}>
                    <Paragraph style={styles.doctorName}>
                      Dr. {appointment.doctor.profiles.full_name}
                    </Paragraph>
                    <Paragraph style={styles.appointmentDate}>
                      {new Date(appointment.appointment_date).toLocaleDateString()} 
                      at {appointment.appointment_time}
                    </Paragraph>
                    <Chip
                      icon={appointment.type === 'telemedicine' ? 'video' : 'hospital'}
                      compact
                    >
                      {appointment.type === 'telemedicine' ? 
                        t('appointment.telemedicine') : 
                        t('appointment.inPerson')
                      }
                    </Chip>
                  </View>
                  {appointment.type === 'telemedicine' && (
                    <Button
                      mode="contained"
                      compact
                      icon="video"
                      onPress={() => navigation.navigate('VideoCall', { 
                        roomId: appointment.jitsi_room_id 
                      })}
                    >
                      {t('appointment.join')}
                    </Button>
                  )}
                </View>
              ))
            )}
            <Button
              mode="text"
              onPress={() => navigation.navigate('AppointmentsList')}
              style={styles.viewAllButton}
            >
              {t('dashboard.viewAll')}
            </Button>
          </Card.Content>
        </Card>

        {/* Recent Prescriptions */}
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>
              {t('dashboard.recentPrescriptions')}
            </Title>
            {recentPrescriptions.length === 0 ? (
              <Paragraph>{t('dashboard.noPrescriptions')}</Paragraph>
            ) : (
              recentPrescriptions.map((prescription, index) => (
                <View key={prescription.id} style={styles.prescriptionItem}>
                  <View style={styles.prescriptionInfo}>
                    <Paragraph style={styles.diagnosis}>
                      {prescription.diagnosis}
                    </Paragraph>
                    <Paragraph style={styles.prescriptionDoctor}>
                      Dr. {prescription.doctor.profiles.full_name}
                    </Paragraph>
                    <Paragraph style={styles.prescriptionDate}>
                      {new Date(prescription.issued_date).toLocaleDateString()}
                    </Paragraph>
                  </View>
                  <Chip
                    icon="pill"
                    mode={prescription.status === 'active' ? 'elevated' : 'outlined'}
                  >
                    {t(`prescription.status.${prescription.status}`)}
                  </Chip>
                </View>
              ))
            )}
            <Button
              mode="text"
              onPress={() => navigation.navigate('PrescriptionsList')}
              style={styles.viewAllButton}
            >
              {t('dashboard.viewAll')}
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Emergency FAB */}
      <FAB
        icon="phone"
        label={t('dashboard.emergency')}
        onPress={() => Alert.alert(
          t('dashboard.emergency'),
          t('dashboard.emergencyMessage'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            { 
              text: t('dashboard.call'), 
              onPress: () => {/* Call emergency services */} 
            },
          ]
        )}
        style={styles.fab}
        color="#d32f2f"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  welcomeCard: {
    marginBottom: 16,
    elevation: 4,
  },
  welcomeContent: {
    flexDirection: 'column',
  },
  welcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  welcomeText: {
    marginLeft: 12,
    flex: 1,
  },
  healthChip: {
    alignSelf: 'flex-start',
  },
  actionCard: {
    marginBottom: 16,
    elevation: 2,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: '48%',
    marginBottom: 8,
  },
  symptomButton: {
    backgroundColor: '#2e7d32',
  },
  pharmacyButton: {
    backgroundColor: '#1976d2',
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  appointmentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  appointmentInfo: {
    flex: 1,
  },
  doctorName: {
    fontWeight: 'bold',
  },
  appointmentDate: {
    color: '#666',
    fontSize: 12,
  },
  prescriptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  prescriptionInfo: {
    flex: 1,
  },
  diagnosis: {
    fontWeight: 'bold',
  },
  prescriptionDoctor: {
    color: '#666',
    fontSize: 12,
  },
  prescriptionDate: {
    color: '#666',
    fontSize: 10,
  },
  viewAllButton: {
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
  },
});
