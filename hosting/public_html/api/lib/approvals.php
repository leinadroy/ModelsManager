<?php
declare(strict_types=1);

// Agency approval for changes made in the model portal.
// - Public profile fields go into a draft until staff approve them; the public page keeps the approved values.
// - Private fields (never shown publicly) are saved straight away.
// - Photos a model uploads start as "pending"; only approved photos are public.

const PUBLIC_PROFILE_FIELDS = [
    'name', 'bio', 'instagram', 'height_cm', 'bust_cm', 'waist_cm', 'hips_cm', 'shoe_size', 'hair_color', 'eye_color',
];
const PRIVATE_PORTAL_FIELDS = ['gender', 'birth_date', 'phone', 'email'];

function same_value(mixed $a, mixed $b): bool
{
    return (string) ($a ?? '') === (string) ($b ?? '');
}

/** The model's draft (proposed values only for fields that differ from the approved profile), or null. */
function profile_draft(int $modelId): ?array
{
    $d = row('SELECT data, status, review_note, submitted_at, reviewed_at FROM model_profile_drafts WHERE model_id = ?', [$modelId]);
    if (!$d) return null;
    $d['data'] = json_decode($d['data'], true) ?: [];
    return $d;
}

/**
 * Saves a model's portal edit: private fields now, changed public fields as a pending draft.
 * Re-submitting replaces the previous draft; submitting the approved values again withdraws it.
 */
function save_portal_profile(int $modelId, array $values): void
{
    $private = array_intersect_key($values, array_flip(PRIVATE_PORTAL_FIELDS));
    if ($private) update_model($modelId, $private);

    $public = array_intersect_key($values, array_flip(PUBLIC_PROFILE_FIELDS));
    if (!$public) return;
    $current = row('SELECT ' . implode(', ', array_keys($public)) . ' FROM models WHERE id = ?', [$modelId]);
    $changed = array_filter($public, fn ($v, $k) => !same_value($v, $current[$k]), ARRAY_FILTER_USE_BOTH);

    if (!$changed) {
        q('DELETE FROM model_profile_drafts WHERE model_id = ?', [$modelId]);
        return;
    }
    q(
        "INSERT INTO model_profile_drafts (model_id, data, status, review_note, submitted_at, reviewed_at, reviewed_by)
         VALUES (?, ?, 'pending', NULL, ?, NULL, NULL)
         ON DUPLICATE KEY UPDATE data = VALUES(data), status = 'pending', review_note = NULL,
                                 submitted_at = VALUES(submitted_at), reviewed_at = NULL, reviewed_by = NULL",
        [$modelId, json_encode($changed, JSON_UNESCAPED_UNICODE), now_local()],
    );
}

/** Staff routes: models/{id}/draft/approve, models/{id}/draft/reject */
function route_model_draft(string $method, int $modelId, ?string $action, array $me): void
{
    $draft = profile_draft($modelId);
    if (!$draft || $draft['status'] !== 'pending') throw new HttpError('Tidak ada perubahan yang menunggu persetujuan.', 404);

    if ($method === 'POST' && $action === 'approve') {
        // Only public fields can ever be in a draft, but filter again rather than trust stored data.
        $values = array_intersect_key($draft['data'], array_flip(PUBLIC_PROFILE_FIELDS));
        if (array_key_exists('name', $values) && !$values['name']) throw new HttpError('Nama di perubahan ini kosong.');
        $pdo = db();
        $pdo->beginTransaction();
        if ($values) update_model($modelId, $values);
        q('DELETE FROM model_profile_drafts WHERE model_id = ?', [$modelId]);
        $pdo->commit();
        json_out(['ok' => true]);
    }

    if ($method === 'POST' && $action === 'reject') {
        $note = s('note');
        if ($note !== null && mb_strlen($note) > 500) throw new HttpError('Alasan maksimal 500 karakter.');
        q(
            "UPDATE model_profile_drafts SET status = 'rejected', review_note = ?, reviewed_at = ?, reviewed_by = ? WHERE model_id = ?",
            [$note, now_local(), $me['id'], $modelId],
        );
        json_out(['ok' => true]);
    }

    throw new HttpError('Not found', 404);
}

/** Models that have a pending profile draft and/or pending photos. */
function pending_approvals(): array
{
    return rows(
        "SELECT m.id, m.name, d.submitted_at,
                (SELECT COUNT(*) FROM model_photos p WHERE p.model_id = m.id AND p.approval = 'pending') AS pending_photos,
                (SELECT p.id FROM model_photos p WHERE p.model_id = m.id ORDER BY p.is_cover DESC, p.id LIMIT 1) AS cover_id
         FROM models m
         LEFT JOIN model_profile_drafts d ON d.model_id = m.id AND d.status = 'pending'
         WHERE d.model_id IS NOT NULL
            OR EXISTS (SELECT 1 FROM model_photos p WHERE p.model_id = m.id AND p.approval = 'pending')
         ORDER BY COALESCE(d.submitted_at, m.name)",
    );
}

function route_approvals(string $method): void
{
    if ($method !== 'GET') throw new HttpError('Not found', 404);
    $list = pending_approvals();
    foreach ($list as &$r) $r['pending_photos'] = (int) $r['pending_photos'];
    json_out($list);
}
