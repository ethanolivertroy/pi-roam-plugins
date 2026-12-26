import { arr, editor, type IdOf, int, method, obj, opt, participant, str, viewer } from "@earendil-works/pi-roam/v1";
import { messages } from "./messages.ts";
import { drawioPlugin as plugin } from "./plugin.ts";
export const ORIGIN = "https://embed.diagrams.net";
export const EMPTY = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel>';
export const Xml = str({ min: 1, max: 1048576 });
export const Snapshot = obj({ version: int({ min: 1 }), xml: Xml });
export const History = obj({ current: Snapshot, previous: arr(Snapshot) });
export const DiagramView = plugin.view("diagram");
export const DiagramKind = plugin.thing("diagram", {
	version: 1,
	make: { atLeast: editor },
	input: obj({ xml: opt(Xml) }),
	seed: { name: "Diagram", input: {} },
	state: { history: History },
	methods: { readVersion: method(obj({ version: opt(int()) }), Snapshot), save: method(Snapshot, int()) },
	ticks: {
		read: { label: messages.message("tickRead"), gives: ["history", "readVersion"], atLeast: viewer },
		write: { label: messages.message("tickWrite"), gives: ["read", "save"], atLeast: participant },
	},
});
export const DiagramId = str<IdOf<typeof DiagramKind>>();
