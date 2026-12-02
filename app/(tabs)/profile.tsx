import { View, Text, Pressable } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../src/context/AuthContext";

export default function ProfileScreen() {
  const { currentUser, logout } = useAuth();
  const isAdmin = currentUser?.is_admin === 1 || currentUser?.id === "admin";

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC", paddingTop: 56, paddingHorizontal: 24 }}>
      <Text style={{ fontSize: 24, fontWeight: "bold", color: "#0F172A", marginBottom: 24 }}>Profile</Text>

      {currentUser ? (
        <>
          <Text style={{ color: "#0F172A", fontSize: 18 }}>{currentUser.display_name || "User"}</Text>
          <Text style={{ color: "#64748B", marginBottom: 24 }}>{currentUser.email}</Text>

          <Pressable
            onPress={() => router.push("/favorites")}
            style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" }}
          >
            <Text style={{ color: "#0F172A" }}>My Favorites</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/watchlist")}
            style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" }}
          >
            <Text style={{ color: "#0F172A" }}>My Watchlist</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/requests")}
            style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" }}
          >
            <Text style={{ color: "#0F172A" }}>{isAdmin ? "Admin Requests Inbox" : "Requests & Suggestions"}</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/announcements")}
            style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" }}
          >
            <Text style={{ color: "#0F172A" }}>{isAdmin ? "Manage Announcements" : "Announcements"}</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/downloads")}
            style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" }}
          >
            <Text style={{ color: "#0F172A" }}>My Downloads</Text>
          </Pressable>

          <Pressable
            onPress={logout}
            style={{ backgroundColor: "#EF4444", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginTop: 16 }}
          >
            <Text style={{ color: "#fff", textAlign: "center", fontWeight: "500" }}>Log Out</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={{ color: "#64748B", marginBottom: 24 }}>Sign in to save favorites and watchlist.</Text>
          <Pressable
            onPress={() => router.push("/(auth)/login")}
            style={{ backgroundColor: "#3B82F6", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 12 }}
          >
            <Text style={{ color: "#fff", textAlign: "center", fontWeight: "500" }}>Log In</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/(auth)/signup")}
            style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: "#E2E8F0" }}
          >
            <Text style={{ color: "#0F172A", textAlign: "center", fontWeight: "500" }}>Sign Up</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
