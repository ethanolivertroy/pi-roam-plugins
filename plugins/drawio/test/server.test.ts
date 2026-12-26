import assert from "node:assert/strict";
import { afterEach, beforeEach, it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, until } from "@earendil-works/pi-roam/v1";
import { type KindServer, kindServer, within } from "@earendil-works/pi-roam/v1/testing";
import { DiagramKind } from "../contract.ts";
import { drawioPlugin } from "../plugin.ts";
import diagramServer from "../server.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let k: KindServer<typeof DiagramKind>;
beforeEach(async () => {
	k = await kindServer({ name: drawioPlugin.name, root: ROOT, server: diagramServer }, DiagramKind, context);
});
afterEach(() => k.close());

it("saves, rejects stale and invalid edits, reopens and bounds history", async () => {
	const ann = await k.person("Ann");
	const id = await k.thingIn(k.pi);
	await k.role(k.pi, id, { kind: "person", person: ann.person }, "participant");
	const xml = "<mxfile><diagram>example</diagram></mxfile>";
	await k.holding(ann, k.pi, id, async (ref, ctx) => {
		await assert.rejects(ref.save!({ version: 1, xml: "<html/>" }, ctx));
		for (let version = 1; version <= 7; version++) await ref.save!({ version, xml }, ctx);
		await assert.rejects(ref.save!({ version: 2, xml }, ctx));
	});
	await k.holding(ann, k.pi, id, async (ref, ctx) => {
		assert.equal((await ref.readVersion!({}, ctx)).xml, xml);
		await until(ref.history!, (h) => h.current.version === 8 && h.previous.length === 5, within("history", ctx));
	});
	await k.role(k.pi, id, { kind: "person", person: ann.person }, "viewer");
	await k.holding(ann, k.pi, id, async (ref, ctx) => {
		assert.equal(ref.save, undefined);
		assert.equal((await ref.readVersion!({ version: 4 }, ctx)).version, 4);
		await assert.rejects(ref.readVersion!({ version: 2 }, ctx));
	});
});

it("limits UTF-8 bytes and rejects invalid XML without changing the saved version", async () => {
	const editor = await k.person("Editor");
	const id = await k.thingIn(k.pi);
	await k.role(k.pi, id, { kind: "person", person: editor.person }, "participant");
	await k.holding(editor, k.pi, id, async (ref, ctx) => {
		const model = "<mxGraphModel><root/></mxGraphModel>";
		const tooLarge = `<mxfile><diagram>${"é".repeat(524288)}</diagram></mxfile>`;
		for (const xml of [tooLarge, `<!DOCTYPE mxGraphModel>${model}`, "<mxfile><diagram></mxfile>", "<mxfile/>"]) {
			await assert.rejects(ref.save!({ version: 1, xml }, ctx));
		}
		assert.equal((await ref.readVersion!({}, ctx)).version, 1);
		const full = model.padEnd(1048576, " ");
		assert.equal(await ref.save!({ version: 1, xml: full }, ctx), 2);
		assert.equal((await ref.readVersion!({}, ctx)).xml.length, full.length);
	});
});
