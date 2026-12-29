import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../theme';
import { Logo } from './Logo';
import { Field, Icon, Input, Row, T, TextLink } from './ui';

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
        <Row style={{ justifyContent: 'center', gap: 6 }}><T v="small">{swap.question}</T><TextLink label={swap.label} onPress={swap.onPress} /></Row>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type FieldProps = { value: string; onChange: (t: string) => void; error?: string; hint?: string };

export function EmailField({ value, onChange, error, hint }: FieldProps) {
  return (
    <Field label="И-мэйл" error={error} hint={hint}>
      <Input icon="mail" bad={!!error} value={value} onChangeText={onChange} placeholder="nomin@gmail.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
    </Field>
  );
}

export function PasswordField({ value, onChange, error, fresh, onSubmit }: FieldProps & { fresh?: boolean; onSubmit?: () => void }) {
  const [show, setShow] = useState(false);
  return (
    <Field label="Нууц үг" error={error} hint={fresh ? 'Дор хаяж 8 тэмдэгт.' : undefined}>
      <Input icon="lock" bad={!!error} value={value} onChangeText={onChange} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false}
        autoComplete={fresh ? 'new-password' : 'current-password'} onSubmitEditing={onSubmit} placeholder="••••••••"
        right={<Pressable accessibilityRole="button" accessibilityLabel={show ? 'Нууц үгийг нуух' : 'Нууц үгийг харах'} hitSlop={12} onPress={() => setShow(!show)}><Icon name={show ? 'eye-off' : 'eye'} tint={color.muted} /></Pressable>} />
    </Field>
  );
}
