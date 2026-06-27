import { useEffect, useRef, useState } from 'react';
import type { ConfirmationResult } from 'firebase/auth';
import {
  COUNTRY_CODES,
  type CountryCode,
  toE164,
  sendPhoneOtp,
  clearRecaptcha,
} from '../lib/firebase';

interface PhoneVerifyProps {
  // Called once the SMS OTP is confirmed, with the E.164 phone and country.
  onVerified: (phone: string, country: CountryCode) => void;
  // Visual theme to match the host signup page.
  variant?: 'light' | 'dark';
}

const RECAPTCHA_ID = 'phone-recaptcha-container';

export default function PhoneVerify({
  onVerified,
  variant = 'light',
}: PhoneVerifyProps) {
  const [country, setCountry] = useState<CountryCode>('NP');
  const [localNumber, setLocalNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(
    null
  );
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the country menu when clicking outside it.
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [menuOpen]);

  const dark = variant === 'dark';
  const selected = COUNTRY_CODES.find((c) => c.code === country);
  const labelCls = `block text-sm font-medium mb-2 ${
    dark ? 'text-gray-300' : 'text-gray-700'
  }`;
  const inputCls = dark
    ? 'block w-full px-3 py-3 border border-slate-600 bg-slate-700 rounded-lg placeholder-gray-500 text-white focus:outline-none focus:ring-2 focus:ring-yellow-500'
    : 'block w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const btnCls = dark
    ? 'bg-yellow-500 text-slate-900 hover:bg-yellow-600'
    : 'bg-indigo-600 text-white hover:bg-indigo-700';

  const dialCode =
    COUNTRY_CODES.find((c) => c.code === country)?.dialCode ?? '';

  const handleSendOtp = async () => {
    setError('');
    const e164 = toE164(country, localNumber);
    if (!/^\+(977|91)\d{6,12}$/.test(e164)) {
      setError('Enter a valid phone number for the selected country');
      return;
    }
    setLoading(true);
    try {
      const result = await sendPhoneOtp(e164, RECAPTCHA_ID);
      setConfirmation(result);
    } catch (err: any) {
      clearRecaptcha();
      setError(err?.message || 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!confirmation) return;
    setError('');
    setLoading(true);
    try {
      await confirmation.confirm(otp);
      setVerified(true);
      onVerified(toE164(country, localNumber), country);
    } catch {
      setError('Invalid OTP. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (verified) {
    return (
      <div
        className={`px-4 py-3 rounded-lg text-sm ${
          dark
            ? 'bg-green-900/50 border border-green-500 text-green-200'
            : 'bg-green-50 border border-green-200 text-green-700'
        }`}
      >
        ✓ Phone {dialCode} {localNumber} verified
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <label className={labelCls}>Phone Number</label>
        <div className="flex gap-2">
          {/* Country selector — custom dropdown so real flag images render */}
          <div className="relative flex-none" ref={menuRef}>
            <button
              type="button"
              disabled={!!confirmation}
              onClick={() => setMenuOpen((o) => !o)}
              className={`${inputCls} w-28 flex items-center gap-2 disabled:opacity-60`}
            >
              {selected && (
                <img
                  src={selected.flag}
                  alt={selected.label}
                  className="w-6 h-[18px] object-cover rounded-sm flex-none"
                />
              )}
              <span>{selected?.dialCode}</span>
              <svg
                className="w-4 h-4 ml-auto flex-none opacity-70"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            {menuOpen && (
              <div
                className={`absolute z-10 mt-1 w-44 rounded-lg border shadow-lg overflow-hidden ${
                  dark
                    ? 'bg-slate-700 border-slate-600'
                    : 'bg-white border-gray-300'
                }`}
              >
                {COUNTRY_CODES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCountry(c.code);
                      setMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm ${
                      dark
                        ? 'text-white hover:bg-slate-600'
                        : 'text-gray-800 hover:bg-gray-100'
                    }`}
                  >
                    <img
                      src={c.flag}
                      alt={c.label}
                      className="w-6 h-[18px] object-cover rounded-sm flex-none"
                    />
                    <span className="flex-1">{c.label}</span>
                    <span className="opacity-70">{c.dialCode}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <input
            type="tel"
            value={localNumber}
            onChange={(e) => setLocalNumber(e.target.value)}
            disabled={!!confirmation}
            placeholder="Mobile number"
            className={inputCls}
          />
        </div>
      </div>

      {!confirmation ? (
        <button
          type="button"
          onClick={handleSendOtp}
          disabled={loading || !localNumber}
          className={`w-full py-2.5 rounded-lg font-semibold transition-colors disabled:opacity-50 ${btnCls}`}
        >
          {loading ? 'Sending OTP...' : 'Send OTP'}
        </button>
      ) : (
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Enter SMS OTP</label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="000000"
              maxLength={6}
              className={`${inputCls} text-center tracking-widest`}
            />
          </div>
          <button
            type="button"
            onClick={handleVerifyOtp}
            disabled={loading || otp.length < 6}
            className={`w-full py-2.5 rounded-lg font-semibold transition-colors disabled:opacity-50 ${btnCls}`}
          >
            {loading ? 'Verifying...' : 'Verify Phone'}
          </button>
        </div>
      )}

      {error && (
        <div
          className={`px-4 py-2 rounded-lg text-sm ${
            dark
              ? 'bg-red-900/50 border border-red-500 text-red-200'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {error}
        </div>
      )}

      {/* Invisible reCAPTCHA mount point for Firebase phone auth */}
      <div id={RECAPTCHA_ID} />
    </div>
  );
}
