import { defineFacet, invalid } from "@earendil-works/pi-roam/v1";
import { Http, thingServer } from "@earendil-works/pi-roam/v1/server";
import { SaxesParser } from "saxes";
import { DiagramKind, EMPTY, History, ORIGIN } from "./contract.ts";
import { messages } from "./messages.ts";
import { drawioPlugin } from "./plugin.ts";

const Versions = drawioPlugin.thingValue(DiagramKind, "versions", {
	version: 1,
	schema: History,
	empty: { current: { version: 1, xml: EMPTY }, previous: [] },
});
function validate(xml: string) {
	const bad = () => invalid("args", "Expected draw.io XML up to 1 MiB", { message: messages.message("invalidXml") });
	if (Buffer.byteLength(xml) > 1048576 || /<!DOCTYPE/i.test(xml)) throw bad();
	let root = "",
		body = false;
	const parser = new SaxesParser();
	parser.on("opentag", ({ name }) => {
		root ||= name;
		if ((root === "mxfile" && name === "diagram") || (root === "mxGraphModel" && name === "root")) body = true;
	});
	try {
		parser.write(xml).close();
	} catch {
		throw bad();
	}
	if (!body) throw bad();
	return xml;
}
const conflict = () => invalid("args", "Revision unavailable or changed", { message: messages.message("conflict") });
export default defineFacet((host, self) => {
	self.contribute(Http, { csp: { "frame-src": [ORIGIN] }, routes: {} });
	thingServer(host, DiagramKind, {
		values: [Versions],
		making: async ({ thing, input }, ctx) => {
			await Versions.start(thing, { current: { version: 1, xml: validate(input.xml ?? EMPTY) }, previous: [] }, ctx);
		},
		implement: ({ thing, self }) => {
			const store = Versions.at(self, thing);
			return {
				history: () => store.value,
				readVersion: async ({ version }) => {
					const { current, previous } = store.value.value;
					const row =
						version === undefined || current.version === version
							? current
							: previous.find((r) => r.version === version);
					if (!row) throw conflict();
					return row;
				},
				save: async ({ version, xml }, ctx) => {
					validate(xml);
					await store.update(({ current, previous }) => {
						if (current.version !== version) throw conflict();
						return { current: { version: version + 1, xml }, previous: [current, ...previous].slice(0, 5) };
					}, ctx);
					return version + 1;
				},
			};
		},
	});
});
