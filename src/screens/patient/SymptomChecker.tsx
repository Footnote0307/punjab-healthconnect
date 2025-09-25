import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  Searchbar,
  Chip,
  ProgressBar,
  Badge,
  Divider,
} from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

import { symptomCheckerService } from '../../services/symptomChecker';
import { useAuth } from '../../hooks/useAuth';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export const SymptomChecker: React.FC = () => {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [commonSymptoms, setCommonSymptoms] = useState<string[]>([]);
  const [filteredSymptoms, setFilteredSymptoms] = useState<string[]>([]);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const symptoms = symptomCheckerService.getCommonSymptoms();
    setCommonSymptoms(symptoms);
    setFilteredSymptoms(symptoms.slice(0, 10)); // Show first 10
  }, []);

  useEffect(() => {
    if (searchQuery.length > 0) {
      const filtered = commonSymptoms.filter(symptom =>
        symptom.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredSymptoms(filtered.slice(0, 10));
    } else {
      setFilteredSymptoms(commonSymptoms.slice(0, 10));
    }
  }, [searchQuery, commonSymptoms]);

  const addSymptom = (symptom: string) => {
    if (!selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
    setSearchQuery('');
  };

  const removeSymptom = (symptom: string) => {
    setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
  };

  const analyzeSymptoms = async () => {
    if (selectedSymptoms.length === 0) {
      Alert.alert(t('symptomChecker.error'), t('symptomChecker.selectSymptoms'));
      return;
    }

    setLoading(true);
    try {
      const age = profile?.date_of_birth ? 
        new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear() : 30;
      
      const result = await symptomCheckerService.checkSymptoms(
        selectedSymptoms,
        age,
        profile?.gender || 'male'
      );
      
      setResults(result);
    } catch (error) {
      console.error('Symptom analysis error:', error);
      Alert.alert(t('common.error'), t('symptomChecker.analysisError'));
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'emergency': return '#d32f2f';
      case 'high': return '#ff9800';
      case 'medium': return '#ffc107';
      case 'low': return '#4caf50';
      default: return '#9e9e9e';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'emergency': return 'alert-circle';
      case 'high': return 'warning';
      case 'medium': return 'alert-triangle';
      case 'low': return 'info';
      default: return 'help-circle';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingSpinner />
        <Paragraph style={styles.loadingText}>
          {t('symptomChecker.analyzing')}
        </Paragraph>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>{t('symptomChecker.title')}</Title>
          <Paragraph style={styles.disclaimer}>
            {t('symptomChecker.disclaimer')}
          </Paragraph>
        </Card.Content>
      </Card>

      {/* Symptom Search */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.sectionTitle}>
            {t('symptomChecker.addSymptoms')}
          </Title>
          <Searchbar
            placeholder={t('symptomChecker.searchSymptoms')}
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
          />
          
          {/* Filtered Symptoms */}
          <View style={styles.symptomsGrid}>
            {filteredSymptoms.map((symptom, index) => (
              <Chip
                key={index}
                icon="plus"
                onPress={() => addSymptom(symptom)}
                style={styles.symptomChip}
                disabled={selectedSymptoms.includes(symptom)}
              >
                {t(`symptoms.${symptom}`, symptom)}
              </Chip>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* Selected Symptoms */}
      {selectedSymptoms.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.selectedHeader}>
              <Title style={styles.sectionTitle}>
                {t('symptomChecker.selectedSymptoms')}
              </Title>
              <Badge>{selectedSymptoms.length}</Badge>
            </View>
            
            <View style={styles.selectedSymptoms}>
              {selectedSymptoms.map((symptom, index) => (
                <Chip
                  key={index}
                  icon="close"
                  onPress={() => removeSymptom(symptom)}
                  mode="elevated"
                  style={styles.selectedChip}
                >
                  {t(`symptoms.${symptom}`, symptom)}
                </Chip>
              ))}
            </View>

            <Button
              mode="contained"
              onPress={analyzeSymptoms}
              style={styles.analyzeButton}
              icon="magnify"
              disabled={selectedSymptoms.length === 0}
            >
              {t('symptomChecker.analyze')}
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Results */}
      {results && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.sectionTitle}>
              {t('symptomChecker.results')}
            </Title>

            {/* Severity Indicator */}
            <View style={[
              styles.severityCard, 
              { backgroundColor: getSeverityColor(results.severity) + '20' }
            ]}>
              <Ionicons
                name={getSeverityIcon(results.severity) as any}
                size={24}
                color={getSeverityColor(results.severity)}
                style={styles.severityIcon}
              />
              <View style={styles.severityText}>
                <Paragraph style={styles.severityTitle}>
                  {t(`severity.${results.severity}`)}
                </Paragraph>
                <Paragraph style={styles.severityDesc}>
                  {t(`severityDesc.${results.severity}`)}
                </Paragraph>
              </View>
            </View>

            <Divider style={styles.divider} />

            {/* Possible Conditions */}
            <Title style={styles.subsectionTitle}>
              {t('symptomChecker.possibleConditions')}
            </Title>
            
            {results.possible_conditions.slice(0, 5).map((condition, index) => (
              <View key={index} style={styles.conditionItem}>
                <View style={styles.conditionHeader}>
                  <Paragraph style={styles.conditionName}>
                    {condition.name}
                  </Paragraph>
                  <Paragraph style={styles.conditionProb}>
                    {Math.round(condition.probability)}%
                  </Paragraph>
                </View>
                <ProgressBar
                  progress={condition.probability / 100}
                  color="#6200ea"
                  style={styles.progressBar}
                />
                <Paragraph style={styles.conditionDesc}>
                  {condition.description}
                </Paragraph>
              </View>
            ))}

            <Divider style={styles.divider} />

            {/* Recommendations */}
            <Title style={styles.subsectionTitle}>
              {t('symptomChecker.recommendations')}
            </Title>
            {results.recommendations.map((recommendation, index) => (
              <View key={index} style={styles.recommendationItem}>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color="#4caf50"
                  style={styles.recommendationIcon}
                />
                <Paragraph style={styles.recommendationText}>
                  {recommendation}
                </Paragraph>
              </View>
            ))}

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <Button
                mode="contained"
                icon="calendar-plus"
                onPress={() => {/* Navigate to book appointment */}}
                style={styles.actionButton}
              >
                {t('symptomChecker.bookAppointment')}
              </Button>
              
              <Button
                mode="outlined"
                icon="phone"
                onPress={() => {/* Call emergency if high severity */}}
                style={styles.actionButton}
                disabled={results.severity === 'low'}
              >
                {t('symptomChecker.seekHelp')}
              </Button>
            </View>

            {/* Disclaimer */}
            <Paragraph style={styles.resultDisclaimer}>
              {results.disclaimer}
            </Paragraph>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 16,
    textAlign: 'center',
  },
  card: {
    marginBottom: 16,
    elevation: 2,
  },
  disclaimer: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  subsectionTitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  searchBar: {
    marginBottom: 12,
  },
  symptomsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  symptomChip: {
    margin: 2,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  selectedSymptoms: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  selectedChip: {
    margin: 2,
    backgroundColor: '#e3f2fd',
  },
  analyzeButton: {
    marginTop: 8,
  },
  severityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  severityIcon: {
    marginRight: 12,
  },
  severityText: {
    flex: 1,
  },
  severityTitle: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  severityDesc: {
    fontSize: 12,
  },
  divider: {
    marginVertical: 16,
  },
  conditionItem: {
    marginBottom: 16,
  },
  conditionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  conditionName: {
    fontWeight: 'bold',
    flex: 1,
  },
  conditionProb: {
    fontSize: 12,
    color: '#666',
  },
  progressBar: {
    marginBottom: 4,
  },
  conditionDesc: {
    fontSize: 12,
    color: '#666',
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  recommendationIcon: {
    marginRight: 8,
    marginTop: 2,
  },
  recommendationText: {
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
  },
  resultDisclaimer: {
    fontSize: 10,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 16,
    padding: 8,
    backgroundColor: '#fff3e0',
    borderRadius: 4,
  },
});
