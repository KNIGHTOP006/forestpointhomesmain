// Connects the admin portal to Firebase. These values only name the project and are public by design; firestore.rules guards the data.
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const app = initializeApp({
  apiKey: "AIzaSyCqBpNF9wzEtSAdVfV6OP4b_Db-02bG01o",
  authDomain: "forest-point-homes-main.firebaseapp.com",
  projectId: "forest-point-homes-main",
  storageBucket: "forest-point-homes-main.firebasestorage.app",
  messagingSenderId: "766267789545",
  appId: "1:766267789545:web:e3bdb797eebb97da20a078",
});
export const auth = getAuth(app);
export const db = getFirestore(app);
