import { auth } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const loginForm = document.getElementById("loginForm");
const forgotPassword = document.getElementById("forgotPassword");
const message = document.getElementById("message");

// Already logged in?
onAuthStateChanged(auth, (user) => {

  if (user) {
    window.location.href = "dashboard.html";
  }

});

// LOGIN

loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  const email =
    document.getElementById("email").value.trim();

  const password =
    document.getElementById("password").value;

  message.textContent = "Logging in...";

  try {

    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    message.textContent = "Login Successful!";

    window.location.href = "dashboard.html";

  } catch (error) {

    console.error(error);

    message.textContent =
      "Invalid email or password.";

  }

});

// FORGOT PASSWORD

forgotPassword.addEventListener("click", async () => {

  const email =
    document.getElementById("email").value.trim();

  if (!email) {

    message.textContent =
      "Please enter your email first.";

    return;
  }

  try {

    await sendPasswordResetEmail(
      auth,
      email
    );

    message.textContent =
      "Password reset email sent.";

  } catch (error) {

    console.error(error);

    message.textContent =
      "Unable to send reset email.";

  }

});