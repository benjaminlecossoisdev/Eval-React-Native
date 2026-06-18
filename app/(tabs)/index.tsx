import * as Location from "expo-location";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Modal, View, Text, TextInput, Pressable, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/constants/theme";

const API = "http://192.168.21.169:3000";



export default function HomeScreen() {

  type Stop = { id: number; name: string };
  type Leg = {
    order: number;
    lineName: string;
    lineColor: string;
    type: string;
    from: { stopId: number; stopName: string };
    to: { stopId: number; stopName: string };
    departureAt: string;
    arrivalAt: string;
    intermediateStops: { stopId: number; stopName: string; at: string }[];
  };
  type Journey = {
    id: number;
    totalDurationMinutes: number;
    departureAt: string;
    arrivalAt: string;
    transfers: number;
    legs: Leg[];
  };

  const colorScheme = useColorScheme();
  const C = Colors[colorScheme ?? "light"];

  const [departureStop, setDepartureStop] = useState<Stop | null>(null);
  const [arrivalStop, setArrivalStop] = useState<Stop | null>(null);
  const [departureQuery, setDepartureQuery] = useState("");
  const [arrivalQuery, setArrivalQuery] = useState("");
  const [departureSuggestions, setDepartureSuggestions] = useState<Stop[]>([]);
  const [arrivalSuggestions, setArrivalSuggestions] = useState<Stop[]>([]);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [mode, setMode] = useState<"depart" | "arrivee">("depart");
  const [time, setTime] = useState(new Date());
  const [hasSelectedTime, setHasSelectedTime] = useState(false);

  useEffect(() => {
    async function getLocation() {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") return;

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      const res = await fetch(
        `${API}/stops/nearest?lat=${latitude}&lng=${longitude}`
      );
      const data = await res.json();

      if (data.stops?.length > 0) {
        const nearest = data.stops[0];
        setDepartureStop({ id: nearest.id, name: nearest.name });
        setDepartureQuery(nearest.name);
      }
    }
    getLocation();
  }, []);

  const canSearch = departureStop !== null && arrivalStop !== null;

  const swapValues = () => {
    setDepartureStop(arrivalStop);
    setArrivalStop(departureStop);
    setDepartureQuery(arrivalStop?.name ?? "");
    setArrivalQuery(departureStop?.name ?? "");
  };

  const onSearch = async () => {
    if (!departureStop || !arrivalStop) return;
    const datetime = time.toISOString();
    const type = mode === "depart" ? "departure" : "arrival";
    const res = await fetch(
      `${API}/journeys?fromStopId=${departureStop.id}&toStopId=${arrivalStop.id}&datetime=${datetime}&type=${type}`
    );
    const data = await res.json();
    setJourneys(data.journeys ?? []);
  };

  const fetchSuggestions = async (query: string, field: "departure" | "arrival") => {
    if (query.length < 2) {
      if (field === "departure") {
        setDepartureSuggestions([]);
      } else {
        setArrivalSuggestions([]);
      }
      return;
    }
    const res = await fetch(`${API}/stops?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    const stops: Stop[] = data.stops ?? [];
    if (field === "departure") {
      setDepartureSuggestions(stops);
    } else {
      setArrivalSuggestions(stops);
    }
  };

  return (

    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

        <Text style={[styles.title, { color: C.textPrimary }]}>On Igo</Text>

        <Text style={[styles.subtitle, { color: C.textSecondary }]}>
          Où allons-nous aujourd’hui ?
        </Text>

        <View style={styles.form}>

          <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.inputBorder }]}>

            <TextInput
              placeholder="Gare de départ"
              placeholderTextColor={C.textMuted}
              value={departureQuery}
              onChangeText={(text) => {
                setDepartureQuery(text);
                setDepartureStop(null);
                fetchSuggestions(text, "departure");
              }}
              style={[styles.input, { color: C.textPrimary }]}
            />
            {departureSuggestions.map((stop) => (
              <Pressable
                key={stop.id}
                style={[styles.suggestion, { borderBottomColor: C.inputBorder }]}
                onPress={() => {
                  setDepartureStop(stop);
                  setDepartureQuery(stop.name);
                  setDepartureSuggestions([]);
                }}
              >
                <Text style={{ color: C.textPrimary }}>{stop.name}</Text>
              </Pressable>
            ))}

            <View style={styles.separator} />

            <TextInput
              placeholder="Gare d’arrivée"
              placeholderTextColor={C.textMuted}
              value={arrivalQuery}
              onChangeText={(text) => {
                setArrivalQuery(text);
                setArrivalStop(null);
                fetchSuggestions(text, "arrival");
              }}
              style={[styles.input, { color: C.textPrimary }]}
            />
            {arrivalSuggestions.map((stop) => (
              <Pressable
                key={stop.id}
                style={[styles.suggestion, { borderBottomColor: C.inputBorder }]}
                onPress={() => {
                  setArrivalStop(stop);
                  setArrivalQuery(stop.name);
                  setArrivalSuggestions([]);
                }}
              >
                <Text style={{ color: C.textPrimary }}>{stop.name}</Text>
              </Pressable>
            ))}

            <Pressable onPress={swapValues} style={[styles.swapButton, { backgroundColor: C.surface }]}>
              <Text style={styles.swapIcon}>⇅</Text>
            </Pressable>
          <View style={{ height: 10 }} />

            <View style={styles.timeRow}>
              
              <Pressable onPress={() => setMode("depart")}>

                <Text style={[styles.modeText, mode === "depart" && styles.modeTextActive,]}>
                  Partir à
                </Text>
              </Pressable>

              <Pressable onPress={() => setMode("arrivee")}>
                <Text style={[styles.modeText, mode === "arrivee" && styles.modeTextActive,]} >
                  Arriver à
                </Text>
              </Pressable>

              <DateTimePicker
                  value={time}
                  mode="time"
                  onChange={(event, selectedDate) => {
                    if (!selectedDate) return;
                    setHasSelectedTime(true);
                    setTime(selectedDate);
                  }}
              />
          </View>
        </View>

          <Pressable onPress={onSearch} disabled={!canSearch} style={[styles.button,  !canSearch && styles.buttonDisabled ]}>
            <Text style={[styles.buttonText,!canSearch && styles.buttonTextDisabled]}>Rechercher</Text>
          </Pressable>

        </View>

        <View style={styles.nearestStationContainer}>
          <IconSymbol
            name="location.circle.fill"
            size={20}
            color="#6366f1"
          />
          <Text style={[styles.nearestStationText, { color: C.textSecondary }]}>
            Gare la plus proche : {departureStop?.name}
          </Text>

        </View>

        {journeys.map((journey) => (
          <View key={journey.id} style={[styles.journeyCard, { backgroundColor: C.surface }]}>
            <Text style={[styles.journeyHeader, { color: C.textPrimary }]}>
              {journey.totalDurationMinutes} min — {journey.transfers === 0 ? "Direct" : `${journey.transfers} correspondance`}
            </Text>

            {journey.legs.map((leg) => (
              <View key={leg.order} style={styles.leg}>
                <View style={[styles.lineBadge, { backgroundColor: leg.lineColor }]}>
                  <Text style={styles.lineBadgeText}>{leg.lineName}</Text>
                </View>
                <Text style={[styles.legRoute, { color: C.textPrimary }]}>
                  {leg.from.stopName} → {leg.to.stopName}
                </Text>
                <Text style={[styles.legTime, { color: C.textMuted }]}>
                  {new Date(leg.departureAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  {" → "}
                  {new Date(leg.arrivalAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                </Text>

                {leg.intermediateStops.length > 0 && (
                  <View style={styles.intermediateStops}>
                    {leg.intermediateStops.map((s) => (
                      <Text key={s.stopId} style={[styles.intermediateStop, { color: C.textMuted }]}>· {s.stopName}</Text>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      padding: 20,
      paddingBottom: 40,
    },
    title: {
      fontSize: 48,
      fontWeight: "bold",
      textAlign: "center",
      marginBottom: 5,
    },
    subtitle: { fontSize: 16,
      textAlign: "center",
      marginBottom: 30,
      color: "#666"
    },
    form: {
      gap: 12,
    },
    input: {
      borderRadius: 20,
      paddingVertical: 16,
      paddingHorizontal: 16,
     fontSize: 16,  
    },
    button: {
       backgroundColor: "#6366f1",
      padding: 14,
      borderRadius: 25,
      alignItems: "center",
      marginTop: 10,
    },
     buttonDisabled: {
      backgroundColor: "#c7c7c7",
    },
    buttonText: {
      color: "white",
     fontWeight: "600",
    },
    buttonTextDisabled: {
     color: "#888",
    },
    swapButton: { 
      position: "absolute",
      right: 16,
      top: "30%",
      transform: [{ translateY: -22 }],
      backgroundColor: "white",
      borderWidth: 1,
      borderColor: "#6366f1",
      width: 40,
      height: 40,
      borderRadius: 20,
      justifyContent: "center",
      alignItems: "center",
      shadowColor: "#000", // iOS
      shadowOpacity: 0.1,
      shadowRadius: 4,
      shadowOffset: {
        width: 0,
        height: 2,
      }
    },
    swapIcon: {
      fontSize: 18,
      fontWeight: "bold",
    },
    card: {
      position: "relative",
      backgroundColor: "white",
      borderRadius: 20,
      borderWidth: 1,
      borderColor: "#e5e5e5",
      overflow: "visible",
    },
    separator: {
      height: 1,
      backgroundColor: "#6366f1",
      marginLeft: 16,
      marginRight: 16,
    },
    nearestStationContainer: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 20,
    },
    nearestStationText: {
      marginLeft: 8,
      fontSize: 14,
      color: "#666",
    },
    timeRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 14,
    },
    active: {
  
      color: "#6366f1",
      fontWeight: "600",
    },
    inactive: {
      color: "#888",
    },
    time: {
      fontSize: 16,
      fontWeight: "600",
      color: "#6366f1",
    },
    modeText: {
       color: "#666",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: "#ccc",
      borderRadius: 20,
    },
    modeTextActive: {
      color: "#6366f1",
      borderColor: "#6366f1",
    },
    pickerContainer: {
    },
    pickerActive: {
    },
    suggestion: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: "#f0f0f0",
    },
    journeyCard: {
      backgroundColor: "#fff",
      borderRadius: 30,
      padding: 16,
      marginTop: 12,
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 2,
    },
    journeyHeader: {
      fontWeight: "700",
      fontSize: 15,
      marginBottom: 10,
      color: "#333",
    },
    leg: {
      marginBottom: 10,
    },
    lineBadge: {
      alignSelf: "flex-start",
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 3,
      marginBottom: 4,
    },
    lineBadgeText: {
      color: "#fff",
      fontSize: 12,
      fontWeight: "700",
    },
    legRoute: {
      fontSize: 14,
      color: "#333",
    },
    legTime: {
      fontSize: 13,
      color: "#888",
      marginTop: 2,
    },
    intermediateStops: {
      marginTop: 6,
      paddingLeft: 8,
    },
    intermediateStop: {
      fontSize: 12,
      color: "#aaa",
    },

  });