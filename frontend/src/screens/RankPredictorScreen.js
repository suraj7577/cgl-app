import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { Button } from '../components/UI';
import { colors, radius, shadow } from '../theme';

export default function RankPredictorScreen({ navigation }) {
  const [mode, setMode] = useState('present');   // 'present' | 'cumulative'
  const [tier, setTier] = useState(1);
  const [score, setScore] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);
  const [keep, setKeep] = useState(1);
  const [latestByTier, setLatestByTier] = useState({});

  // Pull recent attempts so PRESENT mode can prefill the latest score.
  useEffect(() => {
    api.attemptsList().then(({ attempts }) => {
      const m = {};
      attempts.forEach((a) => { if (m[a.tier] === undefined) m[a.tier] = a.score; });
      setLatestByTier(m);
    }).catch(() => {});
  }, []);

  // PRESENT prefill when tier changes
  useEffect(() => {
    if (mode === 'present' && latestByTier[tier] !== undefined) setScore(String(Math.round(latestByTier[tier])));
  }, [tier, mode, latestByTier]);

  const loadCumulative = useCallback(() => {
    setLoading(true); setErr(null); setResult(null);
    api.cumulativeRank(tier).then((r) => setResult(r)).catch((e) => setErr(e)).finally(() => setLoading(false));
  }, [tier]);

  // Auto-load cumulative when entering that mode / changing tier
  useEffect(() => { if (mode === 'cumulative') loadCumulative(); else setResult(null); }, [mode, tier, loadCumulative]);

  const predictPresent = async () => {
    const val = Number(score);
    if (Number.isNaN(val)) { setErr({ message: 'Enter a numeric score' }); return; }
    setLoading(true); setErr(null);
    try { setResult(await api.predictRank(tier, val)); }
    catch (e) { setErr(e); }
    finally { setLoading(false); }
  };

  const onReset = () => {
    Alert.alert('Reset cumulative', `Keep your latest ${keep} test${keep === 1 ? '' : 's'} and clear the rest? This also clears them from statistics.`,
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: async () => { await api.resetRank(keep); loadCumulative(); } }]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}><Text style={{ color: colors.muted, fontSize: 18 }}>‹</Text></TouchableOpacity>
          <Text style={styles.title}>📈 Rank Predictor</Text>
        </View>

        {/* Mode toggle */}
        <View style={styles.modeRow}>
          {[['present', 'Present test'], ['cumulative', 'Cumulative']].map(([m, label]) => (
            <TouchableOpacity key={m} onPress={() => { setMode(m); setErr(null); }} style={[styles.modeBtn, mode === m && styles.modeOn]}>
              <Text style={[styles.modeTxt, mode === m && { color: '#fff' }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tier selector (both modes) */}
        <View style={[styles.panel, shadow.card]}>
          <Text style={styles.label}>Tier</Text>
          <View style={styles.seg}>
            {[1, 2].map((t) => (
              <TouchableOpacity key={t} onPress={() => setTier(t)} style={[styles.segBtn, tier === t && styles.segOn]}>
                <Text style={[styles.segTxt, tier === t && { color: '#fff' }]}>Tier {t}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {mode === 'present' ? (
            <>
              <Text style={[styles.label, { marginTop: 14 }]}>Score in this test</Text>
              <TextInput value={score} onChangeText={setScore} keyboardType="numeric" placeholder="e.g. 150"
                placeholderTextColor={colors.muted} style={styles.input} />
              <Button title={loading ? 'Predicting…' : 'Predict my rank'} onPress={predictPresent} loading={loading} style={{ marginTop: 16 }} />
            </>
          ) : (
            <Text style={styles.hint}>Rank from the average of all your Tier {tier} tests so far.</Text>
          )}
          {err && <Text style={styles.err}>{err.message}</Text>}
        </View>

        {loading && <ActivityIndicator color={colors.indigo} style={{ marginTop: 20 }} />}

        {result && result.empty && !loading && (
          <View style={[styles.panel, shadow.card, { alignItems: 'center', paddingVertical: 26 }]}>
            <Text style={{ fontSize: 30 }}>📊</Text>
            <Text style={styles.muted}>{result.message}</Text>
          </View>
        )}

        {result && !result.empty && !loading && (
          <>
            <View style={[styles.resultCard, shadow.card]}>
              {mode === 'cumulative' && (
                <Text style={styles.cumTag}>Cumulative · {result.testsCounted} test{result.testsCounted === 1 ? '' : 's'} · avg {result.score}</Text>
              )}
              <Text style={styles.rLabel}>Estimated rank</Text>
              <Text style={styles.rRank}>#{result.estimatedRank.toLocaleString()}</Text>
              <Text style={styles.rPct}>Top {Math.max(0.1, Math.round((100 - result.percentile) * 10) / 10)}% · {result.percentile} percentile</Text>
              <View style={styles.rBarTrack}><View style={[styles.rBarFill, { width: `${result.percentile}%` }]} /></View>
              <Text style={styles.rOf}>out of ~{result.candidates.toLocaleString()} candidates</Text>
            </View>

            <View style={[styles.panel, shadow.card]}>
              <Text style={styles.panelTitle}>Category cut-off outlook</Text>
              {result.cutoffs.map((c) => (
                <View key={c.category} style={styles.cutRow}>
                  <Text style={styles.cutCat}>{c.category}</Text>
                  <Text style={styles.cutVal}>{c.cutoff}</Text>
                  <View style={[styles.cutTag, { backgroundColor: c.clears ? colors.greenSoft : colors.redSoft }]}>
                    <Text style={{ color: c.clears ? '#0b7a44' : '#b3262b', fontWeight: '800', fontSize: 10 }}>
                      {c.clears ? `Clears +${c.margin}` : `Short ${c.margin}`}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Reset (cumulative only) */}
            {mode === 'cumulative' && (
              <View style={styles.reset}>
                <Text style={styles.resetTitle}>↺ Reset cumulative</Text>
                <Text style={styles.resetSub}>Counts in reverse — keep your latest few tests and clear older ones, or set 0 to wipe all.</Text>
                <View style={styles.resetRow}>
                  <View style={styles.stepper}>
                    <TouchableOpacity onPress={() => setKeep((k) => Math.max(0, k - 1))} style={styles.stepBtn}><Text style={styles.stepTxt}>−</Text></TouchableOpacity>
                    <Text style={styles.stepVal}>{keep}</Text>
                    <TouchableOpacity onPress={() => setKeep((k) => k + 1)} style={styles.stepBtn}><Text style={styles.stepTxt}>+</Text></TouchableOpacity>
                  </View>
                  <TouchableOpacity style={styles.resetBtn} onPress={onReset}><Text style={{ color: '#fff', fontWeight: '700' }}>Keep last {keep}</Text></TouchableOpacity>
                </View>
              </View>
            )}

            <Text style={styles.note}>{result.note}</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  back: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '800', fontSize: 18, color: colors.ink },
  modeRow: { flexDirection: 'row', gap: 8, backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 4 },
  modeBtn: { flex: 1, height: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  modeOn: { backgroundColor: colors.indigo },
  modeTxt: { fontWeight: '800', color: colors.muted, fontSize: 13 },
  panel: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 16, marginTop: 12 },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 7 },
  hint: { fontSize: 12.5, color: colors.muted, marginTop: 14, lineHeight: 18 },
  seg: { flexDirection: 'row', gap: 8 },
  segBtn: { flex: 1, height: 42, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  segOn: { backgroundColor: colors.indigo, borderColor: colors.indigo },
  segTxt: { fontWeight: '800', color: colors.muted },
  input: { height: 50, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, fontSize: 16, color: colors.text, backgroundColor: '#fff' },
  err: { color: colors.red, fontSize: 12, marginTop: 8 },
  muted: { color: colors.muted, marginTop: 8, textAlign: 'center' },
  resultCard: { backgroundColor: colors.ink, borderRadius: radius.lg, padding: 20, marginTop: 14, alignItems: 'center' },
  cumTag: { color: colors.saffron, fontSize: 11, fontWeight: '800', marginBottom: 8 },
  rLabel: { color: '#9aa0cf', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  rRank: { color: '#fff', fontSize: 38, fontWeight: '800', marginTop: 4 },
  rPct: { color: colors.saffron, fontSize: 13, fontWeight: '700', marginTop: 4 },
  rBarTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 999, width: '100%', marginTop: 14, overflow: 'hidden' },
  rBarFill: { height: '100%', backgroundColor: colors.saffron, borderRadius: 999 },
  rOf: { color: '#c6c9e8', fontSize: 11, marginTop: 8 },
  panelTitle: { fontWeight: '800', fontSize: 13, color: colors.ink, marginBottom: 10 },
  cutRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.line },
  cutCat: { flex: 1, fontWeight: '700', fontSize: 13, color: colors.text },
  cutVal: { fontSize: 13, color: colors.muted, marginRight: 12, fontWeight: '600' },
  cutTag: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  reset: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: '#f0b6b8', padding: 14, marginTop: 14 },
  resetTitle: { fontWeight: '800', fontSize: 13, color: colors.red },
  resetSub: { fontSize: 11, color: colors.muted, lineHeight: 16, marginTop: 6 },
  resetRow: { flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff' },
  stepBtn: { width: 36, height: 40, backgroundColor: '#f7f8fc', alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontSize: 18, color: colors.muted },
  stepVal: { width: 40, textAlign: 'center', fontWeight: '800', fontSize: 14, color: colors.ink },
  resetBtn: { flex: 1, height: 40, borderRadius: 10, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 10.5, color: colors.muted, marginTop: 12, lineHeight: 15 },
});
