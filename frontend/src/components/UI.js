import React from 'react';
import { Text, TextInput, TouchableOpacity, View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, radius, shadow } from '../theme';

export function Button({ title, onPress, variant = 'primary', loading, disabled, style }) {
  const v = variants[variant] || variants.primary;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={disabled || loading ? undefined : onPress}
      style={[styles.btn, v.btn, (disabled || loading) && { opacity: 0.6 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={v.text.color} />
      ) : (
        <Text style={[styles.btnText, v.text]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function GoogleButton({ onPress, loading }) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={loading ? undefined : onPress} style={[styles.btn, styles.google]}>
      <View style={styles.gicon}>
        <Text style={{ fontWeight: '800', color: '#4285F4', fontSize: 14 }}>G</Text>
      </View>
      <Text style={[styles.btnText, { color: colors.text }]}>{loading ? 'Please wait…' : 'Continue with Google'}</Text>
    </TouchableOpacity>
  );
}

export function Field({ label, ...props }) {
  return (
    <View style={{ marginTop: 14 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, shadow.card, style]}>{children}</View>;
}

export function Pill({ text, bg = colors.indigoSoft, color = colors.indigo }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={{ color, fontSize: 11, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

const variants = {
  primary: { btn: { backgroundColor: colors.indigo, ...shadow.primary }, text: { color: '#fff' } },
  dark: { btn: { backgroundColor: colors.ink }, text: { color: '#fff' } },
  danger: { btn: { backgroundColor: colors.red }, text: { color: '#fff' } },
  ghost: { btn: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: colors.line }, text: { color: colors.text } },
};

const styles = StyleSheet.create({
  btn: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  btnText: { fontSize: 15, fontWeight: '700' },
  google: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, marginTop: 10 },
  gicon: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  label: { fontSize: 12, fontWeight: '600', color: colors.muted, marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', borderRadius: radius.md, paddingHorizontal: 14, fontSize: 15, color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.line, padding: 16 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
});
