import ArrowForwardOutlinedIcon from "@mui/icons-material/ArrowForwardOutlined";
import {
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { saveSessionEmail } from "../../content/SessionManager";

const API_URL = "https://aria-backend-obdm.onrender.com/api/buscar";

type SessionSettingsViewProps = {
  onStart: () => void;
};

const SessionSettingsView = ({ onStart }: SessionSettingsViewProps) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Informe um e-mail.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}?email=${encodeURIComponent(trimmed)}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        setError("Usuário não encontrado ou erro na validação.");
        return;
      }

      await saveSessionEmail(trimmed);
      onStart();
    } catch (e) {
      console.log(e);
      setError("Erro de conexão com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack spacing={2} sx={{ p: 2, pt: 0 }}>
      <TextField
        label="E-mail"
        variant="outlined"
        fullWidth
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={loading}
      />
      {error && (
        <Typography variant="caption" color="error">
          {error}
        </Typography>
      )}
      <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
        <Button
          color="inherit"
          endIcon={
            loading ? (
              <CircularProgress size={16} />
            ) : (
              <ArrowForwardOutlinedIcon />
            )
          }
          onClick={handleStart}
          disabled={loading}
        >
          <Typography variant="body2">
            {loading ? "Validating..." : "Start"}
          </Typography>
        </Button>
      </Stack>
    </Stack>
  );
};

export default SessionSettingsView;
