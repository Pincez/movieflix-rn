import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../src/context/AuthContext";
import { Announcement, api } from "../src/services/api";

const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🎉"];

export default function AnnouncementsScreen() {
  const { currentUser, token } = useAuth();
  const headers = useMemo<Record<string, string>>(() => {
    const authHeaders: Record<string, string> = {};
    if (token) authHeaders.Authorization = `Bearer ${token}`;
    return authHeaders;
  }, [token]);
  const isAdmin = currentUser?.is_admin === 1 || currentUser?.id === "admin";
  const [items, setItems] = useState<Announcement[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("published");

  const loadPage = useCallback(async (targetPage: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const result = isAdmin
        ? await api.adminAnnouncements(targetPage, headers)
        : await api.announcements(targetPage, headers);
      if (!result.success) throw new Error("Unable to load announcements");
      setItems((previous) => append ? [...previous, ...result.announcements] : result.announcements);
      setPage(result.pagination.page);
      setPages(result.pagination.pages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load announcements");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [headers, isAdmin]);

  useEffect(() => {
    void loadPage(1, false);
  }, [loadPage]);

  const handleReaction = async (item: Announcement, emoji: string) => {
    if (!currentUser) {
      router.push("/(auth)/login");
      return;
    }
    if (busyId !== null) return;
    setBusyId(item.id);
    setError(null);
    try {
      const result = await api.setAnnouncementReaction(item.id, emoji, headers);
      if (!result.success) throw new Error("Unable to save reaction");
      setItems((previous) => previous.map((announcement) => {
        if (announcement.id !== item.id) return announcement;
        const reactions = { ...announcement.reactions };
        if (announcement.my_reaction) {
          reactions[announcement.my_reaction] = Math.max(0, (reactions[announcement.my_reaction] || 0) - 1);
        }
        if (result.my_reaction) {
          reactions[result.my_reaction] = (reactions[result.my_reaction] || 0) + 1;
        }
        return { ...announcement, reactions, my_reaction: result.my_reaction };
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save reaction");
    } finally {
      setBusyId(null);
    }
  };

  const startCreate = () => {
    setEditingId(null);
    setTitle("");
    setBody("");
    setStatus("published");
    setEditorOpen(true);
    setError(null);
  };

  const startEdit = (item: Announcement) => {
    setEditingId(item.id);
    setTitle(item.title);
    setBody(item.body);
    setStatus(item.status);
    setEditorOpen(true);
    setError(null);
  };

  const saveAnnouncement = async () => {
    if (!title.trim() || !body.trim() || saving) return;
    setSaving(true);
    setError(null);
    try {
      let result: { success: boolean };
      if (editingId === null) {
        result = await api.createAnnouncement({ title: title.trim(), body: body.trim(), status }, headers);
      } else {
        result = await api.updateAnnouncement(editingId, { title: title.trim(), body: body.trim(), status }, headers);
      }
      if (!result.success) throw new Error("Unable to save announcement");
      setEditorOpen(false);
      setEditingId(null);
      await loadPage(1, false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save announcement");
    } finally {
      setSaving(false);
    }
  };

  const removeAnnouncement = (item: Announcement) => {
    Alert.alert("Delete announcement", `Delete “${item.title}”?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setError(null);
          try {
            const result = await api.deleteAnnouncement(item.id, headers);
            if (!result.success) throw new Error("Unable to delete announcement");
            await loadPage(1, false);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Unable to delete announcement");
          }
        },
      },
    ]);
  };

  const inputStyle = {
    color: "#0F172A",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
      <ScrollView contentContainerStyle={{ paddingTop: 56, paddingHorizontal: 18, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginRight: 12 }}>
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#0F172A", fontSize: 23, fontWeight: "800" }}>Announcements</Text>
            <Text style={{ color: "#64748B", marginTop: 3 }}>
              {isAdmin ? "Publish updates for MovieFlix users" : "Updates and news from MovieFlix"}
            </Text>
          </View>
          {isAdmin ? (
            <Pressable onPress={startCreate} hitSlop={8} style={{ padding: 10, borderRadius: 10, backgroundColor: "#2563EB" }}>
              <Ionicons name="add" size={22} color="#fff" />
            </Pressable>
          ) : null}
        </View>

        {editorOpen && isAdmin ? (
          <View style={{ padding: 16, marginBottom: 16, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#BFDBFE" }}>
            <Text style={{ color: "#0F172A", fontSize: 17, fontWeight: "800", marginBottom: 12 }}>
              {editingId === null ? "New announcement" : "Edit announcement"}
            </Text>
            <TextInput value={title} onChangeText={setTitle} placeholder="Title" placeholderTextColor="#94A3B8" maxLength={200} style={inputStyle} />
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="Announcement details"
              placeholderTextColor="#94A3B8"
              multiline
              maxLength={10000}
              textAlignVertical="top"
              style={[inputStyle, { minHeight: 140, marginTop: 10 }]}
            />
            <View style={{ flexDirection: "row", marginTop: 10 }}>
              {(["published", "draft"] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setStatus(value)}
                  style={{ paddingHorizontal: 13, paddingVertical: 8, marginRight: 8, borderRadius: 18, backgroundColor: status === value ? "#DBEAFE" : "#F1F5F9", borderWidth: 1, borderColor: status === value ? "#93C5FD" : "#E2E8F0" }}
                >
                  <Text style={{ color: status === value ? "#1D4ED8" : "#475569", fontWeight: "700" }}>{value[0].toUpperCase() + value.slice(1)}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 12 }}>
              <Pressable onPress={() => setEditorOpen(false)} style={{ padding: 11, marginRight: 8 }}>
                <Text style={{ color: "#64748B", fontWeight: "700" }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={saveAnnouncement} disabled={!title.trim() || !body.trim() || saving} style={{ paddingHorizontal: 16, paddingVertical: 11, borderRadius: 8, backgroundColor: !title.trim() || !body.trim() || saving ? "#94A3B8" : "#2563EB" }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>{saving ? "Saving…" : "Save"}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {loading ? <ActivityIndicator color="#2563EB" style={{ marginVertical: 24 }} /> : null}
        {error ? (
          <View style={{ padding: 14, marginBottom: 12, borderRadius: 10, backgroundColor: "#FEF2F2" }}>
            <Text style={{ color: "#B91C1C" }}>{error}</Text>
            <Pressable onPress={() => loadPage(1, false)} style={{ marginTop: 8 }}>
              <Text style={{ color: "#2563EB", fontWeight: "700" }}>Try again</Text>
            </Pressable>
          </View>
        ) : null}
        {!loading && !error && items.length === 0 ? (
          <View style={{ padding: 18, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#E2E8F0" }}>
            <Text style={{ color: "#64748B" }}>{isAdmin ? "No announcements yet. Create one to share an update." : "No announcements have been posted yet."}</Text>
          </View>
        ) : null}

        {items.map((item) => (
          <View key={item.id} style={{ padding: 16, marginBottom: 12, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#E2E8F0" }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
              <Text style={{ color: "#0F172A", fontSize: 17, fontWeight: "800", flex: 1, marginRight: 8 }}>{item.title}</Text>
              {isAdmin ? (
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Pressable onPress={() => startEdit(item)} hitSlop={6} style={{ padding: 5 }}>
                    <Ionicons name="create-outline" size={19} color="#2563EB" />
                  </Pressable>
                  <Pressable onPress={() => removeAnnouncement(item)} hitSlop={6} style={{ padding: 5 }}>
                    <Ionicons name="trash-outline" size={19} color="#DC2626" />
                  </Pressable>
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 5, marginBottom: 10 }}>
              {item.created_at ? <Text style={{ color: "#94A3B8", fontSize: 11 }}>{new Date(item.published_at || item.created_at).toLocaleDateString()}</Text> : null}
              {isAdmin ? (
                <Text style={{ color: item.status === "published" ? "#15803D" : "#A16207", fontSize: 11, fontWeight: "700", marginLeft: 9 }}>
                  {item.status.toUpperCase()}
                </Text>
              ) : null}
            </View>
            <Text style={{ color: "#334155", lineHeight: 22 }}>{item.body}</Text>
            {item.status === "published" ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}>
                {REACTIONS.map((emoji) => {
                  const count = item.reactions?.[emoji] || 0;
                  const selected = item.my_reaction === emoji;
                  return (
                    <Pressable
                      key={emoji}
                      disabled={busyId !== null}
                      onPress={() => handleReaction(item, emoji)}
                      style={{ paddingHorizontal: 9, paddingVertical: 6, marginRight: 7, marginBottom: 6, borderRadius: 18, backgroundColor: selected ? "#DBEAFE" : "#F1F5F9", borderWidth: 1, borderColor: selected ? "#93C5FD" : "#E2E8F0" }}
                    >
                      <Text style={{ color: "#334155", fontSize: 12 }}>{emoji}{count ? ` ${count}` : ""}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        ))}

        {page < pages ? (
          <Pressable onPress={() => loadPage(page + 1, true)} disabled={loadingMore} style={{ padding: 13, marginTop: 2, borderRadius: 10, backgroundColor: "#E2E8F0" }}>
            {loadingMore ? <ActivityIndicator color="#2563EB" /> : <Text style={{ color: "#1E293B", textAlign: "center", fontWeight: "700" }}>Load more history</Text>}
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}
