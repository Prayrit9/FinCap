import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { GOOGLE_WEB_CLIENT_ID } from "../config/google";

WebBrowser.maybeCompleteAuthSession();

// Expo auth proxy — acts as an HTTPS redirect_uri that Google accepts,
// then bounces the user back into the app via deep link.
const PROXY_BASE = "https://auth.expo.io/@prayrit/FinCap";

/**
 * Browser-based Google sign-in via the Expo auth proxy.
 *
 * Flow:
 *  1. Opens proxy start URL → proxy redirects to Google OAuth
 *  2. Google authenticates → redirects back to proxy (HTTPS)
 *  3. Proxy redirects to the app's deep-link returnUrl with tokens
 *
 * Works in both Expo Go and standalone Android builds.
 * Returns the id_token on success, null on cancel / failure.
 */
export async function signInWithGoogleProxy(): Promise<string | null> {
  const nonce = Math.random().toString(36).slice(2);
  const state = Math.random().toString(36).slice(2);

  // Deep-link the proxy will redirect to after Google auth
  const returnUrl = Linking.createURL("expo-auth-session");

  // Google OAuth URL — redirect_uri is the proxy (HTTPS), NOT a custom scheme
  const authUrl =
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    new URLSearchParams({
      client_id: GOOGLE_WEB_CLIENT_ID,
      redirect_uri: PROXY_BASE,
      response_type: "id_token",
      scope: "openid email profile",
      nonce,
      state,
    }).toString();

  // Proxy start URL — opens Google, receives callback, bounces to returnUrl
  const startUrl =
    `${PROXY_BASE}/start?` +
    new URLSearchParams({ authUrl, returnUrl }).toString();

  const result = await WebBrowser.openAuthSessionAsync(startUrl, returnUrl);

  if (result.type === "success" && result.url) {
    // id_token arrives as a hash fragment or query param
    const parts = result.url.split(/[?#]/);
    for (let i = 1; i < parts.length; i++) {
      const params = new URLSearchParams(parts[i]);
      const idToken = params.get("id_token");
      if (idToken) return idToken;
    }
  }

  return null;
}
