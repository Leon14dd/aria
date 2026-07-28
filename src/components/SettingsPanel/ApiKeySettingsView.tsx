import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import { Button, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { SettingsView } from "./types";
import { getApiKey, saveApiKey } from "@/src/content/Api_Key_Manager";
import EditIcon from "@mui/icons-material/Edit";

type ApiKeySettingsViewProps = {
  navigate: (view: SettingsView) => void;
};

function ApiKeySettingView({ navigate }: ApiKeySettingsViewProps) {
  const [text, setText] = useState("");
  const [hasStoredKey, setHasStoredKey] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void getApiKey()
      .then((apiKey) => {
        if (!isMounted) return;

        setHasStoredKey(Boolean(apiKey));
        setText(apiKey ?? "");
      })
      .catch(() => {
        if (isMounted) setError("Não foi possível carregar a chave salva.");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const canEdit = !hasStoredKey || isEditing;

  return (
    <Stack spacing={1} sx={{ p: 1, pt: 0 }}>
      <Stack direction="row" spacing={1}>
        <TextField
          label="API Key"
          variant="outlined"
          fullWidth
          size="small"
          type="password"
          value={text}
          disabled={isLoading || !canEdit}
          onChange={(e) => setText(e.target.value)}
          error={Boolean(error)}
          helperText={
            error ??
            (hasStoredKey && !isEditing ? "Chave salva localmente." : undefined)
          }
        />
        {hasStoredKey && !isEditing && (
          <Button
            color="inherit"
            disabled={isLoading}
            onClick={() => {
              setIsEditing(true);
              setError(null);
            }}
          >
            <EditIcon />
          </Button>
        )}
      </Stack>
      <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
        {canEdit && (
          <Button
            color="inherit"
            endIcon={<ArrowForwardOutlinedIcon />}
            disabled={isLoading || !text.trim()}
            onClick={async () => {
              try {
                await saveApiKey(text);
                navigate("menu");
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : "Não foi possível salvar a chave.",
                );
              }
            }}
          >
            <Typography variant="body2">Salvar</Typography>
          </Button>
        )}
      </Stack>
    </Stack>
  );
}

export default ApiKeySettingView;
