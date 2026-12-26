import { drawioPlugin } from "./plugin.ts";
export const messages = drawioPlugin.messages({
	en: {
		kindTitle: "draw.io diagram",
		view: "Diagram",
		tickRead: "Read",
		tickWrite: "Edit",
		invalidXml: "Choose valid draw.io XML up to 1 MiB.",
		conflict: "Revision unavailable or changed. Download your draft before reloading.",
	},
	de: {
		kindTitle: "draw.io-Diagramm",
		view: "Diagramm",
		tickRead: "Lesen",
		tickWrite: "Bearbeiten",
		invalidXml: "Gültige draw.io-XML bis 1 MiB auswählen.",
		conflict: "Version geändert oder nicht verfügbar. Entwurf vor dem Neuladen herunterladen.",
	},
});
