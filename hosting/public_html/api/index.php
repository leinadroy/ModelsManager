<?php
declare(strict_types=1);

// Single entry point for the API: api/?r=/models/1
// The query-string route works on any PHP hosting with no rewrite rules.

require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/photos.php';
require __DIR__ . '/lib/models.php';
require __DIR__ . '/lib/approvals.php';
require __DIR__ . '/lib/clients.php';
require __DIR__ . '/lib/bookings.php';
require __DIR__ . '/lib/users.php';
require __DIR__ . '/lib/portal.php';

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

try {
    date_default_timezone_set(config()['timezone'] ?? 'Asia/Jakarta');
    start_session();

    $method = $_SERVER['REQUEST_METHOD'];
    $route = trim((string) ($_GET['r'] ?? ''), '/');
    $seg = $route === '' ? [] : explode('/', $route);
    $resource = $seg[0] ?? '';

    if ($method !== 'GET' && $method !== 'POST') throw new HttpError('Method not allowed', 405);
    if ($method === 'POST') check_csrf();

    if ($resource === 'auth') route_auth($method, $seg);
    if ($resource === 'portal') route_portal($method, $seg); // model accounts, not staff

    $me = require_user();
    match ($resource) {
        'users' => route_users($method, $seg, $me),
        'dashboard' => route_dashboard(),
        'calendar' => route_calendar(),
        'models' => route_models($method, $seg, $me),
        'photos' => route_photos($method, $seg),
        'approvals' => route_approvals($method),
        'clients' => route_clients($method, $seg),
        'bookings' => route_bookings($method, $seg),
        default => throw new HttpError('Not found', 404),
    };
} catch (HttpError $e) {
    json_out(['error' => $e->getMessage()], $e->status);
} catch (Throwable $e) {
    error_log('[model-agency] ' . $e);
    $debug = false;
    try {
        $debug = (bool) (config()['debug'] ?? false);
    } catch (Throwable) {
    }
    json_out(['error' => $debug ? $e->getMessage() : 'Terjadi kesalahan di server.'], 500);
}
