import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../../src/context/AuthContext";

export default function MoreScreen() {
  const { currentUser } = useAuth();
  const { width } = useWindowDimensions();
  const isAdmin = currentUser?.is_admin === 1 || currentUser?.id === "admin";
  const links = [
    { title: "Search", subtitle: "Find movies and series", icon: "search" as const, path: "/search" },
    {
      title: isAdmin ? "Admin inbox" : "Requests & suggestions",
      subtitle: isAdmin ? "Reply to users and manage requests" : "Send feedback or request content",
      icon: "chatbubbles-outline" as const,
      path: "/requests",
    },
    {
      title: "Announcements",
      subtitle: isAdmin ? "Publish and manage updates" : "Read news and react",
      icon: "megaphone-outline" as const,
      path: "/announcements",
    },
    { title: "Downloads", subtitle: "Continue watching offline", icon: "download-outline" as const, path: "/downloads" },
    { title: "Favorites", subtitle: "Your saved titles", icon: "heart-outline" as const, path: "/favorites" },
    { title: "Watchlist", subtitle: "Titles you plan to watch", icon: "bookmark-outline" as const, path: "/watchlist" },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#F8FAFC" }} contentContainerStyle={{ paddingTop: 56, paddingHorizontal: 20, paddingBottom: 40 }}>
      <View style={{ width: "100%", maxWidth: 720, alignSelf: "center" }}>
        <Text style={{ color: "#0F172A", fontSize: 26, fontWeight: "800" }}>More</Text>
        <Text style={{ color: "#64748B", marginTop: 5, marginBottom: 20 }}>
          {currentUser ? `Signed in as ${currentUser.display_name || currentUser.email}` : "Explore more MovieFlix features"}
        </Text>

        {links.map((link) => (
          <Pressable
            key={link.path}
            onPress={() => router.push(link.path)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              padding: 16,
              marginBottom: 10,
              borderRadius: 14,
              backgroundColor: "#fff",
              borderWidth: 1,
              borderColor: "#E2E8F0",
              width: width >= 900 ? 680 : "100%",
              alignSelf: "center",
            }}
          >
            <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#EFF6FF" }}>
              <Ionicons name={link.icon} size={21} color="#2563EB" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: "#0F172A", fontWeight: "800" }}>{link.title}</Text>
              <Text style={{ color: "#64748B", fontSize: 12, marginTop: 3 }}>{link.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
