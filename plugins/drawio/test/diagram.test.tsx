import assert from "node:assert/strict";
import { it } from "node:test";
import { componentPage } from "@earendil-works/pi-roam/v1/testing/component";
import { waitFor } from "@testing-library/dom";
import { DiagramKind, DiagramView, EMPTY, ORIGIN } from "../contract.ts";

it("waits for consent and accepts saves only from the editor", async () => {
	const page = await componentPage({ as: "participant", viewport: { width: 346, height: 560, phone: false } });
	const id = await page.make(DiagramKind, { name: "Map", input: {} });
	page.show(id, DiagramView);
	const open = await page.screen.findByText("Open editor");
	assert.equal(document.querySelector("iframe"), null);
	await page.user.click(open);
	const frame = (await page.screen.findByTitle("draw.io editor")) as HTMLIFrameElement;
	const save = (origin: string, source = frame.contentWindow) =>
		window.dispatchEvent(
			new MessageEvent("message", {
				origin,
				source,
				data: JSON.stringify({ event: "save", xml: EMPTY }),
			}),
		);
	save("https://example.com");
	save(ORIGIN, window);
	await page.screen.findByText("Saved · v1");
	save(ORIGIN);
	await page.screen.findByText("Saved · v2");
	await page.user.click(await page.screen.findByRole("button", { name: "Close editor" }));
	await page.screen.findByText("Previous revisions (1)");
	assert.equal(page.screen.queryByText("Previous revisions (2)"), null);
	await page.setRole("viewer");
	await waitFor(() => assert.ok(page.screen.queryByText("Open viewer")));
});
it("saves from the Roam toolbar after expanding and returning to the pane", async () => {
	const page = await componentPage({ as: "participant", viewport: { width: 346, height: 560, phone: false } });
	page.show(await page.make(DiagramKind, { name: "Round trip", input: {} }), DiagramView);
	const events: string[] = [];
	const receive = (e: MessageEvent) => {
		if (e.origin !== ORIGIN) return;
		const msg = JSON.parse(e.data);
		events.push(msg.event);
	};
	window.addEventListener("message", receive);
	try {
		await page.user.click(await page.screen.findByText("Open editor"));
		await waitFor(() => assert.ok(events.includes("load")), { timeout: 20000 });
		const frame = await page.screen.findByTitle("draw.io editor");
		await page.user.click(await page.screen.findByRole("button", { name: "Expand" }));
		const wide = await page.screen.findByRole("button", { name: "Back to pane" });
		assert.ok(frame.closest("dialog")?.matches(":modal"));
		// Let the modal and its wrapping toolbar finish layout before the next pointer press.
		await document.fonts.ready;
		await page.loaded();
		await page.user.click(wide);
		await page.screen.findByRole("button", { name: "Expand" });
		assert.equal(await page.screen.findByTitle("draw.io editor"), frame);
		assert.equal(frame.closest("dialog")?.matches(":modal"), false);
		await page.user.click(await page.screen.findByText("Fit"));
		await page.user.click(await page.screen.findByRole("button", { name: "Save" }));
		await waitFor(() => assert.ok(page.screen.queryByText("Saved · v2"), events.join(",") || "No connection"), {
			timeout: 20000,
		});
		await page.user.click(await page.screen.findByRole("button", { name: "Close editor" }));
		await page.user.click(await page.screen.findByText("Open editor"));
		await waitFor(() => assert.equal(events.filter((e) => e === "load").length, 2), { timeout: 20000 });
		await page.screen.findByText("Saved · v2");
	} finally {
		window.removeEventListener("message", receive);
	}
});

it("explains a blocked embed and offers a fresh frame", async () => {
	const page = await componentPage({ as: "participant", viewport: { width: 346, height: 560, phone: false } });
	page.show(await page.make(DiagramKind, { name: "Policy", input: {} }), DiagramView);
	await page.user.click(await page.screen.findByText("Open editor"));
	const initial = await page.screen.findByTitle("draw.io editor");
	document.dispatchEvent(
		new SecurityPolicyViolationEvent("securitypolicyviolation", {
			blockedURI: ORIGIN,
			disposition: "enforce",
			effectiveDirective: "frame-src",
		}),
	);
	await page.screen.findByText(/reload Pi Roam/i);
	await page.user.click(await page.screen.findByText("Retry"));
	assert.notEqual(await page.screen.findByTitle("draw.io editor"), initial);
});
