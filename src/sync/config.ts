/** "Gym Logger" app registration in Microsoft Entra (personal Microsoft accounts only). */
export const MS_CLIENT_ID = 'cfb037e6-616d-4dfb-a143-8539ae3cabda';

/** AppFolder limits the app to OneDrive's Apps/Gym Logger folder. */
export const MS_SCOPES = ['Files.ReadWrite.AppFolder', 'offline_access', 'User.Read'];

/** The `consumers` tenant: personal Microsoft accounts (Outlook/Hotmail). */
export const MS_DISCOVERY = {
  authorizationEndpoint: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize',
  tokenEndpoint: 'https://login.microsoftonline.com/consumers/oauth2/v2.0/token',
};

export const GRAPH = 'https://graph.microsoft.com/v1.0';
