import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RestAlarm } from '@/rest/RestAlarm';
import { StoreProvider } from '@/store/StoreProvider';
import { SyncProvider } from '@/sync/SyncProvider';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <SyncProvider>
          <StatusBar style="dark" />
          <RestAlarm />
          <Stack
            screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
          />
        </SyncProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
