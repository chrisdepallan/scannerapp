import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getRepo } from '@/data';
import { useTheme } from '@/theme';

// Offline-first: no refetch-on-focus/reconnect noise, generous cache. There is no server.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export default function RootLayout() {
  const theme = useTheme();

  // Warm up the DB (open + schema init) once at boot so the first screen is instant.
  useEffect(() => {
    getRepo().catch((err) => console.warn('DB init failed', err));
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: theme.bg },
            headerTintColor: theme.text,
            contentStyle: { backgroundColor: theme.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="scan" options={{ presentation: 'modal', title: 'Scan' }} />
          <Stack.Screen
            name="paywall"
            options={{ presentation: 'modal', title: 'PaperKit Pro' }}
          />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="document/[id]" options={{ title: '' }} />
        </Stack>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
