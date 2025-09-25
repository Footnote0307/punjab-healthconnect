import * as Location from 'expo-location';

export interface LocationResult {
  latitude: number;
  longitude: number;
  address?: string;
  error?: string;
}

export const locationService = {
  // Request location permissions
  requestLocationPermission: async (): Promise<boolean> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  },

  // Get current location
  getCurrentLocation: async (): Promise<LocationResult | null> => {
    try {
      const hasPermission = await locationService.requestLocationPermission();
      if (!hasPermission) {
        return { 
          latitude: 0, 
          longitude: 0, 
          error: 'Location permission denied' 
        };
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      return {
        latitude: 0,
        longitude: 0,
        error: error instanceof Error ? error.message : 'Location error',
      };
    }
  },

  // Reverse geocoding - get address from coordinates
  getAddressFromCoordinates: async (latitude: number, longitude: number): Promise<string> => {
    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (addresses.length > 0) {
        const address = addresses[0];
        return `${address.name || ''} ${address.street || ''} ${address.city || ''} ${address.region || ''} ${address.postalCode || ''}`.trim();
      }
      return 'Address not found';
    } catch (error) {
      return 'Address lookup failed';
    }
  },

  // Search nearby pharmacies using Overpass API
  searchNearbyPharmacies: async (latitude: number, longitude: number, radius: number = 5000) => {
    const overpassQuery = `
      [out:json][timeout:25];
      (
        node["amenity"="pharmacy"](around:${radius},${latitude},${longitude});
        way["amenity"="pharmacy"](around:${radius},${latitude},${longitude});
        relation["amenity"="pharmacy"](around:${radius},${latitude},${longitude});
      );
      out center;
    `;

    try {
      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: overpassQuery,
      });

      const data = await response.json();
      
      return data.elements.map((element: any) => ({
        id: element.id,
        name: element.tags?.name || 'Unnamed Pharmacy',
        latitude: element.lat || element.center?.lat,
        longitude: element.lon || element.center?.lon,
        address: element.tags?.['addr:full'] || 
                 `${element.tags?.['addr:housenumber'] || ''} ${element.tags?.['addr:street'] || ''}`,
        phone: element.tags?.phone || '',
        opening_hours: element.tags?.opening_hours || '',
        website: element.tags?.website || '',
      }));
    } catch (error) {
      console.error('Error fetching nearby pharmacies:', error);
      return [];
    }
  },
};
