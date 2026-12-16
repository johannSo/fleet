<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero-dark.webp" />
    <img src="docs/readme/hero-light.webp" alt="Fleet: a control panel for the computers you run. The Overview shows six machines with live CPU, memory and disk, one of them offline with Wake and Retry buttons." width="100%" />
  </picture>
</p>

<p align="center">
  <strong>See every machine you run. Fix it from your laptop or your phone.</strong><br />
  Self-hosted, built on plain ssh, with an optional report-only agent. Nothing to install on your machines.
</p>

<p align="center">
  <a href="#get-fleet"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/button-docker-dark.webp" /><img src="docs/readme/button-docker-light.webp" alt="Run it in Docker" width="216" /></picture></a>
  <a href="panel/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/button-docs-dark.webp" /><img src="docs/readme/button-docs-light.webp" alt="Read the docs" width="196" /></picture></a>
  <a href="docs/SERVER_AGENT.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/button-agent-dark.webp" /><img src="docs/readme/button-agent-light.webp" alt="fleet-agent" width="174" /></picture></a>
</p>

<p align="center">
  <sub>Linux machines over ssh · one image for amd64 and arm64 · installable on phones as a PWA · free and open source · MIT</sub>
</p>

<p align="center">
  <a href="https://github.com/johannSo/fleet/actions/workflows/docker.yml"><img alt="Image build" src="https://img.shields.io/github/actions/workflow/status/johannSo/fleet/docker.yml?branch=main&style=flat-square&labelColor=0a0a0b&label=image&logo=docker&logoColor=f4f4f5" /></a>
  <a href="https://github.com/johannSo/fleet/pkgs/container/fleet"><img alt="ghcr.io/johannso/fleet" src="https://img.shields.io/badge/ghcr.io-johannso%2Ffleet-3f3f46?style=flat-square&labelColor=0a0a0b" /></a>
  <a href="https://github.com/johannSo/fleet"><img alt="GitHub stars" src="https://img.shields.io/github/stars/johannSo/fleet?style=flat-square&labelColor=0a0a0b&color=3f3f46&logo=github&logoColor=f4f4f5" /></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-3f3f46?style=flat-square&labelColor=0a0a0b" /></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/next.js-16-3f3f46?style=flat-square&labelColor=0a0a0b&logo=nextdotjs&logoColor=f4f4f5" />
  <img alt="Go agent" src="https://img.shields.io/badge/agent-go-3f3f46?style=flat-square&labelColor=0a0a0b&logo=go&logoColor=f4f4f5" />
  <img alt="Theme: black and white plus one accent" src="https://img.shields.io/badge/theme-mono_%2B_accent-2f6bff?style=flat-square&labelColor=0a0a0b" />
</p>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/heading-glance-dark.webp" />
    <img src="docs/readme/heading-glance-light.webp" alt="Health and action, side by side" width="713" />
  </picture>
</p>

<p align="center">Tell at a glance that everything is fine, or exactly what isn't,<br />and get from "something's wrong" to fixing it in a couple of steps.</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/shot-overview-dark.webp" />
  <img src="docs/readme/shot-overview-light.webp" alt="Screenshot of the Overview: totals for machines online, CPU, memory and storage, a live card for the home server, and a Needs attention list with 16 updates, a Raspberry Pi that needs a reboot and an offline laptop with Wake." width="100%" />
</picture>

<p align="center">The Overview puts what needs attention first. An offline machine gets Retry,<br />Wake-on-LAN and a copyable ssh command, not an alarm.</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/shot-node-dark.webp" />
  <img src="docs/readme/shot-node-light.webp" alt="Screenshot of a machine's page: model, OS and addresses, Run command, Update and Reboot buttons, live CPU, memory and network charts, vitals and system details." width="100%" />
</picture>

<p align="center">Each machine's page has live charts, vitals and indexed hardware,<br />with updates, commands and reboot one click away.</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/shot-terminal-dark.webp" />
  <img src="docs/readme/shot-terminal-light.webp" alt="Screenshot of the terminal dock open under a machine's page, with an uptime tab and a disk usage tab showing the output of df." width="100%" />
</picture>

<p align="center">Every action runs in a real terminal tab you can watch and answer.<br />Sessions keep running on the server, so a reload reattaches with scrollback.</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/shot-dialogs-dark.webp" />
  <img src="docs/readme/shot-dialogs-light.webp" alt="Screenshots of the Update dialog listing 12 packages with old and new versions and the detected yay -Syu command, and the command palette with machines and actions." width="100%" />
