import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#0f172a",
    },
    secondary: {
      main: "#84cc16",
    },
    background: {
      default: "#020617",
      paper: "#ffffff",
    },
    text: {
      primary: "#0f172a",
      secondary: "#475569",
    },
  },
  typography: {
    fontFamily:
      'var(--font-geist-sans), "Inter", "Helvetica Neue", Arial, sans-serif',
  },
  shape: {
    borderRadius: 24,
  },
});
