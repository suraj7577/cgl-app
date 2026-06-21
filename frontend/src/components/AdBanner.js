import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, radius } from '../theme';

// Ads show for FREE users and are hidden for PREMIUM (ad-free).
//
// This renders a PLACEHOLDER banner. Real ads (Google AdMob) need a native
// build — they do NOT show in Expo Go. To go live:
//   1. expo install react-native-google-mobile-ads
//   2. add the config plugin + your AdMob app/unit IDs in app.json
//   3. build a dev/production client (eas build) — not Expo Go
//   4. replace the View below with <BannerAd unitId=... size=... />
export default function AdBanner({ style }) {
  const { user } = useAuth();
  if (user?.plan === 'premium') return null; // ad-free for premium
  return (
    <View style={[styles.wrap, style]}>
      <Text style={styles.tag}>AD</Text>
      <Text style={styles.txt}>Your ad here · upgrade to Premium to remove ads</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 56, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed',
    backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  tag: { fontSize: 9, fontWeight: '800', color: colors.muted, backgroundColor: colors.paper, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5 },
  txt: { fontSize: 11.5, color: colors.muted, flex: 1 },
});
