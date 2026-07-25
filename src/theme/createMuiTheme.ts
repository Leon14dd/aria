import { createTheme } from "@mui/material";

export const createMuiTheme = (mode: "light" | "dark") =>
	createTheme({
		palette: {
			primary: { main: "#1a73e8" },
			secondary: { main: "#34a853" },
			mode,
		},
		typography: {
			fontFamily: '"Google Sans", "Roboto", sans-serif',
			fontSize: 13,
			h2: { fontSize: "1.3rem" },
			h3: { fontSize: "1.1rem" },
		},
		shape: { borderRadius: 8 },
		components: {
			MuiButton: {
				styleOverrides: {
					outlined: {
						borderColor: "#0000006b",
						fontFamily: '"Google Sans", "Roboto", sans-serif',
					},
				},
			},
		},
	});
