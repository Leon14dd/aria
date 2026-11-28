import { Container, Paper } from "@mui/material";
import { useState } from "react";
import AboutSettingsView from "./AboutSettingsView";
import ApiKeySettingsView from "./ApiKeySettingsView";
import PanelHeader from "./PanelHeader";
import SessionSettingsView from "./SessionSettingsView";
import SettingsMenu from "./SettingsMenu";
import TutorialSettingsView from "./TutorialSettingsView";
import type { SettingsView } from "./types";

type SettingsPanelProps = {
  onClose: () => void;
  onToggleTheme: () => void;
};

const viewTitles: Record<SettingsView, string> = {
  menu: "Settings",
  apiKey: "API Key",
  session: "account",
  about: "About us",
  tutorial: "Tutorial",
};

const SettingsPanel = ({ onClose, onToggleTheme }: SettingsPanelProps) => {
  const [view, setView] = useState<SettingsView>("menu");
  const isMenu = view === "menu";

  return (
    <Container fixed maxWidth="xs" disableGutters sx={{ mt: 1 }}>
      <Paper elevation={1} sx={{ width: "100%", overflowX: "hidden" }}>
        <PanelHeader
          title={viewTitles[view]}
          canGoBack={!isMenu}
          onBack={() => setView("menu")}
          onClose={onClose}
        />
        {view === "menu" && (
          <SettingsMenu navigate={setView} onToggleTheme={onToggleTheme} />
        )}
        {view === "apiKey" && <ApiKeySettingsView navigate={setView} />}
        {view === "session" && <SessionSettingsView onStart={onClose} />}
        {view === "about" && <AboutSettingsView />}
        {view === "tutorial" && <TutorialSettingsView />}
      </Paper>
    </Container>
  );
};

export default SettingsPanel;
