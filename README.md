# Pi Roam plugins

A collection of independent plugins for [Pi Roam](https://github.com/earendil-works/pi). Install the collection from Git or load one plugin from a local checkout.

| Plugin | What it does | Version |
| --- | --- | --- |
| [draw.io](plugins/drawio/) | Ask Pi for a diagram, edit it beside chat, then save, restore or download the XML. | [0.1.1](plugins/drawio/CHANGELOG.md) |

[![The draw.io plugin editing a pull request workflow in Pi Roam](plugins/drawio/assets/editor.png)](plugins/drawio/)

## Install the collection

As the Pi owner, open **Plugins → Add plugin** and paste:

```text
git:github.com/ethanolivertroy/pi-roam-plugins@v0.1.1
```

Or use the CLI with your Pi Roam server running:

```sh
pi-roam plugin install git:github.com/ethanolivertroy/pi-roam-plugins@v0.1.1
```

This pins a snapshot of the entire collection. Omit `@v0.1.1` to follow the default branch instead. Review the plugins before installing: plugin server code runs on your Pi. Manage individual plugins on the **Plugins** page.

**For draw.io:** Reload open Pi Roam tabs after installation. Select **+ → New… → draw.io diagram** beside chat. Revisions live on your Pi. Opening the editor or viewer gives code from `embed.diagrams.net` access to the selected diagram. [Usage and privacy](plugins/drawio/README.md#where-your-diagram-goes).

## Install just one plugin

Use this **instead of** the collection install. A plugin ID can only be installed from one source at a time. For example, with Git, Node.js 26.15.1+ and npm:

```sh
git clone --branch v0.1.1 https://github.com/ethanolivertroy/pi-roam-plugins.git
cd pi-roam-plugins
npm ci --ignore-scripts --omit=dev --omit=peer --workspace plugins/drawio
pi-roam plugin install "$PWD/plugins/drawio"
```

Keep the checkout in place. Pi Roam loads folder sources directly from disk.

## Development

From the repository root, run `npm ci --ignore-scripts`, then `npm run check` and `npm test`. `npm run test:page` runs browser tests; see each plugin’s README for requirements. To work on just one plugin, use `npm test --workspace plugins/drawio`.

Each folder under `plugins/` is both an npm workspace and a Pi Roam plugin. The root `package.json` lists them via `workspaces` and `chord.plugins`. The root is private to npm; individual plugins can be packaged separately. Run `npm pack --dry-run --workspace plugins/drawio` to review what ships in a package.

When adding a plugin, give it a unique ID, its own `package.json` and `plugin.json` with matching versions, a README, changelog and tests. Set `"default": "off"` in `plugin.json` for new plugins that should require explicit opt-in.

Keep runtime dependencies inside the plugin that uses them. The browser test harness and single-folder installs treat that folder as the repository boundary. Add runtime dependencies from the root with `npm install --ignore-scripts --save-exact --install-strategy=shallow --workspace plugins/<name> <dependency>`. Commit the shared lockfile so `npm ci` reproduces the layout.

[MIT license](LICENSE) · Independent community project.
