<?php
declare(strict_types=1);

// Public photo: only agency-approved photos, served only while the model's portfolio is published and the model is active.

require __DIR__ . '/../api/lib/core.php';
require __DIR__ . '/../api/lib/photos.php';

try {
    $id = ctype_digit((string) ($_GET['id'] ?? '')) ? (int) $_GET['id'] : 0;
    $photo = row(
        "SELECT p.id, p.model_id, p.file_name, p.is_cover FROM model_photos p JOIN models m ON m.id = p.model_id
         WHERE p.id = ? AND p.approval = 'approved' AND m.is_public = 1 AND m.status = 'active'",
        [$id],
    );
    if (!$photo) throw new HttpError('Not found', 404);
    photo_send($photo, true);
} catch (Throwable $e) {
    http_response_code($e instanceof HttpError ? $e->status : 500);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Foto tidak tersedia.';
}
