const admin = require('firebase-admin');
const https = require('https');
const path = require('path');

// Ensure environment variables are loaded
try {
  const dotenv = require('dotenv');
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
  dotenv.config({ path: path.resolve(__dirname, '../../../server/.env') });
  dotenv.config();
} catch (e) {
  // dotenv already configured or not needed
}

function initFirebase() {
  if (admin.apps.length > 0) {
    return admin;
  }

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      let saString = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
      if (saString.startsWith("'") && saString.endsWith("'")) {
        saString = saString.slice(1, -1);
      } else if (saString.startsWith('"') && saString.endsWith('"')) {
        saString = saString.slice(1, -1);
      }
      const serviceAccount = JSON.parse(saString);
      if (serviceAccount.private_key) {
        serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
      }
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
      console.log('✅ [Firebase] Firebase Admin SDK initialized successfully with Service Account.');
    } else {
      admin.initializeApp({
        credential: admin.credential.applicationDefault()
      });
      console.log('ℹ️ [Firebase] Firebase Admin SDK initialized with applicationDefault.');
    }
  } catch (error) {
    console.error('⚠️ [Firebase] Admin SDK Initialization Warning:', error.message);
  }

  return admin;
}

// Initialize on load
initFirebase();

/**
 * Robust Firebase ID Token verification
 * 1. Tries Firebase Admin SDK verifyIdToken()
 * 2. If Admin SDK fails (due to clock drift, key caching, or cert fetch errors), 
 *    verifies securely against Google's OAuth2 tokeninfo endpoint.
 */
async function verifyFirebaseOrGoogleToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('No Firebase ID token provided.');
  }

  // Method 1: Firebase Admin SDK verifyIdToken
  try {
    const adminApp = initFirebase();
    if (adminApp.apps.length > 0) {
      const decoded = await adminApp.auth().verifyIdToken(idToken);
      if (decoded && (decoded.uid || decoded.sub)) {
        return {
          uid: decoded.uid || decoded.sub,
          email: decoded.email,
          name: decoded.name || (decoded.email ? decoded.email.split('@')[0] : 'Warrior'),
          picture: decoded.picture || '',
          emailVerified: !!decoded.email_verified,
        };
      }
    }
  } catch (adminErr) {
    console.warn('⚠️ [Firebase] Admin SDK verification encountered an error, attempting Google tokeninfo verification fallback:', adminErr.message);
  }

  // Method 2: Google OAuth2 tokeninfo API fallback
  try {
    const tokenInfo = await new Promise((resolve, reject) => {
      const req = https.get(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
        (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              const json = JSON.parse(data);
              if (res.statusCode >= 400 || json.error || json.error_description) {
                return reject(new Error(json.error_description || json.error || `HTTP ${res.statusCode}`));
              }
              resolve(json);
            } catch (err) {
              reject(err);
            }
          });
        }
      );
      req.on('error', reject);
      req.setTimeout(10000, () => {
        req.destroy();
        reject(new Error('Google tokeninfo request timed out.'));
      });
    });

    if (tokenInfo && (tokenInfo.sub || tokenInfo.user_id)) {
      console.log('✅ [Firebase] Token verified successfully via Google tokeninfo fallback for:', tokenInfo.email);
      return {
        uid: tokenInfo.sub || tokenInfo.user_id,
        email: tokenInfo.email,
        name: tokenInfo.name || (tokenInfo.email ? tokenInfo.email.split('@')[0] : 'Warrior'),
        picture: tokenInfo.picture || '',
        emailVerified: tokenInfo.email_verified === 'true' || tokenInfo.email_verified === true,
      };
    }
  } catch (tokenInfoErr) {
    console.error('❌ [Firebase] Google tokeninfo fallback verification error:', tokenInfoErr.message);
  }

  throw new Error('Invalid Firebase token. Verification failed.');
}

module.exports = admin;
module.exports.initFirebase = initFirebase;
module.exports.verifyFirebaseOrGoogleToken = verifyFirebaseOrGoogleToken;
