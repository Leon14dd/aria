export type ThemeModeName = "light" | "dark";

export const FONT_STACK =
  '"Inter", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", sans-serif';

export type Tokens = {
  primary: string;
  primaryHover: string;
  onPrimary: string;
  panelBg: string;
  panelBorder: string;
  shadow: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  sectionLabel: string;
  divider: string;
  cardBorder: string;
  tileBg: string;
  controlBg: string;
  controlHover: string;
  controlBorder: string;
  statusBg: string;
  statusBorder: string;
  inputBg: string;
  inputPlaceholder: string;
  switchOff: string;
  danger: string;
  success: string;
  warning: string;
};

const light: Tokens = {
  primary: "#4a6cf7",
  primaryHover: "#3b5de6",
  onPrimary: "#ffffff",
  panelBg: "#ffffff",
  panelBorder: "#c9cfdb",
  shadow: "0 12px 32px rgba(15, 23, 42, 0.22), 0 2px 8px rgba(15, 23, 42, 0.10)",
  text: "#0b0f1a",
  textMuted: "#46526f",
  textSubtle: "#5d6985",
  sectionLabel: "#6b7488",
  divider: "#c9cfdb",
  cardBorder: "#aab3c6",
  tileBg: "#e6ecff",
  controlBg: "#d9dde5",
  controlHover: "#cdd2dc",
  controlBorder: "#bcc3cf",
  statusBg: "#dde0e6",
  statusBorder: "#c4cad5",
  inputBg: "#d9dde5",
  inputPlaceholder: "#6f788c",
  switchOff: "#b6bcc8",
  danger: "#e5253c",
  success: "#16a34a",
  warning: "#d97706",
};

const dark: Tokens = {
  primary: "#5b7cff",
  primaryHover: "#4d6ef0",
  onPrimary: "#ffffff",
  panelBg: "#1b1b1d",
  panelBorder: "#37373b",
  shadow: "0 12px 32px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.35)",
  text: "#f5f5f7",
  textMuted: "#a8abb6",
  textSubtle: "#8f93a0",
  sectionLabel: "#8d909c",
  divider: "#303034",
  cardBorder: "#3a3a3f",
  tileBg: "#262b44",
  controlBg: "#2a2a2d",
  controlHover: "#343438",
  controlBorder: "#38383c",
  statusBg: "#26262a",
  statusBorder: "#37373b",
  inputBg: "#26262a",
  inputPlaceholder: "#7d808c",
  switchOff: "#4a4a50",
  danger: "#ff5b6e",
  success: "#34d399",
  warning: "#fbbf24",
};

export const getTokens = (mode: ThemeModeName): Tokens =>
  mode === "dark" ? dark : light;
