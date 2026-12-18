import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

/**
 * Microsoft sign-in returns to gymlogger://auth. The sign-in code is picked up by
 * the Settings screen that started it; this screen only exists so the app has a
 * route for that address, and immediately goes back.
 */
export default function AuthRedirect() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  }, []);
  return <View />;
}
