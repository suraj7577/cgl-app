import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { useAuth } from './context/AuthContext';
import { GOOGLE, googleConfigured } from './googleConfig';

WebBrowser.maybeCompleteAuthSession();

// Shared hook for the "Continue with Google" buttons.
// Returns { signIn, loading } — call signIn() on press.
export function useGoogleAuth() {
  const { google } = useAuth();
  const [loading, setLoading] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    expoClientId: GOOGLE.expoClientId,
    webClientId: GOOGLE.webClientId,
    androidClientId: GOOGLE.androidClientId,
    iosClientId: GOOGLE.iosClientId,
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === 'success') {
      const idToken = response.params?.id_token;
      if (!idToken) { setLoading(false); Alert.alert('Google sign-in', 'No token returned. Try again.'); return; }
      google(idToken)
        .catch((e) => Alert.alert('Google sign-in failed', e.message || ''))
        .finally(() => setLoading(false));
    } else if (response.type === 'error' || response.type === 'dismiss' || response.type === 'cancel') {
      setLoading(false);
    }
  }, [response]);

  const signIn = async () => {
    if (!googleConfigured) {
      Alert.alert('Google sign-in not set up', 'Add your Google OAuth client IDs in src/googleConfig.js (and the backend .env) to enable it. See the README.');
      return;
    }
    setLoading(true);
    try { await promptAsync(); } catch (e) { setLoading(false); }
  };

  return { signIn, loading, ready: !!request };
}
