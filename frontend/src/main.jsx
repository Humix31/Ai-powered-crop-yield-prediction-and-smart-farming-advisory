import React from "react";
import ReactDOM from "react-dom/client";
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler } from "chart.js";

import App from "./App.jsx";
import "./styles.css";
import "./i18n/index.js";

// Apply saved theme before render to avoid flash of unstyled content
const savedTheme = localStorage.getItem("smartCropTheme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);
if (savedTheme === "light") {
  document.documentElement.classList.remove("dark");
  document.documentElement.classList.add("light");
} else {
  document.documentElement.classList.remove("light");
  document.documentElement.classList.add("dark");
}

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
