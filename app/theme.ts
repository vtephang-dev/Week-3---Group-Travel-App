"use client";

import { createTheme } from "@mui/material/styles";

// The Group Travel App theme. Change these colors anytime to rebrand the app.
const theme = createTheme({
  palette: {
    primary: { main: "#1565c0" }, // travel blue
    secondary: { main: "#ff8f00" }, // warm amber
  },
  shape: { borderRadius: 10 },
  // Slightly larger base text so the app reads comfortably on phones (#12).
  typography: { fontSize: 15, body2: { fontSize: "0.95rem" } },
});

export default theme;
