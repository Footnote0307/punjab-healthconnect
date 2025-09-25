import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  Searchbar,
  Chip,
  FAB,
  List,
  Avatar,
} from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import * as Location from 'expo-location';

import { locationService } from '../../services/location';
import { dbService } from '../../services/supabase';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

interface PharmacyLocation {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distance?: number;
  phone?: string;
  rating?: number;
  services?: string[];
  isRegistered?: boolean;
}

export const PharmacyFinder: React.FC = () => {
  const { t } = useTranslation();
  
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [pharmacies, setPharmacies] = useState<PharmacyLocation[]>([]);
  const [searchRadius, setSearchRadius] = useState(5); // km
  const [showMap, setShowMap] = useState(true);
  const [selectedPharmacy, setSelectedPharmacy] = useState<PharmacyLocation | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    initializeLocation();
  }, []);

  useEffect(() => {
    if (userLocation) {
      findNearbyPharmacies();
    }
  }, [userLocation, searchRadius]);

  const initializeLocation = async () => {
    try {
      const location = await locationService.getCurrentLocation();
      if (location && location.latitude && location.longitude) {
        setUserLocation({
          latitude: location.latitude,
          longitude: location.longitude,
        });
      } else {
        Alert.alert(
          t('location.error'),
          location?.error || t('location.permissionRequired')
        );
      }
    } catch (error) {
      console.error('Location initialization error:', error);
      Alert.alert(t('common.error'), t('location.initError'));
    } finally {
      setLoading(false);
    }
  };

  const findNearbyPharmacies = async () => {
    if (!userLocation) return;

    try {
      setLoading(true);
      
      // Get registered pharmacies from database
      const { data: registeredPharmacies } = await dbService.getNearbyPharmacies(
        userLocation.latitude,
        userLocation.longitude,
        searchRadius
      );

      // Get pharmacies from OpenStreetMap
      const osmPharmacies = await locationService.searchNearbyPharmacies(
        userLocation.latitude,
        userLocation.longitude,
        searchRadius * 1000 // Convert to meters
      );

      // Combine and deduplicate pharmacies
      const combinedPharmacies: PharmacyLocation[] = [
        // Registered pharmacies (priority)
        ...(registeredPharmacies || []).map((pharmacy: any) => ({
          id: pharmacy.id,
          name: pharmacy.name,
          address: pharmacy.address,
          latitude: pharmacy.latitude,
          longitude: pharmacy.longitude,
          distance: pharmacy.distance_km,
          phone: pharmacy.phone_number,
          rating: pharmacy.rating,
          services: pharmacy.services,
          isRegistered: true,
        })),
        // OSM pharmacies
        ...osmPharmacies.filter((osmPharmacy: any) => 
          // Avoid duplicates by checking if name and location are similar
          !(registeredPharmacies || []).some((regPharmacy: any) => 
            Math.abs(regPharmacy.latitude - osmPharmacy.latitude) < 0.001 &&
            Math.abs(regPharmacy.longitude - osmPharmacy.longitude) < 0.001
          )
        ).map((pharmacy: any) => ({
          id: `osm_${pharmacy.id}`,
          name: pharmacy.name,
          address: pharmacy.address,
          latitude: pharmacy.latitude,
          longitude: pharmacy.longitude,
          phone: pharmacy.phone,
          isRegistered: false,
        })),
      ];

      // Calculate distances for OSM pharmacies
      const pharmaciesWithDistance = combinedPharmacies.map(pharmacy => {
        if (pharmacy.distance === undefined) {
          const distance = calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            pharmacy.latitude,
            pharmacy.longitude
          );
          return { ...pharmacy, distance };
        }
        return pharmacy;
      });

      // Sort by distance
      pharmaciesWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0));
      
      setPharmacies(pharmaciesWithDistance);
    } catch (error) {
      console.error('Pharmacy search error:', error);
      Alert.alert(t('common.error'), t('pharmacy.searchError'));
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const openInMaps = (pharmacy: PharmacyLocation) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`;
    Linking.openURL(url);
  };

  const callPharmacy = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const filteredPharmacies = pharmacies.filter(pharmacy =>
    pharmacy.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pharmacy.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!userLocation) {
    return (
      <View style={styles.errorContainer}>
        <Title>{t('location.required')}</Title>
        <Paragraph>{t('location.enableLocationMessage')}</Paragraph>
        <Button
          mode="contained"
          onPress={initializeLocation}
          style={styles.retryButton}
        >
          {t('common.retry')}
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Search and Filters */}
      <Card style={styles.searchCard}>
        <Card.Content>
          <Searchbar
            placeholder={t('pharmacy.searchPlaceholder')}
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
          />
          
          <View style={styles.filtersRow}>
            <Title style={styles.radiusTitle}>
              {t('pharmacy.searchRadius')}
            </Title>
            <View style={styles.radiusChips}>
              {[2, 5, 10, 20].map((radius) => (
                <Chip
                  key={radius}
                  selected={searchRadius === radius}
                  onPress={() => setSearchRadius(radius)}
                  style={styles.radiusChip}
                >
                  {radius} km
                </Chip>
              ))}
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Results Counter */}
      <Paragraph style={styles.resultsCounter}>
        {t('pharmacy.foundResults', { count: filteredPharmacies.length })}
      </Paragraph>

      {showMap ? (
        // Map View
        <View style={styles.mapContainer}>
          <MapView
            provider={PROVIDER_DEFAULT}
            style={styles.map}
            initialRegion={{
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
              latitudeDelta: 0.02,
              longitudeDelta: 0.02,
            }}
            showsUserLocation
            showsMyLocationButton
          >
            {filteredPharmacies.map((pharmacy, index) => (
              <Marker
                key={pharmacy.id}
                coordinate={{
                  latitude: pharmacy.latitude,
                  longitude: pharmacy.longitude,
                }}
                title={pharmacy.name}
                description={pharmacy.address}
                pinColor={pharmacy.isRegistered ? '#4caf50' : '#ff9800'}
                onPress={() => setSelectedPharmacy(pharmacy)}
              />
            ))}
          </MapView>

          {/* Selected Pharmacy Info */}
          {selectedPharmacy && (
            <Card style={styles.pharmacyInfoCard}>
              <Card.Content>
                <View style={styles.pharmacyHeader}>
                  <View style={styles.pharmacyNameContainer}>
                    <Title style={styles.pharmacyName}>
                      {selectedPharmacy.name}
                    </Title>
                    {selectedPharmacy.isRegistered && (
                      <Chip icon="check-circle" compact>
                        {t('pharmacy.verified')}
                      </Chip>
                    )}
                  </View>
                  <Button
                    mode="text"
                    onPress={() => setSelectedPharmacy(null)}
                    compact
                  >
                    ×
                  </Button>
                </View>
                
                <Paragraph style={styles.pharmacyAddress}>
                  {selectedPharmacy.address}
                </Paragraph>
                
                <Paragraph style={styles.pharmacyDistance}>
                  {t('pharmacy.distance')}: {selectedPharmacy.distance?.toFixed(1)} km
                </Paragraph>

                {selectedPharmacy.rating && (
                  <Paragraph style={styles.pharmacyRating}>
                    ⭐ {selectedPharmacy.rating}/5
                  </Paragraph>
                )}

                <View style={styles.pharmacyActions}>
                  <Button
                    mode="contained"
                    icon="directions"
                    onPress={() => openInMaps(selectedPharmacy)}
                    style={styles.actionButton}
                  >
                    {t('pharmacy.getDirections')}
                  </Button>
                  
                  {selectedPharmacy.phone && (
                    <Button
                      mode="outlined"
                      icon="phone"
                      onPress={() => callPharmacy(selectedPharmacy.phone!)}
                      style={styles.actionButton}
                    >
                      {t('pharmacy.call')}
                    </Button>
                  )}
                </View>
              </Card.Content>
            </Card>
          )}
        </View>
      ) : (
        // List View
        <View style={styles.listContainer}>
          {filteredPharmacies.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content style={styles.emptyContent}>
                <Title>{t('pharmacy.noResults')}</Title>
                <Paragraph>{t('pharmacy.tryDifferentRadius')}</Paragraph>
              </Card.Content>
            </Card>
          ) : (
            filteredPharmacies.map((pharmacy, index) => (
              <Card key={pharmacy.id} style={styles.pharmacyCard}>
                <Card.Content>
                  <List.Item
                    title={pharmacy.name}
                    description={pharmacy.address}
                    left={(props) => (
                      <Avatar.Icon
                        {...props}
                        icon="pharmacy"
                        style={{
                          backgroundColor: pharmacy.isRegistered ? '#4caf50' : '#ff9800'
                        }}
                      />
                    )}
                    right={(props) => (
                      <View style={styles.pharmacyMeta}>
                        <Paragraph style={styles.distanceText}>
                          {pharmacy.distance?.toFixed(1)} km
                        </Paragraph>
                        {pharmacy.isRegistered && (
                          <Chip icon="check-circle" compact>
                            {t('pharmacy.verified')}
                          </Chip>
                        )}
                      </View>
                    )}
                  />
                  
                  {pharmacy.services && pharmacy.services.length > 0 && (
                    <View style={styles.servicesContainer}>
                      {pharmacy.services.slice(0, 3).map((service, idx) => (
                        <Chip key={idx} compact mode="outlined">
                          {service}
                        </Chip>
                      ))}
                    </View>
                  )}

                  <View style={styles.pharmacyCardActions}>
                    <Button
                      mode="contained"
                      icon="directions"
                      onPress={() => openInMaps(pharmacy)}
                      style={styles.cardActionButton}
                    >
                      {t('pharmacy.directions')}
                    </Button>
                    
                    {pharmacy.phone && (
                      <Button
                        mode="outlined"
                        icon="phone"
                        onPress={() => callPharmacy(pharmacy.phone!)}
                        style={styles.cardActionButton}
                      >
                        {t('pharmacy.call')}
                      </Button>
                    )}
                  </View>
                </Card.Content>
              </Card>
            ))
          )}
        </View>
      )}

      {/* Toggle View FAB */}
      <FAB
        icon={showMap ? 'format-list-bulleted' : 'map'}
        onPress={() => setShowMap(!showMap)}
        style={styles.toggleFab}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  retryButton: {
    marginTop: 16,
  },
  searchCard: {
    margin: 16,
    marginBottom: 8,
    elevation: 2,
  },
  searchBar: {
    marginBottom: 12,
  },
  filtersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  radiusTitle: {
    fontSize: 14,
  },
  radiusChips: {
    flexDirection: 'row',
    gap: 4,
  },
  radiusChip: {
    marginHorizontal: 2,
  },
  resultsCounter: {
    marginHorizontal: 16,
    marginBottom: 8,
    color: '#666',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  pharmacyInfoCard: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    elevation: 8,
  },
  pharmacyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  pharmacyNameContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pharmacyName: {
    fontSize: 16,
    flex: 1,
  },
  pharmacyAddress: {
    marginBottom: 4,
  },
  pharmacyDistance: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  pharmacyRating: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
  },
  pharmacyActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  emptyCard: {
    marginTop: 32,
    elevation: 2,
  },
  emptyContent: {
    alignItems: 'center',
    padding: 32,
  },
  pharmacyCard: {
    marginBottom: 12,
    elevation: 2,
  },
  pharmacyMeta: {
    alignItems: 'flex-end',
    gap: 4,
  },
  distanceText: {
    fontSize: 12,
    color: '#666',
  },
  servicesContainer: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 12,
    marginTop: 8,
  },
  pharmacyCardActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  cardActionButton: {
    flex: 1,
  },
  toggleFab: {
    position: 'absolute',
    right: 16,
    bottom: 80,
  },
});
