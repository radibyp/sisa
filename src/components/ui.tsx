import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icons';
import { fonts, radius, space, useTheme, type Palette } from '@/theme';

/* ------------------------------------------------------------------ */
/* Text                                                                */
/* ------------------------------------------------------------------ */

type TextVariant = 'hero' | 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'amount';

const TEXT_STYLES: Record<TextVariant, { size: number; line: number; font: string }> = {
  hero: { size: 42, line: 48, font: fonts.extrabold },
  display: { size: 30, line: 36, font: fonts.extrabold },
  title: { size: 24, line: 30, font: fonts.bold },
  heading: { size: 17, line: 23, font: fonts.semibold },
  body: { size: 15, line: 21, font: fonts.regular },
  label: { size: 13, line: 18, font: fonts.medium },
  caption: { size: 12, line: 16, font: fonts.medium },
  amount: { size: 15, line: 20, font: fonts.semibold },
};

export interface AppTextProps {
  children?: ReactNode;
  variant?: TextVariant;
  color?: string;
  tabular?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  accessibilityLabel?: string;
}

export function AppText({
  children,
  variant = 'body',
  color,
  tabular,
  style,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  const shape = TEXT_STYLES[variant];
  return (
    <Text
      {...rest}
      allowFontScaling
      maxFontSizeMultiplier={1.6}
      style={[
        {
          fontSize: shape.size,
          lineHeight: shape.line,
          fontFamily: shape.font,
          color: color ?? theme.text,
        },
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[{ flex: 1, backgroundColor: theme.bg }, style]}
    >
      {children}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const base = [
    {
      backgroundColor: theme.surface,
      borderRadius: radius.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      padding: space.lg,
    },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [...base, pressed ? { opacity: 0.85 } : null]}
    >
      {children}
    </Pressable>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  subtitle,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  subtitle?: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <AppText variant="heading">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <AppText variant="label" color={theme.primary}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const theme = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: theme.border,
        marginLeft: inset,
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}) {
  const theme = useTheme();
  const palette: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: theme.primary, fg: theme.onPrimary, border: theme.primary },
    secondary: { bg: theme.surface, fg: theme.text, border: theme.border },
    ghost: { bg: 'transparent', fg: theme.primary, border: 'transparent' },
    danger: { bg: theme.dangerSoft, fg: theme.danger, border: theme.dangerSoft },
  };
  const colors = palette[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled || loading) }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={colors.fg} /> : null}
      <AppText variant="heading" color={colors.fg} style={{ fontSize: 15 }}>
        {loading ? '…' : label}
      </AppText>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  color,
  size = 44,
  filled,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
  filled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: radius.control,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? theme.surfaceAlt : 'transparent',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={icon} size={21} color={color ?? theme.text} />
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
  accessibilityLabel,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  color?: string;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const activeColor = color ?? theme.primary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: Boolean(selected) }}
      style={({ pressed }) => ({
        minHeight: 40,
        paddingHorizontal: 14,
        justifyContent: 'center',
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? activeColor : theme.border,
        backgroundColor: selected ? activeColor : theme.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <AppText
        variant="label"
        color={selected ? (activeColor === theme.accent ? theme.onAccent : theme.onPrimary) : theme.text}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Meter                                                               */
/* ------------------------------------------------------------------ */

export function Meter({
  value,
  max,
  color,
  trackColor,
  height = 8,
  segments,
  accessibilityLabel,
}: {
  value?: number;
  max?: number;
  color?: string;
  trackColor?: string;
  height?: number;
  segments?: { value: number; color: string }[];
  accessibilityLabel?: string;
}) {
  const theme = useTheme();
  const parts = segments ?? [{ value: value ?? 0, color: color ?? theme.primary }];
  const total = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  const limit = max ?? Math.max(total, 1);
  const fraction = limit > 0 ? Math.min(1, total / limit) : 0;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: Math.round(limit), now: Math.round(total) }}
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: trackColor ?? theme.surfaceAlt,
        overflow: 'hidden',
        flexDirection: 'row',
      }}
    >
      <View style={{ width: `${fraction * 100}%`, flexDirection: 'row', height }}>
        {(parts.length > 1 ? parts : [parts[0] ?? { value: total, color: theme.primary }]).map(
          (part, index) => (
            <View
              key={index}
              style={{
                flex: Math.max(part.value, 0.0001),
                backgroundColor: part.color,
                height,
              }}
            />
          ),
        )}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Empty + error states                                                */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon = 'receipt',
  title,
  body,
  actionLabel,
  onAction,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.empty}>
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 26,
          backgroundColor: theme.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: space.md,
        }}
      >
        <Icon name={icon} size={24} color={theme.primary} />
      </View>
      <AppText variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {body ? (
        <AppText
          variant="body"
          color={theme.textMuted}
          style={{ textAlign: 'center', marginTop: 6, maxWidth: 300 }}
        >
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" style={{ marginTop: space.lg }} />
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Sheet                                                               */
/* ------------------------------------------------------------------ */

export function Sheet({
  visible,
  onClose,
  title,
  children,
  scroll = true,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.sheetBackdrop, { backgroundColor: theme.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Tutup" />
        <View
          style={{
            backgroundColor: theme.bg,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '92%',
            paddingHorizontal: space.lg,
            paddingTop: space.md,
            paddingBottom: space.xl,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: theme.border,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: theme.border,
              marginBottom: space.md,
            }}
          />
          {title ? (
            <View style={styles.sheetHeader}>
              <AppText variant="heading">{title}</AppText>
              <IconButton icon="close" onPress={onClose} label="Tutup" />
            </View>
          ) : null}
          {scroll ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: space.md }}
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
          {footer}
        </View>
      </View>
    </Modal>
  );
}

export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
  destructive,
}: {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  destructive?: boolean;
}) {
  const theme = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} scroll={false}>
      <AppText variant="title" style={{ marginBottom: space.sm }}>
        {title}
      </AppText>
      <AppText variant="body" color={theme.textMuted} style={{ marginBottom: space.xl }}>
        {body}
      </AppText>
      <Button
        label={confirmLabel}
        onPress={onConfirm}
        variant={destructive ? 'danger' : 'primary'}
        style={{ marginBottom: space.sm }}
      />
      <Button label="Batal" onPress={onClose} variant="secondary" />
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Form field                                                          */
/* ------------------------------------------------------------------ */

