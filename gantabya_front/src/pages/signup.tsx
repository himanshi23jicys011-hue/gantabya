import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../lib/api';
import { API_ENDPOINTS, APP_NAME } from '../config';
import busLogo from '../assets/buslogo.jpg';
import { FaEnvelope, FaLock, FaUser } from 'react-icons/fa';
import PhoneVerify from '../components/PhoneVerify';
import type { CountryCode } from '../lib/firebase';

// Signup is a small state machine:
//   'form'  → name + password + phone (verified via Firebase SMS OTP)
//   'email' → optional: add a Gmail (or Skip)
//   'otp'   → verify the email OTP
type Step = 'form' | 'email' | 'otp';

export function Signup() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('form');

  const [formData, setFormData] = useState({ name: '', password: '' });
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<CountryCode | ''>('');

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Step 1: create the account (phone already verified on the client).
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone || !country) {
      setError('Please verify your phone number first');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const res = await api.post(API_ENDPOINTS.USER_SIGNUP, {
        ...formData,
        phone,
        country,
      });
      // Auto sign-in so the optional add-email step is authenticated.
      if (res.data.token) {
        localStorage.setItem('authToken', res.data.token);
      }
      setSuccess('Account created! Add an email below or skip.');
      setStep('email');
    } catch (err: any) {
      setError(err.response?.data?.errorMessage || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: send OTP to the email the user optionally provides.
  const handleSendEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await api.post(API_ENDPOINTS.USER_ADD_EMAIL, { email });
      setSuccess('Verification code sent to your email.');
      setStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.errorMessage || 'Could not send code');
    } finally {
      setLoading(false);
    }
  };

  // Step 3: verify OTP → email saved to the account.
  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await api.post(API_ENDPOINTS.USER_VERIFY_ADDED_EMAIL, { email, otp });
      setSuccess('Email added! Redirecting...');
      setTimeout(() => navigate('/home'), 1200);
    } catch (err: any) {
      setError(
        err.response?.data?.errorMessage ||
          err.response?.data?.message ||
          'Verification failed'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => navigate('/home');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo and Brand */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <img
              src={busLogo}
              alt="Go Gantabya Logo"
              className="w-24 h-24 rounded-full shadow-lg object-cover"
            />
          </div>
          <h1 className="text-4xl font-bold text-indigo-900">{APP_NAME}</h1>
          <p className="text-gray-600 mt-2">
            {step === 'form' ? 'Create your account' : 'Add your email (optional)'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* STEP 1: account details */}
          {step === 'form' && (
            <form onSubmit={handleSignup} className="space-y-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <FaUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Enter your full name"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Create a password"
                    minLength={6}
                  />
                </div>
              </div>

              {/* Phone Verification (Firebase SMS OTP) */}
              <PhoneVerify
                variant="light"
                onVerified={(verifiedPhone, verifiedCountry) => {
                  setPhone(verifiedPhone);
                  setCountry(verifiedCountry);
                }}
              />

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}
              {success && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !phone}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
              >
                {loading
                  ? 'Creating Account...'
                  : !phone
                  ? 'Verify phone to continue'
                  : 'Sign Up'}
              </button>
            </form>
          )}

          {/* STEP 2: optional email */}
          {step === 'email' && (
            <form onSubmit={handleSendEmailOtp} className="space-y-6">
              <p className="text-sm text-gray-600">
                Add an email to receive your ticket and booking updates. This is
                optional — you can skip it and add it later.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Enter your email"
                  />
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}
              {success && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
              >
                {loading ? 'Sending code...' : 'Send verification code'}
              </button>
              <button
                type="button"
                onClick={handleSkip}
                className="w-full text-gray-500 py-2 rounded-lg font-medium hover:text-gray-700 transition-colors"
              >
                Skip for now
              </button>
            </form>
          )}

          {/* STEP 3: verify email OTP */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyEmail} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP
                </label>
                <input
                  type="text"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-center text-2xl tracking-widest"
                  placeholder="000000"
                  maxLength={6}
                />
                <p className="text-sm text-gray-500 mt-2 text-center">
                  Check {email} for the verification code
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}
              {success && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                  {success}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:bg-gray-400"
              >
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>
              <button
                type="button"
                onClick={handleSkip}
                className="w-full text-gray-500 py-2 rounded-lg font-medium hover:text-gray-700 transition-colors"
              >
                Skip for now
              </button>
            </form>
          )}

          {/* Links */}
          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link
                to="/signin"
                className="text-indigo-600 hover:text-indigo-700 font-semibold"
              >
                Sign In
              </Link>
            </p>
            <p className="text-sm text-gray-600">
              Are you a bus operator?{' '}
              <Link
                to="/plus/signup"
                className="text-yellow-600 hover:text-yellow-700 font-semibold"
              >
                Join as Admin
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
