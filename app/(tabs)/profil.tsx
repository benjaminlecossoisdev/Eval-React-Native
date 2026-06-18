import { useState, useEffect } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { useForm, Controller } from "react-hook-form";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/constants/theme";

const API = process.env.EXPO_PUBLIC_API_URL;

type User = { id: number; name: string; email: string };

export default function ProfilScreen() {
  const colorScheme = useColorScheme();
  const C = Colors[colorScheme ?? "light"];

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [screen, setScreen] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);

  const loginForm = useForm<{ email: string; password: string }>();
  const registerForm = useForm<{ name: string; email: string; password: string }>();
  const editForm = useForm<{ name: string; email: string }>();

  useEffect(() => {
    async function restoreSession() {
      const savedToken = await SecureStore.getItemAsync("jwt");
      if (!savedToken) return;
      const res = await fetch(`${API}/users/me`, {
        headers: { Authorization: `Bearer ${savedToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setToken(savedToken);
      setUser(data);
    }
    restoreSession();
  }, []);

  const [editSuccess, setEditSuccess] = useState(false);

  const onUpdateProfile = editForm.handleSubmit(async (values) => {
    setError(null);
    setEditSuccess(false);
    const res = await fetch(`${API}/users/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: values.name || undefined, email: values.email || undefined }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Erreur de mise à jour");
      return;
    }
    setUser({ ...data });
    setEditSuccess(true);
  });

  const onRegister = registerForm.handleSubmit(async (values) => {
    setError(null);
    const res = await fetch(`${API}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Erreur d'inscription");
      return;
    }
    setScreen("login");
    setError(null);
  });

  const onLogin = loginForm.handleSubmit(async (values) => {
    setError(null);
    const res = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Erreur de connexion");
      return;
    }
    await SecureStore.setItemAsync("jwt", data.token);
    setToken(data.token);
    setUser(data.user);
  });

  const onLogout = async () => {
    await SecureStore.deleteItemAsync("jwt");
    setToken(null);
    setUser(null);
    loginForm.reset();
    registerForm.reset();
    editForm.reset();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: C.pageBg }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <Text style={[styles.title, { color: C.textPrimary }]}>Profil</Text>

      {token && user ? (
        <View style={[styles.form, { backgroundColor: C.surface }]}>
          <Text style={[styles.formTitle, { color: C.textPrimary }]}>Bonjour, {user.name} !</Text>
          <Text style={[styles.infoText, { color: C.textSecondary }]}>{user.email}</Text>

          <Text style={[styles.sectionTitle, { color: C.textPrimary }]}>Modifier mes informations</Text>

          {error && <Text style={styles.error}>{error}</Text>}
          {editSuccess && <Text style={styles.success}>Profil mis à jour !</Text>}

          <Controller
            control={editForm.control}
            name="name"
            render={({ field: { onChange, value } }) => (
              <TextInput style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.textPrimary }]} placeholder={`Nom (actuel : ${user.name})`} placeholderTextColor={C.textMuted} value={value} onChangeText={onChange} />
            )}
          />
          <Controller
            control={editForm.control}
            name="email"
            rules={{ pattern: { value: /\S+@\S+\.\S+/, message: "Email invalide" } }}
            render={({ field: { onChange, value }, fieldState: { error: e } }) => (
              <>
                <TextInput style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.textPrimary }]} placeholder={`Email (actuel : ${user.email})`} placeholderTextColor={C.textMuted} value={value} onChangeText={onChange} autoCapitalize="none" keyboardType="email-address" />
                {e && <Text style={styles.fieldError}>{e.message}</Text>}
              </>
            )}
          />

          <Pressable style={styles.button} onPress={onUpdateProfile}>
            <Text style={styles.buttonText}>Enregistrer</Text>
          </Pressable>

          <Pressable style={styles.logoutButton} onPress={onLogout}>
            <Text style={styles.logoutButtonText}>Se déconnecter</Text>
          </Pressable>
        </View>
      ) : screen === "login" ? (
        <View style={[styles.form, { backgroundColor: C.surface }]}>
          <Text style={[styles.formTitle, { color: C.textPrimary }]}>Connexion</Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <Controller
            control={loginForm.control}
            name="email"
            rules={{ required: "Email requis", pattern: { value: /\S+@\S+\.\S+/, message: "Email invalide" } }}
            render={({ field: { onChange, value }, fieldState: { error: e } }) => (
              <>
                <TextInput style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.textPrimary }]} placeholder="Email" placeholderTextColor={C.textMuted} value={value} onChangeText={onChange} autoCapitalize="none" keyboardType="email-address" />
                {e && <Text style={styles.fieldError}>{e.message}</Text>}
              </>
            )}
          />
          <Controller
            control={loginForm.control}
            name="password"
            rules={{ required: "Mot de passe requis" }}
            render={({ field: { onChange, value }, fieldState: { error: e } }) => (
              <>
                <TextInput style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.textPrimary }]} placeholder="Mot de passe" placeholderTextColor={C.textMuted} value={value} onChangeText={onChange} secureTextEntry />
                {e && <Text style={styles.fieldError}>{e.message}</Text>}
              </>
            )}
          />

          <Pressable style={styles.button} onPress={onLogin}>
            <Text style={styles.buttonText}>Se connecter</Text>
          </Pressable>

          <Pressable onPress={() => { setScreen("register"); setError(null); registerForm.reset(); }}>
            <Text style={styles.switchText}>{"Pas encore de compte ? S'inscrire"}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.form, { backgroundColor: C.surface }]}>
          <Text style={[styles.formTitle, { color: C.textPrimary }]}>Inscription</Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <Controller
            control={registerForm.control}
            name="name"
            rules={{ required: "Nom requis" }}
            render={({ field: { onChange, value }, fieldState: { error: e } }) => (
              <>
                <TextInput style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.textPrimary }]} placeholder="Nom" placeholderTextColor={C.textMuted} value={value} onChangeText={onChange} />
                {e && <Text style={styles.fieldError}>{e.message}</Text>}
              </>
            )}
          />
          <Controller
            control={registerForm.control}
            name="email"
            rules={{ required: "Email requis", pattern: { value: /\S+@\S+\.\S+/, message: "Email invalide" } }}
            render={({ field: { onChange, value }, fieldState: { error: e } }) => (
              <>
                <TextInput style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.textPrimary }]} placeholder="Email" placeholderTextColor={C.textMuted} value={value} onChangeText={onChange} autoCapitalize="none" keyboardType="email-address" />
                {e && <Text style={styles.fieldError}>{e.message}</Text>}
              </>
            )}
          />
          <Controller
            control={registerForm.control}
            name="password"
            rules={{ required: "Mot de passe requis", minLength: { value: 6, message: "6 caractères minimum" } }}
            render={({ field: { onChange, value }, fieldState: { error: e } }) => (
              <>
                <TextInput style={[styles.input, { backgroundColor: C.inputBg, borderColor: C.inputBorder, color: C.textPrimary }]} placeholder="Mot de passe (6 caractères min.)" placeholderTextColor={C.textMuted} value={value} onChangeText={onChange} secureTextEntry />
                {e && <Text style={styles.fieldError}>{e.message}</Text>}
              </>
            )}
          />

          <Pressable style={styles.button} onPress={onRegister}>
            <Text style={styles.buttonText}>Créer mon compte</Text>
          </Pressable>

          <Pressable onPress={() => { setScreen("login"); setError(null); loginForm.reset(); }}>
            <Text style={styles.switchText}>Déjà un compte ? Se connecter</Text>
          </Pressable>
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
  },
  scrollContent: {
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 24,
    textAlign: "center",
  },
  form: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    gap: 20,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
    color: "#333",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    padding: 14,
    fontSize: 15,
    backgroundColor: "#fafafa",
  },
  button: {
    backgroundColor: "#6366f1",
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  switchText: {
    textAlign: "center",
    color: "#6366f1",
    fontSize: 14,
  },
  error: {
    color: "#ef4444",
    fontSize: 13,
  },
  infoText: {
    fontSize: 15,
    color: "#666",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
    marginTop: 8,
  },
  success: {
    color: "#22c55e",
    fontSize: 13,
    fontWeight: "600",
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: "#ef4444",
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 4,
  },
  logoutButtonText: {
    color: "#ef4444",
    fontWeight: "700",
    fontSize: 15,
  },
  fieldError: {
    color: "#ef4444",
    fontSize: 12,
    marginTop: -6,
  },
});
