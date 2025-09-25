import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import { Alert } from 'react-native';

import { locationService, LocationResult } from '@/services/location';


interface LocationCoords {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number | null;
  heading?: number | null;
  speed?: number | null;
}

interface UseLocationReturn {
  location: LocationCoords | null;
  address: string | null;
  loading: boolean;
  error: string | null;
  permissionStatus: Location.LocationPermissionResponse | null;
  getCurrentLocation: (highAccuracy?: boolean) => Promise<LocationCoords | null>;
  getAddress: (latitude: number, longitude: number) => Promise<string>;
  requestPermission: () => Promise<boolean>;
  watchPosition: (callback: (location: LocationCoords) => void) => Promise<Location.LocationSubscription | null>;
  clearWatch: (subscription: Location.LocationSubscription) => void;
  calculateDistance: (lat1: number, lon1: number, lat2: number, lon2: number) => number;
  searchNearbyPlaces: (latitude: number, longitude: number, radius?: number) => Promise<any[]>;
}

export const useLocation = (): UseLocationReturn => {
  const [location, setLocation] = useState<LocationCoords | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<Location.LocationPermissionResponse | null>(null);

  useEffect(() => {
    checkPermissionStatus();
  }, []);

  const checkPermissionStatus = useCallback(async () => {
    try {
      const status = await Location.getForegroundPermissionsAsync();
      setPermissionStatus(status);
    } catch (err) {
      console.error('Permission status check error:', err);
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const permission = await locationService.requestLocationPermission();
      await checkPermissionStatus();
      return permission;
    } catch (err) {
      setError('Failed to request location permission');
      return false;
    }
  }, [checkPermissionStatus]);

  const getCurrentLocation = useCallback(async (highAccuracy: boolean = true): Promise<LocationCoords | null> => {
    try {
      setLoading(true);
      setError(null);

      // Check permission first
      const hasPermission = permissionStatus?.granted || await requestPermission();
      if (!hasPermission) {
        setError('Location permission denied');
        return null;
      }

      const locationResult = await locationService.getCurrentLocation();
      
      if (locationResult?.error) {
        setError(locationResult.error);
        return null;
      }

      if (locationResult && locationResult.latitude && locationResult.longitude) {
        const coords: LocationCoords = {
          latitude: locationResult.latitude,
          longitude: locationResult.longitude,
        };
        
        setLocation(coords);
        
        // Get address for the location
        if (locationResult.address) {
          setAddress(locationResult.address);
        } else {
          const addressResult = await getAddress(coords.latitude, coords.longitude);
          setAddress(addressResult);
        }
        
        return coords;
      }

      setError('Unable to get location');
      return null;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Location error';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, [permissionStatus, requestPermission]);

  const getAddress = useCallback(async (latitude: number, longitude: number): Promise<string> => {
    try {
      const addressString = await locationService.getAddressFromCoordinates(latitude, longitude);
      return addressString;
    } catch (err) {
      console.error('Address lookup error:', err);
      return 'Address not available';
    }
  }, []);

  const watchPosition = useCallback(async (
    callback: (location: LocationCoords) => void
  ): Promise<Location.LocationSubscription | null> => {
    try {
      const hasPermission = permissionStatus?.granted || await requestPermission();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Location permission is required to track position');
        return null;
      }

      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000, // Update every 5 seconds
          distanceInterval: 10, // Or when moved 10 meters
        },
        (locationUpdate) => {
          const coords: LocationCoords = {
            latitude: locationUpdate.coords.latitude,
            longitude: locationUpdate.coords.longitude,
            accuracy: locationUpdate.coords.accuracy,
            altitude: locationUpdate.coords.altitude,
            heading: locationUpdate.coords.heading,
            speed: locationUpdate.coords.speed,
          };
          
          setLocation(coords);
          callback(coords);
        }
      );

      return subscription;
    } catch (err) {
      console.error('Watch position error:', err);
      setError('Failed to watch position');
      return null;
    }
  }, [permissionStatus, requestPermission]);

  const clearWatch = useCallback((subscription: Location.LocationSubscription) => {
    try {
      subscription.remove();
    } catch (err) {
      console.error('Clear watch error:', err);
    }
  }, []);

  const calculateDistance = useCallback((
    lat1: number, 
    lon1: number, 
    lat2: number, 
    lon2: number
  ): number => {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c; // Distance in kilometers
    
    return Math.round(distance * 100) / 100; // Round to 2 decimal places
  }, []);

  const searchNearbyPlaces = useCallback(async (
    latitude: number, 
    longitude: number, 
    radius: number = 5000
  ): Promise<any[]> => {
    try {
      const places = await locationService.searchNearbyPharmacies(latitude, longitude, radius);
      return places;
    } catch (err) {
      console.error('Nearby places search error:', err);
      setError('Failed to search nearby places');
      return [];
    }
  }, []);

  return {
    location,
    address,
    loading,
    error,
    permissionStatus,
    getCurrentLocation,
    getAddress,
    requestPermission,
    watchPosition,
    clearWatch,
    calculateDistance,
    searchNearbyPlaces,
  };
};
