import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDownloadsStore } from "../../src/services/downloads";

export default function DownloadProgressBanner() {
  const insets = useSafeAreaInsets();
  const items = useDownloadsStore((state) => state.items);
  const downloading = items.filter((item) => item.status === "downloading");
  const queuedCount = items.filter((item) => item.status === "queued").length;

  if (downloading.length === 0 && queuedCount === 0) return null;

  const progress = downloading.length > 0
    ? Math.round(downloading.reduce((sum, item) => sum + item.progress, 0) / downloading.length)
    : 0;
  const label = downloading.length > 0
    ? `${downloading.length} downloading · ${progress}%`
    : `${queuedCount} preparing`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. Open downloads`}
      onPress={() => router.push("/downloads")}
      style={{ paddingHorizontal: 16, paddingTop: insets.top + 6, paddingBottom: 9, backgroundColor: "#0F172A" }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }} numberOfLines={1}>
          {label}
          {queuedCount > 0 && downloading.length > 0 ? ` · ${queuedCount} preparing` : ""}
        </Text>
        <Text style={{ color: "#93C5FD", fontSize: 11, fontWeight: "700", marginLeft: 10 }}>
          View
        </Text>
      </View>
      {downloading.length > 0 ? (
        <View style={{ height: 3, marginTop: 7, borderRadius: 2, backgroundColor: "#334155", overflow: "hidden" }}>
          <View style={{ width: `${progress}%`, height: "100%", backgroundColor: "#60A5FA" }} />
        </View>
      ) : null}
    </Pressable>
  );
}
