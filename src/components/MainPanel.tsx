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
import { AUTH_STORAGE_KEYS, isAuthenticated } from "../content/AuthManager";
import type { SummaryStatusMessage } from "../content/messages";

type MainPanelProps = {
  onClose: () => void;
  onToggleSettings: () => void;
  onStart: () => void;
  onStop: () => void;
  isMonitoring: boolean;
  summaryStatus: SummaryStatusMessage | null;
};

function MainPanel({
  onClose,
  onToggleSettings,
  onStart,
  onStop,
  isMonitoring,
  summaryStatus,
}: MainPanelProps) {
  const [apiKeyOk, setApiKeyOk] = useState<boolean | null>(null);
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);

  const isReady = apiKeyOk === true && sessionOk === true;
  const isChecking = apiKeyOk === null || sessionOk === null;

  useEffect(() => {
    let isMounted = true;

    const checkAll = async () => {
      const [apiKey, authenticated] = await Promise.all([
        getApiKey(),
        isAuthenticated(),
      ]);
      if (!isMounted) return;
      setApiKeyOk(Boolean(apiKey?.trim()));
      setSessionOk(authenticated);
    };

    void checkAll();

    const handleStorageChange = (changes: Record<string, unknown>, areaName: string) => {
      if (areaName !== "local") return;
      if (
        "aria:api-key" in changes ||
        AUTH_STORAGE_KEYS.some((key) => key in changes)
      ) {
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
      <Paper elevation={1} sx={{ width: "100%", overflowX: "hidden" }}>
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
                  onClick={onToggleSettings}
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
          {summaryStatus && (
            <Typography
              variant="caption"
              color={
                summaryStatus.status === "error"
                  ? "error"
                  : summaryStatus.status === "success"
                    ? "success.main"
                    : "text.secondary"
              }
              sx={{ display: "block", px: 2, pb: 1.5, textAlign: "center" }}
            >
              {summaryStatus.message}
            </Typography>
          )}
        </Stack>
      </Paper>
    </Container>
  );
}

export default MainPanel;
