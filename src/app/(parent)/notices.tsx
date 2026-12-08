import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { FlatList, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useMembership } from '@/hooks/useMembership';
import { EmptyState, Panel, Row, Screen, Subtitle, Title, colors } from '@/lib/ui';

interface Notice {
  id: string;
  title: string;
  body: string;
  published_at: string;
}

export default function NoticesScreen() {
  const membership = useMembership('parent');
  const [notices, setNotices] = useState<Notice[] | null>(null);

  const load = useCallback(async () => {
    if (!membership) return;
    const { data } = await supabase
      .from('announcements')
      .select('id, title, body, published_at')
      .eq('institute_id', membership.institute_id)
      .not('published_at', 'is', null)
      .order('published_at', { ascending: false });
    setNotices((data ?? []) as Notice[]);
  }, [membership?.institute_id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <Screen>
      <Title>Notices</Title>
      <Subtitle>Announcements from your institute</Subtitle>

      <Panel>
        {notices === null ? (
          <View style={{ padding: 20 }}>
            <Text style={{ color: colors.muted }}>Loading…</Text>
          </View>
        ) : notices.length === 0 ? (
          <EmptyState title="No notices yet" body="Messages about test dates, holidays and fee deadlines appear here." />
        ) : (
          <FlatList
            data={notices}
            keyExtractor={(n) => n.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <Row>
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink }}>{item.title}</Text>
                {item.body ? (
                  <Text style={{ fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 18 }}>
                    {item.body}
                  </Text>
                ) : null}
                <Text style={{ fontSize: 11.5, color: colors.faint, marginTop: 6 }}>
                  {new Date(item.published_at).toLocaleDateString()}
                </Text>
              </Row>
            )}
          />
        )}
      </Panel>
    </Screen>
  );
}
