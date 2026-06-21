// Real Google Sign-In configuration.
// Create OAuth client IDs in Google Cloud Console (APIs & Services > Credentials)
// for each platform, then paste them here. See README for the full setup.
//
// IMPORTANT: the SAME client IDs must be listed in the backend .env as
// GOOGLE_CLIENT_IDS (comma-separated) so the server can verify the token.
export const GOOGLE = {
  expoClientId: 'YOUR_EXPO_OR_WEB_CLIENT_ID.apps.googleusercontent.com',
  webClientId: 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
  androidClientId: 'YOUR_ANDROID_CLIENT_ID.apps.googleusercontent.com',
  iosClientId: 'YOUR_IOS_CLIENT_ID.apps.googleusercontent.com',
};

export const googleConfigured = !Object.values(GOOGLE).some((v) => v.startsWith('YOUR_'));
