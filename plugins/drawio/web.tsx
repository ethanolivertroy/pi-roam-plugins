import { Button, IconButton } from "@earendil-works/elanor-react";
import { defineFacet, Pi, Translations } from "@earendil-works/pi-roam/v1";
import { CodingApp, Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	CloseIcon,
	DownloadIcon,
	EditIcon,
	ErrorLine,
	Recommended,
	type ThingViewProps,
	thingPage,
	useAction,
} from "@earendil-works/pi-roam/v1/web";
import { thingMention } from "@earendil-works/pi-roam/v1/web/mentions";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DiagramKind, DiagramView, ORIGIN } from "./contract.ts";
import s from "./diagram.module.css";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
	const label = { title: messages.message("kindTitle"), icon: EditIcon };
	thingPage(self, DiagramKind, {
		...label,
		views: [
			{
				id: DiagramView,
				title: messages.message("view"),
				area: "main",
				component: Screen,
				read: ["history"],
				keepMounted: true,
			},
		],
	});
	thingMention(self, DiagramKind, label);
	self.contribute(Recommended, [
		{ place: SessionWorkspace, kinds: [DiagramKind] },
		{ place: Project, kinds: [DiagramKind] },
		{ place: Pi, app: CodingApp, kinds: [DiagramKind] },
	]);
	self.contribute(Translations, messages.translations);
});

