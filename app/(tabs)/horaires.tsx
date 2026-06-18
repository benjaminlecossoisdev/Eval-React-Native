import { useState, useEffect } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/constants/theme";

const API = process.env.EXPO_PUBLIC_API_URL;

type Stop = { id: number; name: string };
type Departure = {
  id: number;
  lineName: string;
  lineColor: string;
  destination: string;
  expectedAt: string;
  delayMinutes: number;
  status: string;
};
type Incident = {
  id: number;
  title: string;
  description: string;
  severity: string;
  lineName: string;
  lineColor: string;
};

export default function HorairesScreen() {
  const colorScheme = useColorScheme();
  const C = Colors[colorScheme ?? "light"];

  const [stop, setStop] = useState<Stop | null>(null);
  const [departures, setDepartures] = useState<Departure[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [now, setNow] = useState(Date.now());

  const fetchDepartures = async (stopId: number) => {
    const res = await fetch(`${API}/stops/${stopId}/departures`);
    const data = await res.json();
    setDepartures(data.departures ?? []);
  };

  const fetchIncidents = async (stopId: number) => {
    const res = await fetch(`${API}/incidents?stopId=${stopId}`);
    const data = await res.json();
    setIncidents(data.incidents ?? []);
  };

  useEffect(() => {
    async function loadNearestStop() {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      const res = await fetch(`${API}/stops/nearest?lat=${latitude}&lng=${longitude}`);
      const data = await res.json();

      if (data.stops?.length > 0) {
        const nearest = { id: data.stops[0].id, name: data.stops[0].name };
        setStop(nearest);
        fetchDepartures(nearest.id);
        fetchIncidents(nearest.id);
      }
    }
    loadNearestStop();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.pageBg }]}>
      <Text style={[styles.title, { color: C.textPrimary }]}>Horaires</Text>
      {stop && (
        <View style={styles.stopRow}>
          <IconSymbol name="mappin.and.ellipse" size={20} color="#6366f1" />
          <Text style={styles.stopName}>{stop.name}</Text>
        </View>
      )}
      <Text style={[styles.updatedAt, { color: C.textMuted }]}>
        Mis à jour : {new Date(now).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
      </Text>
      <ScrollView style={styles.listWrapper} contentContainerStyle={styles.list}>
        {departures.map((d) => {
          const minutesLeft = Math.round((new Date(d.expectedAt).getTime() - now) / 60000);
          return (
            <View key={d.id} style={[styles.card, { backgroundColor: C.surface }]}>
              <View style={styles.cardLeft}>
                <View style={[styles.lineBadge, { backgroundColor: d.lineColor }]}>
                  <Text style={styles.lineBadgeText}>{d.lineName}</Text>
                </View>
                <Text style={[styles.destination, { color: C.textPrimary }]}>{d.destination}</Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.countdown}>
                  {minutesLeft <= 0 ? "À quai" : `${minutesLeft} min`}
                </Text>
                {d.delayMinutes > 0 && (
                  <Text style={styles.delay}>+{d.delayMinutes} min</Text>
                )}
              </View>
            </View>
          );
        })}
        {incidents.length > 0 && (
          <View style={styles.incidentsSection}>
            <Text style={[styles.incidentsTitle, { color: C.textPrimary }]}>Incidents en cours</Text>
            {incidents.map((inc) => {
              const color = inc.severity === "high" ? "#ef4444" : inc.severity === "medium" ? "#f97316" : "#eab308";
              return (
                <View key={inc.id} style={[styles.incidentCard, { backgroundColor: C.surface, borderLeftColor: color }]}>
                  <View style={[styles.lineBadge, { backgroundColor: inc.lineColor }]}>
                    <Text style={styles.lineBadgeText}>{inc.lineName}</Text>
                  </View>
                  <Text style={[styles.incidentTitle, { color: C.textPrimary }]}>{inc.title}</Text>
                  <Text style={[styles.incidentDesc, { color: C.textSecondary }]}>{inc.description}</Text>
                </View>
              );
            })}
          </View>
        )}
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
    marginBottom: 16,
    textAlign: "center",
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 16,
  },
  stopName: {
    fontSize: 18,
    color: "#6366f1",
    fontWeight: "600",
  },
  updatedAt: {
    fontSize: 12,
    color: "#999",
    marginBottom: 12,
    textAlign: "center",
  },
  listWrapper: {
    flex: 1,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  lineBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  lineBadgeText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 12,
  },
  destination: {
    fontSize: 14,
    color: "#333",
    flex: 1,
  },
  cardRight: {
    alignItems: "flex-end",
  },
  countdown: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6366f1",
  },
  delay: {
    fontSize: 12,
    color: "#f97316",
    fontWeight: "600",
  },
  incidentsSection: {
    marginTop: 16,
  },
  incidentsTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
    color: "#333",
  },
  incidentCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
    gap: 6,
  },
  incidentTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#333",
  },
  incidentDesc: {
    fontSize: 13,
    color: "#666",
  },
});
