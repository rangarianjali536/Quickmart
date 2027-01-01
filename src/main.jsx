import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import AuthGate from "./AuthGate.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthGate>
      <App />
    </AuthGate>
  </StrictMode>
);

// Teeno dabbe clickable
const cards = {
  "Cash on Delivery": (text) => text.includes("🛒"),
  "Order Tracking": (text) => text === "My Orders",
  "Secure Account": (text) => text === "Account",
};

document.addEventListener("click", (e) => {
  let box = e.target;
  while (box && box.textContent.length < 90) {
    const title = Object.keys(cards).find((t) => box.textContent.includes(t));
    if (title) {
      const button = [...document.querySelectorAll("header button, header a")]
        .find((b) => cards[title](b.textContent.trim()));
      button?.click();
      return;
    }
    box = box.parentElement;
  }
});