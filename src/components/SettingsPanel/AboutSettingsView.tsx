import { Stack, Typography } from "@mui/material";

const AboutSettingsView = () => (
	<Stack spacing={1} sx={{ p: 2, pt: 0 }}>
		<Typography variant="body2" color="text.secondary">
			Aria extension settings and project information.
		</Typography>
	</Stack>
);

export default AboutSettingsView;
