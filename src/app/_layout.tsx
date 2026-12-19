import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RestAlarm } from '@/rest/RestAlarm';
import { StoreProvider, useStore } from '@/store/StoreProvider';
import { SyncProvider } from '@/sync/SyncProvider';
import { resolveTheme, ThemeContext } from '@/ui/theme';

/** Provides the palette from the theme setting (or the phone's light/dark mode). */
function Themed({ children }: { children: ReactNode }) {
  const { state } = useStore();
  const systemDark = useColorScheme() === 'dark';
  const colors = resolveTheme(state.settings.theme, systemDark);
  return (
    <ThemeContext.Provider value={colors}>
      <StatusBar style={colors.scheme === 'dark' ? 'light' : 'dark'} />
      {children}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </ThemeContext.Provider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <SyncProvider>
          <Themed>
            <RestAlarm />
          </Themed>
        </SyncProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
