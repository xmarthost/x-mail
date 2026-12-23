<p align="center"><img src="app/assets/mark.svg" width="120" alt="X Mail logo"></p>
<h1 align="center">X Mail</h1>
<p align="center">A fast, familiar webmail for cPanel &amp; WHM, shown next to Roundcube.</p>

![Inbox](docs/screenshots/desktop-inbox.png)

X Mail is only a front end, like Roundcube. It uses the Dovecot and Exim that cPanel already runs. There is no extra mail server, no Docker, no database and no new port.

## Install

Run as root on a cPanel server:

```bash
curl -fsSL https://raw.githubusercontent.com/xmarthost/x-mail/main/install.sh | bash
```

Customers then find **X Mail** in cPanel Webmail, next to Roundcube. Roundcube is not changed.

Needs a current cPanel & WHM whose own PHP is 8.0 or newer. The installer checks this first and stops if something is missing.

| Command | What it does |
| --- | --- |
| `xmail status` | Checks files, webmail entry, update hook, cron, PHP modules, Dovecot and Exim |
| `xmail repair` | Puts back anything that is missing |
| `xmail update` | Installs the newest version and keeps all settings |
| `xmail uninstall` | Removes X Mail. Mail is untouched and user settings stay |

### cPanel updates

A cPanel hook runs `xmail repair` after every cPanel update, and an hourly check does the same if the hook did not run.

## Features

- Conversations, category tabs, stars, importance, labels, snooze, mute, archive, spam and trash
- Reply, reply all and forward inside the open conversation, with a pop-out window
- Undo send, scheduled send, drafts, templates, signatures and send-as names
- Filters, blocked senders, subscriptions with one-click unsubscribe, and search with operators
- Sender details, original message, message download and print
- Your own profile picture, sent with your mail, and pictures of other senders
- Inbox types, reading pane, density, themes, dark mode and keyboard shortcuts
- Tasks, notes and contacts in the side panel
- A layout made for phones

| Reply in place | Message details |
| --- | --- |
| ![Reply](docs/screenshots/desktop-reply.png) | ![Details](docs/screenshots/desktop-details.png) |

| Phone inbox | Phone message | Phone compose | Dark |
| --- | --- | --- | --- |
| ![Phone inbox](docs/screenshots/mobile-inbox.png) | ![Phone message](docs/screenshots/mobile-message.png) | ![Phone compose](docs/screenshots/mobile-compose.png) | ![Phone dark](docs/screenshots/mobile-dark.png) |

## Good to know

- Filters run while X Mail is open. Mail that arrived earlier is sorted at the next visit.
- Auto-replies, forwarding and the mailbox password open cPanel's own tools.
- **Outside images** load directly from the sender's server, so the sender can see when a message was opened and from which IP address. They stay hidden in Spam. Each user can choose "Ask before displaying external images".
- **Sender pictures** come from the message itself, the sender's BIMI logo, or Gravatar. For Gravatar the server sends a SHA-256 hash of the sender's address. Set `"pictures": false` to turn these lookups off.
- Other mail services decide for themselves which profile picture they show for you.

## Settings for the server

Optional, in `/var/cpanel/xmail/config.json`:

```json
{ "brand": "X Mail", "max_message_mb": 25, "pictures": true }
```

User settings are kept in each account's `~/.xmail` folder.

## Tests

The test bench uses Docker. Servers do not.

```bash
bash tests/reset.sh && python tests/api_test.py
docker exec xmail-test-php-1 php tests/unit.php
docker exec xmail-test-php-1 php tests/sso_test.php
python tests/load_test.py
docker run --rm -v "$PWD:/src:ro" almalinux:9 bash /src/tests/server_test.sh
```

## Credits

Icons are Material Symbols (Apache 2.0) and the font is Google Sans (SIL OFL 1.1). See [LICENSES.txt](app/assets/LICENSES.txt).

X Mail is not connected to or endorsed by Google, Gmail, cPanel or Roundcube.
