import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import { Button, Stack, TextField, Typography } from "@mui/material";

type SessionSettingsViewProps = {
	onStart: () => void;
};

const SessionSettingsView = ({ onStart }: SessionSettingsViewProps) => (
	<Stack spacing={2} sx={{ p: 2, pt: 0 }}>
		<TextField label="E-mail" variant="outlined" fullWidth />
		<Stack direction="row" sx={{ justifyContent: "flex-end" }}>
			<Button color="inherit" endIcon={<ArrowForwardOutlinedIcon />} onClick={onStart}>
				<Typography variant="body2">Start</Typography>
			</Button>
		</Stack>
	</Stack>
);

export default SessionSettingsView;
