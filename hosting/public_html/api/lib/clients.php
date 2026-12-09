<?php
declare(strict_types=1);

function client_input(): array
{
    $name = s('name');
    if (!$name) throw new HttpError('Nama kontak wajib diisi.');
    return [$name, s('company'), s('email'), s('phone'), s('notes')];
}

function route_clients(string $method, array $seg): void
{
    $id = isset($seg[1]) && ctype_digit($seg[1]) ? (int) $seg[1] : null;
    $action = $seg[2] ?? null;

    if ($method === 'GET' && $id === null) {
        $list = rows(
            "SELECT c.*, COUNT(b.id) AS bookings,
                    COALESCE(SUM(CASE WHEN b.status IN ('confirmed','completed') THEN b.rate END), 0) AS total
             FROM clients c LEFT JOIN bookings b ON b.client_id = c.id
             GROUP BY c.id ORDER BY COALESCE(c.company, c.name)",
        );
        foreach ($list as &$c) $c['total'] = (int) $c['total'];
        json_out($list);
    }

    if ($method === 'POST' && $id === null) {
        $newId = insert('INSERT INTO clients (name, company, email, phone, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
            ...client_input(), now_local(),
        ]);
        json_out(['id' => $newId], 201);
    }

    if ($id === null) throw new HttpError('Not found', 404);
    $client = row('SELECT * FROM clients WHERE id = ?', [$id]);
    if (!$client) throw new HttpError('Klien tidak ditemukan.', 404);

    if ($method === 'GET' && $action === null) {
        json_out([
            'client' => $client,
            'bookings' => rows(
                'SELECT b.id, b.title, b.rate, b.status, ' . iso('b.start_at', 'start_at') . ', ' . iso('b.end_at', 'end_at') . ',
                        m.name AS model_name
                 FROM bookings b JOIN models m ON m.id = b.model_id
                 WHERE b.client_id = ? ORDER BY b.start_at DESC',
                [$id],
            ),
        ]);
    }

    if ($method === 'POST' && $action === 'update') {
        q('UPDATE clients SET name = ?, company = ?, email = ?, phone = ?, notes = ? WHERE id = ?', [...client_input(), $id]);
        json_out(['id' => $id]);
    }

    if ($method === 'POST' && $action === 'delete') {
        $count = (int) val('SELECT COUNT(*) FROM bookings WHERE client_id = ?', [$id]);
        if ($count > 0) throw new HttpError("Klien ini punya $count booking. Hapus bookingnya dulu.", 409);
        q('DELETE FROM clients WHERE id = ?', [$id]);
        json_out(['ok' => true]);
    }

    throw new HttpError('Not found', 404);
}
