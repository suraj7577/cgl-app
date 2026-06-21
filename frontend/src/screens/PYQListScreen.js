import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../api';
import { colors, radius, shadow } from '../theme';

export default function PYQListScreen({ navigation }) {
  const [papers, setPapers] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let active = true;
    api.listPyq().then((d) => active && setPapers(d.papers)).catch((e) => active && setErr(e));
    return () => { active = false; };
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.back}><Text style={{ color: colors.muted, fontSize: 18 }}>‹</Text></TouchableOpacity>
        <View>
          <Text style={styles.title}>Previous year papers</Text>
          <Text style={styles.sub}>Attempt real SSC CGL exam papers</Text>
        </View>
      </View>

      {err ? (
        <View style={styles.center}><Text style={{ fontSize: 30 }}>⚠️</Text><Text style={styles.muted}>{err.message || 'Could not load papers'}</Text></View>
      ) : !papers ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.indigo} /></View>
      ) : (
        <FlatList
          data={papers}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16, gap: 11 }}
          renderItem={({ item }) => (
            <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('Exam', { pyqId: item.id })}>
              <View style={[styles.card, shadow.card]}>
                <View style={styles.year}><Text style={styles.yearTxt}>{item.year}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>{item.total} questions · {Math.round(item.durationSec / 60)} min</Text>
                </View>
                <Text style={{ color: colors.indigo, fontSize: 18 }}>→</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
      <Text style={styles.disclaimer}>Papers are curated from the question bank. Swap in official year-wise papers anytime.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16 },
  back: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontWeight: '800', fontSize: 17, color: colors.ink },
  sub: { fontSize: 11.5, color: colors.muted },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  muted: { color: colors.muted },
  card: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: '#fff', borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 14 },
  year: { width: 50, height: 50, borderRadius: 12, backgroundColor: colors.indigoSoft, alignItems: 'center', justifyContent: 'center' },
  yearTxt: { color: colors.indigo, fontWeight: '800', fontSize: 14 },
  name: { fontWeight: '800', fontSize: 14, color: colors.ink },
  meta: { fontSize: 11.5, color: colors.muted, marginTop: 3 },
  disclaimer: { fontSize: 10, color: colors.muted, textAlign: 'center', padding: 14 },
});
