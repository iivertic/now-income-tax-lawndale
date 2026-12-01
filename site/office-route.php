<?php
declare(strict_types=1);

// The packager supplies only public, prebuilt routes and a fixed office identity.
const NOW_OFFICE = 'lawndale';
const NOW_ROUTES = [
    '/' => 'index.html',
    '/404/' => '404/index.html',
    '/404/es/' => '404/es/index.html',
    '/about-us/' => 'about-us/index.html',
    '/about-us/es/' => 'about-us/es/index.html',
    '/appointment-guide/' => 'appointment-guide/index.html',
    '/appointment-guide/es/' => 'appointment-guide/es/index.html',
    '/blog/' => 'blog/index.html',
    '/blog/1099-k-gig-app-deposits/' => 'blog/1099-k-gig-app-deposits/index.html',
    '/blog/1099-k-gig-app-deposits/es/' => 'blog/1099-k-gig-app-deposits/es/index.html',
    '/blog/covered-california-missing-corrected-1095-a/' => 'blog/covered-california-missing-corrected-1095-a/index.html',
    '/blog/covered-california-missing-corrected-1095-a/es/' => 'blog/covered-california-missing-corrected-1095-a/es/index.html',
    '/blog/es/' => 'blog/es/index.html',
    '/blog/first-self-employed-return/' => 'blog/first-self-employed-return/index.html',
    '/blog/first-self-employed-return/es/' => 'blog/first-self-employed-return/es/index.html',
    '/blog/missing-w2-after-changing-jobs/' => 'blog/missing-w2-after-changing-jobs/index.html',
    '/blog/missing-w2-after-changing-jobs/es/' => 'blog/missing-w2-after-changing-jobs/es/index.html',
    '/blog/refund-advance-questions/' => 'blog/refund-advance-questions/index.html',
    '/blog/refund-advance-questions/es/' => 'blog/refund-advance-questions/es/index.html',
    '/blog/track-your-tax-refund/' => 'blog/track-your-tax-refund/index.html',
    '/blog/track-your-tax-refund/es/' => 'blog/track-your-tax-refund/es/index.html',
    '/client-center/' => 'client-center/index.html',
    '/client-center/es/' => 'client-center/es/index.html',
    '/cookie-policy/' => 'cookie-policy/index.html',
    '/cookie-policy/es/' => 'cookie-policy/es/index.html',
    '/download-forms/' => 'download-forms/index.html',
    '/download-forms/es/' => 'download-forms/es/index.html',
    '/es/' => 'es/index.html',
    '/preparation-services/' => 'preparation-services/index.html',
    '/preparation-services/es/' => 'preparation-services/es/index.html',
    '/privacy-policy/' => 'privacy-policy/index.html',
    '/privacy-policy/es/' => 'privacy-policy/es/index.html',
    '/refund-anticipation-loans/' => 'refund-anticipation-loans/index.html',
    '/refund-anticipation-loans/es/' => 'refund-anticipation-loans/es/index.html',
    '/resources/' => 'resources/index.html',
    '/resources/es/' => 'resources/es/index.html',
    '/self-employed/' => 'self-employed/index.html',
    '/self-employed/es/' => 'self-employed/es/index.html',
    '/services/' => 'services/index.html',
    '/services/es/' => 'services/es/index.html',
    '/small-business/' => 'small-business/index.html',
    '/small-business/es/' => 'small-business/es/index.html',
    '/tax-form-finder/' => 'tax-form-finder/index.html',
    '/tax-form-finder/es/' => 'tax-form-finder/es/index.html',
    '/tax-planning/' => 'tax-planning/index.html',
    '/tax-planning/es/' => 'tax-planning/es/index.html',
    '/terms-of-use/' => 'terms-of-use/index.html',
    '/terms-of-use/es/' => 'terms-of-use/es/index.html',
    '/visit/' => 'visit/index.html',
    '/visit/es/' => 'visit/es/index.html',
];
const NOW_ALIASES = [
    '/contact-us' => '/visit/',
    '/contact-us/' => '/visit/',
    '/contact-us/es/' => '/visit/es/',
    '/home' => '/',
    '/tax-preparation-and-refund-advances' => '/refund-anticipation-loans/',
];

