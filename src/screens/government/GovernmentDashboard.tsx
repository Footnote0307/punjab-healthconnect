import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Dimensions,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Chip,
  Button,
  DataTable,
  Searchbar,
} from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import {
  LineChart,
  BarChart,
  PieChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

import { dbService, supabase } from '../../services/supabase';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const { width: screenWidth } = Dimensions.get('window');

interface DashboardMetrics {
  totalUsers: number;
  totalDoctors: number;
  totalPharmacies: number;
  totalAppointments: number;
  totalPrescriptions: number;
  dailyAppointments: any[];
  cityWiseUsers: any[];
  specializationData: any[];
  monthlyGrowth: any[];
}

export const GovernmentDashboard: React.FC = () => {
  const { t } = useTranslation();
  
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalUsers: 0,
    totalDoctors: 0,
    totalPharmacies: 0,
    totalAppointments: 0,
    totalPrescriptions: 0,
    dailyAppointments: [],
    cityWiseUsers: [],
    specializationData: [],
    monthlyGrowth: [],
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDateRange, setSelectedDateRange] = useState('30'); // days
  const [recentUsers, setRecentUsers] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, [selectedDateRange]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - parseInt(selectedDateRange));

      // Fetch analytics data
      const { data: analyticsData } = await supabase
        .from('analytics_data')
        .select('*')
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0]);

      // Fetch total counts
      const [
        { count: totalUsers },
        { count: totalDoctors },
        { count: totalPharmacies },
        { count: totalAppointments },
        { count: totalPrescriptions },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('doctors').select('*', { count: 'exact', head: true }),
        supabase.from('pharmacies').select('*', { count: 'exact', head: true }),
        supabase.from('appointments').select('*', { count: 'exact', head: true }),
        supabase.from('prescriptions').select('*', { count: 'exact', head: true }),
      ]);

      // Process daily appointments
      const dailyAppointments = processAnalyticsData(
        analyticsData?.filter(item => item.metric_type === 'appointments_scheduled') || [],
        'appointments'
      );

      // Process city-wise users
      const { data: cityData } = await supabase
        .from('profiles')
        .select('city')
        .not('city', 'is', null);

      const cityWiseUsers = processCityData(cityData || []);

      // Process specialization data
      const { data: specializationData } = await supabase
        .from('doctors')
        .select('specialization');

      const processedSpecialization = processSpecializationData(
        specializationData || []
      );

      // Monthly growth data
      const monthlyGrowth = processMonthlyGrowth(
        analyticsData?.filter(item => item.metric_type === 'new_users') || []
      );

      // Recent users
      const { data: recentUsersData } = await supabase
        .from('profiles')
        .select('full_name, role, city, created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      setMetrics({
        totalUsers: totalUsers || 0,
        totalDoctors: totalDoctors || 0,
        totalPharmacies: totalPharmacies || 0,
        totalAppointments: totalAppointments || 0,
        totalPrescriptions: totalPrescriptions || 0,
        dailyAppointments,
        cityWiseUsers,
        specializationData: processedSpecialization,
        monthlyGrowth,
      });

      setRecentUsers(recentUsersData || []);

    } catch (error) {
      console.error('Dashboard data loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  const processAnalyticsData = (data: any[], metric: string) => {
    const grouped = data.reduce((acc, item) => {
      const date = item.date;
      acc[date] = (acc[date] || 0) + item.metric_value;
      return acc;
    }, {});

    return Object.entries(grouped).map(([date, value]) => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: value as number,
    }));
  };

  const processCityData = (data: any[]) => {
    const cityCount = data.reduce((acc, item) => {
      if (item.city) {
        acc[item.city] = (acc[item.city] || 0) + 1;
      }
      return acc;
    }, {});

    return Object.entries(cityCount)
      .map(([city, count]) => ({ city, count: count as number }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  };

  const processSpecializationData = (data: any[]) => {
    const specCount = data.reduce((acc, item) => {
      if (item.specialization && Array.isArray(item.specialization)) {
        item.specialization.forEach((spec: string) => {
          acc[spec] = (acc[spec] || 0) + 1;
        });
      }
      return acc;
    }, {});

    return Object.entries(specCount)
      .map(([specialization, count]) => ({
        specialization,
        count: count as number,
        percentage: Math.round((count as number / data.length) * 100),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  };

  const processMonthlyGrowth = (data: any[]) => {
    // Group by month and sum up values
    const monthlyData = data.reduce((acc, item) => {
      const month = new Date(item.date).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      });
      acc[month] = (acc[month] || 0) + item.metric_value;
      return acc;
    }, {});

    return Object.entries(monthlyData).map(([month, value]) => ({
      month,
      users: value as number,
    }));
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <Card style={styles.headerCard}>
        <Card.Content>
          <Title style={styles.headerTitle}>
            {t('government.dashboard.title')}
          </Title>
          <Paragraph>{t('government.dashboard.subtitle')}</Paragraph>
          
          {/* Date Range Selector */}
          <View style={styles.dateRangeSelector}>
            {['7', '30', '90'].map((days) => (
              <Chip
                key={days}
                selected={selectedDateRange === days}
                onPress={() => setSelectedDateRange(days)}
                style={styles.dateChip}
              >
                {t('dashboard.lastNDays', { days })}
              </Chip>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* Key Metrics */}
      <View style={styles.metricsGrid}>
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <Title style={styles.metricValue}>{metrics.totalUsers}</Title>
            <Paragraph style={styles.metricLabel}>
              {t('dashboard.totalUsers')}
            </Paragraph>
          </Card.Content>
        </Card>
        
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <Title style={styles.metricValue}>{metrics.totalDoctors}</Title>
            <Paragraph style={styles.metricLabel}>
              {t('dashboard.totalDoctors')}
            </Paragraph>
          </Card.Content>
        </Card>
        
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <Title style={styles.metricValue}>{metrics.totalPharmacies}</Title>
            <Paragraph style={styles.metricLabel}>
              {t('dashboard.totalPharmacies')}
            </Paragraph>
          </Card.Content>
        </Card>
        
        <Card style={styles.metricCard}>
          <Card.Content style={styles.metricContent}>
            <Title style={styles.metricValue}>{metrics.totalAppointments}</Title>
            <Paragraph style={styles.metricLabel}>
              {t('dashboard.totalAppointments')}
            </Paragraph>
          </Card.Content>
        </Card>
      </View>

      {/* Daily Appointments Chart */}
      <Card style={styles.chartCard}>
        <Card.Content>
          <Title style={styles.chartTitle}>
            {t('dashboard.dailyAppointments')}
          </Title>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={metrics.dailyAppointments}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#6200ea" 
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card.Content>
      </Card>

      {/* City-wise Distribution */}
      <Card style={styles.chartCard}>
        <Card.Content>
          <Title style={styles.chartTitle}>
            {t('dashboard.cityWiseUsers')}
          </Title>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={metrics.cityWiseUsers}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="city" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#1976d2" />
            </BarChart>
          </ResponsiveContainer>
        </Card.Content>
      </Card>

      {/* Doctor Specializations */}
      <Card style={styles.chartCard}>
        <Card.Content>
          <Title style={styles.chartTitle}>
            {t('dashboard.doctorSpecializations')}
          </Title>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={metrics.specializationData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ specialization, percentage }) => 
                  `${specialization}: ${percentage}%`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="count"
              />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card.Content>
      </Card>

      {/* Recent Users Table */}
      <Card style={styles.tableCard}>
        <Card.Content>
          <Title style={styles.chartTitle}>
            {t('dashboard.recentUsers')}
          </Title>
          
          <Searchbar
            placeholder={t('dashboard.searchUsers')}
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
          />

          <DataTable>
            <DataTable.Header>
              <DataTable.Title>{t('dashboard.name')}</DataTable.Title>
              <DataTable.Title>{t('dashboard.role')}</DataTable.Title>
              <DataTable.Title>{t('dashboard.city')}</DataTable.Title>
              <DataTable.Title>{t('dashboard.joinedDate')}</DataTable.Title>
            </DataTable.Header>

            {recentUsers
              .filter((user: any) => 
                !searchQuery || 
                user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                user.city?.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .slice(0, 10)
              .map((user: any, index) => (
                <DataTable.Row key={index}>
                  <DataTable.Cell>{user.full_name}</DataTable.Cell>
                  <DataTable.Cell>
                    <Chip compact mode="outlined">
                      {t(`roles.${user.role}`)}
                    </Chip>
                  </DataTable.Cell>
                  <DataTable.Cell>{user.city || 'N/A'}</DataTable.Cell>
                  <DataTable.Cell>
                    {new Date(user.created_at).toLocaleDateString()}
                  </DataTable.Cell>
                </DataTable.Row>
              ))}
          </DataTable>
        </Card.Content>
      </Card>

      {/* Export Data Button */}
      <Card style={styles.exportCard}>
        <Card.Content>
          <Title style={styles.chartTitle}>
            {t('dashboard.exportData')}
          </Title>
          <View style={styles.exportButtons}>
            <Button
              mode="contained"
              icon="download"
              onPress={() => {/* Export CSV */}}
              style={styles.exportButton}
            >
              {t('dashboard.exportCSV')}
            </Button>
            <Button
              mode="outlined"
              icon="file-pdf-box"
              onPress={() => {/* Export PDF */}}
              style={styles.exportButton}
            >
              {t('dashboard.exportPDF')}
            </Button>
          </View>
        </Card.Content>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  headerCard: {
    marginBottom: 16,
    elevation: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  dateRangeSelector: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  dateChip: {
    margin: 2,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metricCard: {
    width: '48%',
    marginBottom: 8,
    elevation: 2,
  },
  metricContent: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#6200ea',
  },
  metricLabel: {
    textAlign: 'center',
    fontSize: 12,
    color: '#666',
  },
  chartCard: {
    marginBottom: 16,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  tableCard: {
    marginBottom: 16,
    elevation: 2,
  },
  searchBar: {
    marginBottom: 12,
  },
  exportCard: {
    marginBottom: 32,
    elevation: 2,
  },
  exportButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  exportButton: {
    flex: 1,
  },
});
