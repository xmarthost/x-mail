#!/bin/bash
# Installer and worker test. Run as root in a throwaway almalinux:9 container with the repo at /src:
#   docker run --rm -v "$PWD:/src:ro" almalinux:9 bash /src/tests/server_test.sh
# cPanel itself is faked (folders, manage_hooks, sendmail). Dovecot and doveadm are real.
bad=0; ok() { if eval "$2"; then echo "ok    $1"; else echo "FAIL  $1"; bad=1; fi; }
[ -f /.dockerenv ] || { echo "Run this inside a container only"; exit 1; }
dnf -q -y install php-cli php-mbstring php-xml dovecot util-linux diffutils procps-ng >/dev/null 2>&1
php -v | head -1
mkdir -p /usr/local/cpanel/{base/3rdparty/roundcube,3rdparty/bin,bin} /var/cpanel/users /etc/cron.d; ln -s /usr/bin/php /usr/local/cpanel/3rdparty/bin/php
cat > /usr/local/cpanel/bin/manage_hooks <<'S'
#!/bin/bash
f=/var/cpanel/hooks.txt; touch $f
case $1 in list) cat $f;; add) echo "$3" >> $f;; delete) : > $f;; esac
S
cat > /usr/sbin/sendmail <<'S'
#!/bin/bash
echo "$(id -un) $*" >> /tmp/sent.txt; cat >> /tmp/sent.txt
S
chmod +x /usr/local/cpanel/bin/manage_hooks /usr/sbin/sendmail; touch /tmp/sent.txt; chmod 666 /tmp/sent.txt
useradd cust1; useradd cust2; touch /var/cpanel/users/cust{1,2}; printf 'demo.test: cust1\nother.test: cust2\n' > /etc/userdomains
cat > /etc/dovecot/dovecot.conf <<'S'
protocols = imap
listen = 127.0.0.1
ssl = no
disable_plaintext_auth = no
first_valid_uid = 500
log_path = /tmp/dovecot.log
mail_location = maildir:~/Maildir
namespace inbox {
  inbox = yes
  prefix = INBOX.
  separator = .
}
passdb {
  driver = static
  args = password=x
}
userdb {
  driver = passwd-file
  args = /etc/dovecot/ud
}
S
for x in "info@demo.test cust1 demo" "victim@other.test cust2 other"; do set -- $x; echo "$1::$(id -u $2):$(id -g $2)::/home/$2/mail/$3::" >> /etc/dovecot/ud; done
dovecot; (while :; do echo; done | head -0); php -r '$s=stream_socket_server("tcp://127.0.0.1:587");while($c=stream_socket_accept($s,-1)){fwrite($c,"220 test\r\n");fclose($c);}' & sleep 1

XMAIL_SRC=/src bash /src/install.sh; ok "install succeeds" "[ $? = 0 ]"
W=/usr/local/cpanel/base/3rdparty/xmail; R=/var/cpanel/webmail/webmail_xmail.yaml
ok "Roundcube untouched" "[ -d /usr/local/cpanel/base/3rdparty/roundcube ]"
ok "files are root-owned and not writable by others" "[ -z \"\$(find $W /usr/local/xmail ! -user root -o -perm /022 ! -type l)\" ]"
rm -rf /usr/local/cpanel/base/3rdparty/xmail $R /etc/cron.d/xmail
ok "hook answers cPanel" "/usr/local/xmail/bin/upcp-hook </dev/null | grep -q ^1"
ok "restored after a cPanel update removed it" "[ -f $W/index.php ] && [ -f $R ] && [ -f /etc/cron.d/xmail ]"
echo '{"brand":"X Mail"}' > /var/cpanel/xmail/config.json; XMAIL_SRC=/src bash /src/install.sh >/dev/null; ok "second run updates in place, keeps config" "[ $? = 0 ] && grep -q brand /var/cpanel/xmail/config.json && [ \$(wc -l < /var/cpanel/hooks.txt) = 1 ]"

