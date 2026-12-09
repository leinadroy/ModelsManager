<?php
declare(strict_types=1);

// Staff accounts.
// - admin: manages every account and sets roles.
// - staff: can only view and edit their own account (name, email, password).
// There must always be at least one admin.

const MIN_PASSWORD = 8;
const ROLES = ['admin', 'staff'];

function user_fields(): array
{
    $name = s('name');
    $email = strtolower(s('email') ?? '');
    if (!$name) throw new HttpError('Nama wajib diisi.');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new HttpError('Email tidak valid.');
    return [$name, $email];
}

function role_field(): string
{
    $role = s('role');
    if (!in_array($role, ROLES, true)) throw new HttpError('Pilih role: admin atau staf.');
    return $role;
}

function new_password(): ?string
{
    $password = (string) (body()['password'] ?? '');
    if ($password === '') return null;
    if (strlen($password) < MIN_PASSWORD) throw new HttpError('Password minimal ' . MIN_PASSWORD . ' karakter.');
    return password_hash($password, PASSWORD_DEFAULT);
}

function ensure_email_free(string $email, int $exceptId = 0): void
{
    if (val('SELECT id FROM users WHERE email = ? AND id <> ?', [$email, $exceptId])) {
        throw new HttpError('Email ini sudah dipakai staf lain.', 409);
    }
}

function admin_count(): int
{
    return (int) val("SELECT COUNT(*) FROM users WHERE role = 'admin'");
}

function route_users(string $method, array $seg, array $me): void
{
    $id = isset($seg[1]) && ctype_digit($seg[1]) ? (int) $seg[1] : null;
    $action = $seg[2] ?? null;
    $admin = is_admin($me);

    if ($method === 'GET' && $id === null) {
        require_admin($me);
        json_out(rows('SELECT id, name, email, role, created_at FROM users ORDER BY role, name'));
    }

    if ($method === 'POST' && $id === null) {
        require_admin($me);
        [$name, $email] = user_fields();
        $role = role_field();
        $hash = new_password();
        if (!$hash) throw new HttpError('Password wajib diisi untuk staf baru.');
        ensure_email_free($email);
        $newId = insert('INSERT INTO users (name, email, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)', [
            $name, $email, $role, $hash, now_local(),
        ]);
        json_out(['id' => $newId], 201);
    }

    if ($id === null) throw new HttpError('Not found', 404);
    $isMe = $id === (int) $me['id'];
    // Staff may only touch their own account. Answer 404 rather than 403 so they can't probe other ids.
    if (!$admin && !$isMe) throw new HttpError('Staf tidak ditemukan.', 404);

    $user = row('SELECT id, name, email, role, password_hash, created_at FROM users WHERE id = ?', [$id]);
    if (!$user) throw new HttpError('Staf tidak ditemukan.', 404);

    if ($method === 'GET' && $action === null) {
        unset($user['password_hash']);
        json_out($user + ['is_me' => $isMe, 'can_set_role' => $admin && !$isMe]);
    }

    if ($method === 'POST' && $action === 'update') {
        [$name, $email] = user_fields();
        $hash = new_password();
        // Changing your own password needs the current one, so an unattended open session can't lock you out.
        if ($hash && $isMe && !password_verify((string) (body()['current_password'] ?? ''), $user['password_hash'])) {
            throw new HttpError('Password saat ini salah.');
        }

        // Only admins set roles, and never their own (so an admin can't lock themselves out by mistake).
        $role = $user['role'];
        if ($admin && !$isMe) {
            $role = role_field();
            if ($user['role'] === 'admin' && $role !== 'admin' && admin_count() <= 1) {
                throw new HttpError('Minimal harus ada satu admin.', 409);
            }
        }

        ensure_email_free($email, $id);
        q('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?', [$name, $email, $role, $id]);
        if ($hash) q('UPDATE users SET password_hash = ? WHERE id = ?', [$hash, $id]);
        json_out(['id' => $id, 'user' => $isMe ? current_user() : null]);
    }

    if ($method === 'POST' && $action === 'delete') {
        require_admin($me);
        if ($isMe) throw new HttpError('Kamu tidak bisa menghapus akunmu sendiri.', 409);
        if ($user['role'] === 'admin' && admin_count() <= 1) throw new HttpError('Minimal harus ada satu admin.', 409);
        q('DELETE FROM users WHERE id = ?', [$id]);
        json_out(['ok' => true]);
    }

    throw new HttpError('Not found', 404);
}
