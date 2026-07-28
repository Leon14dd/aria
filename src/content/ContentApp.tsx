import { CssBaseline, ThemeProvider } from "@mui/material";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MainPanel from "../components/MainPanel";
import SettingsPanel from "../components/SettingsPanel";
import "../styles/content.css";
import { createMuiTheme } from "../theme/createMuiTheme";
import {
  createGetMonitoringSessionStatusMessage,
  createStartMonitoringSessionMessage,
  createStopMonitoringSessionMessage,
  createTabPayloadMessage,
  isStartTrackingMessage,
  isStopTrackingMessage,
  isToggleMainPanelMessage,
} from "./messages";
import { startViewedContentTracker } from "./ViewedContentTracker";
import type { ContentEntry, StopPayload } from "./contentValidator";

type ViewedContentHandle = {
  cleanup: () => Promise<void>;
  seen: WeakSet<Element>;
  seenCount: number;
  allEntries: ContentEntry[];
  getPayload: () => StopPayload;
};

const ContentApp = () => {
  const [isMainPanelVisible, setIsMainPanelVisible] = useState(false);
  const [isSettingsPanelVisible, setIsSettingsPanelVisible] = useState(false);
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  const [elementsSeen, setElementsSeen] = useState<WeakSet<Element> | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const stopViewedContentTracker = useRef<ViewedContentHandle | null>(null);
  const theme = useMemo(() => createMuiTheme(themeMode), [themeMode]);

  const doStartTracking = useCallback(() => {
    if (stopViewedContentTracker.current) return;
    const handle = startViewedContentTracker();
    stopViewedContentTracker.current = handle;
    setElementsSeen(handle.seen);
    setIsMonitoring(true);
  }, []);

  const sendTabPayload = useCallback(async () => {
    const payload = stopViewedContentTracker.current?.getPayload();
    if (!payload || payload.sections.length === 0) return;
    await browser.runtime.sendMessage(
      createTabPayloadMessage(payload.url, payload.sections, payload.keywords),
    );
  }, []);

  const doStopTracking = useCallback(async () => {
    await stopViewedContentTracker.current?.cleanup();
    await sendTabPayload();
    stopViewedContentTracker.current = null;
    setIsMonitoring(false);
  }, [sendTabPayload]);

  useEffect(() => {
    const handleMessage = (message: unknown) => {
      if (isToggleMainPanelMessage(message)) {
        setIsMainPanelVisible((currentVisibility) => !currentVisibility);
        return;
      }
      if (isStartTrackingMessage(message)) {
        doStartTracking();
        return;
      }
      if (isStopTrackingMessage(message)) {
        void doStopTracking();
        return;
      }
    };

    browser.runtime.onMessage.addListener(handleMessage);

    void browser.runtime
      .sendMessage(createGetMonitoringSessionStatusMessage())
      .then((active: boolean) => {
        if (!active) return;
        doStartTracking();
      });

    return () => {
      browser.runtime.onMessage.removeListener(handleMessage);
      const handle = stopViewedContentTracker.current;
      if (!handle) return;
      void (async () => {
        const payload = handle.getPayload();
        if (payload.sections.length > 0) {
          await browser.runtime.sendMessage(
            createTabPayloadMessage(payload.url, payload.sections, payload.keywords),
          );
        }
        await handle.cleanup();
      })();
    };
  }, [doStartTracking, doStopTracking]);

  const startMonitoring = async () => {
    if (stopViewedContentTracker.current) return;
    await browser.runtime.sendMessage(createStartMonitoringSessionMessage());
    doStartTracking();
  };

  const stopMonitoring = async () => {
    setIsMonitoring(false);
    await browser.runtime.sendMessage(createStopMonitoringSessionMessage());
    await doStopTracking();
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {isMainPanelVisible && (
        <MainPanel
          onClose={() => {
            setIsMainPanelVisible(false);
            setIsSettingsPanelVisible(false);
          }}
          onOpenSettings={() => setIsSettingsPanelVisible(true)}
          onStart={startMonitoring}
          onStop={stopMonitoring}
          isMonitoring={isMonitoring}
        />
      )}
      {isSettingsPanelVisible && (
        <SettingsPanel
          onClose={() => setIsSettingsPanelVisible(false)}
          onToggleTheme={() => {
            setThemeMode((currentMode) =>
              currentMode === "light" ? "dark" : "light",
            );
          }}
        />
      )}
    </ThemeProvider>
  );
};

export default ContentApp;
