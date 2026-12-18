import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, push, update, get, set } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const db = getDatabase(initializeApp({
  apiKey: "AIzaSyB1u4-LexGPEldFMKa3Pg7YmYDTYdqYtM8",
  authDomain: "information-fc4cf.firebaseapp.com",
  databaseURL: "https://information-fc4cf-default-rtdb.firebaseio.com",
  projectId: "information-fc4cf",
  storageBucket: "information-fc4cf.firebasestorage.app",
  messagingSenderId: "519622192167",
  appId: "1:519622192167:android:c4a9d635780e52e9e73202"
}));

window.FB = { db, ref, onValue, push, update, get, set };
