import { CssBaseline, ThemeProvider } from "@mui/material";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ContentScriptContext } from "wxt/utils/content-script-context";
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
  isSummaryStatusMessage,
  isToggleMainPanelMessage,
} from "./messages";
import type { SummaryStatusMessage } from "./messages";
import { startViewedContentTracker } from "./ViewedContentTracker";
import type { ContentEntry, StopPayload } from "./contentValidator";
import { getThemeMode, saveThemeMode } from "./ThemeManager";
import type { ThemeMode } from "./ThemeManager";

type ContentAppProps = {
  ctx: ContentScriptContext;
};

type ViewedContentHandle = {
  cleanup: (url?: string) => Promise<void>;
  seen: WeakSet<Element>;
  seenCount: number;
  allEntries: ContentEntry[];
  getPayload: (url?: string) => StopPayload;
};

const ContentApp = ({ ctx }: ContentAppProps) => {
  const [isMainPanelVisible, setIsMainPanelVisible] = useState(false);
  const [isSettingsPanelVisible, setIsSettingsPanelVisible] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>("light");
  const [elementsSeen, setElementsSeen] = useState<WeakSet<Element> | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [summaryStatus, setSummaryStatus] = useState<SummaryStatusMessage | null>(
    null,
  );
  const stopViewedContentTracker = useRef<ViewedContentHandle | null>(null);
  const isMonitoringRef = useRef(false);
  const theme = useMemo(() => createMuiTheme(themeMode), [themeMode]);

  const toggleTheme = useCallback(() => {
    setThemeMode((currentMode) => {
      const nextMode: ThemeMode = currentMode === "light" ? "dark" : "light";
      void saveThemeMode(nextMode);
      return nextMode;
    });
  }, []);

  useEffect(() => {
    let isMounted = true;
    void getThemeMode().then((mode) => {
      if (isMounted && mode) setThemeMode(mode);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const doStartTracking = useCallback(() => {
    if (stopViewedContentTracker.current) return;
    const handle = startViewedContentTracker();
    stopViewedContentTracker.current = handle;
    isMonitoringRef.current = true;
    setElementsSeen(handle.seen);
    setIsMonitoring(true);
  }, []);

  const sendTabPayload = useCallback(async (payload?: StopPayload) => {
    const resolvedPayload =
      payload ?? stopViewedContentTracker.current?.getPayload();
    if (!resolvedPayload || resolvedPayload.sections.length === 0) return;

    await browser.runtime.sendMessage(
      createTabPayloadMessage(
        resolvedPayload.url,
        resolvedPayload.sections,
        resolvedPayload.keywords,
      ),
    );
  }, []);

  const doStopTracking = useCallback(async () => {
    const handle = stopViewedContentTracker.current;
    stopViewedContentTracker.current = null;
    isMonitoringRef.current = false;
    setIsMonitoring(false);
    if (!handle) return;

    await handle.cleanup();
    await sendTabPayload(handle.getPayload());
  }, [sendTabPayload]);

  useEffect(() => {
    let isMounted = true;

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
      if (isSummaryStatusMessage(message)) {
        setSummaryStatus(message);
        return;
      }
    };

    browser.runtime.onMessage.addListener(handleMessage);

    // Navegações internas (SPA) mantêm o content script vivo. Encerra o tracker
    // da URL anterior e reinicia na nova sem depender de recarregar a extensão.
    ctx.addEventListener(window, "wxt:locationchange", (event) => {
      const handle = stopViewedContentTracker.current;
      if (!handle) return;

      const previousUrl = event.oldUrl.href;
      stopViewedContentTracker.current = null;

      void (async () => {
        await handle.cleanup(previousUrl);
        await sendTabPayload(handle.getPayload(previousUrl));
        if (!isMounted || !isMonitoringRef.current) return;
        doStartTracking();
      })();
    });

    void browser.runtime
      .sendMessage(createGetMonitoringSessionStatusMessage())
      .then((active: boolean) => {
        if (!active || !isMounted) return;
        doStartTracking();
      });

    return () => {
      isMounted = false;
      browser.runtime.onMessage.removeListener(handleMessage);
      const handle = stopViewedContentTracker.current;
      stopViewedContentTracker.current = null;
      isMonitoringRef.current = false;
      if (!handle) return;

      void (async () => {
        await handle.cleanup();
        await sendTabPayload(handle.getPayload());
      })();
    };
  }, [ctx, doStartTracking, doStopTracking, sendTabPayload]);

  const startMonitoring = async () => {
    if (stopViewedContentTracker.current) return;
    setSummaryStatus(null);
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
          onToggleSettings={() =>
            setIsSettingsPanelVisible((currentVisible) => !currentVisible)
          }
          onStart={startMonitoring}
          onStop={stopMonitoring}
          isMonitoring={isMonitoring}
          summaryStatus={summaryStatus}
        />
      )}
      {isSettingsPanelVisible && (
        <SettingsPanel
          onClose={() => setIsSettingsPanelVisible(false)}
          onToggleTheme={toggleTheme}
        />
      )}
    </ThemeProvider>
  );
};

export default ContentApp;
