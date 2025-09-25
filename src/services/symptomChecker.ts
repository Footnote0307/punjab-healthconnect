import { SymptomCheckerResponse, Condition } from '@/types';


export const symptomCheckerService = {
  // Using EndlessMedical API (Free tier available)
  checkSymptoms: async (symptoms: string[], age: number, gender: string): Promise<SymptomCheckerResponse> => {
    try {
      // Initialize session
      const sessionResponse = await fetch('https://api.endlessmedical.com/v1/dx/InitSession', {
        method: 'POST',
      });
      const sessionData = await sessionResponse.json();
      const sessionId = sessionData.SessionID;

      // Set patient info
      await fetch('https://api.endlessmedical.com/v1/dx/AcceptTermsOfUse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          SessionID: sessionId,
          passPhrase: 'I have read, understood and I accept and agree to comply with the Terms of Use of EndlessMedicalAPI and Endless Medical services. The Terms of Use are available on endlessmedical.com',
        }),
      });

      await fetch('https://api.endlessmedical.com/v1/dx/SetSexAndAge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          SessionID: sessionId,
          Sex: gender === 'male' ? 'M' : 'F',
          Age: age,
        }),
      });

      // Add symptoms
      for (const symptom of symptoms) {
        await fetch('https://api.endlessmedical.com/v1/dx/UpdateFeature', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            SessionID: sessionId,
            name: symptom,
            value: 'true',
          }),
        });
      }

      // Get diagnosis
      const diagnosisResponse = await fetch('https://api.endlessmedical.com/v1/dx/Analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          SessionID: sessionId,
          NumberOfResults: 10,
        }),
      });

      const diagnosisData = await diagnosisResponse.json();
      
      const conditions: Condition[] = diagnosisData.Diseases?.map((disease: any) => ({
        name: disease.Name,
        probability: parseFloat(disease.Accuracy),
        description: disease.Info || 'No description available',
        symptoms: symptoms,
        treatment_suggestions: [],
      })) || [];

      // Determine severity based on top condition probability
      const topProbability = conditions[0]?.probability || 0;
      let severity: 'low' | 'medium' | 'high' | 'emergency' = 'low';
      
      if (topProbability > 80) severity = 'high';
      else if (topProbability > 60) severity = 'medium';
      else if (topProbability > 40) severity = 'low';

      return {
        possible_conditions: conditions,
        severity,
        recommendations: [
          'This is for informational purposes only',
          'Please consult with a healthcare professional',
          'Seek immediate medical attention if symptoms worsen',
        ],
        disclaimer: 'This symptom checker is not a substitute for professional medical advice, diagnosis, or treatment.',
      };

    } catch (error) {
      console.error('Symptom checker error:', error);
      return {
        possible_conditions: [],
        severity: 'low',
        recommendations: ['Unable to analyze symptoms. Please consult a healthcare provider.'],
        disclaimer: 'This symptom checker is not a substitute for professional medical advice.',
      };
    }
  },

  // Get list of common symptoms for autocomplete
  getCommonSymptoms: (): string[] => [
    'fever',
    'cough',
    'headache',
    'sore throat',
    'runny nose',
    'fatigue',
    'body aches',
    'nausea',
    'vomiting',
    'diarrhea',
    'dizziness',
    'chest pain',
    'shortness of breath',
    'abdominal pain',
    'back pain',
    'joint pain',
    'skin rash',
    'loss of appetite',
    'difficulty sleeping',
    'difficulty concentrating',
  ],
};
