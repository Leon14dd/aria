import { useState } from "react";
import { Box, PanelShell } from "./ui";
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

const viewTitles: Record<SettingsView, { title: string; subtitle: string }> = {
  menu: { title: "Configurações", subtitle: "Ajustes da extensão" },
  apiKey: { title: "API Key", subtitle: "Chave de acesso da IA" },
  session: { title: "Sessão", subtitle: "Sua conta no ARIA" },
  about: { title: "Sobre nós", subtitle: "O que é o ARIA" },
  tutorial: { title: "Tutorial", subtitle: "Como usar" },
};

const SettingsPanel = ({ onClose, onToggleTheme }: SettingsPanelProps) => {
  const [view, setView] = useState<SettingsView>("menu");
  const isMenu = view === "menu";

  return (
    <Box
      sx={{
        // o painel é mais largo que o host de 264px: estende para a esquerda
        width: 380,
        ml: "calc(264px - 380px)",
        mt: 1,
        maxWidth: "calc(100vw - 32px)",
      }}
    >
    <PanelShell>
      <PanelHeader
        title={viewTitles[view].title}
        subtitle={viewTitles[view].subtitle}
        onBack={() => (isMenu ? onClose() : setView("menu"))}
        onClose={onClose}
      />
      {view === "menu" && (
        <SettingsMenu navigate={setView} onToggleTheme={onToggleTheme} />
      )}
      {view === "apiKey" && <ApiKeySettingsView navigate={setView} />}
      {view === "session" && <SessionSettingsView onStart={onClose} />}
      {view === "about" && <AboutSettingsView />}
      {view === "tutorial" && <TutorialSettingsView />}
    </PanelShell>
    </Box>
  );
};

export default SettingsPanel;
