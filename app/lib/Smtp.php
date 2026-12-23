<?php
namespace XMail;

class SmtpError extends \RuntimeException {}
/** The message was not handed over because the server would not authenticate us. */
class SmtpUnavailable extends SmtpError {}

final class Smtp
{
    private $s;

    public static function send(array $cfg, string $user, string $pass, string $from, array $rcpt, string $msg): void
    {
        $last = null;
        foreach ($cfg['smtp_ports'] as $port) {
            $c = new self();
            try { $c->deliver($cfg['smtp_host'], (int)$port, $user, $pass, $from, $rcpt, $msg); return; }
            catch (SmtpUnavailable $e) { $last = $e; }
            finally { if ($c->s) @fclose($c->s); }
        }
        if ($cfg['sendmail'] !== '' && is_executable($cfg['sendmail'])) { self::sendmail($cfg['sendmail'], $from, $rcpt, $msg); return; }
        throw $last ?? new SmtpError('Sending is not configured');
    }

    /** Local submission through Exim, as the logged-in system user. No shell involved. */
    public static function sendmail(string $bin, string $from, array $rcpt, string $msg): void
    {
        $p = proc_open(array_merge([$bin, '-i', '-f', $from, '--'], $rcpt), [['pipe', 'r'], ['pipe', 'w'], ['pipe', 'w']], $io);
        if (!$p) throw new SmtpError('Could not start the mail program');
        fwrite($io[0], str_replace("\r\n", "\n", self::stripBcc($msg))); fclose($io[0]);
        $err = trim(stream_get_contents($io[1]) . stream_get_contents($io[2]));
        if (proc_close($p) !== 0) throw new SmtpError($err !== '' ? substr($err, 0, 300) : 'The mail server did not accept the message');
    }

    public static function stripBcc(string $m): string
    {
        $p = strpos($m, "\r\n\r\n");
        return preg_replace('/^Bcc:.*\r\n(?:[ \t].*\r\n)*/mi', '', substr($m, 0, $p + 2)) . substr($m, $p + 2);
    }

    private function deliver(string $host, int $port, string $user, string $pass, string $from, array $rcpt, string $msg): void
    {
        $local = in_array($host, ['127.0.0.1', '::1', 'localhost'], true);
        $ctx = stream_context_create(['ssl' => ['verify_peer' => !$local, 'verify_peer_name' => !$local, 'allow_self_signed' => $local]]);
        $this->s = @stream_socket_client(($port === 465 ? 'ssl' : 'tcp') . "://$host:$port", $n, $e, 10, STREAM_CLIENT_CONNECT, $ctx);
        if (!$this->s) throw new SmtpUnavailable("Outgoing mail server is not reachable ($e)");
        stream_set_timeout($this->s, 120);
        if ($this->read()[0] !== 220) throw new SmtpUnavailable('Outgoing mail server is busy');
        $ehlo = $this->cmd('EHLO localhost')[1];
        if (!preg_match('/^AUTH[ =]/mi', $ehlo) && preg_match('/^STARTTLS/mi', $ehlo)) {
            if ($this->cmd('STARTTLS')[0] !== 220 || !@stream_socket_enable_crypto($this->s, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) throw new SmtpUnavailable('TLS failed');
            $ehlo = $this->cmd('EHLO localhost')[1];
        }
        if (!preg_match('/^AUTH[ =](.*)$/mi', $ehlo, $m)) throw new SmtpUnavailable('Outgoing mail server does not offer a login');
        if (stripos($m[1], 'PLAIN') !== false) $r = $this->cmd('AUTH PLAIN ' . base64_encode("\0$user\0$pass"));
        else { $this->cmd('AUTH LOGIN'); $this->cmd(base64_encode($user)); $r = $this->cmd(base64_encode($pass)); }
        // Only one-click sessions (login user/KEY) may fall back to local submission. A refused mailbox password must stay refused.
        if ($r[0] !== 235) throw strpos($user, '/') ? new SmtpUnavailable('Outgoing mail server rejected the login') : new SmtpError('The mail server does not allow this mailbox to send');

        $this->need($this->cmd("MAIL FROM:<$from>"), 250);
        foreach ($rcpt as $a) {
            $r = $this->cmd("RCPT TO:<$a>");
            if ($r[0] >= 300) throw new SmtpError("$a: " . trim($r[1]));
        }
        $this->need($this->cmd('DATA'), 354);
        $d = preg_replace('/^\./m', '..', self::stripBcc($msg));
        for ($o = 0, $n = strlen($d); $o < $n; $o += $w) if (!($w = @fwrite($this->s, substr($d, $o, 262144)))) throw new SmtpError('Connection lost while sending');
        $this->need($this->cmd((substr($d, -2) === "\r\n" ? '' : "\r\n") . '.'), 250);
        @fwrite($this->s, "QUIT\r\n");
    }

    private function need(array $r, int $code): void { if ($r[0] !== $code) throw new SmtpError(trim($r[1]) ?: 'The mail server did not accept the message'); }
    private function cmd(string $c): array { @fwrite($this->s, "$c\r\n"); return $this->read(); }

    private function read(): array
    {
        $t = '';
        while (($l = fgets($this->s, 4096)) !== false) {
            $t .= substr($l, 4);
            if (($l[3] ?? ' ') !== '-') return [(int)substr($l, 0, 3), str_replace("\r", '', $t)];
        }
        return [0, ''];
    }
}
