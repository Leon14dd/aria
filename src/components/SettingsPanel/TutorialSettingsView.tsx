import { Box, GroupCard, Stack, Typography, useTokens } from "./ui";

const steps = [
  "Clique no ícone do ARIA na barra do Chrome para abrir.",
  "Use a engrenagem para abrir estas configurações.",
  "Entre com seu e-mail e senha na opção Sessão.",
  "Clique de novo no ícone, no X ou aperte Esc para fechar.",
];

const TutorialSettingsView = () => {
  const t = useTokens();

  return (
    <Box sx={{ px: 2.25, pt: 2, pb: 2.5 }}>
      <GroupCard>
        {steps.map((step, index) => (
          <Stack
            key={step}
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center", px: 2, py: 1.75 }}
          >
            <Box
              sx={{
                width: 26,
                height: 26,
                borderRadius: "8px",
                bgcolor: t.tileBg,
                color: t.primary,
                fontSize: 12.5,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {index + 1}
            </Box>
            <Typography
              component="div"
              sx={{ fontSize: 14, lineHeight: 1.5, color: t.textMuted }}
            >
              {step}
            </Typography>
          </Stack>
        ))}
      </GroupCard>
    </Box>
  );
};

export default TutorialSettingsView;
