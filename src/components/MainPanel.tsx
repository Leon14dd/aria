import CloseIcon from "@mui/icons-material/Close";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import SettingsIcon from "@mui/icons-material/Settings";
import {
  CircularProgress,
  Container,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { getApiKey } from "../content/Api_Key_Manager";
import { getSessionEmail } from "../content/SessionManager";

type MainPanelProps = {
  onClose: () => void;
  onOpenSettings: () => void;
  onStart: () => void;
  onStop: () => void;
  isMonitoring: boolean;
};

function MainPanel({ onClose, onOpenSettings, onStart, onStop, isMonitoring }: MainPanelProps) {
  const [apiKeyOk, setApiKeyOk] = useState<boolean | null>(null);
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);

  const isReady = apiKeyOk === true && sessionOk === true;
  const isChecking = apiKeyOk === null || sessionOk === null;

  useEffect(() => {
    let isMounted = true;

    const checkAll = async () => {
      const [apiKey, email] = await Promise.all([getApiKey(), getSessionEmail()]);
      if (!isMounted) return;
      setApiKeyOk(Boolean(apiKey?.trim()));
      setSessionOk(Boolean(email?.trim()));
    };

    void checkAll();

    const handleStorageChange = (changes: Record<string, unknown>, areaName: string) => {
      if (areaName !== "local") return;
      if ("aria:api-key" in changes || "aria:session-email" in changes) {
        void checkAll();
      }
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => {
      isMounted = false;
      browser.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  return (
    <Container fixed maxWidth="xs" disableGutters>
      <Paper elevation={1}>
        <Stack spacing={0}>
          <Stack
            direction="row"
            sx={{
              py: 1,
              px: 2,
              justifyContent: "space-between",
              alignItems: "center",
              columnGap: '2rem',
            }}
          >
            <Stack direction="row" sx={{ alignItems: "center" }} spacing={2}>
              {!isReady ? (
                <CircularProgress color="inherit" aria-label="Loading" size={20} />
              ) : null}
              <Typography variant="h6" component="h2" color="textPrimary">
                {isReady ? "ARIA" : "Setting up"}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={0}>
              <Tooltip title="Settings">
                <IconButton
                  color="inherit"
                  // aria-label="Open settings"
                  onClick={onOpenSettings}
                >
                  <SettingsIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Close">
                <IconButton
                  color="inherit"
                  // aria-label="Close panel"
                  onClick={onClose}
                >
                  <CloseIcon />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>
          {isReady && (
            <Stack sx={{ justifyContent: "center", alignItems: "center", pb: 1 }}>
              <IconButton
                color="inherit"
                aria-label={isMonitoring ? "Pause" : "Play"}
                onClick={isMonitoring ? onStop : onStart}
              >
                {isMonitoring ? <PauseIcon /> : <PlayArrowIcon />}
              </IconButton>
            </Stack>
          )}
        </Stack>
      </Paper>
    </Container>
  );
}

export default MainPanel;
