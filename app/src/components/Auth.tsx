import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { color, themed } from '../theme';
import { PEEK } from './art';
import { Field, Icon, Input, Row, T, TextLink } from './ui';

/** Нэвтрэх, бүртгүүлэх хоёрын нийтлэг хүрээ: ногоон толгой, дээрээс нь өнгийсөн амьтад, цагаан карт. */
export function Auth({ title, text, children, swap }: { title: string; text?: string; children: ReactNode; swap: { question: string; label: string; onPress: () => void } }) {
  const { top, bottom } = useSafeAreaInsets();
  const router = useRouter();
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: color.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={[s.head, { paddingTop: top + 12 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Буцах" hitSlop={8} onPress={() => (router.canGoBack() ? router.back() : router.replace('/onboarding'))} style={s.back}>
            <Icon name="chevron-left" tint="#FFFFFF" />
          </Pressable>
          <View style={{ alignItems: 'center', marginTop: -20 }}><SvgXml xml={PEEK} width={214} height={82} /></View>
        </View>
        <View style={[s.form, { paddingBottom: bottom + 24 }]}>
          <View style={{ gap: 4 }}>
            <T v="h1" accessibilityRole="header">{title}</T>
            {text ? <T v="small">{text}</T> : null}
          </View>
          {children}
          <Row style={{ justifyContent: 'center', gap: 6 }}><T v="small">{swap.question}</T><TextLink label={swap.label} onPress={swap.onPress} /></Row>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = themed(() => ({
  head: { backgroundColor: '#153D32', paddingHorizontal: 16, paddingBottom: 24 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
  form: { flexGrow: 1, marginTop: -24, padding: 24, gap: 18, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: color.page },
}));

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
