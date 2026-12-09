<?php
declare(strict_types=1);

const BOOKING_STATUSES = ['option', 'confirmed', 'completed', 'cancelled'];

function booking_select(): string
{
    return 'SELECT b.id, b.model_id, b.client_id, b.title, b.location, b.rate, b.status, b.notes, '
        . iso('b.start_at', 'start_at') . ', ' . iso('b.end_at', 'end_at') . ',
           m.name AS model_name, c.name AS client_name, c.company AS client_company
         FROM bookings b JOIN models m ON m.id = b.model_id JOIN clients c ON c.id = b.client_id';
}

function booking_input(?int $selfId): array
{
    $modelId = n('model_id');
    $clientId = n('client_id');
    $title = s('title');
    $start = dt(s('start_at'));
    $end = dt(s('end_at'));
    $status = in_array(s('status'), BOOKING_STATUSES, true) ? s('status') : 'option';
    $rate = n('rate') ?? 0;

    if (!$modelId || !val('SELECT id FROM models WHERE id = ?', [$modelId])) throw new HttpError('Pilih model.');
    if (!$clientId || !val('SELECT id FROM clients WHERE id = ?', [$clientId])) throw new HttpError('Pilih klien.');
    if (!$title) throw new HttpError('Judul job wajib diisi.');
    if (!$start || !$end) throw new HttpError('Waktu mulai dan selesai wajib diisi.');
    if ($end <= $start) throw new HttpError('Waktu selesai harus setelah waktu mulai.');
    if ($rate < 0) throw new HttpError('Fee tidak boleh negatif.');

    // Double-booking check: an active booking may not overlap another active booking
    // for the same model unless the user explicitly allows it.
    $allow = !empty(body()['allow_overlap']);
    if (($status === 'option' || $status === 'confirmed') && !$allow) {
        $clashes = rows(
            "SELECT title, status, " . iso('start_at', 'start_at') . ", " . iso('end_at', 'end_at') . " FROM bookings
             WHERE model_id = ? AND status IN ('option','confirmed') AND start_at < ? AND end_at > ? AND id <> ?",
            [$modelId, $end, $start, $selfId ?? 0],
        );
        if ($clashes) {
            $list = implode(', ', array_map(
                fn ($c) => "\"{$c['title']}\" (" . str_replace('T', ' ', $c['start_at']) . ' – ' . str_replace('T', ' ', $c['end_at']) . ", {$c['status']})",
                $clashes,
            ));
            throw new HttpError("Bentrok jadwal dengan $list. Centang \"Izinkan bentrok\" kalau memang disengaja.", 409);
        }
    }

    return [$modelId, $clientId, $title, s('location'), $start, $end, $rate, $status, s('notes')];
}

function route_bookings(string $method, array $seg): void
{
    $sub = $seg[1] ?? null;
    $id = $sub !== null && ctype_digit($sub) ? (int) $sub : null;
    $action = $seg[2] ?? null;

    // Lists for the booking form's dropdowns.
    if ($method === 'GET' && $sub === 'options') {
        $include = (int) ($_GET['model'] ?? 0);
        json_out([
            'models' => rows("SELECT id, name FROM models WHERE status = 'active' OR id = ? ORDER BY name", [$include]),
            'clients' => rows('SELECT id, name, company FROM clients ORDER BY COALESCE(company, name)'),
        ]);
    }

    if ($method === 'GET' && $sub === null) {
        $where = [];
        $params = [];
        $status = $_GET['status'] ?? '';
        if (in_array($status, BOOKING_STATUSES, true)) {
            $where[] = 'b.status = ?';
            $params[] = $status;
        }
        $when = $_GET['when'] ?? 'upcoming';
        if ($when === 'upcoming') {
            $where[] = 'b.end_at >= ?';
            $params[] = now_local();
        } elseif ($when === 'past') {
            $where[] = 'b.end_at < ?';
            $params[] = now_local();
        }
        $order = $when === 'upcoming' ? 'ASC' : 'DESC';
        json_out(rows(booking_select() . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . " ORDER BY b.start_at $order", $params));
    }

    if ($method === 'POST' && $sub === null) {
        $newId = insert(
            'INSERT INTO bookings (model_id, client_id, title, location, start_at, end_at, rate, status, notes, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [...booking_input(null), now_local()],
        );
        json_out(['id' => $newId], 201);
    }

    if ($id === null) throw new HttpError('Not found', 404);
    $booking = row(booking_select() . ' WHERE b.id = ?', [$id]);
    if (!$booking) throw new HttpError('Booking tidak ditemukan.', 404);

    if ($method === 'GET' && $action === null) json_out($booking);

    if ($method === 'POST' && $action === 'update') {
        q(
            'UPDATE bookings SET model_id = ?, client_id = ?, title = ?, location = ?, start_at = ?, end_at = ?, rate = ?, status = ?, notes = ?
             WHERE id = ?',
            [...booking_input($id), $id],
        );
        json_out(['id' => $id]);
    }

    if ($method === 'POST' && $action === 'delete') {
        q('DELETE FROM bookings WHERE id = ?', [$id]);
        json_out(['ok' => true]);
    }

    throw new HttpError('Not found', 404);
}

function route_dashboard(): void
{
    $now = now_local();
    $monthStart = date('Y-m-01 00:00:00');
    $monthEnd = date('Y-m-01 00:00:00', strtotime('first day of next month'));
    $weekEnd = date('Y-m-d 00:00:00', strtotime('+8 days'));

    $month = row(
        "SELECT COUNT(*) AS n, COALESCE(SUM(CASE WHEN status IN ('confirmed','completed') THEN rate END), 0) AS revenue
         FROM bookings WHERE start_at >= ? AND start_at < ? AND status <> 'cancelled'",
        [$monthStart, $monthEnd],
    );

    json_out([
        'today' => date('Y-m-d'),
        'activeModels' => (int) val("SELECT COUNT(*) FROM models WHERE status = 'active'"),
        'clients' => (int) val('SELECT COUNT(*) FROM clients'),
        'monthBookings' => (int) $month['n'],
        'monthRevenue' => (int) $month['revenue'],
        'pendingApprovals' => count(pending_approvals()),
        'pendingOptions' => (int) val("SELECT COUNT(*) FROM bookings WHERE status = 'option' AND end_at >= ?", [$now]),
        'upcoming' => rows(
            booking_select() . " WHERE b.end_at >= ? AND b.start_at < ? AND b.status IN ('option','confirmed') ORDER BY b.start_at",
            [$now, $weekEnd],
        ),
    ]);
}

function route_calendar(): void
{
    $m = preg_match('/^\d{4}-\d{2}$/', (string) ($_GET['m'] ?? '')) ? $_GET['m'] : date('Y-m');
    $model = ctype_digit((string) ($_GET['model'] ?? '')) ? (int) $_GET['model'] : null;
    $from = (string) ($_GET['from'] ?? '');
    $to = (string) ($_GET['to'] ?? '');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
        $from = "$m-01";
        $to = date('Y-m-d', strtotime("$m-01 +1 month"));
    }

    $sql = booking_select() . ' WHERE b.start_at < ? AND b.end_at >= ?';
    $params = ["$to 00:00:00", "$from 00:00:00"];
    if ($model) {
        $sql .= ' AND b.model_id = ?';
        $params[] = $model;
    }
    json_out([
        'today' => date('Y-m-d'),
        'bookings' => rows("$sql ORDER BY b.start_at", $params),
        'models' => rows("SELECT id, name FROM models WHERE status = 'active' ORDER BY name"),
    ]);
}
