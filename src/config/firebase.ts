import { initializeApp } from "firebase/app";
// @ts-ignore — getReactNativePersistence is available via RN module resolution at runtime
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Replace with your Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyDz4e-KCnBxtzB96ZkBZ51u_373jB-E1bE",
  authDomain: "fincap-d60c2.firebaseapp.com",
  projectId: "fincap-d60c2",
  storageBucket: "fincap-d60c2.firebasestorage.app",
  messagingSenderId: "522039004378",
  appId: "1:522039004378:web:4272a1af243dc1e87fe9e3",
  measurementId: "G-H4TMEDEK2S",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
