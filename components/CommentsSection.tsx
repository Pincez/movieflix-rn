import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../src/context/AuthContext";
import { api, ContentComment, MediaType } from "../src/services/api";

const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🎉"];

function CommentItem({
  comment,
  onReact,
  onReply,
}: {
  comment: ContentComment;
  onReact: (commentId: number, emoji: string) => void;
  onReply: (comment: ContentComment) => void;
}) {
  return (
    <View style={{ padding: 14, marginBottom: 10, borderRadius: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: "#E2E8F0" }}>
      <Text style={{ color: "#0F172A", fontWeight: "700" }}>{comment.user_name}</Text>
      {comment.created_at ? (
        <Text style={{ color: "#94A3B8", fontSize: 11, marginTop: 2 }}>
          {new Date(comment.created_at).toLocaleDateString()}
        </Text>
      ) : null}
      <Text style={{ color: "#334155", lineHeight: 21, marginTop: 8 }}>{comment.body}</Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
        {REACTIONS.map((emoji) => {
          const count = comment.reactions?.[emoji] || 0;
          const selected = comment.my_reaction === emoji;
          return (
            <Pressable
              key={emoji}
              onPress={() => onReact(comment.id, emoji)}
              style={{
                paddingHorizontal: 8,
                paddingVertical: 5,
                marginRight: 6,
                marginBottom: 6,
                borderRadius: 16,
                backgroundColor: selected ? "#DBEAFE" : "#F1F5F9",
                borderWidth: 1,
                borderColor: selected ? "#93C5FD" : "#E2E8F0",
              }}
            >
              <Text style={{ color: "#334155", fontSize: 12 }}>{emoji}{count ? ` ${count}` : ""}</Text>
            </Pressable>
          );
        })}
      </View>

      {comment.parent_id === null ? (
        <Pressable onPress={() => onReply(comment)} hitSlop={8} style={{ alignSelf: "flex-start", paddingVertical: 4 }}>
          <Text style={{ color: "#2563EB", fontWeight: "700", fontSize: 12 }}>Reply</Text>
        </Pressable>
      ) : null}

      {comment.replies?.map((reply) => (
        <View key={reply.id} style={{ marginTop: 10, marginLeft: 12, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: "#DBEAFE" }}>
          <CommentItem comment={reply} onReact={onReact} onReply={onReply} />
        </View>
      ))}
    </View>
  );
}

