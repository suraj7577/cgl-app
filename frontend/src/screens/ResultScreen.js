import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/UI';
import { colors, radius, shadow, sectionColor } from '../theme';

export default function ResultScreen({ route, navigation }) {
  const { result } = route.params;
  const acc = result.accuracy;
  const ringColor = sectionColor(acc);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }}>
        <Text style={styles.crumb}>{result.name || `Tier ${result.tier}`} · Result</Text>

        <View style={styles.ringWrap}>
          <View style={[styles.ring, { borderColor: ringColor }]}>
            <Text style={styles.score}>{result.score}</Text>
            <Text style={styles.scoreMax}>/ {result.maxScore}</Text>
            <Text style={[styles.accTag, { color: ringColor }]}>{acc}% accuracy</Text>
          </View>
        </View>

        <Text style={styles.title}>{acc >= 60 ? 'Strong run!' : acc >= 40 ? 'Good effort' : 'Keep practising'}</Text>

        <View style={styles.cards}>
          <Mini value={result.correct} label="Correct" color={colors.green} />
          <Mini value={result.wrong} label="Wrong" color={colors.red} />
          <Mini value={result.skipped} label="Skipped" color={colors.muted} />
        </View>

        <View style={[styles.panel, shadow.card]}>
          <Text style={styles.panelTitle}>Section breakdown</Text>
          {Object.entries(result.sections).map(([name, v]) => {
            const a = v.total ? Math.round((v.correct / v.total) * 100) : 0;
            return (
              <View key={name} style={{ marginTop: 10 }}>
                <View style={styles.barTop}>
                  <Text style={styles.barName}>{name}{v.qualifying ? '  (qualifying)' : ''}</Text>
                  <Text style={styles.barVal}>{v.correct}/{v.total}</Text>
                </View>
                <View style={styles.barTrack}><View style={[styles.barFill, { width: `${a}%`, backgroundColor: sectionColor(a) }]} /></View>
              </View>
            );
          })}
        </View>

        {result.qualifying && (
          <View style={[styles.qual, shadow.card]}>
            <Text style={styles.qualTitle}>Qualifying module</Text>
            <Text style={styles.qualTxt}>Computer Knowledge: {result.qualifying.correct}/{result.qualifying.total} correct — not counted in your score.</Text>
          </View>
        )}

        <Button title="View answer key & explanations" onPress={() => navigation.navigate('AnswerKey', { answerKey: result.answerKey, tier: result.tier })} style={{ marginTop: 20 }} />
        <Button title="Back to home" variant="ghost" onPress={() => navigation.navigate('Tabs')} style={{ marginTop: 10 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Mini({ value, label, color }) {
  return (
    <View style={[styles.mini, shadow.card]}>
      <Text style={[styles.miniVal, { color }]}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  crumb: { textAlign: 'center', color: colors.muted, fontWeight: '700', fontSize: 12 },
  ringWrap: { alignItems: 'center', marginTop: 14 },
  ring: { width: 160, height: 160, borderRadius: 80, borderWidth: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...shadow.card },
  score: { fontSize: 38, fontWeight: '800', color: colors.ink, lineHeight: 40 },
  scoreMax: { fontSize: 13, color: colors.muted, marginTop: 2 },
  accTag: { fontSize: 11, fontWeight: '800', marginTop: 4 },
  title: { textAlign: 'center', fontSize: 20, fontWeight: '800', color: colors.ink, marginTop: 16 },
  cards: { flexDirection: 'row', gap: 9, marginTop: 16 },
  mini: { flex: 1, backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 12, alignItems: 'center' },
  miniVal: { fontSize: 20, fontWeight: '800' },
  miniLabel: { fontSize: 10, color: colors.muted, marginTop: 2 },
  panel: { backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14, marginTop: 16 },
  panelTitle: { fontWeight: '800', fontSize: 13, color: colors.ink },
  barTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barName: { fontSize: 11.5, color: colors.text, fontWeight: '600' },
  barVal: { fontSize: 11.5, color: colors.muted },
  barTrack: { height: 7, backgroundColor: '#eef0f6', borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  qual: { backgroundColor: '#fff', borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: 13, marginTop: 12 },
  qualTitle: { fontWeight: '800', fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  qualTxt: { fontSize: 12.5, color: colors.text, marginTop: 5, lineHeight: 18 },
});
