import type { ReactNode } from 'react';
import { ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signInSample } from '../lib/store';
import { color } from '../theme';
import { Logo } from './Logo';
import { Button, Row, T, TextLink } from './ui';

/** Нэвтрэх, бүртгүүлэх хоёрын нийтлэг хүрээ. */
export function Auth({ title, text, children, swap }: { title: string; text: string; children: ReactNode; swap: { question: string; label: string; onPress: () => void } }) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: top + 8, paddingBottom: bottom + 24, gap: 20 }}>
        <Logo size={48} />
        <T v="display" accessibilityRole="header">{title}</T>
        <T c={color.muted}>{text}</T>
        {children}
        <Button label="Бүртгүүлэхгүй, жишээгээр үзэх" kind="soft" onPress={signInSample} />
        <Row style={{ justifyContent: 'center', gap: 6 }}><T v="small">{swap.question}</T><TextLink label={swap.label} onPress={swap.onPress} /></Row>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
