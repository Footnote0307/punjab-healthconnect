import { useState, useCallback } from 'react';

interface FormValidation {
  [key: string]: (value: any) => string | null;
}

interface UseFormReturn<T> {
  values: T;
  errors: { [K in keyof T]?: string };
  touched: { [K in keyof T]?: boolean };
  isValid: boolean;
  setValue: (name: keyof T, value: T[keyof T]) => void;
  setError: (name: keyof T, error: string) => void;
  clearError: (name: keyof T) => void;
  handleChange: (name: keyof T) => (value: T[keyof T]) => void;
  handleBlur: (name: keyof T) => () => void;
  validate: (name?: keyof T) => boolean;
  validateAll: () => boolean;
  reset: (newValues?: Partial<T>) => void;
  setValues: (newValues: Partial<T>) => void;
}

export const useForm = <T extends Record<string, any>>(
  initialValues: T,
  validationRules: FormValidation = {}
): UseFormReturn<T> => {
  const [values, setFormValues] = useState<T>(initialValues);
  const [errors, setFormErrors] = useState<{ [K in keyof T]?: string }>({});
  const [touched, setTouched] = useState<{ [K in keyof T]?: boolean }>({});

  const setValue = useCallback((name: keyof T, value: T[keyof T]) => {
    setFormValues(prev => ({ ...prev, [name]: value }));
    
    // Clear error when value changes
    if (errors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const setError = useCallback((name: keyof T, error: string) => {
    setFormErrors(prev => ({ ...prev, [name]: error }));
  }, []);

  const clearError = useCallback((name: keyof T) => {
    setFormErrors(prev => ({ ...prev, [name]: undefined }));
  }, []);

  const handleChange = useCallback((name: keyof T) => (value: T[keyof T]) => {
    setValue(name, value);
  }, [setValue]);

  const handleBlur = useCallback((name: keyof T) => () => {
    setTouched(prev => ({ ...prev, [name]: true }));
    validate(name);
  }, []);

  const validate = useCallback((name?: keyof T): boolean => {
    const fieldsToValidate = name ? [name] : Object.keys(validationRules) as (keyof T)[];
    let isFormValid = true;
    const newErrors: { [K in keyof T]?: string } = { ...errors };

    fieldsToValidate.forEach((fieldName) => {
      const validator = validationRules[fieldName as string];
      if (validator) {
        const error = validator(values[fieldName]);
        if (error) {
          newErrors[fieldName] = error;
          isFormValid = false;
        } else {
          newErrors[fieldName] = undefined;
        }
      }
    });

    setFormErrors(newErrors);
    return isFormValid;
  }, [values, errors, validationRules]);

  const validateAll = useCallback((): boolean => {
    return validate();
  }, [validate]);

  const reset = useCallback((newValues?: Partial<T>) => {
    setFormValues({ ...initialValues, ...newValues });
    setFormErrors({});
    setTouched({});
  }, [initialValues]);

  const setValues = useCallback((newValues: Partial<T>) => {
    setFormValues(prev => ({ ...prev, ...newValues }));
  }, []);

  const isValid = Object.values(errors).every(error => !error);

  return {
    values,
    errors,
    touched,
    isValid,
    setValue,
    setError,
    clearError,
    handleChange,
    handleBlur,
    validate,
    validateAll,
    reset,
    setValues,
  };
};
