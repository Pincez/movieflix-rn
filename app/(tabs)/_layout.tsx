import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useWindowDimensions } from "react-native";
import { useDownloadsStore } from "../../src/services/downloads";

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const downloadingCount = useDownloadsStore((state) =>
    state.items.filter((item) => item.status === "downloading").length,
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#3B82F6",
        tabBarInactiveTintColor: "#64748B",
        tabBarStyle: {
          height: 64,
          paddingTop: 6,
          paddingBottom: 6,
          width: width >= 900 ? 760 : "100%",
          alignSelf: "center",
          borderTopColor: "#E2E8F0",
          backgroundColor: "#FFFFFF",
        },
      }}
    >
      <Tabs.Screen name="index" options={{
        title: "Home",
        tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
      }} />
      <Tabs.Screen name="movies" options={{
        title: "Movies",
        tabBarIcon: ({ color, size }) => <Ionicons name="film" size={size} color={color} />,
      }} />
      <Tabs.Screen name="series" options={{
        title: "Series",
        tabBarIcon: ({ color, size }) => <Ionicons name="tv" size={size} color={color} />,
      }} />
      <Tabs.Screen name="more" options={{
        title: "More",
        tabBarBadge: downloadingCount > 0 ? downloadingCount : undefined,
        tabBarIcon: ({ color, size }) => <Ionicons name="ellipsis-horizontal" size={size} color={color} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: "Profile",
        tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
      }} />
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="downloads" options={{ href: null }} />
    </Tabs>
  );
}
