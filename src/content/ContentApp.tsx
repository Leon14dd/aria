import { CssBaseline, ThemeProvider } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import MainPanel from "../components/MainPanel";
import SettingsPanel from "../components/SettingsPanel";
import "../styles/content.css";
import { createMuiTheme } from "../theme/createMuiTheme";
import { isToggleMainPanelMessage } from "./messages";

const ContentApp = () => {
	const [isMainPanelVisible, setIsMainPanelVisible] = useState(false);
	const [isSettingsPanelVisible, setIsSettingsPanelVisible] = useState(false);
	const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
	const theme = useMemo(() => createMuiTheme(themeMode), [themeMode]);

	useEffect(() => {
		const handleMessage = (message: unknown) => {
			if (!isToggleMainPanelMessage(message)) return;

			setIsMainPanelVisible((currentVisibility) => !currentVisibility);
		};

		browser.runtime.onMessage.addListener(handleMessage);

		return () => {
			browser.runtime.onMessage.removeListener(handleMessage);
		};
	}, []);

	console.log('montou')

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
