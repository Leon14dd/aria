import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import {
  Box,
  ButtonBase,
  CircularProgress,
  IconButton,
  InputBase,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import type { ReactNode } from "react";
import { FONT_STACK, getTokens } from "../theme/tokens";

export const useTokens = () => getTokens(useTheme().palette.mode);

/** Casca arredondada do painel (fundo, borda, sombra). */
export const PanelShell = ({ children }: { children: ReactNode }) => {
  const t = useTokens();
  return (
    <Box
      sx={{
        width: "100%",
        boxSizing: "border-box",
        bgcolor: t.panelBg,
        color: t.text,
        fontFamily: FONT_STACK,
        border: `1px solid ${t.panelBorder}`,
        borderRadius: "18px",
        boxShadow: t.shadow,
        overflow: "hidden",
      }}
    >
      {children}
    </Box>
  );
};

/** Botão quadrado arredondado usado no cabeçalho (voltar, fechar, config). */
export const SquareIconButton = ({
  label,
  onClick,
  children,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) => {
  const t = useTokens();
  return (
    <IconButton
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      sx={{
        width: 34,
        height: 34,
        borderRadius: "10px",
        color: t.text,
        bgcolor: t.controlBg,
        border: `1px solid ${t.controlBorder}`,
        "&:hover": { bgcolor: t.controlHover },
        "& .MuiSvgIcon-root": { fontSize: 18 },
      }}
    >
      {children}
    </IconButton>
  );
};

export const Dot = ({ color, size = 9 }: { color: string; size?: number }) => (
  <Box
    sx={{
      width: size,
      height: size,
      borderRadius: "50%",
      bgcolor: color,
      flexShrink: 0,
    }}
  />
);

export const SectionLabel = ({ children }: { children: ReactNode }) => {
  const t = useTokens();
  return (
    <Typography
      component="div"
      sx={{
        px: 0.5,
        pb: 1,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: t.sectionLabel,
      }}
    >
      {children}
    </Typography>
  );
};

/** Cartão com borda; filhos são separados por divisórias. */
export const GroupCard = ({ children }: { children: ReactNode }) => {
  const t = useTokens();
  return (
    <Box
      sx={{
        border: `1px solid ${t.cardBorder}`,
        borderRadius: "16px",
        overflow: "hidden",
        "& > * + *": { borderTop: `1px solid ${t.divider}` },
      }}
    >
      {children}
    </Box>
  );
};

export const IconTile = ({ children }: { children: ReactNode }) => {
  const t = useTokens();
  return (
    <Box
      sx={{
        width: 36,
        height: 36,
        borderRadius: "10px",
        bgcolor: t.tileBg,
        color: t.primary,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        "& .MuiSvgIcon-root": { fontSize: 19 },
      }}
    >
      {children}
    </Box>
  );
};

type MenuRowProps = {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  required?: boolean;
  onClick?: () => void;
  trailing?: ReactNode;
};

/** Linha de menu: ícone em "tile", título, subtítulo e seta/controle à direita. */
export const MenuRow = ({
  icon,
  title,
  subtitle,
  required,
  onClick,
  trailing,
}: MenuRowProps) => {
  const t = useTokens();

  const content = (
    <>
      <IconTile>{icon}</IconTile>
      <Box sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
        <Typography
          component="div"
          sx={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.3, color: t.text }}
        >
          {title}
          {required && (
            <Box component="span" sx={{ color: t.danger, ml: 0.5 }}>
              *
            </Box>
          )}
        </Typography>
        {subtitle && (
          <Typography
            component="div"
            sx={{
              fontSize: 12.5,
              lineHeight: 1.35,
              color: t.textMuted,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
      {trailing ?? <ChevronRightIcon sx={{ color: t.textSubtle, fontSize: 20 }} />}
    </>
  );

  const rowSx = {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    width: "100%",
    px: 1.75,
    py: 1.5,
    boxSizing: "border-box" as const,
  };

  if (!onClick) return <Box sx={rowSx}>{content}</Box>;

  return (
    <ButtonBase
      component="div"
      onClick={onClick}
      sx={{ ...rowSx, "&:hover": { bgcolor: t.tileBg + "55" } }}
    >
      {content}
    </ButtonBase>
  );
};

type ButtonProps = {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  startIcon?: ReactNode;
};

export const PrimaryButton = ({
  children,
  onClick,
  disabled,
  loading,
  startIcon,
}: ButtonProps) => {
  const t = useTokens();
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      sx={{
        width: "100%",
        gap: 1,
        py: 1.25,
        borderRadius: "10px",
        bgcolor: t.primary,
        color: t.onPrimary,
        fontFamily: FONT_STACK,
        fontSize: 14,
        fontWeight: 700,
        border: `1px solid ${t.primaryHover}`,
        "&:hover": { bgcolor: t.primaryHover },
        "&.Mui-disabled": { opacity: 0.55, color: t.onPrimary },
      }}
    >
      {loading ? <CircularProgress size={16} sx={{ color: "inherit" }} /> : startIcon}
      {children}
    </ButtonBase>
  );
};

export const SecondaryButton = ({
  children,
  onClick,
  disabled,
  startIcon,
}: ButtonProps) => {
  const t = useTokens();
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      sx={{
        width: "100%",
        gap: 1,
        py: 1.4,
        borderRadius: "12px",
        bgcolor: t.controlBg,
        color: t.text,
        fontFamily: FONT_STACK,
        fontSize: 14,
        fontWeight: 600,
        border: `1px solid ${t.controlBorder}`,
        "&:hover": { bgcolor: t.controlHover },
        "&.Mui-disabled": { opacity: 0.55 },
        "& .MuiSvgIcon-root": { fontSize: 20 },
      }}
    >
      {startIcon}
      {children}
    </ButtonBase>
  );
};

export const FieldLabel = ({ children }: { children: ReactNode }) => {
  const t = useTokens();
  return (
    <Typography
      component="label"
      sx={{
        display: "block",
        pb: 0.75,
        fontSize: 13.5,
        fontWeight: 600,
        color: t.textMuted,
      }}
    >
      {children}
    </Typography>
  );
};

type FieldInputProps = {
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  endAdornment?: ReactNode;
  ariaLabel?: string;
};

export const FieldInput = ({
  value,
  onChange,
  type = "text",
  placeholder,
  disabled,
  error,
  endAdornment,
  ariaLabel,
}: FieldInputProps) => {
  const t = useTokens();
  return (
    <InputBase
      fullWidth
      type={type}
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      endAdornment={endAdornment}
      onChange={(e) => onChange(e.target.value)}
      inputProps={{ "aria-label": ariaLabel }}
      sx={{
        height: 42,
        px: 1.5,
        borderRadius: "10px",
        bgcolor: t.inputBg,
        color: t.text,
        fontFamily: FONT_STACK,
        fontSize: 14,
        border: `1px solid ${error ? t.danger : t.controlBorder}`,
        "&.Mui-focused": { borderColor: t.primary },
        "&.Mui-disabled": { opacity: 0.7 },
        "& input": { p: 0, height: "100%", boxSizing: "border-box" },
        "& input::placeholder": { color: t.inputPlaceholder, opacity: 1 },
        "& input:-webkit-autofill": {
          WebkitBoxShadow: `0 0 0 100px ${t.inputBg} inset`,
          WebkitTextFillColor: t.text,
        },
      }}
    />
  );
};

export const Caption = ({
  children,
  color,
  align = "left",
}: {
  children: ReactNode;
  color?: string;
  align?: "left" | "center";
}) => {
  const t = useTokens();
  return (
    <Typography
      component="div"
      sx={{ fontSize: 12.5, lineHeight: 1.4, color: color ?? t.textMuted, textAlign: align }}
    >
      {children}
    </Typography>
  );
};

export { Box, Stack, Typography };
