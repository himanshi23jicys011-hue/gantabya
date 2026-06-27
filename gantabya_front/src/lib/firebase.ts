// Firebase app + phone-auth helpers used for SMS OTP verification at signup.
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyB5y1IO6M2a6jSpbaO-RpHxL3xbqHIqBkA',
  authDomain: 'gantabya-prod.firebaseapp.com',
  projectId: 'gantabya-prod',
  storageBucket: 'gantabya-prod.firebasestorage.app',
  messagingSenderId: '1031144692167',
  appId: '1:1031144692167:web:eab75472accb84fc12a1e2',
  measurementId: 'G-TBJ0Q63KYL',
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
// Render SMS in the user's locale-independent default (English) for clarity.
auth.languageCode = 'en';

// Supported dialing regions. Base currency/markets are Nepal + India only.
// `flag` is a CDN image URL (emoji flags don't render in <option>/many browsers).
export const COUNTRY_CODES = [
  { code: 'NP', dialCode: '+977', label: 'Nepal', flag: 'https://flagcdn.com/24x18/np.png' },
  { code: 'IN', dialCode: '+91', label: 'India', flag: 'https://flagcdn.com/24x18/in.png' },
] as const;

export type CountryCode = (typeof COUNTRY_CODES)[number]['code'];

// Build an E.164 number from a local number + selected country.
export function toE164(country: CountryCode, localNumber: string): string {
  const dial = COUNTRY_CODES.find((c) => c.code === country)?.dialCode ?? '';
  const digits = localNumber.replace(/\D/g, '').replace(/^0+/, '');
  return `${dial}${digits}`;
}

let recaptchaVerifier: RecaptchaVerifier | null = null;

// Lazily create (and reuse) an invisible reCAPTCHA bound to a container element.
export function getRecaptcha(containerId: string): RecaptchaVerifier {
  if (!recaptchaVerifier) {
    recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
    });
  }
  return recaptchaVerifier;
}

// Reset the verifier so a fresh challenge is issued on the next send.
export function clearRecaptcha() {
  try {
    recaptchaVerifier?.clear();
  } catch {
    /* no-op */
  }
  recaptchaVerifier = null;
}

// Send an SMS OTP to an E.164 phone number. Returns a confirmation handle.
export async function sendPhoneOtp(
  e164Phone: string,
  containerId: string
): Promise<ConfirmationResult> {
  const verifier = getRecaptcha(containerId);
  return signInWithPhoneNumber(auth, e164Phone, verifier);
}
