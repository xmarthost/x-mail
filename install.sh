#!/bin/bash
# X Mail installer for cPanel & WHM. Safe to run again: it updates in place and keeps all settings.
#   curl -fsSL https://raw.githubusercontent.com/xmarthost/x-mail/main/install.sh | bash
set -euo pipefail
main() {
    local ref="${1:-main}" base=/usr/local/xmail php=/usr/local/cpanel/3rdparty/bin/php m x
    fail() { echo "X Mail: $*" >&2; exit 1; }
    [ "$(id -u)" = 0 ] || fail "run this as root"
    [ -d /usr/local/cpanel/base/3rdparty ] && [ -x "$php" ] || fail "cPanel & WHM was not found on this server"
    [[ "$ref" =~ ^[A-Za-z0-9._-]+$ ]] || fail "invalid version"
    "$php" -r 'exit(PHP_VERSION_ID >= 80000 ? 0 : 1);' || fail "cPanel's PHP is too old. Update cPanel first."
    m=$("$php" -m); for x in mbstring dom iconv json openssl; do grep -qix "$x" <<<"$m" || fail "cPanel's PHP has no $x module"; done
    TMPD=$(mktemp -d /root/.xmail-install.XXXXXX); trap 'rm -rf "${TMPD:?}"' EXIT
    if [ -n "${XMAIL_SRC:-}" ]; then cp -R "$XMAIL_SRC/app" "$XMAIL_SRC/bin" "$XMAIL_SRC/VERSION" "$TMPD/"
    else
        echo "Downloading X Mail ($ref)..."
        curl -fsSL --retry 3 "https://codeload.github.com/xmarthost/x-mail/tar.gz/$ref" | tar -xz -C "$TMPD" --strip-components=1 --no-same-owner
    fi
    [ -s "$TMPD/app/index.php" ] && [ -s "$TMPD/bin/xmail" ] || fail "the download is incomplete"
    # Check the code with this server's own PHP before anything live is touched.
    while IFS= read -r x; do "$php" -l "$x" >/dev/null || fail "$x does not run on this PHP version"; done < <(find "$TMPD/app" "$TMPD/bin" -name '*.php')
    cp "$TMPD/VERSION" "$TMPD/app/VERSION"
    mkdir -p "$base" /var/cpanel/xmail; chmod 755 "$base" /var/cpanel/xmail
    [ -f /var/cpanel/xmail/config.json ] || { echo '{}' > /var/cpanel/xmail/config.json; chmod 644 /var/cpanel/xmail/config.json; }
    rm -rf /usr/local/xmail/app.new /usr/local/xmail/bin.new
    cp -R "$TMPD/app" "$base/app.new"; cp -R "$TMPD/bin" "$base/bin.new"
    chown -R root:root "$base"; chmod -R u=rwX,go=rX "$base"; chmod 755 "$base/bin.new/xmail" "$base/bin.new/upcp-hook"
    rm -rf /usr/local/xmail/app /usr/local/xmail/bin
    mv "$base/app.new" "$base/app"; mv "$base/bin.new" "$base/bin"
    "$base/bin/xmail" install || fail "installed, but a check above failed. Fix it, then run: xmail status"
    echo; echo "X Mail is ready. Customers will find it in cPanel Webmail, next to Roundcube."
}
main "$@"
