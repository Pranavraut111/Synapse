import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCxPRiIEnSt_LMEI6fOvQYyFoaYZIXRm_A",
  authDomain: "synapse-c1e36.firebaseapp.com",
  projectId: "synapse-c1e36",
  storageBucket: "synapse-c1e36.firebasestorage.app",
  messagingSenderId: "676338544339",
  appId: "1:676338544339:web:2435f269a7bf393050ee26",
  measurementId: "G-8B6KN8RKSZ",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export {
  auth,
  googleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
};
export type { User };
