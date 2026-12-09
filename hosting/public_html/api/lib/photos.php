<?php
declare(strict_types=1);

// Photo storage shared by the staff app, the model portal and the public portfolio.

const PHOTO_TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
const PHOTO_MAX_BYTES = 8 * 1024 * 1024;

function upload_dir(): string
{
    $dir = config()['upload_dir'];
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) throw new HttpError('Folder upload tidak bisa dibuat.', 500);
    return rtrim($dir, '/\\');
}

/** Turn PHP's $_FILES['x'] (single or multiple) into a list of files. */
function normalize_files(?array $f): array
{
    if (!$f || !isset($f['name'])) return [];
    if (!is_array($f['name'])) return $f['error'] === UPLOAD_ERR_NO_FILE ? [] : [$f];
    $out = [];
    foreach ($f['name'] as $i => $name) {
        if ($f['error'][$i] === UPLOAD_ERR_NO_FILE) continue;
        $out[] = ['name' => $name, 'tmp_name' => $f['tmp_name'][$i], 'size' => $f['size'][$i], 'error' => $f['error'][$i]];
    }
    return $out;
}

/**
 * Validates and stores the request's `photos[]` files for a model. The first photo becomes the cover.
 * $approval: "approved" for staff uploads, "pending" for uploads from the model portal.
 */
function save_uploaded_photos(int $modelId, string $approval = 'approved'): void
{
    $files = normalize_files($_FILES['photos'] ?? null);
    if (!$files) throw new HttpError('Pilih minimal satu foto (maks. 8 MB per foto).');
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    foreach ($files as $f) {
        if ($f['error'] === UPLOAD_ERR_INI_SIZE || $f['error'] === UPLOAD_ERR_FORM_SIZE || $f['size'] > PHOTO_MAX_BYTES) {
            throw new HttpError("{$f['name']}: maksimal 8 MB per foto.");
        }
        if ($f['error'] !== UPLOAD_ERR_OK) throw new HttpError("{$f['name']}: upload gagal.");
        // Check the real file content, not the browser-supplied type.
        if (!isset(PHOTO_TYPES[$finfo->file($f['tmp_name'])])) throw new HttpError("{$f['name']}: hanya JPG, PNG, atau WebP.");
    }

    $dir = upload_dir();
    $hasCover = (bool) val('SELECT id FROM model_photos WHERE model_id = ? AND is_cover = 1 LIMIT 1', [$modelId]);
    foreach ($files as $f) {
        $fileName = bin2hex(random_bytes(16)) . '.' . PHOTO_TYPES[$finfo->file($f['tmp_name'])];
        if (!move_uploaded_file($f['tmp_name'], "$dir/$fileName")) throw new HttpError('Foto gagal disimpan.', 500);
        insert('INSERT INTO model_photos (model_id, file_name, is_cover, approval, created_at) VALUES (?, ?, ?, ?, ?)', [
            $modelId, $fileName, $hasCover ? 0 : 1, $approval, now_local(),
        ]);
        $hasCover = true;
    }
}

function find_photo(int $photoId, ?int $modelId = null): array
{
    $photo = row('SELECT id, model_id, file_name, is_cover, approval FROM model_photos WHERE id = ?', [$photoId]);
    if (!$photo || ($modelId !== null && (int) $photo['model_id'] !== $modelId)) throw new HttpError('Foto tidak ditemukan.', 404);
    return $photo;
}

function photo_set_cover(array $photo): void
{
    q('UPDATE model_photos SET is_cover = (id = ?) WHERE model_id = ?', [$photo['id'], $photo['model_id']]);
}

function photo_delete(array $photo): void
{
    q('DELETE FROM model_photos WHERE id = ?', [$photo['id']]);
    @unlink(upload_dir() . '/' . basename($photo['file_name']));
    if ((int) $photo['is_cover'] === 1) {
        $next = val('SELECT id FROM model_photos WHERE model_id = ? ORDER BY id LIMIT 1', [$photo['model_id']]);
        if ($next) q('UPDATE model_photos SET is_cover = 1 WHERE id = ?', [$next]);
    }
}

function photo_send(array $photo, bool $public): never
{
    $path = upload_dir() . '/' . basename($photo['file_name']);
    if (!is_file($path)) throw new HttpError('File foto hilang.', 404);
    $types = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
    header('Content-Type: ' . ($types[pathinfo($path, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
    header('Content-Length: ' . filesize($path));
    // Public portfolio photos: short cache, so "Sembunyikan dari publik" takes effect within minutes.
    // Private ones are cached only by the signed-in browser.
    header('Cache-Control: ' . ($public ? 'public, max-age=300' : 'private, max-age=31536000, immutable'));
    header('X-Content-Type-Options: nosniff');
    readfile($path);
    exit;
}

/** Staff photo routes: photos/{id}, photos/{id}/cover, photos/{id}/delete, photos/{id}/approve, photos/{id}/reject */
function route_photos(string $method, array $seg): void
{
    $photo = find_photo(isset($seg[1]) && ctype_digit($seg[1]) ? (int) $seg[1] : 0);
    $action = $seg[2] ?? null;

    if ($method === 'GET' && $action === null) photo_send($photo, false);
    if ($method === 'POST' && $action === 'cover') {
        photo_set_cover($photo);
        json_out(['ok' => true]);
    }
    if ($method === 'POST' && $action === 'delete') {
        photo_delete($photo);
        json_out(['ok' => true]);
    }
    if ($method === 'POST' && $action === 'approve') {
        q("UPDATE model_photos SET approval = 'approved', review_note = NULL WHERE id = ?", [$photo['id']]);
        json_out(['ok' => true]);
    }
    if ($method === 'POST' && $action === 'reject') {
        $note = s('note');
        if ($note !== null && mb_strlen($note) > 255) throw new HttpError('Alasan maksimal 255 karakter.');
        q("UPDATE model_photos SET approval = 'rejected', review_note = ? WHERE id = ?", [$note, $photo['id']]);
        json_out(['ok' => true]);
    }
    throw new HttpError('Not found', 404);
}
