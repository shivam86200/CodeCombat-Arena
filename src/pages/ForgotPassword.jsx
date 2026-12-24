import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import Button from '../components/Button';
import Input from '../components/Input';
import api from '../services/api';

const getPasswordStrength = (password) => {
  if (!password) return null;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNum = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const minLength = password.length >= 8;

  let score = 0;
  if (hasUpper) score++;
  if (hasLower) score++;
  if (hasNum) score++;
  if (hasSpecial) score++;
  if (minLength) score++;

  if (score < 3) return { label: 'Weak', color: 'bg-red-500', width: 'w-1/4' };
  if (score < 5) return { label: 'Medium', color: 'bg-yellow-500', width: 'w-2/4' };
  return { label: 'Strong', color: 'bg-green-500', width: 'w-full' };
};

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: Reset, 4: Success
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Timer State
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes = 120s

  const otpRefs = useRef([]);

  // Timer Countdown Effect
  useEffect(() => {
    if (step !== 2 && step !== 3) return;
    if (timeLeft <= 0) return;
    
    const timerId = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timerId);
  }, [step, timeLeft]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Handlers for OTP Inputs
  const handleOtpChange = (index, value) => {
    if (!/^[0-9]*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // API Calls
  const requestOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email) {
      setError('Please enter your email.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await api.post('/auth/forgot-password', { email });
      setStep(2);
      setTimeLeft(120); // Reset timer to 2 mins
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP. User may not exist.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length < 6) {
      setError('Please enter all 6 digits.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await api.post('/auth/verify-otp', { email, otp: otpString });
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    
    const strength = getPasswordStrength(password);
    if (!strength || strength.label !== 'Strong') {
      setError('Password must contain upper, lower, number, and special character, min 8 chars.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await api.post('/auth/reset-password', { 
        email, 
        otp: otp.join(''), 
        password 
      });
      setStep(4);
      setTimeout(() => {
        navigate('/login');
      }, 3000); // Auto redirect after 3 seconds
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const strength = getPasswordStrength(password);

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary-600/10 rounded-full blur-[100px] -z-10" />

      <div className="w-full max-w-md">
        
        {/* Back to Login */}
        {step < 4 && (
          <Link to="/login" className="inline-flex items-center text-sm font-medium text-slate-400 hover:text-white transition-colors mb-6 group">
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Login
          </Link>
        )}

        <div className="glass rounded-2xl p-8 border border-white/5 shadow-2xl relative overflow-hidden">
          
          {/* Animated Header */}
          <div className="text-center mb-8">
            <div className={`mx-auto w-16 h-16 rounded-2xl mb-4 flex items-center justify-center transition-all duration-500 ${step === 4 ? 'bg-green-500/20 text-green-400' : 'bg-primary-500/20 text-primary-400'}`}>
              {step === 1 && <ShieldCheck className="w-8 h-8" />}
              {step === 2 && <Mail className="w-8 h-8" />}
              {step === 3 && <Lock className="w-8 h-8" />}
              {step === 4 && <CheckCircle2 className="w-10 h-10 animate-bounce" />}
            </div>
            <h1 className="text-2xl font-bold text-white transition-opacity duration-300">
              {step === 1 && 'Forgot Password'}
              {step === 2 && 'Verify Your Email'}
              {step === 3 && 'Create New Password'}
              {step === 4 && 'Password Reset Successfully!'}
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              {step === 1 && 'Enter your registered email address to receive a verification code.'}
              {step === 2 && `We've sent a 6-digit code to ${email}`}
              {step === 3 && 'Please choose a strong and secure password.'}
              {step === 4 && 'You will be redirected to the login page momentarily.'}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="flex items-start gap-3 p-3 mb-6 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm animate-pulse">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: EMAIL */}
          {step === 1 && (
            <form onSubmit={requestOtp} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <Input
                label="Email Address"
                type="email"
                icon={Mail}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
              <Button type="submit" fullWidth loading={loading}>
                Send Verification Code
              </Button>
            </form>
          )}

          {/* STEP 2: OTP */}
          {step === 2 && (
            <form onSubmit={verifyOtp} className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="flex justify-between gap-2 sm:gap-3">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (otpRefs.current[index] = el)}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    className="w-12 h-14 text-center text-xl font-bold bg-slate-900 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/50 shadow-[0_0_15px_rgba(59,130,246,0.1)] focus:shadow-[0_0_20px_rgba(59,130,246,0.4)] transition-all"
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className={`font-mono font-medium ${timeLeft < 60 ? 'text-red-400' : 'text-slate-400'}`}>
                  Time left: {formatTime(timeLeft)}
                </span>
                <button
                  type="button"
                  onClick={requestOtp}
                  disabled={loading || timeLeft > 90} // Allow resend after 30 seconds (when timeLeft <= 90s)
                  className="text-primary-400 hover:text-primary-300 disabled:opacity-50 disabled:hover:text-primary-400 font-medium transition-colors"
                >
                  Resend Code
                </button>
              </div>

              <Button type="submit" fullWidth loading={loading}>
                Verify Code
              </Button>
            </form>
          )}

          {/* STEP 3: RESET PASSWORD */}
          {step === 3 && (
            <form onSubmit={resetPassword} className="space-y-5 animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="relative">
                <Input
                  label="New Password"
                  type={showPassword ? 'text' : 'password'}
                  icon={Lock}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, mixed case, number, symbol"
                  required
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[34px] text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {/* Password Strength Meter */}
              {password && strength && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Security strength</span>
                    <span className={`font-semibold ${strength.label === 'Strong' ? 'text-green-400' : strength.label === 'Medium' ? 'text-yellow-400' : 'text-red-400'}`}>{strength.label}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${strength.color} ${strength.width}`} />
                  </div>
                </div>
              )}

              <div className="relative">
                <Input
                  label="Confirm New Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  icon={Lock}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                />
                <button 
                  type="button" 
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-[34px] text-slate-400 hover:text-white"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <Button type="submit" fullWidth loading={loading} className="mt-2">
                Reset Password
              </Button>
            </form>
          )}

          {/* STEP 4: SUCCESS */}
          {step === 4 && (
            <div className="text-center animate-in zoom-in-95 duration-500">
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mb-6">
                <div className="h-full bg-green-500 animate-[progress_3s_ease-in-out_forwards]" />
              </div>
              <Button onClick={() => navigate('/login')} fullWidth className="bg-green-500 hover:bg-green-600 text-white">
                Go to Login Now
              </Button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