type Props = ThingViewProps<typeof DiagramKind, ["history"]>;
type Snapshot = { version: number; xml: string };
function download({ xml, version }: Snapshot) {
	const link = document.createElement("a");
	link.download = `diagram-v${version}.drawio`;
	link.href = URL.createObjectURL(new Blob([xml], { type: "application/xml" }));
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function Screen({ held }: Props) {
	const { current, previous } = held.data.history;
	const write = held.can.write;
	const { run, pending, error } = useAction(held);
	const input = useRef<HTMLInputElement>(null);
	const [notice, setNotice] = useState("");
	// Freeze the exact version the person chose to share, including during a slow load.
	const [opening, setOpening] = useState<Snapshot>();
	async function replace(xml: string, version: number) {
		if (!write) return;
		setNotice("");
		await run((ctx) => write.save({ version, xml }, ctx));
	}
	if (opening) return <Editor held={held} initial={opening} onClose={() => setOpening(undefined)} />;
	return (
		<div className={s.shell}>
			<div className={s.bar}>
				<strong>draw.io</strong>
				<output>{pending ? "Saving…" : `Saved · v${current.version}`}</output>
				<IconButton
					aria-label="Download .drawio"
					title="Download .drawio"
					density="compact"
					hierarchy="tertiary"
					onClick={() => download(current)}
				>
					<DownloadIcon />
				</IconButton>
				{write && (
					<>
						<input
							hidden
							ref={input}
							type="file"
							accept=".xml,.drawio"
							onChange={async (e) => {
								const file = e.target.files?.[0];
								e.target.value = "";
								if (!file) return;
								if (file.size > 1048576) {
									setNotice("Choose a file up to 1 MiB.");
									return;
								}
								try {
									await replace(await file.text(), current.version);
								} catch {
									setNotice("Could not read file.");
								}
							}}
						/>
						<Button
							density="compact"
							hierarchy="secondary"
							disabled={pending}
							onClick={() => input.current?.click()}
						>
							Import revision
						</Button>
					</>
				)}
			</div>
			<ErrorLine text={error} />
			{notice && <div className={s.bar}>{notice}</div>}
			<div className={s.center}>
				<section className={s.intro}>
					<svg
						width="84"
						height="54"
						viewBox="0 0 84 54"
						aria-hidden="true"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
					>
						<path d="M24 27H42V11H60M42 27V43H60" />
						<g stroke="#dd780e">
							<rect x="2" y="18" width="22" height="18" rx="4" />
							<rect x="60" y="2" width="22" height="18" rx="4" />
							<rect x="60" y="34" width="22" height="18" rx="4" />
						</g>
					</svg>
					<h2>{write ? "Edit in draw.io" : "View in draw.io"}</h2>
					<p>
						Pi Roam keeps your saved revisions. Opening this diagram shares its contents with the editor loaded
						from <strong>embed.diagrams.net</strong>.
					</p>
					<Button disabled={pending} onClick={() => setOpening(current)}>
						{write ? "Open editor" : "Open viewer"}
					</Button>
					{write && <p>Use Save above the canvas before closing.</p>}
					{previous.length > 0 && (
						<details>
							<summary>Previous revisions ({previous.length})</summary>
							{previous.map((row) => (
								<div className={s.bar} key={row.version}>
									v{row.version}
									<Button density="compact" hierarchy="tertiary" onClick={() => download(row)}>
										Download
									</Button>
									{write && (
										<Button
											density="compact"
											hierarchy="secondary"
											disabled={pending}
											onClick={() => replace(row.xml, current.version)}
										>
											Restore as new
										</Button>
									)}
								</div>
							))}
						</details>
					)}
				</section>
			</div>
		</div>
	);
}

// In a split the frame can be only 300px wide. Draw.io's own Save can land outside
// that viewport. Its save action returns the live XML (not the last autosave).
const URL_EDITOR = `${ORIGIN}/?embed=1&proto=json&spin=1&ui=simple&format=0&libraries=1&noSaveBtn=1&noExitBtn=1&saveAndExit=0&compress=0&suppressNewWindows=1`;
const FIT = { action: "fit", border: 20, maxScale: 1 };
function post(target: Window | null | undefined, message: object) {
	target?.postMessage(JSON.stringify(message), ORIGIN);
}

type Loading = "loading" | "blocked" | "timeout" | "invalid" | "ready";
const problems = {
	blocked: "This window blocked draw.io. Save any other work, reload Pi Roam, then open the editor again.",
	timeout:
		"No response from embed.diagrams.net. Reload Pi Roam once after installing the plugin. Check your connection and try again.",
	invalid: "draw.io could not open this revision. Close the editor to download it or restore a previous revision.",
};
function Editor({ held, initial, onClose }: Pick<Props, "held"> & { initial: Snapshot; onClose: () => void }) {
	const write = held.can.write;
	const latest = held.data.history.current.version;
	const { run, pending, error } = useAction(held);
	const dialog = useRef<HTMLDialogElement>(null);
	const frame = useRef<HTMLIFrameElement>(null);
	const source = useRef(initial.xml);
	const [version, setVersion] = useState(initial.version);
	const [draft, setDraft] = useState(false);
	const [discard, setDiscard] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const [state, setState] = useState<Loading>("loading");
	const [attempt, setAttempt] = useState(0);
	const [request, setRequest] = useState(false);
	const [notice, setNotice] = useState("");
	const ready = state === "ready";
	const stale = version !== latest && !pending;
	const busy = pending || request;
	const file = draft ? "Download draft" : "Download .drawio";
	// Use the same iframe in both modes. Moving it into a new parent reloads the editor.
	function expand(next: boolean) {
		const el = dialog.current;
		if (!el) return;
		el.close();
		if (next) el.showModal();
		else el.show();
		setExpanded(next);
	}
	useLayoutEffect(() => {
		const el = frame.current;
		if (!el || !ready) return;
		const fit = () => post(el.contentWindow, FIT);
		let timer: number | undefined;
		const observer = new ResizeObserver(() => {
			window.clearTimeout(timer);
			if (el.clientWidth && el.clientHeight) timer = window.setTimeout(fit, 120);
		});
		observer.observe(el);
		return () => {
			observer.disconnect();
			window.clearTimeout(timer);
		};
	}, [ready]);
	useLayoutEffect(() => {
		if (state !== "loading") return;
		function blocked(e: SecurityPolicyViolationEvent) {
			if (
				e.disposition === "enforce" &&
				(e.effectiveDirective === "frame-src" || e.effectiveDirective === "child-src") &&
				(e.blockedURI === ORIGIN || e.blockedURI.startsWith(`${ORIGIN}/`))
			)
				setState((old) => (old === "loading" ? "blocked" : old));
		}
		document.addEventListener("securitypolicyviolation", blocked);
		const timer = window.setTimeout(() => setState((old) => (old === "loading" ? "timeout" : old)), 15000);
		return () => {
			document.removeEventListener("securitypolicyviolation", blocked);
			window.clearTimeout(timer);
		};
	}, [state]);
	useEffect(() => {
		if (!request) return;
		const timer = window.setTimeout(() => {
			setRequest(false);
			setNotice("No save response. Try Save again or download your draft.");
		}, 6000);
		return () => window.clearTimeout(timer);
	}, [request]);
	useLayoutEffect(() => {
		function receive(event: MessageEvent) {
			const target = frame.current?.contentWindow;
			if (!target || event.source !== target || event.origin !== ORIGIN || typeof event.data !== "string") return;
			let msg: { event?: string; xml?: unknown; error?: unknown };
			try {
				msg = JSON.parse(event.data);
			} catch {
				return;
			}
			if (msg?.event === "init") {
				post(target, {
					action: "load",
					xml: source.current,
					autosave: 1,
					modified: "unsavedChanges",
					readOnly: !write,
					fit: 1,
					maxFitScale: 1,
				});
				return;
			}
			if (msg?.event === "load") {
				setState(msg.error ? "invalid" : "ready");
				return;
			}
			if (!write || typeof msg?.xml !== "string" || !msg.xml || !(msg.event === "autosave" || msg.event === "save"))
				return;
			const xml = msg.xml;
			if (msg.event === "autosave" && source.current === xml) return;
			source.current = xml;
			setDraft(true);
			if (msg.event !== "save") return;
			setRequest(false);
			setNotice("");
			setDiscard(false);
			if (version !== latest) return;
			void run((ctx) => write.save({ version, xml }, ctx)).then((result) => {
				if (result.kind !== "done" || frame.current?.contentWindow !== target) return;
				setVersion(result.value);
				if (source.current === xml) {
					setDraft(false);
					post(target, { action: "status", message: "Saved in Pi Roam", modified: false });
				}
			});
		}
		window.addEventListener("message", receive);
		return () => window.removeEventListener("message", receive);
	}, [version, latest, run, write]);
	function save() {
		setNotice("");
		setRequest(true);
		post(frame.current?.contentWindow, { action: "invokeAction", actionName: "save" });
	}
	const failed = state !== "loading" && !ready;
	return (
		<dialog
			open
			aria-label="draw.io"
			ref={dialog}
			className={s.shell}
			onCancel={(e) => {
				e.preventDefault();
				if (expanded) expand(false);
			}}
		>
			<div className={s.bar}>
				<output>{busy ? "Saving…" : stale ? "New revision" : draft ? "Unsaved" : `Saved · v${version}`}</output>
				{write && (
					<Button density="compact" disabled={!ready || stale || busy} onClick={save}>
						Save
					</Button>
				)}
				<Button
					density="compact"
					hierarchy="tertiary"
					disabled={!ready}
					onClick={() => post(frame.current?.contentWindow, FIT)}
				>
					Fit
				</Button>
				<Button density="compact" hierarchy="secondary" onClick={() => expand(!expanded)}>
					{expanded ? "Back to pane" : "Expand"}
				</Button>
				<IconButton
					aria-label={file}
					title={file}
					density="compact"
					hierarchy="tertiary"
					onClick={() => download({ xml: source.current, version })}
				>
					<DownloadIcon />
				</IconButton>
				<IconButton
					aria-label="Close editor"
					title="Close editor"
					density="compact"
					hierarchy="tertiary"
					disabled={busy}
					onClick={() => (draft ? setDiscard(true) : onClose())}
				>
					<CloseIcon />
				</IconButton>
			</div>
			<ErrorLine text={error} />
			{notice && <div className={s.bar}>{notice}</div>}
			{stale && <div className={s.bar}>Download any unsaved work, then close and reopen to see v{latest}.</div>}
			{discard && (
				<div className={s.bar}>
					Discard unsaved changes?
					<Button density="compact" onClick={() => setDiscard(false)}>
						Keep editing
					</Button>
					<Button density="compact" hierarchy="secondary" onClick={onClose}>
						Discard
					</Button>
				</div>
			)}
			<div className={s.stage}>
				<iframe
					key={attempt}
					ref={frame}
					className={s.editor}
					title="draw.io editor"
					sandbox="allow-scripts allow-same-origin allow-downloads allow-forms allow-modals"
					referrerPolicy="no-referrer"
					src={URL_EDITOR}
				/>
				{!ready && (
					<div className={s.message}>
						<output>{failed ? problems[state] : "Loading draw.io…"}</output>
						{failed && (
							<Button
								onClick={() => {
									setState("loading");
									setAttempt((a) => a + 1);
								}}
							>
								Retry
							</Button>
						)}
					</div>
				)}
			</div>
		</dialog>
	);
}