export default function CommentsSection({ type, contentId }: { type: MediaType; contentId: string | number }) {
  const { currentUser, getAuthHeaders } = useAuth();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyToName, setReplyToName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyReaction, setBusyReaction] = useState<number | null>(null);
  const [olderComments, setOlderComments] = useState<ContentComment[]>([]);
  const [olderPage, setOlderPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const commentsQuery = useQuery({
    queryKey: ["content-comments", type, contentId, currentUser?.id],
    queryFn: () => api.contentComments(type, contentId, getAuthHeaders()),
    enabled: !!contentId,
  });

  useEffect(() => {
    setOlderComments([]);
    setOlderPage(1);
  }, [type, contentId, currentUser?.id]);
  const comments = [...(commentsQuery.data?.comments || []), ...olderComments]
    .filter((comment, index, list) => list.findIndex((entry) => entry.id === comment.id) === index);

  const loadMoreComments = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const nextPage = olderPage + 1;
      const result = await api.contentComments(type, contentId, getAuthHeaders(), nextPage);
      if (!result.success) throw new Error("Unable to load older comments");
      setOlderComments((previous) => {
        const byId = new Map(previous.map((comment) => [comment.id, comment]));
        result.comments.forEach((comment) => byId.set(comment.id, comment));
        return Array.from(byId.values());
      });
      setOlderPage(nextPage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load older comments");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSubmit = async () => {
    const trimmed = body.trim();
    if (!trimmed || busy) return;
    if (!currentUser) {
      router.push("/(auth)/login");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const result = await api.addContentComment(type, contentId, trimmed, replyTo, getAuthHeaders());
      if (!result.success) throw new Error("Unable to post comment");
      setBody("");
      setReplyTo(null);
      setReplyToName(null);
      await queryClient.invalidateQueries({ queryKey: ["content-comments", type, contentId] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to post comment");
    } finally {
      setBusy(false);
    }
  };

  const handleReaction = async (commentId: number, emoji: string) => {
    if (!currentUser) {
      router.push("/(auth)/login");
      return;
    }
    if (busyReaction !== null) return;

    setBusyReaction(commentId);
    setError(null);
    try {
      const result = await api.setContentCommentReaction(commentId, emoji, getAuthHeaders());
      if (!result.success) throw new Error("Unable to react to comment");
      await queryClient.invalidateQueries({ queryKey: ["content-comments", type, contentId] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to react to comment");
    } finally {
      setBusyReaction(null);
    }
  };

  return (
    <View style={{ paddingHorizontal: 16, marginTop: 32 }}>
      <Text style={{ color: "#0F172A", fontWeight: "800", fontSize: 18, marginBottom: 12 }}>
        Comments{commentsQuery.data ? ` (${commentsQuery.data.comment_count})` : ""}
      </Text>

      {commentsQuery.isLoading ? <ActivityIndicator color="#3B82F6" style={{ marginVertical: 16 }} /> : null}
      {commentsQuery.isError ? (
        <View style={{ padding: 14, borderRadius: 12, backgroundColor: "#FEF2F2" }}>
          <Text style={{ color: "#B91C1C" }}>
            {commentsQuery.error instanceof Error ? commentsQuery.error.message : "Could not load comments"}
          </Text>
          <Pressable onPress={() => commentsQuery.refetch()} style={{ marginTop: 8 }}>
            <Text style={{ color: "#2563EB", fontWeight: "700" }}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {!commentsQuery.isLoading && !commentsQuery.isError && !comments.length ? (
        <Text style={{ color: "#64748B", marginBottom: 12 }}>No comments yet. Start the conversation.</Text>
      ) : null}
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          onReact={handleReaction}
          onReply={(comment) => {
            setReplyTo(comment.id);
            setReplyToName(comment.user_name);
            setError(null);
          }}
        />
      ))}
      {olderPage < (commentsQuery.data?.pagination.pages || 1) ? (
        <Pressable onPress={loadMoreComments} disabled={loadingMore} style={{ padding: 11, marginBottom: 12, borderRadius: 9, backgroundColor: "#E2E8F0" }}>
          {loadingMore ? <ActivityIndicator color="#2563EB" /> : <Text style={{ color: "#334155", textAlign: "center", fontWeight: "700" }}>Load older comments</Text>}
        </Pressable>
      ) : null}

      {currentUser ? (
        <View style={{ padding: 14, marginTop: 4, borderRadius: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: "#E2E8F0" }}>
          {replyTo !== null ? (
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={{ color: "#2563EB", fontSize: 12, fontWeight: "700" }}>Replying to {replyToName || "a comment"}</Text>
              <Pressable onPress={() => {
                setReplyTo(null);
                setReplyToName(null);
              }}>
                <Text style={{ color: "#64748B", fontSize: 12 }}>Cancel</Text>
              </Pressable>
            </View>
          ) : null}
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={replyTo === null ? "Write a comment…" : "Write a reply…"}
            placeholderTextColor="#94A3B8"
            multiline
            maxLength={2000}
            textAlignVertical="top"
            style={{ minHeight: 84, color: "#0F172A", padding: 10, borderRadius: 8, backgroundColor: "#F8FAFC", borderWidth: 1, borderColor: "#E2E8F0" }}
          />
          <Pressable
            onPress={handleSubmit}
            disabled={!body.trim() || busy}
            style={{ alignSelf: "flex-end", marginTop: 10, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8, backgroundColor: !body.trim() || busy ? "#94A3B8" : "#2563EB" }}
          >
            <Text style={{ color: "#fff", fontWeight: "700" }}>{busy ? "Posting…" : replyTo === null ? "Post comment" : "Post reply"}</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={() => router.push("/(auth)/login")} style={{ padding: 14, borderRadius: 12, backgroundColor: "#EFF6FF" }}>
          <Text style={{ color: "#1D4ED8", fontWeight: "700" }}>Sign in to comment and react</Text>
        </Pressable>
      )}
      {error ? <Text style={{ color: "#B91C1C", marginTop: 8 }}>{error}</Text> : null}
      {busyReaction !== null ? <ActivityIndicator color="#3B82F6" style={{ marginTop: 8 }} /> : null}
    </View>
  );
}
