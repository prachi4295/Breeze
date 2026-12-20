export const appConfig = {
  demoMode: import.meta.env.VITE_DEMO_MODE === 'true',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  cognitoRegion: import.meta.env.VITE_COGNITO_REGION ?? '',
  cognitoUserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID ?? '',
  cognitoClientId: import.meta.env.VITE_COGNITO_CLIENT_ID ?? '',
} as const;
