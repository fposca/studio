import React from "react";
import { createRoot } from "react-dom/client";
import NeonKartApp from "./NeonKartApp.jsx";
import "./neonkart.css";
import "./kart-item-hud.css";
import "./kart-touch.css";

createRoot(document.getElementById("root")).render(<NeonKartApp />);
