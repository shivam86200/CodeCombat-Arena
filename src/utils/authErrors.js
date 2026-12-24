/**
 * Helper to extract user-friendly error messages from Firebase Auth or Backend API errors.
 */
export const getAuthErrorMessage = (err, defaultMessage = 'Google Login failed.') => {
  // 1. Check if backend returned an API response message
  if (err.response?.data?.message) {
    return err.response.data.message;
  }

  // 2. Network / connection failure to backend
  if (err.response && (err.response.status === 504 || err.response.status === 502 || typeof err.response.data === 'string')) {
    return 'Cannot connect to backend server. Please ensure the backend server is running.';
  }

  // 3. Handle Firebase Auth errors (err.code or err.message)
  const code = err.code || err?.error?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Google sign-in popup was blocked by your browser. Please allow popups for this website.';
    case 'auth/cancelled-popup-request':
      return 'Google sign-in request was cancelled.';
    case 'auth/unauthorized-domain':
      return 'Domain not authorized in Firebase Console. Go to Firebase Console > Authentication > Settings > Authorized domains and add your current domain/localhost.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is disabled in Firebase Console. Go to Firebase Console > Authentication > Sign-in method and enable Google.';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API Key. Please check VITE_FIREBASE_API_KEY in .env.';
    case 'auth/network-request-failed':
      return 'Network error occurred during Google sign-in. Please check your internet connection.';
    default:
      if (err.message) {
        return err.message.replace(/^Firebase:\s*/i, '').replace(/\s*\(auth\/.*\)\.?$/, '');
      }
      return defaultMessage;
  }
};