</picture>

<p align="center">Updates use the right tool for each OS and show what's coming before they start.<br /><kbd>Ctrl</kbd>+<kbd>K</kbd> jumps to any machine and runs any action.</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/shot-phones-dark.webp" />
  <img src="docs/readme/shot-phones-light.webp" alt="Two phone screenshots: the Overview with pending updates and a machine that needs a reboot, and a machine's page with Run, Update and Power buttons." width="100%" />
</picture>

<p align="center">The phone is not a read-only view. Install it as an app, pair by scanning a code,<br />and act on any machine from the couch.</p>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/heading-everything-dark.webp" />
    <img src="docs/readme/heading-everything-light.webp" alt="One panel, every job" width="482" />
  </picture>
</p>

<p align="center">Add a machine with a name and how to reach it. Everything else is indexed over ssh.</p>

<table>
  <tr>
    <td width="50%"><strong>Live overview.</strong><br />CPU, memory, disk, temperature, network and uptime, with pending updates, reboot-required and failed units.</td>
    <td width="50%"><strong>An inventory that fills itself in.</strong><br />Model, CPU, GPU, disks, battery, OS, addresses, the MAC for Wake-on-LAN, containers, ports and user services.</td>
  </tr>
  <tr>
    <td><strong>Actions from a fixed set.</strong><br />Update with the right tool per OS, reboot, shut down, restart units and containers, tail logs, kill, run on several machines at once.</td>
    <td><strong>Offline is normal.</strong><br />A sleeping laptop gets Retry, Wake-on-LAN and a copyable <code>ssh</code> command, not an alarm.</td>
  </tr>
  <tr>
    <td><strong>AI proxy.</strong><br />One OpenAI, Anthropic and Gemini compatible endpoint for your Claude, ChatGPT/Codex, Antigravity and Grok subscriptions, with usage and a full request log.</td>
    <td><strong>A Claude skill from your inventory.</strong><br />Ask Claude Code "what's the IP of my NAS?" or "where is postgres running?". With live access it can add and edit machines too.</td>
  </tr>
  <tr>
    <td><strong>Command palette.</strong><br /><kbd>Ctrl</kbd>+<kbd>K</kbd> jumps to any machine and runs any action. <kbd>Ctrl</kbd>+<kbd>`</kbd> toggles the terminal.</td>
    <td><strong>An activity log of everything.</strong><br />Every terminal session, action and sign-in, with who started it, its exit code and the full output.</td>
  </tr>
  <tr>
    <td><strong>Light, dark, one accent.</strong><br />Black and white plus the accent colour you pick: blue, green, orange, violet, pink or mono. Saved per device.</td>
    <td><strong>A map of your network.</strong><br />Your machines grouped by subnet, with their addresses, behind the gateway or out on the internet.</td>
  </tr>
</table>

<p align="center">
  <a href="panel/README.md#inventory-and-indexing">Inventory and indexing</a> · <a href="panel/README.md#ai-proxy">AI proxy</a> · <a href="panel/README.md#claude-skill">Claude skill</a>
</p>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/heading-network-dark.webp" />
    <img src="docs/readme/heading-network-light.webp" alt="Your network, your rules" width="576" />
  </picture>
</p>

<p align="center">Anyone who can use the panel can update and reboot every machine, but not run a command of their own.<br />It is built to stay home, and to keep powerful things visible.</p>

- **Home network only.** It runs on an always-on machine on your LAN. For access away from home use Tailscale or `ssh -L`, never port-forwarding.
- **Phones pair by QR code.** One-time codes, valid five minutes. Sessions last 180 days and can be revoked one by one.
- **Its own certificate authority, name-constrained.** HTTPS for phones comes from a small CA limited to `localhost`, `.local`, the machine's hostname and private ranges, so even a leaked key can't impersonate a real website.
- **No shell in the browser.** The panel runs built-in actions only. Your own scripts (update scripts, saved commands) run on a machine only after you approve them there, with a command you run on that machine.
- **Nothing powerful happens silently.** Actions run in terminal tabs you can watch.
- **The agent can't take orders.** `fleet-agent` listens on no port and runs only its four built-in read-only collectors. Every action stays on ssh.

<p align="center">
  <a href="panel/README.md#security">Security</a> · <a href="panel/README.md#phone--lan">Phone & LAN</a> · <a href="panel/README.md#signing-in">Signing in</a>
</p>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/heading-hood-dark.webp" />
    <img src="docs/readme/heading-hood-light.webp" alt="Under the hood" width="364" />
  </picture>
</p>

<p align="center">The panel runs on one always-on machine at home. Your machines only need ssh.</p>

```mermaid
flowchart LR
  you(["You<br/>laptop · phone app"]):::accent
  panel["Fleet panel<br/>inventory · terminals<br/>actions"]:::accent
  machines["Your machines<br/>desktops · laptops · Pi · VPS"]:::node
  agent["fleet-agent<br/>report-only, optional"]:::node
  proxy["AI proxy<br/>CLIProxyAPI :8317"]:::node
  ch[("ClickHouse<br/>request log")]:::node
  you -- ":4747 / :4443" --> panel
  panel -- "ssh: probes, actions" --> machines
  agent -. "wss: metrics" .-> panel
  machines --- agent
  panel --> proxy
  panel --> ch
  classDef accent fill:#2f6bff,stroke:#2f6bff,color:#ffffff
  classDef node fill:#0a0a0b,stroke:#3f3f46,color:#f4f4f5
