<?php
declare(strict_types=1);

// Fields staff may edit. The model portal uses PORTAL_FIELDS (no category, status or internal notes).
const MODEL_FIELDS = [
    'name', 'gender', 'birth_date', 'category', 'status', 'height_cm', 'bust_cm', 'waist_cm', 'hips_cm',
    'shoe_size', 'hair_color', 'eye_color', 'phone', 'email', 'instagram', 'bio', 'notes',
];
const PORTAL_FIELDS = [
    'name', 'gender', 'birth_date', 'height_cm', 'bust_cm', 'waist_cm', 'hips_cm',
    'shoe_size', 'hair_color', 'eye_color', 'phone', 'email', 'instagram', 'bio',
];
const INT_FIELDS = ['height_cm', 'bust_cm', 'waist_cm', 'hips_cm'];
const INVITE_DAYS = 7;

/**
 * Allowed fields that are present in the request. A field that is not sent is left unchanged
 * (an empty form field is sent as "" and clears the value).
 */
function model_input(array $fields = MODEL_FIELDS): array
{
    $values = [];
    foreach ($fields as $f) {
        if (!array_key_exists($f, body())) continue;
        $values[$f] = in_array($f, INT_FIELDS, true) ? n($f) : s($f);
    }
    if (!($values['name'] ?? null)) throw new HttpError('Nama wajib diisi.');
    if (array_key_exists('status', $values)) $values['status'] = $values['status'] === 'inactive' ? 'inactive' : 'active';
    if (($values['birth_date'] ?? null) !== null && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $values['birth_date'])) {
        throw new HttpError('Format tanggal lahir tidak valid.');
    }
    foreach (INT_FIELDS as $f) {
        if (($values[$f] ?? null) !== null && ($values[$f] < 0 || $values[$f] > 300)) throw new HttpError('Ukuran badan tidak masuk akal.');
    }
    if (($values['instagram'] ?? null) !== null) $values['instagram'] = '@' . ltrim($values['instagram'], '@ ');
    if (($values['bio'] ?? null) !== null && mb_strlen($values['bio']) > 1000) throw new HttpError('Bio maksimal 1000 karakter.');
    return $values;
}

function update_model(int $id, array $values): void
{
    $set = implode(', ', array_map(fn ($c) => "$c = ?", array_keys($values)));
    q("UPDATE models SET $set WHERE id = ?", [...array_values($values), $id]);
}

/** "Alya Putri" → "alya-putri", unique among models. */
function unique_slug(string $text, int $exceptId): string
{
    $base = strtolower(trim((string) preg_replace('/[^a-z0-9]+/i', '-', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $text) ?: $text), '-'));
    $base = substr($base !== '' ? $base : 'model', 0, 100);
    $slug = $base;
    for ($i = 2; val('SELECT id FROM models WHERE slug = ? AND id <> ?', [$slug, $exceptId]); $i++) $slug = "$base-$i";
    return $slug;
}

