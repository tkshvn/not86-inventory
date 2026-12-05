
// =========================
// NOT 86 INVENTORY
// FIREBASE CONFIGURATION
// =========================

const firebaseConfig = {
    apiKey: "AIzaSyCBwduNGCw_kF1o_ajFprx_YFl0C2GVqMU",
    authDomain: "inventoryap0.firebaseapp.com",
    databaseURL: "https://inventoryap0-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "inventoryap0",
    storageBucket: "inventoryap0.firebasestorage.app",
    messagingSenderId: "495377947051",
    appId: "1:495377947051:web:bd967907ae5cbc55271aee",
    measurementId: "G-HCPMJ9D0YW"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Firebase services
window.firebaseAuth = firebase.auth();
window.firebaseDatabase = firebase.database();

console.log("Firebase connected successfully!");
console.log("Firebase Auth:", window.firebaseAuth);
console.log("Login Screen:", document.getElementById("loginScreen"));
console.log("App Container:", document.getElementById("appContainer"));