function office_count_allowed(): bool {
    $choices = [];
    foreach (explode(';', $_SERVER['HTTP_COOKIE'] ?? '') as $part) {
        $part = trim($part);
        if (strpos($part, 'now_privacy=') === 0) $choices[] = $part;
    }
    return $choices === ['now_privacy=optional']
        && ($_SERVER['HTTP_DNT'] ?? '') !== '1'
        && ($_SERVER['HTTP_SEC_GPC'] ?? '') !== '1'
        && !preg_match('/prefetch|prerender/i', ($_SERVER['HTTP_PURPOSE'] ?? '') . ' ' . ($_SERVER['HTTP_SEC_PURPOSE'] ?? ''));
}

function office_private_root(): ?string {
    $docRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? __DIR__);
    if (!$docRoot || $docRoot === DIRECTORY_SEPARATOR) return null;
    $root = getenv('NOW_TAX_ANALYTICS_DIR');
    if (!$root) {
        $home = getenv('HOME');
        // cPanel PHP may omit HOME. Recognize its hosting-account directory.
        if ((!$home || !is_dir($home)) && preg_match('~^(.+)/public_html(?:/|$)~', $docRoot, $matches)) $home = $matches[1];
        if (!$home || !is_dir($home)) return null;
        $root = rtrim($home, '/') . '/.now-tax-analytics';
    }
    $parent = realpath(dirname($root));
    if (!$parent || $root[0] !== '/' || in_array(basename($root), ['.', '..'], true)) return null;
    $candidate = $parent . '/' . basename($root);
    if (is_link($candidate)) return null;
    // Never create the store inside this document root or another standard hosting web root.
    if ($candidate === $docRoot || strpos($candidate . '/', $docRoot . '/') === 0
        || preg_match('~/(?:public_html|httpdocs|htdocs|wwwroot)(?:/|$)~i', $candidate)) return null;
    if (!is_dir($candidate) && !@mkdir($candidate, 0700) && !is_dir($candidate)) return null;
    if ((fileperms($candidate) & 0077) !== 0 || !is_writable($candidate)) return null;
    return $candidate;
}

function office_count(string $route): void {
    try {
        $directory = office_private_root();
        if (!$directory) return;
        $day = (new DateTimeImmutable('now', new DateTimeZone('America/Los_Angeles')))->format('Y-m-d');
        $file = $directory . '/' . NOW_OFFICE . '-' . $day . '.json';
        $lock = @fopen($directory . '/' . NOW_OFFICE . '.lock', 'c');
        if (!$lock) return;
        try {
            if (!flock($lock, LOCK_EX)) return;
            $totals = is_file($file) ? json_decode((string) file_get_contents($file), true) : [];
            if (!is_array($totals)) return;
            $totals[$route] = (int) ($totals[$route] ?? 0) + 1;
            $temp = tempnam($directory, '.count-');
            if ($temp === false) return;
            try {
                $json = json_encode($totals, JSON_UNESCAPED_SLASHES);
                if (file_put_contents($temp, $json) === strlen($json)) rename($temp, $file);
            } finally {
                if (is_file($temp)) @unlink($temp);
            }
        } finally {
            fclose($lock);
        }
    } catch (Throwable $ignored) {
        // An unavailable counter must never interrupt a visit.
    }
}

header('Cache-Control: private, no-store');
header('Content-Type: text/html; charset=UTF-8');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'HEAD'], true)) {
    http_response_code(405);
    header('Allow: GET, HEAD');
    exit;
}
$uri = explode('?', $_SERVER['REQUEST_URI'] ?? '/', 2);
$route = $uri[0];
$directory = substr($route, -11) === '/index.html' ? substr($route, 0, -10) : rtrim($route, '/') . '/';
$destination = NOW_ALIASES[$route] ?? null;
$status = 301;
if ($destination === null && $route !== $directory && isset(NOW_ROUTES[$directory])) {
    $destination = $directory;
    $status = 308;
}
if ($destination !== null) {
    header('Location: ' . $destination . (isset($uri[1]) && $uri[1] !== '' ? '?' . $uri[1] : ''), true, $status);
    exit;
}
if (isset(NOW_ROUTES[$route]) && !in_array($route, ['/404/', '/404/es/'], true)) {
    $file = NOW_ROUTES[$route];
    if ($method === 'GET' && office_count_allowed()) office_count($route);
} else {
    http_response_code(404);
    header('X-Robots-Tag: noindex');
    header('Vary: Accept-Language');
    $spanish = preg_match('~/es(?:/|$)~', $route) || preg_match('/^es\b/i', $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '');
    $file = NOW_ROUTES[$spanish ? '/404/es/' : '/404/'];
}
if ($method !== 'HEAD') readfile(__DIR__ . '/' . $file);
