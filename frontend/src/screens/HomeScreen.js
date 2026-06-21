import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { colors, radius, shadow } from '../theme';
import AdBanner from '../components/AdBanner';

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    api.summary().then((s) => active && setSummary(s)).catch(() => {}).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);
  useFocusEffect(load);

  const isPremium = user?.plan === 'premium';
  const startPrice = summary?.plans?.[0]?.amount ?? 99;

  const startExam = (paperId) => {
    if (!isPremium && summary && summary.mocksLeft <= 0) {
      return Alert.alert('Daily limit reached', 'You\u2019ve used today\u2019s free tests. Upgrade to Premium for unlimited.',
        [{ text: 'Not now' }, { text: 'Go Premium', onPress: () => navigation.navigate('Premium') }]);
    }
    navigation.navigate('Exam', { paperId });
  };

  const onSignOut = () => Alert.alert('Sign out', 'Are you sure you want to sign out?',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: logout }]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }}>
        <View style={styles.topbar}>
          <View>
            <Text style={styles.hello}>Good to see you 👋</Text>
            <Text style={styles.name}>{user?.name || 'Aspirant'}</Text>
          </View>
          <TouchableOpacity style={styles.signout} onPress={onSignOut}>
            <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12 }}>⏻ Sign out</Text>
          </TouchableOpacity>
        </View>

        {/* Plan banner */}
        <View style={[styles.planbar, isPremium && { backgroundColor: colors.greenSoft, borderColor: '#bdebd2' }]}>
          <View style={[styles.planPill, isPremium && { backgroundColor: colors.green }]}>
            <Text style={styles.planPillTxt}>{isPremium ? 'PREMIUM' : 'FREE'}</Text>
          </View>
          <Text style={styles.planTxt}>
            {isPremium ? 'Unlimited mocks, papers & statistics.'
              : `${summary?.mocksLeft ?? '–'} of ${summary?.mocksPerDay ?? 2} mocks left today`}
          </Text>
        </View>

        {/* Tier blocks */}
        <View style={styles.blocks}>
          <TierBlock title={'Tier 1\nExam'} meta="100 Q · 60 min"
            count={summary?.bank?.tier1Total} bg="#3340C4" onPress={() => startExam('t1')} />
          <TierBlock title={'Tier 2\nExam'} meta="Paper 1 · 2 · 3"
            count={summary?.bank?.tier2Total} bg="#27406e" onPress={() => navigation.navigate('PaperSelect')} />
        </View>

        {/* Feature shortcuts */}
        <View style={styles.feats}>
          <FeatureCard icon="📄" title="Previous Year" sub="Real exam papers" onPress={() => navigation.navigate('PYQList')} />
          <FeatureCard icon="📈" title="Rank Predictor" sub="Estimate your rank" onPress={() => navigation.navigate('RankPredictor')} />
        </View>


        {/* Snapshot */}
        <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('Stats')}>
          <View style={[styles.snap, shadow.card]}>
            <View style={styles.snapRow}>
              <Text style={styles.snapTitle}>Your snapshot</Text>
              <Text style={styles.link}>View stats →</Text>
            </View>
            {loading ? <ActivityIndicator color={colors.indigo} style={{ marginTop: 10 }} /> : (
              <View style={styles.snapStats}>
                <Stat value={`${summary?.avgAccuracy ?? 0}%`} label="Avg. accuracy" />
                <Stat value={summary?.mocksTaken ?? 0} label="Mocks done" />
                <Stat value={summary?.bestScore ?? 0} label="Best score" />
              </View>
            )}
          </View>
        </TouchableOpacity>

        {/* Premium upsell */}
        {!isPremium && (
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('Premium')}>
            <View style={styles.upsell}>
              <View style={styles.crown}><Text style={{ fontSize: 18 }}>👑</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.upTitle}>Go unlimited</Text>
                <Text style={styles.upSub}>Unlimited mocks, papers & full stats</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.from}>from</Text>
                <Text style={styles.price}>₹{startPrice}</Text>
                <Text style={styles.period}>/month</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}

        <AdBanner style={{ marginTop: 16 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureCard({ icon, title, sub, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={{ flex: 1 }}>
      <View style={styles.feat}>
        <Text style={{ fontSize: 22 }}>{icon}</Text>
        <Text style={styles.featTitle}>{title}</Text>
        <Text style={styles.featSub}>{sub}</Text>
      </View>
    </TouchableOpacity>
  );
}

function TierBlock({ title, meta, count, bg, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={{ flex: 1 }}>
      <View style={[styles.block, { backgroundColor: bg }]}>
        <View style={styles.go}><Text style={{ color: '#fff', fontSize: 15 }}>→</Text></View>
        <Text style={styles.blockTitle}>{title}</Text>
        <Text style={styles.blockMeta}>{meta}</Text>
        {count ? <Text style={styles.blockBank}>{count.toLocaleString()} questions</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

function Stat({ value, label }) {
  return (
    <View style={{ marginRight: 18 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hello: { color: colors.muted, fontSize: 12 },
  name: { fontSize: 20, fontWeight: '800', color: colors.ink },
  signout: { backgroundColor: colors.redSoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  planbar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, backgroundColor: colors.saffronSoft, borderWidth: 1, borderColor: '#ffd9bf', borderRadius: radius.md, padding: 12 },
  planPill: { backgroundColor: colors.saffron, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  planPillTxt: { color: '#fff', fontWeight: '800', fontSize: 10 },
  planTxt: { color: colors.text, fontSize: 12.5, fontWeight: '600', flex: 1 },
  blocks: { flexDirection: 'row', gap: 12, marginTop: 16 },
  feats: { flexDirection: 'row', gap: 12, marginTop: 12 },
  feat: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14, ...shadow.card },
  featTitle: { fontWeight: '800', fontSize: 14, color: colors.ink, marginTop: 8 },
  featSub: { fontSize: 11, color: colors.muted, marginTop: 2 },
  block: { borderRadius: radius.xl, padding: 16, height: 150, justifyContent: 'flex-end', overflow: 'hidden' },
  go: { position: 'absolute', top: 14, right: 14, width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  blockTitle: { color: '#fff', fontWeight: '800', fontSize: 19, lineHeight: 22 },
  blockMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 4 },
  blockBank: { color: 'rgba(255,255,255,0.6)', fontSize: 10, marginTop: 2 },
  ai: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, backgroundColor: '#2b2150', borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: '#3a2f66' },
  aiIcon: { width: 40, height: 40, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  aiTitle: { color: '#fff', fontWeight: '800', fontSize: 14 },
  aiSub: { color: '#c6c9e8', fontSize: 11, marginTop: 2 },
  lock: { backgroundColor: colors.saffron, borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 2 },
  lockTxt: { color: '#fff', fontWeight: '800', fontSize: 8 },
  snap: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 15, marginTop: 14 },
  snapRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  snapTitle: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  link: { color: colors.indigo, fontWeight: '700', fontSize: 12 },
  snapStats: { flexDirection: 'row', marginTop: 12 },
  statValue: { color: colors.indigo, fontWeight: '800', fontSize: 20 },
  statLabel: { color: colors.muted, fontSize: 10, marginTop: 2 },
  upsell: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, backgroundColor: colors.ink, borderRadius: radius.lg, padding: 14 },
  crown: { width: 40, height: 40, borderRadius: 11, backgroundColor: colors.saffron, alignItems: 'center', justifyContent: 'center' },
  upTitle: { color: '#fff', fontWeight: '800', fontSize: 14 },
  upSub: { color: '#c6c9e8', fontSize: 11, marginTop: 2 },
  from: { color: '#9aa0cf', fontSize: 9 },
  price: { color: '#fff', fontWeight: '800', fontSize: 16 },
  period: { color: '#9aa0cf', fontSize: 11 },
});
