# Pi Roam plugins

[![Latest release](https://img.shields.io/github/v/release/ethanolivertroy/pi-roam-plugins)](https://github.com/ethanolivertroy/pi-roam-plugins/releases/latest)
[![Tested on Pi Roam 1.12.0](https://img.shields.io/badge/Pi%20Roam-tested%20on%201.12.0-256786)](https://github.com/earendil-works/pi/tree/main/apps/roam)
[![MIT license](https://img.shields.io/badge/license-MIT-478459)](LICENSE)

Install one [Pi Roam](https://github.com/earendil-works/pi/tree/main/apps/roam) plugin or [get the whole collection](#install-the-collection) from GitHub.

| Plugin | What it does | Standalone download |
| --- | --- | --- |
| [draw.io](plugins/drawio/) | Ask Pi to draw a diagram, edit it beside chat, and save revisions on your Pi. [Try the AWS demo](#try-drawio). | [v0.1.1 (.tgz)](https://github.com/ethanolivertroy/pi-roam-plugins/releases/download/v0.1.1/troy-drawio-0.1.1.tgz) |

## Install just one plugin

The standalone install requires Node.js 26.15.1+ and npm. If you’d rather skip the terminal, install the [v0.1.1 collection](#install-the-collection) from the Plugins page. It contains only draw.io.

1. Download the `.tgz` file above and extract it. Move the `package` folder to a permanent location, such as `~/pi-plugins/drawio`. Pi Roam loads the plugin directly from there.
2. Start Pi Roam and open a terminal in the folder containing `plugin.json`.
3. As the Pi owner, run:

```sh
npm install --ignore-scripts --omit=dev --omit=peer
pi-roam plugin install "$PWD"
```

Reload any Pi Roam tabs you had open during installation.

## Try draw.io

The plugin loads the online draw.io editor inside Pi Roam. Viewing or editing diagrams there requires internet access, but no draw.io account or desktop app.

[AWS multi-account landing zone (.drawio)](plugins/drawio/examples/aws-multi-account-landing-zone.drawio) has two editable pages. The first maps six AWS accounts and shows where security findings and logs go. The second traces outbound traffic from the production and nonproduction VPCs to the internet.

![Pi Roam’s expanded draw.io editor showing the management account above the Infrastructure, Workloads and Security organizational units](plugins/drawio/assets/editor.png)

<details>
<summary>Page 2 · Centralized internet egress</summary>

![Network path from both workload VPCs through AWS Transit Gateway, Network Firewall, NAT and the internet gateway](plugins/drawio/examples/aws-network-path.png)

</details>

1. Open the example on GitHub and click **Download raw file**.
2. In Pi Roam, click **+** beside chat, then **New… → draw.io diagram**. Choose **Import revision** and select the file.
3. Click **Open editor → Expand**. Use the tabs below the canvas to switch pages.

The nonproduction VPC’s address range appears on both pages. To change it everywhere, click **Save** above the canvas, then **Back to pane**. Type `@` in chat, select the diagram and ask Pi:

> Change the nonproduction VPC from `10.20.0.0/16` to `10.30.0.0/16`. Update the labels and affected routes on both pages. Keep the production VPC at `10.10.0.0/16`.

After Pi saves, close and reopen the editor to see the new revision.

You can also skip the import and ask Pi to draw a landing zone from scratch:

> Create a two-page draw.io diagram of an AWS multi-account landing zone. Show centralized networking, security, logging and separate production and nonproduction accounts on page one. Trace internet egress on page two. Open it beside chat.

Pi Roam saves revisions on your Pi. Opening the editor or viewer shares the selected diagram with code from `embed.diagrams.net`. Mentioning it in chat can send its XML to your model. [Privacy details](plugins/drawio/README.md#where-your-diagram-goes).

## Install the collection

Skip this if you installed draw.io separately. Pi Roam can’t load the same plugin ID from two sources.

A Git install includes every plugin at the revision you choose. [v0.1.1](https://github.com/ethanolivertroy/pi-roam-plugins/releases/tag/v0.1.1) contains only draw.io. Review the plugins before installing them. Their server code runs on your Pi.

As the Pi owner, open **Plugins → Add plugin** and paste:

```text
git:github.com/ethanolivertroy/pi-roam-plugins@v0.1.1
```

Or use the CLI:

```sh
pi-roam plugin install git:github.com/ethanolivertroy/pi-roam-plugins@v0.1.1
```

Reload your Pi Roam tabs, then [try draw.io](#try-drawio).

## Updates

- **Standalone plugin:** Download the new archive and replace the files in the original folder. Rerun the `npm install` command above, then click **Apply** on the Plugins page.
- **Pinned release:** If you installed with `@v0.1.1`, you’ll stay on that release. You won’t get later fixes or new plugins.
- **Follow `main`:** Leave off `@v0.1.1` when you install. Choose **Plugins → Check for updates** to review changes before applying them. Updates can include new plugins.

## License

[MIT license](LICENSE) · © 2026 Ethan Troy
