import { Box, Stack, Typography } from "@mui/material";

const TutorialIllustration = () => (
  <Box
    component="svg"
    viewBox="0 0 120 120"
    width={116}
    height={116}
    role="img"
    aria-label="Tutorial illustration"
    sx={{ display: "block" }}
  >
    <rect
      x="16"
      y="6"
      width="88"
      height="104"
      rx="12"
      fill="#e8f0fe"
      stroke="#1a73e8"
      strokeWidth={4}
    />
    <line
      x1="30"
      y1="28"
      x2="90"
      y2="28"
      stroke="#1a73e8"
      strokeWidth={6}
      strokeLinecap="round"
    />
    <line
      x1="30"
      y1="46"
      x2="70"
      y2="46"
      stroke="#9aa0a6"
      strokeWidth={6}
      strokeLinecap="round"
    />
    <line
      x1="30"
      y1="64"
      x2="80"
      y2="64"
      stroke="#dadce0"
      strokeWidth={6}
      strokeLinecap="round"
    />
    <line
      x1="30"
      y1="82"
      x2="60"
      y2="82"
      stroke="#dadce0"
      strokeWidth={6}
      strokeLinecap="round"
    />
    <circle cx="60" cy="95" r="16" fill="#34a853" />
    <path d="M54 86v18l14-9-14-9z" fill="#ffffff" />
  </Box>
);

const TutorialSettingsView = () => (
  <Stack spacing={1.5} sx={{ p: 2, pt: 0, alignItems: "center" }}>
    <TutorialIllustration />
    <Typography variant="body2" color="text.secondary" align="center">
      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod
      tempor incididunt ut labore et dolore magna aliqua.
    </Typography>
    <Typography variant="body2" color="text.secondary" align="center">
      Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut
      aliquip ex ea commodo consequat.
    </Typography>
  </Stack>
);

export default TutorialSettingsView;