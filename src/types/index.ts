export interface User {
  id: string;
  email: string;
  role: 'patient' | 'doctor' | 'pharmacist' | 'government_admin';
  profile: UserProfile;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string;
  phone_number?: string;
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  emergency_contact?: string;
  biometric_id?: string;
  preferred_language: 'en' | 'hi' | 'pa';
  expo_push_token?: string;
}

export interface Doctor extends UserProfile {
  license_number: string;
  specialization: string[];
  qualification: string;
  experience_years: number;
  consultation_fee: number;
  availability_hours: string;
  rating: number;
  verification_status: 'verified' | 'pending' | 'rejected';
}

export interface Pharmacy {
  id: string;
  name: string;
  owner_id: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  phone_number: string;
  email?: string;
  license_number: string;
  opening_hours: string;
  services: string[];
  rating: number;
  created_at: string;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  type: 'in_person' | 'telemedicine';
  jitsi_room_id?: string;
  symptoms: string;
  notes?: string;
  prescription_id?: string;
}

export interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id?: string;
  medications: Medication[];
  diagnosis: string;
  notes?: string;
  issued_date: string;
  valid_until: string;
  status: 'active' | 'filled' | 'expired';
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
  generic_name?: string;
}

export interface SymptomCheckerResponse {
  possible_conditions: Condition[];
  severity: 'low' | 'medium' | 'high' | 'emergency';
  recommendations: string[];
  disclaimer: string;
}

export interface Condition {
  name: string;
  probability: number;
  description: string;
  symptoms: string[];
  treatment_suggestions: string[];
}

export interface PharmacyStock {
  id: string;
  pharmacy_id: string;
  medication_id: string;
  quantity: number;
  unit_price: number;
  expiry_date: string;
  batch_number: string;
  manufacturer: string;
}
