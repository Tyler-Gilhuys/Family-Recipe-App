import { useEffect, useState } from "react";
import { useColorScheme, View, ActivityIndicator, Pressable, Text, TextInput, useWindowDimensions } from "react-native";
import { Stack, useRouter, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Colors } from "../constants/Colors";
import pb, { authReady } from "../pocketbaseConfig";
import ThemedViews from "../components/ThemedViews";
import { RecipeSearchProvider, useRecipeSearch } from "../contexts/RecipeSearchContext";
import { HEADER_COMPACT_WIDTH } from "../constants/layout";
import { isVerifiedUser, refreshSession, getCurrentUser } from "../services/auth";
import Avatar from "../components/Avatar";
import { ToastProvider } from "../components/Toast";
import { ConfirmProvider } from "../components/ConfirmModal";
import Wordmark from "../components/Wordmark";
import { canSavePdf } from "../utils/platform";

const RecipeSearchHeader = ({ theme }) => {
  const { searchQuery, setSearchQuery } = useRecipeSearch();
  const { width } = useWindowDimensions();

  // Reserve room on both sides for the title (left) and the nav links (right).
  const sideReserve = 340;
  const searchWidth = Math.max(160, Math.min(420, width - sideReserve * 2));

  return (
    <View
      style={{
        width: searchWidth,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search recipes..."
        placeholderTextColor={theme.iconColor}
        returnKeyType="search"
        accessibilityLabel="Search recipes"
        style={{
          flex: 1,
          minWidth: 0,
          backgroundColor: theme.background,
          color: theme.text,
          borderRadius: 8,
          paddingHorizontal: 12,
          paddingVertical: 8,
          fontSize: 15,
          borderWidth: 1,
          borderColor: theme.iconColor,
        }}
      />

      {searchQuery.length > 0 && (
        <Pressable
          onPress={() => setSearchQuery("")}
          accessibilityRole="button"
          accessibilityLabel="Clear recipe search"
          style={{ padding: 8 }}
        >
          <Text style={{ color: theme.title }}>✕</Text>
        </Pressable>
      )}
    </View>

  );
};

const RootLayout = () => {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme] ?? Colors.light;

  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const router = useRouter();
  const pathname = usePathname();

  const { width } = useWindowDimensions();
  const isNarrow = width < HEADER_COMPACT_WIDTH;

  // Load the saved session and listen for login/logout changes.
  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      await authReady;

      try {
        if (pb.authStore.isValid)
          await refreshSession();
      } catch {
        pb.authStore.clear();
      }

      if (mounted) {
        setAuthenticated(isVerifiedUser());
        setCurrentUser(isVerifiedUser() ? getCurrentUser() : null);
        setReady(true);
      }
    }

    initializeAuth();

    const unsubscribe = pb.authStore.onChange(() => {
      const verified = isVerifiedUser();
      setAuthenticated(verified);
      setCurrentUser(verified ? getCurrentUser() : null);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Redirect users who try to access protected screens.

  useEffect(() => {
    if (!ready) return;

    const isAuthRoute = pathname === "/login" || pathname === "/signup" || pathname === "/forgot-password";
    const isPublicRoute = isAuthRoute || pathname === "/verify" || pathname === "/confirm-email" || pathname === "/password-change";

    if (!authenticated && !isPublicRoute) {
      if (pathname !== "/login") {
        router.replace("/login");
      }
      return;
    }

    if (authenticated && isAuthRoute) {
      if (pathname !== "/recipe") {
        router.replace("/recipe");
      }
    }
  }, [ready, authenticated, pathname, router]);


  // Don't show app screens until the saved session is checked.
  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <RecipeSearchProvider>
      <ThemedViews>
        <ToastProvider>
          <ConfirmProvider>
            <StatusBar style="auto" />

            <Stack
              screenOptions={{
                animation: "fade",
                contentStyle: {
                  backgroundColor: theme.background,
                },
                headerStyle: {
                  backgroundColor: theme.navBackground,
                },
                headerTintColor: theme.title,
                headerTitleStyle: {
                  fontSize: 18,
                },
                headerRightContainerStyle: {
                  paddingRight: 12,
                },
                headerLeft: () => null,
                headerRight: () => (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: isNarrow ? 10 : 16,
                      marginRight: 8,
                    }}
                  >
                    <Pressable onPress={() => router.push("/recipe")}>
                      <Text style={{ color: theme.title, fontWeight: "600" }}>
                        Home
                      </Text>
                    </Pressable>

                    <Pressable onPress={() => router.push("/addRecipe")}>
                      <Text style={{ color: theme.title, fontWeight: "600" }}>
                        Add Recipe
                      </Text>
                    </Pressable>

                    {canSavePdf() && (
                      <Pressable onPress={() => router.push("/book")}>
                        <Text style={{ color: theme.title, fontWeight: "600" }}>
                          {isNarrow ? "Book" : "Make a Book"}
                        </Text>
                      </Pressable>
                    )}

                    <Pressable onPress={() => router.push("/profile")}>
                      <Avatar user={currentUser} size={32} />
                    </Pressable>
                  </View>
                ),
              }}
            >
              <Stack.Screen
                name="index"
                options={{ title: "Home", headerShown: false }}
              />

              <Stack.Screen
                name="login"
                options={{ title: "Login", headerShown: false }}
              />

              <Stack.Screen
                name="signup"
                options={{ title: "Sign Up", headerShown: false }}
              />

              <Stack.Screen
                name="forgot-password"
                options={{ title: "Forgot Password", headerShown: false }}
              />

              <Stack.Screen
                name="verify"
                options={{ title: "Verify Email", headerShown: false }}
              />

              <Stack.Screen
                name="confirm-email"
                options={{ title: "Confirm Email", headerShown: false }}
              />

              <Stack.Screen
                name="password-change"
                options={{ title: "Change Password", headerShown: false }}
              />

              <Stack.Screen
                name="recipe/index"
                options={{
                  title: "Family Recipes",
                  headerBackVisible: true,

                  // Title back in the top left
                  headerLeft: () => (
                    <View style={{ marginLeft: 16 }}>
                      <Wordmark size="small" />
                    </View>
                  ),

                  headerTitle: isNarrow
                    ? () => null
                    : () => <RecipeSearchHeader theme={theme} />,

                  headerTitleContainerStyle: {
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: 0,
                    bottom: 0,
                    alignItems: "center",
                    justifyContent: "center",
                    pointerEvents: "box-none", // lets taps pass through to Home/Add/Profile
                  },
                }}
              />

              <Stack.Screen
                name="profile"
                options={{ title: "Profile", headerBackVisible: true }}
              />
              <Stack.Screen
                name="recipe/details/[id]"
                options={{ title: "Recipe Details", headerBackVisible: true }}
              />

              <Stack.Screen
                name="recipe/[category]"
                options={{ title: "Category", headerBackVisible: true }}
              />

              <Stack.Screen
                name="addRecipe"
                options={{ title: "Add Recipe", headerBackVisible: true }}
              />

              <Stack.Screen
                name="recipe/edit/[id]"
                options={{ title: "Edit Recipe", headerBackVisible: true }}
              />

              <Stack.Screen
                name="profile/editprofile"
                options={{ title: "Edit Profile", headerBackVisible: true }}
              />

              <Stack.Screen
                name="book"
                options={{ title: "Make a Book", headerBackVisible: true }}
              />
            </Stack>

          </ConfirmProvider>
        </ToastProvider>
      </ThemedViews>
    </RecipeSearchProvider>
  );
};

export default RootLayout;
