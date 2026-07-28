import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import { Button, Stack, TextField, Typography } from "@mui/material";
import { SettingsView } from "./types";
import { saveApiKey } from "@/src/content/Api_Key_Manager";

type ApiKeySettingsViewProps = {
  navigate: (view: SettingsView) => void;
};

function ApiKeyChangeView({ navigate }: ApiKeySettingsViewProps) {
  const [text, setText] = useState("");

  return (
    <Stack spacing={1} sx={{ p: 1, pt: 0 }}>
      <TextField
        label="API Key"
        variant="outlined"
        fullWidth
        size="small"
        onChange={(e) => setText(e.target.value)}
      />
      <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
        <Button
          color="inherit"
          endIcon={<ArrowForwardOutlinedIcon />}
          onClick={async () => {
            await saveApiKey(text);
            navigate("menu");
          }}
        >
          {/* <Typography variant="body2">Start</Typography> */}
        </Button>
      </Stack>
    </Stack>
  );
}

export default ApiKeyChangeView;
