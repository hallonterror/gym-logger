import { Link, Stack } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatWeight } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { colors, space } from '@/ui/theme';

export default function Exercises() {
  const { state } = useStore();
  const { unit } = state.settings;
  const exercises = state.exercises.slice().sort((a, b) => a.name.localeCompare(b.name));

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          title: 'Exercises',
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: space.l }}>
              <Link href="/settings" style={styles.headerLink}>
                Settings
              </Link>
              <Link href="/exercise/new" style={styles.headerLink}>
                Add
              </Link>
            </View>
          ),
        }}
      />
      <FlatList
        data={exercises}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: space.l, gap: space.s }}
        ListEmptyComponent={
          <Text style={styles.empty}>No exercises yet. Tap “Add” to create one.</Text>
        }
        renderItem={({ item }) => (
          <Link href={{ pathname: '/exercise/[id]', params: { id: item.id } }} asChild>
            <Pressable style={styles.card}>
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
          </Link>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerLink: { color: colors.accent, fontSize: 17 },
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