function route_models(string $method, array $seg, array $me): void
{
    $id = isset($seg[1]) && ctype_digit($seg[1]) ? (int) $seg[1] : null;
    $action = $seg[2] ?? null;

    if ($method === 'GET' && $id === null) {
        $where = [];
        $params = [];
        $search = trim((string) ($_GET['q'] ?? ''));
        if ($search !== '') {
            $where[] = '(m.name LIKE ? OR m.instagram LIKE ?)';
            $params[] = "%$search%";
            $params[] = "%$search%";
        }
        if (!empty($_GET['category'])) {
            $where[] = 'm.category = ?';
            $params[] = (string) $_GET['category'];
        }
        $status = $_GET['status'] ?? 'active';
        if ($status !== 'all') {
            $where[] = 'm.status = ?';
            $params[] = $status === 'inactive' ? 'inactive' : 'active';
        }
        $sql = 'SELECT m.id, m.name, m.category, m.status, m.height_cm, m.birth_date, m.instagram, m.is_public,
                  (SELECT p.id FROM model_photos p WHERE p.model_id = m.id AND p.is_cover = 1 LIMIT 1) AS cover_id
                FROM models m' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY m.name';
        json_out(rows($sql, $params));
    }

    if ($method === 'POST' && $id === null) {
        $v = model_input();
        $cols = implode(', ', array_keys($v));
        $marks = implode(', ', array_fill(0, count($v), '?'));
        $newId = insert("INSERT INTO models ($cols, created_at) VALUES ($marks, ?)", [...array_values($v), now_local()]);
        json_out(['id' => $newId], 201);
    }

    if ($id === null) throw new HttpError('Not found', 404);
    $model = row('SELECT * FROM models WHERE id = ?', [$id]);
    if (!$model) throw new HttpError('Model tidak ditemukan.', 404);

    if ($method === 'GET' && $action === null) {
        $bookings = rows(
            'SELECT b.id, b.title, b.rate, b.status, ' . iso('b.start_at', 'start_at') . ', ' . iso('b.end_at', 'end_at') . ',
                    c.name AS client_name, c.company AS client_company
             FROM bookings b JOIN clients c ON c.id = b.client_id
             WHERE b.model_id = ? ORDER BY b.start_at DESC',
            [$id],
        );
        $earned = 0;
        foreach ($bookings as $b) {
            if ($b['status'] === 'confirmed' || $b['status'] === 'completed') $earned += (int) $b['rate'];
        }
        json_out([
            'model' => $model,
            'photos' => rows('SELECT id, is_cover, approval, review_note FROM model_photos WHERE model_id = ? ORDER BY is_cover DESC, id', [$id]),
            'draft' => profile_draft($id),
            'bookings' => $bookings,
            'earned' => $earned,
            'account' => row('SELECT email, last_login_at, created_at FROM model_accounts WHERE model_id = ?', [$id]),
            'pendingInvite' => row(
                'SELECT expires_at FROM model_invites WHERE model_id = ? AND used_at IS NULL AND expires_at > ? ORDER BY id DESC LIMIT 1',
                [$id, now_local()],
            ),
        ]);
    }

    if ($method === 'POST' && $action === 'update') {
        update_model($id, model_input());
        json_out(['id' => $id]);
    }

    if ($method === 'POST' && $action === 'delete') {
        $count = (int) val('SELECT COUNT(*) FROM bookings WHERE model_id = ?', [$id]);
        if ($count > 0) {
            throw new HttpError("Model ini punya $count booking. Hapus bookingnya dulu, atau ubah status model jadi nonaktif.", 409);
        }
        $files = rows('SELECT file_name FROM model_photos WHERE model_id = ?', [$id]);
        q('DELETE FROM models WHERE id = ?', [$id]);
        $dir = upload_dir();
        foreach ($files as $f) @unlink($dir . '/' . basename($f['file_name']));
        json_out(['ok' => true]);
    }

    if ($method === 'POST' && $action === 'photos') {
        save_uploaded_photos($id);
        json_out(['ok' => true], 201);
    }

    // Public portfolio on/off, and its URL slug.
    if ($method === 'POST' && $action === 'publish') {
        $publish = !empty(body()['is_public']);
        $slug = s('slug');
        if ($slug !== null) {
            $slug = strtolower($slug);
            if (!preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $slug) || strlen($slug) > 100) {
                throw new HttpError('Alamat hanya boleh huruf kecil, angka, dan tanda minus (contoh: alya-putri).');
            }
            if (val('SELECT id FROM models WHERE slug = ? AND id <> ?', [$slug, $id])) throw new HttpError('Alamat ini sudah dipakai model lain.', 409);
        }
        $slug ??= $model['slug'] ?: unique_slug($model['name'], $id);
        if ($publish && !val("SELECT id FROM model_photos WHERE model_id = ? AND approval = 'approved' LIMIT 1", [$id])) {
            throw new HttpError('Perlu minimal satu foto yang sudah disetujui sebelum portofolio dipublikasikan.');
        }
        q('UPDATE models SET is_public = ?, slug = ? WHERE id = ?', [$publish ? 1 : 0, $slug, $id]);
        json_out(['is_public' => $publish, 'slug' => $slug]);
    }

    // One-time link the model uses to create (or reset) their portal login.
    if ($method === 'POST' && $action === 'invite') {
        $token = bin2hex(random_bytes(32));
        $expires = date('Y-m-d H:i:s', strtotime('+' . INVITE_DAYS . ' days'));
        q('DELETE FROM model_invites WHERE model_id = ? AND used_at IS NULL', [$id]); // older links stop working
        insert('INSERT INTO model_invites (model_id, token_hash, expires_at, created_by, created_at) VALUES (?, ?, ?, ?, ?)', [
            $id, hash('sha256', $token), $expires, $me['id'], now_local(),
        ]);
        json_out(['token' => $token, 'expires_at' => $expires], 201);
    }

    // Review a model's proposed profile changes: models/{id}/draft/approve|reject
    if ($action === 'draft') route_model_draft($method, $id, $seg[3] ?? null, $me);

    // Take portal access away (the model's data and photos stay).
    if ($method === 'POST' && $action === 'revoke-access') {
        q('DELETE FROM model_accounts WHERE model_id = ?', [$id]);
        q('DELETE FROM model_invites WHERE model_id = ?', [$id]);
        json_out(['ok' => true]);
    }

    throw new HttpError('Not found', 404);
}
