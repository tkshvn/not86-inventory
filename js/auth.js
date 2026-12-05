
/* =========================
   NOT 86 INVENTORY
   AUTHENTICATION FIX
========================= */

const loginScreen = document.getElementById("loginScreen");
const appContainer = document.getElementById("appContainer");

const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginButton = document.getElementById("loginButton");
const loginError = document.getElementById("loginError");

// CONTROL SCREEN VISIBILITY
function showLoginScreen() {
    loginScreen.style.setProperty("display", "flex", "important");
    appContainer.style.setProperty("display", "none", "important");
}

function showInventoryApp() {
    loginScreen.style.setProperty("display", "none", "important");
    appContainer.style.setProperty("display", "flex", "important");
}

// SHOW LOGIN FIRST
showLoginScreen();

// CHECK FIREBASE SESSION
firebaseAuth.onAuthStateChanged((user) => {

    if (user) {
        showInventoryApp();
        console.log("Admin logged in:", user.email);
    } else {
        showLoginScreen();
        console.log("No authenticated user.");
    }

});

// LOGIN
loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    loginError.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "LOGGING IN...";

    try {
        await firebaseAuth.signInWithEmailAndPassword(
            loginEmail.value.trim(),
            loginPassword.value
        );

        loginPassword.value = "";

    } catch (error) {
        console.error(error);

        loginError.textContent =
            error.code === "auth/invalid-credential"
                ? "Wrong email or password."
                : "Login failed: " + error.message;

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "LOGIN";
    }

});

// LOGOUT
window.logoutAdmin = async function() {

    try {
        await firebaseAuth.signOut();
    } catch (error) {
        console.error(error);
        alert("Logout failed: " + error.message);
    }

};

console.log("NOT 86 AUTHENTICATION LOADED");
