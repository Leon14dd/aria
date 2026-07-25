import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import { Button, Stack, TextField, Typography } from "@mui/material";

type ApiKeySettingsViewProps = {
	onStart: () => void;
};

const ApiKeySettingsView = ({ onStart }: ApiKeySettingsViewProps) => (
	<Stack spacing={2} sx={{ p: 2, pt: 0 }}>
		<TextField label="API Key" variant="outlined" fullWidth />
		<Stack direction="row" sx={{ justifyContent: "flex-end" }}>
			<Button color="inherit" endIcon={<ArrowForwardOutlinedIcon />} onClick={onStart}>
				<Typography variant="body2">Start</Typography>
			</Button>
		</Stack>
	</Stack>
);

export default ApiKeySettingsView;
