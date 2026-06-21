import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { Button } from '../components/UI';
import { colors, radius, shadow } from '../theme';

export default function PremiumScreen({ navigation }) {
  const { user, subscribe } = useAuth();
  const [plans, setPlans] = useState([]);
  const [features, setFeatures] = useState([]);
  const [selected, setSelected] = useState('yearly');
  const [busy, setBusy] = useState(false);
  const isPremium = user?.plan === 'premium';

  useEffect(() => {
    api.summary().then((s) => { setPlans(s.plans || []); setFeatures(s.features || []); }).catch(() => {});
  }, []);

  const onSubscribe = async () => {
    setBusy(true);
    try {
      // PRODUCTION: trigger Google Play Billing purchase here, then verify the
      // purchase token on the server. This demo flips the flag directly.
      await subscribe(selected);
      Alert.alert('Welcome to Premium 🎉', 'Unlimited mocks, AI analysis and full statistics are now unlocked.',
        [{ text: 'Great', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Could not complete', e.message || 'Try again');
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={styles.hero}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.close}><Text style={{ color: '#fff', fontSize: 16 }}>✕</Text></TouchableOpacity>
          <View style={styles.crown}><Text style={{ fontSize: 26 }}>👑</Text></View>
          <Text style={styles.heroTitle}>CGL Prep Premium</Text>
          <Text style={styles.heroSub}>Unlimited practice. AI-powered insight.</Text>
        </View>

        <View style={{ padding: 18 }}>
          {isPremium ? (
            <View style={[styles.activeCard, shadow.card]}>
              <Text style={{ fontSize: 30 }}>✅</Text>
              <Text style={styles.activeTitle}>You're on Premium</Text>
              <Text style={styles.activeSub}>Enjoy unlimited mocks, AI analysis and statistics.</Text>
            </View>
          ) : (
            <>
              {plans.map((p) => {
                const on = selected === p.id;
                const perMonth = Math.round(p.amount / p.months);
                return (
                  <TouchableOpacity key={p.id} activeOpacity={0.9} onPress={() => setSelected(p.id)}
                    style={[styles.plan, on && styles.planOn, shadow.card]}>
                    <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.planLabel}>{p.label}</Text>
                        {p.badge && <View style={styles.badge}><Text style={styles.badgeTxt}>{p.badge}</Text></View>}
                      </View>
                      <Text style={styles.planPer}>₹{perMonth}/mo effective</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.planPrice}>₹{p.amount}</Text>
                      <Text style={styles.planPeriod}>/{p.period}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              <View style={styles.feats}>
                {features.map((f, i) => (
                  <View key={i} style={styles.feat}>
                    <View style={styles.check}><Text style={{ color: colors.green, fontWeight: '800' }}>✓</Text></View>
                    <Text style={styles.featTxt}>{f}</Text>
                  </View>
                ))}
              </View>

              <Button title={busy ? 'Processing…' : `Upgrade — ₹${plans.find((p) => p.id === selected)?.amount ?? ''}`}
                onPress={onSubscribe} loading={busy} style={{ marginTop: 18 }} />
              <Text style={styles.fine}>Billed via Google Play. Cancel anytime in Play Store.</Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  hero: { backgroundColor: colors.ink, paddingTop: 18, paddingBottom: 26, alignItems: 'center', borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  close: { position: 'absolute', top: 14, right: 16, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  crown: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.saffron, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  heroTitle: { color: '#fff', fontWeight: '800', fontSize: 21 },
  heroSub: { color: '#c6c9e8', fontSize: 13, marginTop: 5 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 2, borderColor: colors.line, padding: 15, marginBottom: 11 },
  planOn: { borderColor: colors.indigo, backgroundColor: '#fbfbff' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.indigo },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: colors.indigo },
  planLabel: { fontWeight: '800', fontSize: 15, color: colors.ink },
  planPer: { fontSize: 11, color: colors.muted, marginTop: 2 },
  planPrice: { fontWeight: '800', fontSize: 18, color: colors.ink },
  planPeriod: { fontSize: 11, color: colors.muted },
  badge: { backgroundColor: colors.saffron, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  badgeTxt: { color: '#fff', fontWeight: '800', fontSize: 9 },
  feats: { marginTop: 8, gap: 11 },
  feat: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  check: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  featTxt: { fontSize: 13.5, color: colors.text, fontWeight: '600', flex: 1 },
  fine: { fontSize: 10.5, color: colors.muted, textAlign: 'center', marginTop: 10 },
  activeCard: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 24, alignItems: 'center' },
  activeTitle: { fontWeight: '800', fontSize: 18, color: colors.ink, marginTop: 10 },
  activeSub: { color: colors.muted, textAlign: 'center', marginTop: 6 },
});