```

- **The inventory is the truth.** It lives in the panel's SQLite database. The Claude skill reads it there and never keep a second copy.
- **One ssh round-trip per probe.** Multiplexed connections (`ControlMaster`) make a probe cost about 100 ms, every 3 s while you watch and every 30 s otherwise.
- **The same scripts, two ways in.** The collectors in [`agent/collectors/`](agent/collectors) run over ssh, or inside `fleet-agent`, which pushes their output instead of being polled.
- **Built with** TypeScript, Next.js 16 with a custom server, React 19, Tailwind 4, xterm.js and node-pty, Go for the agent, and [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI), unmodified, as a submodule.

| | |
|---|---|
| [`panel/`](panel) | The control panel: inventory, overview, terminals, actions, AI proxy pages, Claude skill |
| [`agent/`](agent) | `fleet-agent` (Go) and the collector scripts the panel and the agent share |
| [`proxy/`](proxy) | CLIProxyAPI as a submodule, and `install.sh` to run it as `fleet-proxy.service` |
| [`clickhouse/`](clickhouse) | ClickHouse for the AI proxy's request log, outside Docker |

<p align="center">
  <a href="panel/README.md#how-it-works">How it works</a> · <a href="docs/SERVER_AGENT.md">fleet-agent design</a> · <a href="docs/SERVER_AGENT.md#protocol">Agent protocol</a>
</p>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/heading-answers-dark.webp" />
    <img src="docs/readme/heading-answers-light.webp" alt="Straight answers" width="404" />
  </picture>
</p>

<details>
<summary><strong>Do I need to install anything on my machines?</strong></summary>
<br />

No. If you can `ssh` into a machine, Fleet can show and manage it. **Add machine** makes an ssh key and shows the command to authorize it. `fleet-agent` is optional: it saves the panel from polling, and helps with machines it can't reach, like a VPS or a laptop away from home.

</details>

<details>
<summary><strong>Which machines does it work with?</strong></summary>
<br />

Linux: desktops, laptops, a Raspberry Pi, servers, a VPS. Updates use the right tool for each OS: `omarchy-update`, `yay`/`paru`/`pacman`, `apt`, `dnf`, `zypper` or `apk`. `fleet-agent` builds for linux/amd64 and linux/arm64.

</details>

<details>
<summary><strong>Is it for a team?</strong></summary>
<br />

No. It is for one operator and their own machines. There are no accounts or roles: whoever is signed in runs commands as you. The Activity log still records which device did what.

</details>

<details>
<summary><strong>Can I reach it from outside my home?</strong></summary>
<br />

Use Tailscale, or `ssh -L 4747:localhost:4747 <panel machine>`. Don't port-forward it to the internet.

</details>

<br />

<a name="get-fleet"></a>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/heading-get-dark.webp" />
    <img src="docs/readme/heading-get-light.webp" alt="Get Fleet" width="219" />
  </picture>
</p>

<p align="center">One image, <code>ghcr.io/johannso/fleet</code> for amd64 and arm64, holds the panel, fleet-agent for both architectures<br />and CLIProxyAPI. <a href="compose.yml"><code>compose.yml</code></a> runs it next to ClickHouse.</p>

```sh
curl -fsSLO https://raw.githubusercontent.com/johannSo/fleet/main/compose.yml
curl -fsSL https://raw.githubusercontent.com/johannSo/fleet/main/.env.example -o .env
# set CLICKHOUSE_PASSWORD in .env (e.g. openssl rand -hex 24), then:
docker compose up -d
docker compose logs fleet    # the first start prints the setup code for your account and the proxy's first API key
```

| | |
|---|---|
| `http://<host>:4747` | the panel, in any browser |
| `https://<host>:4443` | for installing it on a phone, and where agents connect |
| `http://<host>:8317/v1` | the AI proxy |

