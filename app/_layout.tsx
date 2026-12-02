// import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { AuthProvider } from "../src/context/AuthContext";
import { initializeBackgroundDownloads, resumeQueuedDownloads } from "../src/services/downloads";
import DownloadProgressBanner from "../components/download/DownloadProgressBanner";
import { LivePatch } from "react-native-livepatch";

LivePatch.configure({
  updateUrl: "https://github.com/Pincez/movieflix-rn/releases/latest/download",
  channel: "production",
});

// Keep the native splash visible until app/index.tsx tells it to go away.
// This must run at module scope — before React mounts — otherwise the
// native splash will auto-hide on the first render and you'll see a flash
// between the native splash and the JS splash.
SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 0 } },
});

function DownloadRuntime() {
  useEffect(() => {
    let active = true;
    const checkQueuedDownloads = () => {
      if (AppState.currentState !== "active") return;
      void resumeQueuedDownloads().catch((error) => {
        console.error("Could not check queued downloads:", error);
      });
    };

    void initializeBackgroundDownloads()
      .then(() => {
        if (active) checkQueuedDownloads();
      })
      .catch((error) => {
        console.error("Could not restore background downloads:", error);
      });

    const timer = setInterval(checkQueuedDownloads, 15_000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") checkQueuedDownloads();
    });

    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return <DownloadProgressBanner />;
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="auto" />
          <View style={{ flex: 1 }}>
            <DownloadRuntime />
            <Stack screenOptions={{ headerShown: false }} />
          </View>
        </AuthProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
