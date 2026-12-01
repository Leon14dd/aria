import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { useEffect, useState } from "react";
import { SettingsView } from "./types";
import { getApiKey, saveApiKey } from "@/src/content/Api_Key_Manager";
import {
  Box,
  Caption,
  FieldInput,
  FieldLabel,
  PrimaryButton,
  SquareIconButton,
  Stack,
  useTokens,
} from "./ui";

type ApiKeySettingsViewProps = {
  navigate: (view: SettingsView) => void;
};

function ApiKeySettingView({ navigate }: ApiKeySettingsViewProps) {
  const t = useTokens();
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
    <Stack spacing={1.5} sx={{ px: 2.25, pt: 2, pb: 2.5 }}>
      <Box>
        <FieldLabel>API Key</FieldLabel>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <FieldInput
            ariaLabel="API Key"
            type="password"
            placeholder="cole sua chave aqui"
            value={text}
            disabled={isLoading || !canEdit}
            error={Boolean(error)}
            onChange={setText}
          />
          {hasStoredKey && !isEditing && (
            <SquareIconButton
              label="Editar chave"
              disabled={isLoading}
              onClick={() => {
                setIsEditing(true);
                setError(null);
              }}
            >
              <EditOutlinedIcon />
            </SquareIconButton>
          )}
        </Stack>
      </Box>

      <Caption color={error ? t.danger : undefined}>
        {error ??
          (hasStoredKey && !isEditing
            ? "Chave salva localmente."
            : "Fica salva apenas neste navegador.")}
      </Caption>

      {canEdit && (
        <PrimaryButton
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
          Salvar
        </PrimaryButton>
      )}
    </Stack>
  );
}

export default ApiKeySettingView;