- **Network.** The panel uses the host's network (`network_mode: host`), so Wake-on-LAN, the addresses it gives fleet-agent and the proxy URLs it shows are the host's. ClickHouse listens on the host's loopback only.
- **Machines, the Docker host included, are reached over ssh.** The container isn't a fleet machine (`FLEET_NO_LOCAL=1`), so add the host like any other machine. **Add machine** makes an ssh key in the data volume (`/data/.ssh`), or put your own there.
- **State** lives in the `fleet-data` volume (`/data`: inventory, login, TLS CA, ssh keys, proxy accounts and config) and `clickhouse-data`.
- **Settings** are in [`.env.example`](.env.example): `FLEET_USERNAME`/`FLEET_PASSWORD`, `FLEET_AGENT_URLS`, ports, `FLEET_TAG` to pin a version.
- **Build it yourself** with `git submodule update --init && docker compose build` (the `build: .` in compose.yml).

Images are built by [`.github/workflows/docker.yml`](.github/workflows/docker.yml). Every published [release](https://github.com/johannSo/fleet/releases) builds `latest`, `vX.Y.Z` and `X.Y`; every push to `main` builds `main` and `sha-<commit>`. The panel checks GitHub for new releases every few hours and shows **Fleet vX.Y.Z available** in the sidebar (and under **More** on phones) with the command to update. `FLEET_UPDATE_CHECK=0` turns the check off.

To release: bump `version` in `panel/package.json`, then `gh release create vX.Y.Z --generate-notes`.

<p align="center">
  <a href="panel/README.md#phone--lan">Pair your phone</a> · <a href="panel/README.md#agents">Install fleet-agent</a> · <a href="panel/README.md#claude-skill">Install the Claude skill</a> · <a href="panel/README.md#ai-proxy">Set up the AI proxy</a>
</p>

<details>
<summary><strong>Run it without Docker</strong></summary>
<br />

As a systemd user service on an always-on machine, with Node.js and npm:

```sh
git clone --recurse-submodules https://github.com/johannSo/fleet.git
cd fleet/panel
npm install
npm run build
npm run service:install    # http://localhost:4747, starts at login
npm run service:logs       # the first start prints the setup code for your account
```

Turn on linger (`sudo loginctl enable-linger $USER`) so it runs without anyone logged in. To develop on your own computer and deploy to that machine, use `./deploy.sh <ssh-alias>`: it builds there, keeps the live panel serving until the build succeeds, and only rebuilds the proxy when it changed. See [Running it on an always-on machine](panel/README.md#running-it-on-an-always-on-machine).

</details>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/heading-build-dark.webp" />
    <img src="docs/readme/heading-build-light.webp" alt="Hack on it" width="236" />
  </picture>
</p>

<p align="center"><code>npm run dev</code> in <code>panel/</code> starts a development server on :4848.<br /><a href="panel/AGENTS.md">panel/AGENTS.md</a> has the conventions, and <a href="PRODUCT.md">PRODUCT.md</a> what Fleet is and isn't.</p>

<p align="center">
  <a href="https://github.com/johannSo/fleet/issues/new">Report a bug</a> · <a href="https://github.com/johannSo/fleet/issues">Issues</a> · <a href="docs/readme/build.mjs">Rebuild these images</a>
</p>

<p align="center">
  <sub>Copyright 2026 JoSo · <a href="LICENSE">MIT License</a><br />CLIProxyAPI is a submodule under its own license. Set in <a href="https://github.com/vercel/geist-font">Geist</a>. Provider logos from <a href="https://github.com/lobehub/lobe-icons">Lobe Icons</a>; they are trademarks of their owners.</sub>
</p>