A="doveadm"; for u in info@demo.test victim@other.test; do for m in Snoozed Scheduled Sent; do $A mailbox create -u $u INBOX.$m; done; done
put() { printf "From: a@b.c\r\nSubject: $3\r\nMessage-ID: <$3@x>\r\n\r\nhi\r\n" | $A save -u $1 -m $2; }
put info@demo.test INBOX.Snoozed due; put info@demo.test INBOX.Snoozed later; put info@demo.test INBOX.Scheduled sched; put victim@other.test INBOX.Snoozed steal
Q=/home/cust1/.xmail/queue; su cust1 -c "mkdir -p -m 700 $Q"; n=$(date +%s)
job() { local id=$(printf '%024x' $1); echo "{\"id\":\"$id\",$2}" > $Q/$id.json; chown cust1: $Q/$id.json; }
job 1 "\"box\":\"info@demo.test\",\"type\":\"snooze\",\"due\":$((n-5)),\"mid\":\"<due@x>\""
job 2 "\"box\":\"info@demo.test\",\"type\":\"snooze\",\"due\":$((n+999)),\"mid\":\"<later@x>\""
job 3 "\"box\":\"info@demo.test\",\"type\":\"send\",\"due\":$((n-5)),\"mid\":\"<sched@x>\",\"from\":\"info@demo.test\",\"rcpt\":[\"to@client.test\"]"; printf 'From: info@demo.test\r\nTo: to@client.test\r\nBcc: h@x.test\r\nSubject: sched\r\n\r\nbody\r\n' > $Q/$(printf '%024x' 3).eml; chown cust1: $Q/*.eml
job 4 "\"box\":\"victim@other.test\",\"type\":\"snooze\",\"due\":$((n-5)),\"mid\":\"<steal@x>\""
job 5 "\"box\":[1],\"type\":\"snooze\",\"due\":$((n-5)),\"mid\":\"<due@x> OR ALL\""
su cust2 -c "mkdir -p -m 700 /home/cust2/.xmail; ln -s $Q /home/cust2/.xmail/queue"
php /usr/local/xmail/bin/worker.php; ok "worker runs" "[ $? = 0 ]"
has() { $A search -u $1 mailbox $2 header message-id "<$3@x>" | grep -q .; }
ok "due snooze returned" "has info@demo.test INBOX due && ! has info@demo.test INBOX.Snoozed due"
ok "later snooze waits" "has info@demo.test INBOX.Snoozed later && [ -f $Q/$(printf '%024x' 2).json ]"
ok "scheduled mail sent once as the owner, without Bcc" "[ \$(grep -c '^cust1 -i -f info@demo.test -- to@client.test' /tmp/sent.txt) = 1 ] && ! grep -q Bcc /tmp/sent.txt"
ok "scheduled copy moved to Sent" "has info@demo.test INBOX.Sent sched"
ok "another account's mailbox is refused" "has victim@other.test INBOX.Snoozed steal && ! has victim@other.test INBOX steal"
php /usr/local/xmail/bin/worker.php; ok "second run sends nothing more" "[ \$(grep -c ^cust1 /tmp/sent.txt) = 1 ]"

# ---- stopped accounts and mailboxes must not send ----
sent() { grep -c "$1" /tmp/sent.txt; }
sj() { job $1 "\"box\":\"$2\",\"type\":\"send\",\"due\":$((n-5)),\"mid\":\"<s$1@x>\",\"from\":\"$2\",\"rcpt\":[\"r$1@client.test\"]"; printf 'Subject: s\r\n\r\nx\r\n' > $Q/$(printf '%024x' $1).eml; chown cust1: $Q/*.eml; }
mkdir -p /home/cust1/etc/demo.test; printf 'info:x:1\nlocked:x:1\n' > /home/cust1/etc/demo.test/passwd; printf 'info:$6$ok:1\nlocked:!!$6$x:1\n' > /home/cust1/etc/demo.test/shadow; chown -R cust1: /home/cust1/etc; chmod 711 /home/cust1
W1="php /usr/local/xmail/bin/worker.php"
sj 11 info@demo.test; mkdir -p /var/cpanel/suspended; touch /var/cpanel/suspended/cust1; $W1; ok "suspended account does not send" "[ \$(sent r11@) = 0 ]"
rm /var/cpanel/suspended/cust1; echo info@demo.test > /etc/outgoing_mail_suspended_users; $W1; ok "stopped mailbox does not send" "[ \$(sent r11@) = 0 ]"
echo cust1 > /etc/outgoing_mail_suspended_users; $W1; ok "stopped account does not send" "[ \$(sent r11@) = 0 ]"
rm /etc/outgoing_mail_suspended_users; sj 12 locked@demo.test; sj 13 gone@demo.test; $W1; ok "active mailbox sends again, locked and deleted ones do not" "[ \$(sent r11@) = 1 ] && [ \$(sent r12@) = 0 ] && [ \$(sent r13@) = 0 ]"
for i in $(seq 1 3000); do echo "u$i:x:$((5000+i)):100::/home/u$i:/bin/false"; done >> /etc/passwd; (cd /var/cpanel/users; seq -f 'u%g' 1 3000 | xargs touch)
rm -f $Q/*; s=$(date +%s%N); php /usr/local/xmail/bin/worker.php; ms=$(( ($(date +%s%N)-s)/1000000 )); echo "      idle worker with 3000 accounts: $ms ms"; ok "idle worker is light" "[ $ms -lt 1500 ]"
/usr/local/bin/xmail uninstall; ok "uninstall is clean" "[ ! -e $W ] && [ ! -e $R ] && [ ! -e /usr/local/xmail ] && [ ! -e /etc/cron.d/xmail ] && [ -d /home/cust1/.xmail ]"
[ $bad = 0 ] && echo "server test passed"; exit $bad
