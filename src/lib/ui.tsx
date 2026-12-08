import { ActivityIndicator, Pressable, Text, View, type PressableProps } from 'react-native';
import type { ReactNode } from 'react';

/**
 * A small, consistent set of building blocks so every screen looks like
 * one app rather than six different ones. Deliberately plain — no
 * design system dependency, just enough structure to read clearly.
 */

export const colors = {
  navy: '#1E3A8A',
  ink: '#111827',
  muted: '#6B7280',
  faint: '#9CA3AF',
  line: '#E5E7EB',
  lineSoft: '#F3F4F6',
  canvas: '#FFFFFF',
  surface: '#FAFAFA',
  danger: '#DC2626',
  success: '#16A34A',
};

export function Screen({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, padding: 16 }}>{children}</View>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink, letterSpacing: -0.2 }}>
      {children}
    </Text>
  );
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 13.5, color: colors.muted, marginTop: 2 }}>{children}</Text>;
}

export function Panel({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: 12,
        backgroundColor: colors.surface,
        marginTop: 16,
        overflow: 'hidden',
      }}
    >
      {children}
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.lineSoft,
      }}
    >
      {children}
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ padding: 20, alignItems: 'center' }}>
      <Text style={{ fontSize: 14.5, fontWeight: '600', color: colors.ink, textAlign: 'center' }}>
        {title}
      </Text>
      <Text
        style={{ fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 18 }}
      >
        {body}
      </Text>
    </View>
  );
}

export function Button({
  title,
  variant = 'primary',
  loading,
  ...props
}: PressableProps & { title: string; variant?: 'primary' | 'secondary'; loading?: boolean }) {
  const primary = variant === 'primary';
  return (
    <Pressable
      {...props}
      disabled={loading || props.disabled}
      style={({ pressed }) => [
        {
          borderRadius: 8,
          paddingVertical: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary ? colors.navy : colors.canvas,
          borderWidth: primary ? 0 : 1,
          borderColor: colors.line,
          opacity: pressed || loading ? 0.7 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? '#fff' : colors.navy} />
      ) : (
        <Text style={{ color: primary ? '#fff' : colors.ink, fontSize: 14.5, fontWeight: '600' }}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Banner({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) {
  const bg = kind === 'error' ? '#FEF2F2' : '#F0FDF4';
  const fg = kind === 'error' ? colors.danger : colors.success;
  return (
    <View style={{ backgroundColor: bg, borderRadius: 8, padding: 12, marginTop: 12 }}>
      <Text style={{ color: fg, fontSize: 13.5 }}>{children}</Text>
    </View>
  );
}