export function Field({
  label,
  error,
  hint,
  style,
  ...props
}: TextInputProps & { label: string; error?: string; hint?: string; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[{ marginBottom: space.lg }, style]}>
      <AppText variant="label" color={theme.textMuted} style={{ marginBottom: 6 }}>
        {label}
      </AppText>
      <TextInput
        placeholderTextColor={theme.textMuted}
        {...props}
        accessibilityLabel={label}
        style={{
          minHeight: 48,
          borderWidth: 1,
          borderColor: error ? theme.danger : theme.border,
          backgroundColor: theme.surface,
          borderRadius: radius.control,
          paddingHorizontal: space.md,
          color: theme.text,
          fontFamily: fonts.medium,
          fontSize: 15,
        }}
      />
      {error ? (
        <AppText variant="caption" color={theme.danger} style={{ marginTop: 4 }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={theme.textMuted} style={{ marginTop: 4 }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

export function ToastBar({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const [translate] = useState(() => new Animated.Value(24));
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translate, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]).start();
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [message, onDismiss, opacity, translate]);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: space.lg,
        right: space.lg,
        bottom: space.xl,
        opacity,
        transform: [{ translateY: translate }],
      }}
    >
      <View
        style={{
          backgroundColor: theme.text,
          borderRadius: radius.control,
          paddingVertical: 12,
          paddingHorizontal: space.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
        }}
      >
        <AppText variant="label" color={theme.bg} style={{ flex: 1 }}>
          {message}
        </AppText>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
            <AppText variant="label" color={theme.accent} style={{ fontFamily: fonts.bold }}>
              {actionLabel}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Number pad                                                          */
/* ------------------------------------------------------------------ */

export function NumberPad({
  onDigit,
  onBackspace,
  onClear,
}: {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
}) {
  const theme = useTheme();
  const rows: (string | 'back')[][] = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['000', '0', 'back'],
  ];
  return (
    <View style={{ gap: space.sm }}>
      {rows.map((row) => (
        <View key={row.join('')} style={{ flexDirection: 'row', gap: space.sm }}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'back' ? 'Hapus angka' : key}
              onPress={() => {
                if (key === 'back') onBackspace();
                else onDigit(key);
              }}
              onLongPress={key === 'back' ? onClear : undefined}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 56,
                borderRadius: radius.control,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? theme.surfaceAlt : theme.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: theme.border,
              })}
            >
              {key === 'back' ? (
                <Icon name="chevron-left" size={20} color={theme.text} />
              ) : (
                <AppText variant="heading" tabular style={{ fontSize: 19 }}>
                  {key}
                </AppText>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

export function Pill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'success' | 'danger' | 'accent';
}) {
  const theme = useTheme();
  const map = {
    neutral: { bg: theme.surfaceAlt, fg: theme.textMuted },
    success: { bg: theme.successSoft, fg: theme.success },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
    accent: { bg: theme.accentSoft, fg: theme.mode === 'light' ? '#6B4B00' : theme.accent },
  } as const;
  const colors = map[tone];
  return (
    <View
      style={{
        backgroundColor: colors.bg,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: radius.pill,
        alignSelf: 'flex-start',
      }}
    >
      <AppText variant="caption" color={colors.fg}>
        {label}
      </AppText>
    </View>
  );
}

export function ScreenTitle({
  title,
  subtitle,
  right,
  onSubtitlePress,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onSubtitlePress?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.screenTitle}>
      <View style={{ flex: 1 }}>
        <AppText variant="display">{title}</AppText>
        {subtitle ? (
          <Pressable onPress={onSubtitlePress} disabled={!onSubtitlePress} accessibilityRole={onSubtitlePress ? 'button' : undefined}>
            <AppText variant="label" color={theme.textMuted} style={{ marginTop: 2 }}>
              {subtitle}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export type ThemeColors = Palette;

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: space.md,
  },
  button: {
    minHeight: 48,
    borderRadius: radius.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: space.lg,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: space.xxl,
    paddingHorizontal: space.lg,
  },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.md,
  },
  screenTitle: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.lg,
  },
});
