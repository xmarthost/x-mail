<?php
namespace XMail;

/**
 * Allowlist sanitizer for message HTML. Second line of defence behind the
 * script-less sandboxed iframe and the Content-Security-Policy.
 */
final class Html
{
    private const TAGS = 'a abbr address article b bdi bdo big blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure font footer h1 h2 h3 h4 h5 h6 header hr i img ins kbd li main mark ol p pre q s samp section small span strike strong style sub summary sup table tbody td tfoot th thead time tr tt u ul var wbr';
    private const DROP = 'script title meta link base iframe frame frameset object embed applet noscript noframes noembed svg math template textarea select button input option video audio source track canvas map xml plaintext xmp';
    private const ATTR = 'href src alt title width height align valign bgcolor color face size border cellpadding cellspacing colspan rowspan style class dir lang type start nowrap';

    public int $remote = 0;
    private array $tags; private array $drop; private array $attr;

    /** @param array<string,string> $cids content-id => URL */
    public function __construct(private bool $compose = false, private array $cids = [], private bool $remoteOk = true)
    {
        $this->tags = array_flip(explode(' ', self::TAGS));
        $this->drop = array_flip(explode(' ', self::DROP));
        $this->attr = array_flip(explode(' ', self::ATTR));
        if ($compose) { unset($this->tags['style']); $this->drop['style'] = 1; }
    }

    public function clean(string $html): string
    {
        if (trim($html) === '') return '';
        $html = str_replace("\0", '', $html);
        // Numeric entities keep libxml from guessing the charset.
        $html = mb_encode_numericentity($html, [0x80, 0x10ffff, 0, 0x1fffff], 'UTF-8');
        $d = new \DOMDocument();
        $old = libxml_use_internal_errors(true);
        $ok = $d->loadHTML('<!DOCTYPE html><html><body>' . $html . '</body></html>', LIBXML_NONET | LIBXML_COMPACT);
        libxml_clear_errors(); libxml_use_internal_errors($old);
        if (!$ok || !$d->documentElement) return '<pre>' . htmlspecialchars(Mime::htmlToText($html), ENT_QUOTES) . '</pre>';
        $this->walk($d->documentElement);
        $out = '';
        $emit = function (\DOMNode $n) use (&$emit, &$out, $d) {
            foreach ($n->childNodes as $c) {
                if ($c instanceof \DOMElement && in_array(strtolower($c->nodeName), ['html', 'head', 'body'], true)) $emit($c);
                else $out .= $d->saveHTML($c);
            }
        };
        $emit($d->documentElement);
        return $out;
    }

    private function walk(\DOMNode $n): void
    {
        for ($c = $n->firstChild; $c; $c = $next) {
            $next = $c->nextSibling;
            if ($c instanceof \DOMText && !($c instanceof \DOMCdataSection)) continue;
            if (!($c instanceof \DOMElement)) {
                if (!($c instanceof \DOMCdataSection && strtolower($n->nodeName) === 'style')) $n->removeChild($c);
                continue;
            }
            $t = strtolower($c->nodeName);
            if (isset($this->drop[$t])) { $n->removeChild($c); continue; }
            if ($t === 'style') {
                $css = $this->css($c->textContent);
                while ($c->firstChild) $c->removeChild($c->firstChild);
                while ($c->attributes->length) $c->removeAttributeNode($c->attributes->item(0));
                $c->appendChild($c->ownerDocument->createTextNode(str_replace('<', '', $css)));
                continue;
            }
            $struct = in_array($t, ['html', 'head', 'body'], true);
            if (!$struct && !isset($this->tags[$t])) {
                $first = $c->firstChild;
                while ($c->firstChild) $n->insertBefore($c->firstChild, $c);
                $n->removeChild($c);
                if ($first) $next = $first;
                continue;
            }
            $this->attrs($c, $t);
            $this->walk($c);
        }
    }

    private function attrs(\DOMElement $e, string $t): void
    {
        foreach (iterator_to_array($e->attributes) as $a) {
            $k = strtolower($a->nodeName); $v = $a->nodeValue;
            if (!isset($this->attr[$k]) || ($k === 'class' && $this->compose)) { $e->removeAttributeNode($a); continue; }
            if ($k === 'style') {
                $v = $this->css($v);
                if ($this->compose) $v = preg_replace('/(^|;)\s*(position|z-index|top|left|right|bottom|inset)\s*:[^;]*/i', '$1', $v);
                trim($v, " ;") === '' ? $e->removeAttribute('style') : $e->setAttribute('style', $v);
            } elseif ($k === 'href' || $k === 'src') $e->removeAttributeNode($a);
            if ($k === 'href' && $t === 'a') {
                $u = trim($v);
                if (preg_match('#^(https?://|mailto:|tel:)#i', $u)) {
                    $e->setAttribute('href', $u); $e->setAttribute('target', '_blank'); $e->setAttribute('rel', 'noopener noreferrer');
                }
            }
            if ($k === 'src' && $t === 'img') $this->image($e, trim($v));
        }
    }

    private function image(\DOMElement $e, string $u): void
    {
        if (stripos($u, 'cid:') === 0) {
            $c = rawurldecode(substr($u, 4));
            if (isset($this->cids[$c])) $e->setAttribute('src', $this->cids[$c]);
        } elseif (preg_match('#^data:image/(png|gif|jpe?g|webp|bmp);base64,[A-Za-z0-9+/=\s]+$#i', $u)) {
            $e->setAttribute('src', $u);
        } elseif ($this->compose && preg_match('#^api\.php\?a=upfile&id=[a-f0-9]{32}$#', $u)) {
            $e->setAttribute('src', $u);
        } elseif (preg_match('#^(https?:)?//#i', $u)) {
            if ($u[0] === '/') $u = "https:$u";
            // Remote images load only after the reader allows them.
            $this->remote++;
            if (!$this->compose) $e->setAttribute('data-xsrc', $u);
            elseif ($this->remoteOk) $e->setAttribute('src', $u);
        }
    }

    private function css(string $s): string
    {
        if (strpos($s, '\\') !== false) $s = str_replace('\\', '', $s);
        $s = preg_replace('#/\*.*?\*/#s', '', $s) ?? '';
        $s = preg_replace('/@import/i', '@x-off', $s) ?? ''; // renamed, never cut out, so the pieces around it cannot form a new one
        $s = preg_replace('/(url|image|image-set|expression|src)\s*\([^)]*\)?/i', 'none', $s) ?? '';
        // The message frame is as tall as the message, so a height taken from the window would grow without end.
        $s = preg_replace('/(?<![\w-])((?:min-|max-)?(?:height|block-size))\s*:[^;{}]*?\d(?:[sld]?v(?:h|b|min|max))\b[^;{}]*/i', '$1:auto', $s) ?? '';
        $s = preg_replace_callback('/(?<![\w#-])(-?(?:\d+(?:\.\d+)?|\.\d+))[sld]?v(?:h|b|min|max)\b/i', fn($m) => round((float)$m[1] * 7, 2) . 'px', $s) ?? '';
        return preg_replace('/(behavior|-moz-binding)\s*:/i', 'x-off:', $s) ?? '';
    }

    public static function fromText(string $t): string
    {
        $h = htmlspecialchars($t, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $h = preg_replace_callback('#\bhttps?://[^\s<]+[^\s<.,;:!?)\]]#i', fn($m) => '<a href="' . $m[0] . '" target="_blank" rel="noopener noreferrer">' . $m[0] . '</a>', $h) ?? $h;
        return '<div style="white-space:pre-wrap">' . $h . '</div>';
    }
}
