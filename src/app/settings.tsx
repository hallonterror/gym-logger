import { ScrollView, Text } from 'react-native';

import { Unit } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { Segmented } from '@/ui/components';
import { Screen } from '@/ui/Screen';
import { colors, space } from '@/ui/theme';

const UNITS: { value: Unit; label: string }[] = [
  { value: 'kg', label: 'Kilograms' },
  { value: 'lb', label: 'Pounds' },
];

export default function Settings() {
  const { state, dispatch } = useStore();
  return (
    <Screen title="Settings" back>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.l }}>
        <Segmented
          label="Units"
          options={UNITS}
          value={state.settings.unit}
          onChange={(unit) => dispatch({ type: 'updateSettings', settings: { unit } })}
        />
        <Text style={{ color: colors.muted }}>
          Weights are stored exactly and only shown in the chosen unit, so switching back and forth
          loses nothing.
        </Text>
      </ScrollView>
    </Screen>
  );
}
