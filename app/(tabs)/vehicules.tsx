import { useState, useEffect, useCallback } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/constants/theme";
import { IconSymbol } from "@/components/ui/icon-symbol";

const API = process.env.EXPO_PUBLIC_API_URL;

type Vehicle = {
  id: number;
  lineName: string;
  lineColor: string;
  type: string;
  status: string;
  destination: string;
  nextStopName: string;
};

function getTransportIcon(type: string): string {
  switch (type) {
    case "metro": return "train.side.front.car";
    case "rer":   return "train.side.rear.car";
    case "bus":   return "bus.fill";
    case "tram":  return "tram.fill";
    default:      return "car.fill";
  }
}

export default function VehiclesScreen() {
  const colorScheme = useColorScheme();
  const C = Colors[colorScheme ?? "light"];

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filter, setFilter] = useState("tous");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const fetchVehicles = useCallback(async () => {
    const url = filter === "tous"
      ? `${API}/vehicles`
      : `${API}/vehicles?type=${filter}`;
    const res = await fetch(url);
    const data = await res.json();
    setVehicles(data.vehicles ?? []);
    setUpdatedAt(data.updatedAt ?? null);
  }, [filter]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.pageBg }]}>
      <Text style={[styles.title, { color: C.textPrimary }]}>Véhicules</Text>

      <View style={styles.topRow}>
        {updatedAt && (
          <Text style={[styles.updatedAt, { color: C.textMuted }]}>
            Mis à jour : {new Date(updatedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </Text>
        )}
        <Pressable style={styles.refreshButton} onPress={fetchVehicles}>
          <IconSymbol name="arrow.clockwise" size={16} color="#6366f1" />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersRow}>
        {["tous", "metro", "rer", "bus", "tram"].map((t) => (
          <Pressable
            key={t}
            style={[styles.filterChip, { backgroundColor: C.surface, borderColor: C.inputBorder }, filter === t && styles.filterChipActive]}
            onPress={() => setFilter(t)}
          >
            {t !== "tous" && (
              <IconSymbol
                name={getTransportIcon(t) as any}
                size={13}
                color={filter === t ? "#fff" : C.textSecondary}
              />
            )}
            <Text style={[styles.filterChipText, { color: C.textSecondary }, filter === t && styles.filterChipTextActive]}>
              {t.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView style={styles.listWrapper} contentContainerStyle={styles.list}>
        {vehicles.map((v) => {
          const status = {
            on_time:   { label: "À l'heure", color: "#22c55e" },
            delayed:   { label: "Retardé",   color: "#f97316" },
            cancelled: { label: "Supprimé",  color: "#ef4444" },
          }[v.status] ?? { label: v.status, color: "#888" };

          return (
            <View key={v.id} style={[styles.card, { backgroundColor: C.surface }]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardLeft}>
                  <IconSymbol name={getTransportIcon(v.type) as any} size={18} color={C.textSecondary} />
                  <View style={[styles.lineBadge, { backgroundColor: v.lineColor }]}>
                    <Text style={styles.lineBadgeText}>{v.lineName}</Text>
                  </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: status.color + "22" }]}>
                  <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                  <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                </View>
              </View>
              <Text style={[styles.destination, { color: C.textPrimary }]}>→ {v.destination}</Text>
              <Text style={[styles.nextStop, { color: C.textSecondary }]}>Prochain arrêt : {v.nextStopName}</Text>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 4,
    textAlign: "center",
  },
  updatedAt: {
    fontSize: 12,
    color: "#999",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  refreshButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#6366f1",
    alignItems: "center",
    justifyContent: "center",
  },
  filtersRow: {
    flexGrow: 0,
    marginBottom: 14,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  filterChipActive: {
    backgroundColor: "#6366f1",
    borderColor: "#6366f1",
  },
  filterChipText: {
    fontSize: 12,
    color: "#666",
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: "#fff",
  },
  listWrapper: {
    flex: 1,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 30,
    padding: 14,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lineBadge: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  lineBadgeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  destination: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  nextStop: {
    fontSize: 13,
    color: "#888",
  },
});
