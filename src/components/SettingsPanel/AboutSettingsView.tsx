import { Box, GroupCard, Stack, Typography, useTokens } from "./ui";

const AboutSettingsView = () => {
	const t = useTokens();
	const version = browser.runtime.getManifest().version;

	return (
		<Box sx={{ px: 2.25, pt: 2, pb: 2.5 }}>
			<GroupCard>
				<Stack spacing={1} sx={{ p: 2 }}>
					<Typography
						component="div"
						sx={{ fontSize: 16, fontWeight: 800, color: t.text }}
					>
						ARIA
					</Typography>
					<Typography
						component="div"
						sx={{ fontSize: 14, lineHeight: 1.55, color: t.textMuted }}
					>
						O ARIA é seu assistente de estudos: ele acompanha a página que você
						está lendo e ajuda a organizar o conteúdo direto no navegador.
					</Typography>
				</Stack>
				<Box sx={{ px: 2, py: 1.5 }}>
					<Typography component="div" sx={{ fontSize: 12.5, color: t.textMuted }}>
						Extensão ARIA · versão {version}
					</Typography>
				</Box>
			</GroupCard>
		</Box>
	);
};

export default AboutSettingsView;
