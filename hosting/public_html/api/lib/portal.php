<?php
declare(strict_types=1);

// Model portal: a model signs in with their own account (separate from staff) and edits
// only their own profile and photos. They never see internal notes, status, category or bookings.
// Public changes (profile fields, new photos) wait for agency approval before going public.
// Routes: portal/me, portal/login, portal/logout, portal/invite/{token}, portal/profile, portal/photos[/{id}[/cover|delete]]

const PORTAL_SESSION = 'model_account_id';

function current_model_account(): ?array
{
    $id = $_SESSION[PORTAL_SESSION] ?? null;
    if (!$id) return null;
    // Read on every request, so revoking access applies immediately.
    return row('SELECT id, model_id, email FROM model_accounts WHERE id = ?', [$id]);
}

function require_model_account(): array
{
    $account = current_model_account();
    if (!$account) throw new HttpError('Silakan login ke portal model dulu.', 401);
    return $account;
}

function login_model_account(int $accountId): void
{
    session_regenerate_id(true);
    $_SESSION[PORTAL_SESSION] = $accountId;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    q('UPDATE model_accounts SET last_login_at = ? WHERE id = ?', [now_local(), $accountId]);
}

/** What the model sees about themselves: approved profile, their pending/rejected draft, and photos with review status. */
function portal_profile(int $modelId): array
{
    $cols = implode(', ', PORTAL_FIELDS);
    $draft = profile_draft($modelId);
    return [
        'model' => row("SELECT id, $cols, slug, is_public FROM models WHERE id = ?", [$modelId]),
        'draft' => $draft ? [
            'data' => $draft['data'],
            'status' => $draft['status'],
            'review_note' => $draft['review_note'],
            'submitted_at' => $draft['submitted_at'],
        ] : null,
        'photos' => rows(
            'SELECT id, is_cover, approval, review_note FROM model_photos WHERE model_id = ? ORDER BY is_cover DESC, id',
            [$modelId],
        ),
    ];
}

function find_invite(string $token): array
{
    if (!preg_match('/^[a-f0-9]{64}$/', $token)) throw new HttpError('Link undangan tidak valid.', 404);
    $invite = row(
        'SELECT i.id, i.model_id, i.expires_at, i.used_at, m.name AS model_name
         FROM model_invites i JOIN models m ON m.id = i.model_id WHERE i.token_hash = ?',
        [hash('sha256', $token)],
    );
    if (!$invite) throw new HttpError('Link undangan tidak valid atau sudah diganti dengan link baru.', 404);
    if ($invite['used_at'] !== null) throw new HttpError('Link undangan ini sudah dipakai. Silakan login.', 410);
    if ($invite['expires_at'] < now_local()) throw new HttpError('Link undangan sudah kedaluwarsa. Minta link baru ke agensi.', 410);
    return $invite;
}

function route_portal(string $method, array $seg): void
{
    $action = $seg[1] ?? '';

    if ($method === 'GET' && $action === 'me') {
        $account = current_model_account();
        json_out([
            'account' => $account ? ['email' => $account['email']] : null,
            'csrf' => $_SESSION['csrf'],
            'agency' => config()['agency_name'] ?? 'Model Agency',
        ] + ($account ? portal_profile((int) $account['model_id']) : []));
    }

    if ($method === 'POST' && $action === 'login') {
        throttle_check();
        $email = strtolower(s('email') ?? '');
        $account = $email ? row('SELECT id, password_hash FROM model_accounts WHERE email = ?', [$email]) : null;
        if (!$account || !password_verify((string) (body()['password'] ?? ''), $account['password_hash'])) {
            throttle_fail($email);
            throw new HttpError('Email atau password salah.', 401);
        }
        throttle_clear();
        login_model_account((int) $account['id']);
        json_out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
    }

    if ($method === 'POST' && $action === 'logout') {
        unset($_SESSION[PORTAL_SESSION]);
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        json_out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
    }

    if ($action === 'invite') {
        $invite = find_invite((string) ($seg[2] ?? ''));
        $existing = row('SELECT id, email FROM model_accounts WHERE model_id = ?', [$invite['model_id']]);

        if ($method === 'GET') {
            json_out(['model_name' => $invite['model_name'], 'email' => $existing['email'] ?? null]);
        }

        if ($method === 'POST') {
            $email = strtolower(s('email') ?? '');
            $password = (string) (body()['password'] ?? '');
            if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new HttpError('Email tidak valid.');
            if (strlen($password) < 8) throw new HttpError('Password minimal 8 karakter.');
            if (val('SELECT id FROM model_accounts WHERE email = ? AND model_id <> ?', [$email, $invite['model_id']])) {
                throw new HttpError('Email ini sudah dipakai akun model lain.', 409);
            }
            $hash = password_hash($password, PASSWORD_DEFAULT);
            if ($existing) {
                // Same link also works as "reset password" for a model who already has an account.
                q('UPDATE model_accounts SET email = ?, password_hash = ? WHERE id = ?', [$email, $hash, $existing['id']]);
                $accountId = (int) $existing['id'];
            } else {
                $accountId = insert('INSERT INTO model_accounts (model_id, email, password_hash, created_at) VALUES (?, ?, ?, ?)', [
                    $invite['model_id'], $email, $hash, now_local(),
                ]);
            }
            q('UPDATE model_invites SET used_at = ? WHERE id = ?', [now_local(), $invite['id']]);
            login_model_account($accountId);
            json_out(['ok' => true, 'csrf' => $_SESSION['csrf']], 201);
        }
    }

    $account = require_model_account();
    $modelId = (int) $account['model_id'];

    if ($method === 'POST' && $action === 'profile') {
        // Private fields save now; public changes wait for agency approval (see approvals.php).
        save_portal_profile($modelId, model_input(PORTAL_FIELDS));
        json_out(portal_profile($modelId));
    }

    if ($action === 'photos') {
        $photoId = isset($seg[2]) && ctype_digit($seg[2]) ? (int) $seg[2] : null;
        $sub = $seg[3] ?? null;

        if ($method === 'POST' && $photoId === null) {
            save_uploaded_photos($modelId, 'pending'); // public only after agency approval
            json_out(portal_profile($modelId), 201);
        }
        if ($photoId !== null) {
            $photo = find_photo($photoId, $modelId); // only this model's own photos
            if ($method === 'GET' && $sub === null) photo_send($photo, false);
            if ($method === 'POST' && $sub === 'cover') {
                photo_set_cover($photo);
                json_out(portal_profile($modelId));
            }
            if ($method === 'POST' && $sub === 'delete') {
                photo_delete($photo);
                json_out(portal_profile($modelId));
            }
        }
    }

    throw new HttpError('Not found', 404);
}
