import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloseIcon from "@mui/icons-material/Close";
import { Box, SquareIconButton, Stack, Typography, useTokens } from "./ui";

type PanelHeaderProps = {
	title: string;
	subtitle?: string;
	onBack: () => void;
	onClose: () => void;
};

const PanelHeader = ({ title, subtitle, onBack, onClose }: PanelHeaderProps) => {
	const t = useTokens();

	return (
		<Stack
			direction="row"
			spacing={1.5}
			sx={{
				alignItems: "center",
				px: 2.25,
				py: 1.75,
				borderBottom: `1px solid ${t.divider}`,
			}}
		>
			<SquareIconButton label="Voltar" onClick={onBack}>
				<ArrowBackIcon />
			</SquareIconButton>
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Typography
					variant="h2"
					component="h2"
					sx={{ fontSize: "1.05rem", fontWeight: 800, lineHeight: 1.2, color: t.text }}
				>
					{title}
				</Typography>
				{subtitle && (
					<Typography
						component="div"
						sx={{ fontSize: 12.5, lineHeight: 1.3, color: t.textMuted }}
					>
						{subtitle}
					</Typography>
				)}
			</Box>
			<SquareIconButton label="Fechar" onClick={onClose}>
				<CloseIcon />
			</SquareIconButton>
		</Stack>
	);
};

export default PanelHeader;
