import CloseIcon from "@mui/icons-material/Close";
import PauseIcon from "@mui/icons-material/Pause";
import SettingsIcon from "@mui/icons-material/Settings";
import { ButtonBase, CircularProgress } from "@mui/material";
import { useEffect, useState } from "react";
import { getApiKey } from "../content/Api_Key_Manager";
import { AUTH_STORAGE_KEYS, isAuthenticated } from "../content/AuthManager";
import type { SummaryStatusMessage } from "../content/messages";
import { FONT_STACK } from "./SettingsPanel/tokens";
import {
  Box,
  Caption,
  Dot,
  PanelShell,
  SquareIconButton,
  Stack,
  Typography,
  useTokens,
} from "./SettingsPanel/ui";

type MainPanelProps = {
  onClose: () => void;
  onToggleSettings: () => void;
  onStart: () => void;
  onStop: () => void;
  isMonitoring: boolean;
  summaryStatus: SummaryStatusMessage | null;
};

function MainPanel({
  onClose,
  onToggleSettings,
  onStart,
  onStop,
  isMonitoring,
  summaryStatus,
}: MainPanelProps) {
  const t = useTokens();
  const [apiKeyOk, setApiKeyOk] = useState<boolean | null>(null);
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);

  const isReady = apiKeyOk === true && sessionOk === true;
  const isChecking = apiKeyOk === null || sessionOk === null;

  useEffect(() => {
    let isMounted = true;

    const checkAll = async () => {
      const [apiKey, authenticated] = await Promise.all([
        getApiKey(),
        isAuthenticated(),
      ]);
      if (!isMounted) return;
      setApiKeyOk(Boolean(apiKey?.trim()));
      setSessionOk(authenticated);
    };

    void checkAll();

    const handleStorageChange = (changes: Record<string, unknown>, areaName: string) => {
      if (areaName !== "local") return;
      if (
        "aria:api-key" in changes ||
        AUTH_STORAGE_KEYS.some((key) => key in changes)
      ) {
        void checkAll();
      }
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => {
      isMounted = false;
      browser.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const missing: string[] = [];
  if (apiKeyOk === false) missing.push("a API Key");
  if (sessionOk === false) missing.push("a sessão");

  const statusColor = !isReady
    ? t.warning
    : isMonitoring
      ? t.success
      : t.primary;
  const statusTitle = isChecking
    ? "Verificando..."
    : !isReady
      ? "Configuração necessária"
      : isMonitoring
        ? "Acompanhando a página"
        : "Extensão pronta";
  const statusText = isChecking
    ? "Só um instante."
    : !isReady
      ? `Falta configurar ${missing.join(" e ")} em Configurações.`
      : isMonitoring
        ? "Clique em Pausar quando terminar."
        : "Clique em Começar para analisar esta página.";

  return (
    <Box
      sx={{
        // o painel é mais largo que o host de 264px: estende para a esquerda
        width: 380,
        ml: "calc(264px - 380px)",
        maxWidth: "calc(100vw - 32px)",
      }}
    >
    <PanelShell>
      <Stack
        direction="row"
        sx={{
          px: 2.5,
          py: 1.75,
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
          <Dot color={t.primary} />
          <Typography
            variant="h6"
            component="h2"
            sx={{ fontSize: "1.3rem", fontWeight: 800, lineHeight: 1, color: t.text }}
          >
            ARIA
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1}>
          <SquareIconButton label="Configurações" onClick={onToggleSettings}>
            <SettingsIcon />
          </SquareIconButton>
          <SquareIconButton label="Fechar" onClick={onClose}>
            <CloseIcon />
          </SquareIconButton>
        </Stack>
      </Stack>

      <Stack spacing={1.5} sx={{ px: 2.5, pb: 2.25 }}>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            alignItems: "center",
            px: 2,
            py: 1.75,
            borderRadius: "14px",
            bgcolor: t.statusBg,
            border: `1px solid ${t.statusBorder}`,
          }}
        >
          {isChecking ? (
            <CircularProgress size={12} sx={{ color: t.primary }} aria-label="Carregando" />
          ) : (
            <Dot color={statusColor} />
          )}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              component="div"
              sx={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.3, color: t.text }}
            >
              {statusTitle}
            </Typography>
            <Typography
              component="div"
              sx={{ fontSize: 12.5, lineHeight: 1.4, color: t.textMuted }}
            >
              {statusText}
            </Typography>
          </Box>
          {isReady && (
            <ButtonBase
              aria-label={isMonitoring ? "Pausar" : "Começar"}
              onClick={isMonitoring ? onStop : onStart}
              sx={{
                flexShrink: 0,
                gap: 0.5,
                px: 2,
                py: 1,
                borderRadius: "10px",
                fontFamily: FONT_STACK,
                fontSize: 13.5,
                fontWeight: 700,
                bgcolor: isMonitoring ? t.controlBg : t.primary,
                color: isMonitoring ? t.text : t.onPrimary,
                border: `1px solid ${isMonitoring ? t.controlBorder : t.primaryHover}`,
                "&:hover": {
                  bgcolor: isMonitoring ? t.controlHover : t.primaryHover,
                },
                "& .MuiSvgIcon-root": { fontSize: 17 },
              }}
            >
              {isMonitoring ? <PauseIcon /> : null}
              {isMonitoring ? "Pausar" : "Começar"}
            </ButtonBase>
          )}
        </Stack>

        {summaryStatus && (
          <Caption
            color={
              summaryStatus.status === "error"
                ? t.danger
                : summaryStatus.status === "success"
                  ? t.success
                  : t.textMuted
            }
          >
            {summaryStatus.message}
          </Caption>
        )}

        <Caption>O resumo da página fica salvo na sua conta ARIA.</Caption>
      </Stack>
    </PanelShell>
    </Box>
  );
}

export default MainPanel;
