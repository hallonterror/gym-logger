import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { live } from '@/domain/sync';
import { formatWeight } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { Button } from '@/ui/components';
import { Screen } from '@/ui/Screen';
import { Palette, space, useThemed } from '@/ui/theme';

export default function Exercises() {
  const { colors, styles } = useThemed(makeStyles);
  const { state } = useStore();
  const { unit } = state.settings;
  const exercises = live(state.exercises).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Screen
      title="Exercises"
      back
      footer={<Button title="Add exercise" onPress={() => router.push('/exercise/new')} />}
    >
      <FlatList
        data={exercises}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: space.l, gap: space.s }}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No exercises yet. Add the ones you do, like Squat or Bench press.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                {item.defaultSets}×{item.defaultReps} · +{formatWeight(item.increment, unit)}
                {item.note ? ` · ${item.note}` : ''}
              </Text>
            </View>
            <Text style={styles.weight}>
              {item.equipment === 'bodyweight' && item.weight === 0
                ? 'BW'
                : formatWeight(item.weight, unit)}
            </Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    empty: { color: colors.muted, textAlign: 'center', marginTop: space.xl },
    card: {
      backgroundColor: colors.card,
      borderRadius: 10,
      padding: space.l,
      flexDirection: 'row',
      alignItems: 'center',
    },
    name: { fontSize: 17, fontWeight: '600', color: colors.text },
    meta: { color: colors.muted, marginTop: 2 },
    weight: { fontSize: 20, fontWeight: '600', color: colors.text },
  });
