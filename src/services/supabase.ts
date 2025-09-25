import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SUPABASE_CONFIG } from '@/constants/Config';


export const supabase = createClient(
  SUPABASE_CONFIG.url,
  SUPABASE_CONFIG.anonKey,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

// Auth functions
export const authService = {
  signUp: async (email: string, password: string, userData: any) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: userData,
      },
    });
    return { data, error };
  },

  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  getCurrentUser: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },

  updateUser: async (updates: any) => {
    const { data, error } = await supabase.auth.updateUser(updates);
    return { data, error };
  },
};

// Database functions
export const dbService = {
  // Profile operations
  createProfile: async (profile: any) => {
    const { data, error } = await supabase
      .from('profiles')
      .insert([profile])
      .select();
    return { data, error };
  },

  getProfile: async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    return { data, error };
  },

  updateProfile: async (userId: string, updates: any) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('user_id', userId)
      .select();
    return { data, error };
  },

  // Doctor operations
  getDoctors: async (specialization?: string, city?: string) => {
    let query = supabase
      .from('doctors')
      .select(`
        *,
        profiles(*)
      `)
      .eq('verification_status', 'verified');

    if (specialization) {
      query = query.contains('specialization', [specialization]);
    }
    
    if (city) {
      query = query.eq('city', city);
    }

    const { data, error } = await query;
    return { data, error };
  },

  // Appointment operations
  createAppointment: async (appointment: any) => {
    const { data, error } = await supabase
      .from('appointments')
      .insert([appointment])
      .select();
    return { data, error };
  },

  getAppointments: async (userId: string, role: string) => {
    const column = role === 'patient' ? 'patient_id' : 'doctor_id';
    const { data, error } = await supabase
      .from('appointments')
      .select(`
        *,
        patient:profiles!appointments_patient_id_fkey(*),
        doctor:doctors(*, profiles(*))
      `)
      .eq(column, userId)
      .order('appointment_date', { ascending: true });
    return { data, error };
  },

  // Pharmacy operations
  getNearbyPharmacies: async (latitude: number, longitude: number, radius: number = 5) => {
    // Using PostGIS functions for geospatial queries
    const { data, error } = await supabase.rpc('nearby_pharmacies', {
      lat: latitude,
      lng: longitude,
      radius_km: radius,
    });
    return { data, error };
  },

  // Prescription operations
  createPrescription: async (prescription: any) => {
    const { data, error } = await supabase
      .from('prescriptions')
      .insert([prescription])
      .select();
    return { data, error };
  },

  getPrescriptions: async (patientId: string) => {
    const { data, error } = await supabase
      .from('prescriptions')
      .select(`
        *,
        doctor:doctors(*, profiles(*)),
        medications(*)
      `)
      .eq('patient_id', patientId)
      .order('issued_date', { ascending: false });
    return { data, error };
  },
};
