import { Alert, Platform } from 'react-native';

/**
 * Asks the user to confirm. Alert.alert does nothing on the web, so the web
 * preview uses the browser's confirm dialog instead.
 */
export function confirm(
  title: string,
  message: string,
  ok: string,
  destructive = false,
  cancel = 'Cancel',
) {
  return new Promise<boolean>((resolve) => {
    if (Platform.OS === 'web') {
      resolve(globalThis.confirm(`${title}\n\n${message}\n\nOK: ${ok} · Cancel: ${cancel}`));
      return;
    }
    Alert.alert(title, message, [
      { text: cancel, style: 'cancel', onPress: () => resolve(false) },
      { text: ok, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ]);
  });
}
