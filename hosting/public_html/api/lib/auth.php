<?php
declare(strict_types=1);

const MAX_LOGIN_FAILURES = 5;     // per IP …
const LOGIN_WINDOW_MINUTES = 15;  // … in this many minutes

function start_session(): void
{
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    session_name('mam_session');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $https,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
}

function current_user(): ?array
{
    $id = $_SESSION['uid'] ?? null;
    if (!$id) return null;
    // Read from the database on every request, so role changes and deletions apply immediately.
    return row('SELECT id, name, email, role FROM users WHERE id = ?', [$id]);
}

function is_admin(array $user): bool
{
    return ($user['role'] ?? '') === 'admin';
}

function require_admin(array $user): void
{
    if (!is_admin($user)) throw new HttpError('Hanya admin yang boleh melakukan ini.', 403);
}

function require_user(): array
{
    $user = current_user();
    if (!$user) throw new HttpError('Silakan login dulu.', 401);
    return $user;
}

/** Every state-changing request must echo the session's CSRF token in a header. */
function check_csrf(): void
{
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($sent) || !hash_equals($_SESSION['csrf'] ?? '', $sent)) {
        throw new HttpError('Sesi kedaluwarsa. Muat ulang halaman.', 419);
    }
}

function client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 0, 45);
}

// Login throttling, shared by staff login and the model portal.
function throttle_since(): string
{
    return date('Y-m-d H:i:s', time() - LOGIN_WINDOW_MINUTES * 60);
}

function throttle_check(): void
{
    $failures = (int) val('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND attempted_at > ?', [client_ip(), throttle_since()]);
    if ($failures >= MAX_LOGIN_FAILURES) {
        throw new HttpError('Terlalu banyak percobaan login. Coba lagi dalam ' . LOGIN_WINDOW_MINUTES . ' menit.', 429);
    }
}

function throttle_fail(string $email): void
{
    q('INSERT INTO login_attempts (ip, email, attempted_at) VALUES (?, ?, ?)', [client_ip(), substr($email, 0, 190), now_local()]);
}

function throttle_clear(): void
{
    q('DELETE FROM login_attempts WHERE ip = ?', [client_ip()]);
    q('DELETE FROM login_attempts WHERE attempted_at < ?', [throttle_since()]);
}

function login_user(int $id): void
{
    session_regenerate_id(true);
    $_SESSION['uid'] = $id;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function route_auth(string $method, array $seg): void
{
    $action = $seg[1] ?? '';

    if ($method === 'GET' && $action === 'me') {
        json_out([
            'user' => current_user(),
            'csrf' => $_SESSION['csrf'],
            'needsSetup' => (int) val('SELECT COUNT(*) FROM users') === 0,
        ]);
    }

    if ($method === 'POST' && $action === 'login') {
        throttle_check();
        $email = strtolower(s('email') ?? '');
        $password = (string) (body()['password'] ?? '');
        $user = $email ? row('SELECT id, password_hash FROM users WHERE email = ?', [$email]) : null;
        if (!$user || !password_verify($password, $user['password_hash'])) {
            throttle_fail($email);
            throw new HttpError('Email atau password salah.', 401);
        }
        throttle_clear();
        login_user((int) $user['id']);
        json_out(['user' => current_user(), 'csrf' => $_SESSION['csrf']]);
    }

    if ($method === 'POST' && $action === 'logout') {
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        json_out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
    }

    // First-run: create the admin account. Only works while the users table is empty.
    if ($method === 'POST' && $action === 'setup') {
        $name = s('name');
        $email = strtolower(s('email') ?? '');
        $password = (string) (body()['password'] ?? '');
        if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL)) throw new HttpError('Nama dan email yang valid wajib diisi.');
        if (strlen($password) < 8) throw new HttpError('Password minimal 8 karakter.');

        $pdo = db();
        $pdo->beginTransaction();
        if ((int) val('SELECT COUNT(*) FROM users FOR UPDATE') > 0) {
            $pdo->rollBack();
            throw new HttpError('Admin sudah dibuat. Silakan login.', 409);
        }
        $id = insert("INSERT INTO users (name, email, role, password_hash, created_at) VALUES (?, ?, 'admin', ?, ?)", [
            $name, $email, password_hash($password, PASSWORD_DEFAULT), now_local(),
        ]);
        $pdo->commit();
        login_user($id);
        json_out(['user' => current_user(), 'csrf' => $_SESSION['csrf']], 201);
    }

    throw new HttpError('Not found', 404);
}
