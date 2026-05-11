import ReactNativeBiometrics, {BiometryTypes} from 'react-native-biometrics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const rnBiometrics = new ReactNativeBiometrics();
const BIOMETRIC_PREF_KEY = '@tbox2_biometric_enabled';

export type BiometricType = 'FaceID' | 'TouchID' | 'Biometrics' | null;

export async function getBiometricType(): Promise<BiometricType> {
  try {
    const {available, biometryType} = await rnBiometrics.isSensorAvailable();
    if (!available) return null;
    if (biometryType === BiometryTypes.FaceID) return 'FaceID';
    if (biometryType === BiometryTypes.TouchID) return 'TouchID';
    if (biometryType === BiometryTypes.Biometrics) return 'Biometrics';
    return null;
  } catch {
    return null;
  }
}

export function getBiometricLabel(type: BiometricType): string {
  if (type === 'FaceID') return 'Face ID';
  if (type === 'TouchID') return 'Touch ID';
  if (type === 'Biometrics') return 'Biometrics';
  return '';
}

export async function isBiometricEnabled(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(BIOMETRIC_PREF_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_PREF_KEY, enabled ? 'true' : 'false');
}

export async function promptBiometric(reason: string): Promise<boolean> {
  try {
    const {success} = await rnBiometrics.simplePrompt({promptMessage: reason});
    return success;
  } catch {
    return false;
  }
}
