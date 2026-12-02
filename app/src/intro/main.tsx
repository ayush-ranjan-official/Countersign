// Intro slides for the demo video (served at /intro.html). Same fonts, tokens and artwork as the app.
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource-variable/manrope";
import "../styles.css";
import "./intro.css";

import React from "react";
import { createRoot } from "react-dom/client";
import { IntroSlides } from "./IntroSlides";

const container = document.getElementById("intro-root");
if (!container) throw new Error("Root element #intro-root not found");

createRoot(container).render(
  <React.StrictMode>
    <IntroSlides />
  </React.StrictMode>,
);
