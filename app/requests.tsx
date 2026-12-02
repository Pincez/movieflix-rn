import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../src/context/AuthContext";
import { api, RequestStatus, RequestType, UserRequest } from "../src/services/api";

const TYPES: RequestType[] = ["request", "suggestion", "bug", "other"];
const STATUSES: RequestStatus[] = ["open", "answered", "closed"];

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginRight: 8,
        marginBottom: 8,
        borderRadius: 18,
        backgroundColor: selected ? "#DBEAFE" : "#F1F5F9",
        borderWidth: 1,
        borderColor: selected ? "#93C5FD" : "#E2E8F0",
      }}
    >
      <Text style={{ color: selected ? "#1D4ED8" : "#475569", fontWeight: "700", fontSize: 12 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function RequestsScreen() {
  const { currentUser, getAuthHeaders } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = currentUser?.is_admin === 1 || currentUser?.id === "admin";
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [type, setType] = useState<RequestType>("request");
  const [subject, setSubject] = useState("");
  const [contentTitle, setContentTitle] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestsQuery = useQuery({
    queryKey: ["requests", currentUser?.id, isAdmin],
    queryFn: () => (isAdmin ? api.adminRequests(getAuthHeaders()) : api.userRequests(getAuthHeaders())),
    enabled: !!currentUser,
  });

  const detailQuery = useQuery({
    queryKey: ["request-detail", selectedId, currentUser?.id],
    queryFn: () => api.requestDetail(selectedId!, getAuthHeaders()),
    enabled: selectedId !== null && !!currentUser,
  });

  const createRequest = async () => {
    if (!subject.trim() || !initialMessage.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.createUserRequest(
        {
          type,
          subject: subject.trim(),
          message: initialMessage.trim(),
          content_title: contentTitle.trim() || undefined,
        },
        getAuthHeaders(),
      );
      if (!result.success) throw new Error("Unable to create request");
      setSubject("");
      setContentTitle("");
      setInitialMessage("");
      setSelectedId(result.request.id);
      await queryClient.invalidateQueries({ queryKey: ["requests", currentUser?.id] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create request");
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async () => {
    if (selectedId === null || !reply.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = isAdmin
        ? await api.adminReplyToRequest(selectedId, reply.trim(), getAuthHeaders())
        : await api.sendRequestMessage(selectedId, reply.trim(), getAuthHeaders());
      if (!result.success) throw new Error("Unable to send message");
      setReply("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["request-detail", selectedId] }),
        queryClient.invalidateQueries({ queryKey: ["requests", currentUser?.id] }),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send message");
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (status: RequestStatus) => {
    if (selectedId === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.updateRequestStatus(selectedId, status, getAuthHeaders());
      if (!result.success) throw new Error("Unable to update request");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["request-detail", selectedId] }),
        queryClient.invalidateQueries({ queryKey: ["requests", currentUser?.id] }),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update request");
    } finally {
      setBusy(false);
    }
  };

  const inputStyle = {
    color: "#0F172A",
    padding: 12,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  } as const;
  const requests = requestsQuery.data?.requests || [];
  const selectedRequest = detailQuery.data?.request;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#F8FAFC" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: 56, paddingHorizontal: 18, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 20 }}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginRight: 12 }}>
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
          </Pressable>
          <View>
            <Text style={{ color: "#0F172A", fontSize: 23, fontWeight: "800" }}>Requests & suggestions</Text>
            <Text style={{ color: "#64748B", marginTop: 3 }}>
              {isAdmin ? "Admin inbox" : "Contact the MovieFlix team"}
            </Text>
          </View>
        </View>

        {!currentUser ? (
          <View style={{ padding: 18, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: "#E2E8F0" }}>
            <Text style={{ color: "#334155", marginBottom: 12 }}>Sign in to send a request or view your conversation history.</Text>
            <Pressable onPress={() => router.push("/(auth)/login")} style={{ padding: 12, borderRadius: 9, backgroundColor: "#2563EB" }}>
              <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>Sign in</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {!isAdmin ? (
              <View style={{ padding: 16, marginBottom: 18, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#E2E8F0" }}>
                <Text style={{ color: "#0F172A", fontWeight: "800", fontSize: 17, marginBottom: 4 }}>Start a conversation</Text>
                <Text style={{ color: "#64748B", marginBottom: 14 }}>Send a content request, suggestion, bug report, or other message.</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {TYPES.map((option) => (
                    <Choice
                      key={option}
                      label={option[0].toUpperCase() + option.slice(1)}
                      selected={type === option}
                      onPress={() => setType(option)}
                    />
                  ))}
                </View>
                <TextInput value={subject} onChangeText={setSubject} placeholder="Subject" placeholderTextColor="#94A3B8" maxLength={200} style={[inputStyle, { marginTop: 4 }]} />
                <TextInput value={contentTitle} onChangeText={setContentTitle} placeholder="Movie or series title (optional)" placeholderTextColor="#94A3B8" maxLength={200} style={[inputStyle, { marginTop: 10 }]} />
                <TextInput
                  value={initialMessage}
                  onChangeText={setInitialMessage}
                  placeholder="What would you like the admin to know?"
                  placeholderTextColor="#94A3B8"
                  multiline
                  maxLength={5000}
                  textAlignVertical="top"
                  style={[inputStyle, { minHeight: 100, marginTop: 10 }]}
                />
                <Pressable
                  onPress={createRequest}
                  disabled={!subject.trim() || !initialMessage.trim() || busy}
                  style={{ padding: 12, marginTop: 10, borderRadius: 9, backgroundColor: !subject.trim() || !initialMessage.trim() || busy ? "#94A3B8" : "#2563EB" }}
                >
                  <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>{busy ? "Sending…" : "Send to admin"}</Text>
                </Pressable>
              </View>
            ) : null}

            <Text style={{ color: "#0F172A", fontSize: 17, fontWeight: "800", marginBottom: 10 }}>
              {isAdmin ? "Inbox" : "Your conversations"}
            </Text>
            {requestsQuery.isLoading ? <ActivityIndicator color="#2563EB" style={{ marginVertical: 18 }} /> : null}
            {requestsQuery.isError ? (
              <View style={{ padding: 14, marginBottom: 12, borderRadius: 10, backgroundColor: "#FEF2F2" }}>
                <Text style={{ color: "#B91C1C" }}>{requestsQuery.error instanceof Error ? requestsQuery.error.message : "Could not load requests"}</Text>
                <Pressable onPress={() => requestsQuery.refetch()} style={{ marginTop: 8 }}>
                  <Text style={{ color: "#2563EB", fontWeight: "700" }}>Try again</Text>
                </Pressable>
              </View>
            ) : null}
            {!requestsQuery.isLoading && !requestsQuery.isError && requests.length === 0 ? (
              <Text style={{ color: "#64748B", marginBottom: 12 }}>{isAdmin ? "No requests yet." : "Your conversations will appear here."}</Text>
            ) : null}
            {requests.map((request: UserRequest) => {
              const selected = selectedId === request.id;
              return (
                <Pressable
                  key={request.id}
                  onPress={() => {
                    setSelectedId(request.id);
                    setError(null);
                  }}
                  style={{ padding: 14, marginBottom: 8, borderRadius: 12, backgroundColor: selected ? "#EFF6FF" : "#fff", borderWidth: 1, borderColor: selected ? "#93C5FD" : "#E2E8F0" }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <Text style={{ color: "#0F172A", fontWeight: "700", flex: 1, marginRight: 8 }}>{request.subject}</Text>
                    <Text style={{ color: request.status === "closed" ? "#64748B" : "#1D4ED8", fontSize: 11, fontWeight: "700" }}>{request.status}</Text>
                  </View>
                  <Text style={{ color: "#64748B", fontSize: 12, marginTop: 5 }}>
                    {request.type}{isAdmin && request.user_name ? ` · ${request.user_name}` : ""}
                    {typeof request.message_count === "number" ? ` · ${request.message_count} messages` : ""}
                  </Text>
                </Pressable>
              );
            })}

            {selectedId !== null ? (
              <View style={{ padding: 16, marginTop: 10, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#E2E8F0" }}>
                {detailQuery.isLoading ? <ActivityIndicator color="#2563EB" /> : null}
                {detailQuery.isError ? (
                  <Text style={{ color: "#B91C1C" }}>{detailQuery.error instanceof Error ? detailQuery.error.message : "Could not load conversation"}</Text>
                ) : null}
                {selectedRequest ? (
                  <>
                    <Text style={{ color: "#0F172A", fontSize: 18, fontWeight: "800" }}>{selectedRequest.subject}</Text>
                    <Text style={{ color: "#64748B", marginTop: 4 }}>
                      {selectedRequest.type} · {selectedRequest.status}
                      {isAdmin ? ` · ${selectedRequest.user_name || selectedRequest.user_email || "User"}` : ""}
                    </Text>
                    {isAdmin ? (
                      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
                        {STATUSES.map((status) => (
                          <Choice key={status} label={`Set ${status}`} selected={selectedRequest.status === status} onPress={() => updateStatus(status)} />
                        ))}
                      </View>
                    ) : null}
                    <View style={{ marginTop: 14 }}>
                      {detailQuery.data?.messages.map((message) => (
                        <View key={message.id} style={{ padding: 12, marginBottom: 8, borderRadius: 10, backgroundColor: message.sender_type === "admin" ? "#EFF6FF" : "#F8FAFC" }}>
                          <Text style={{ color: message.sender_type === "admin" ? "#1D4ED8" : "#334155", fontWeight: "700", fontSize: 12 }}>
                            {message.sender_name || (message.sender_type === "admin" ? "Admin" : "You")}
                          </Text>
                          <Text style={{ color: "#334155", lineHeight: 21, marginTop: 5 }}>{message.message}</Text>
                        </View>
                      ))}
                    </View>
                    <TextInput
                      value={reply}
                      onChangeText={setReply}
                      placeholder={isAdmin ? "Write a reply…" : "Reply to the admin…"}
                      placeholderTextColor="#94A3B8"
                      multiline
                      maxLength={5000}
                      textAlignVertical="top"
                      style={[inputStyle, { minHeight: 88, marginTop: 8 }]}
                    />
                    <Pressable onPress={sendReply} disabled={!reply.trim() || busy} style={{ padding: 12, marginTop: 9, borderRadius: 9, backgroundColor: !reply.trim() || busy ? "#94A3B8" : "#2563EB" }}>
                      <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>{busy ? "Sending…" : isAdmin ? "Reply to user" : "Send reply"}</Text>
                    </Pressable>
                  </>
                ) : null}
              </View>
            ) : null}
            {error ? <Text style={{ color: "#B91C1C", marginTop: 12 }}>{error}</Text> : null}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
