<?php
declare(strict_types=1);

final class HttpError extends Exception
{
    public function __construct(string $message, public int $status = 400)
    {
        parent::__construct($message);
    }
}

function config(): array
{
    static $config;
    if ($config === null) {
        $file = __DIR__ . '/../config.php';
        if (!is_file($file)) {
            throw new HttpError('config.php belum ada. Salin api/config.sample.php menjadi api/config.php.', 500);
        }
        $config = require $file;
    }
    return $config;
}

function db(): PDO
{
    static $pdo;
    if ($pdo === null) {
        $c = config();
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $c['db_host'], $c['db_port'] ?? 3306, $c['db_name']);
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function rows(string $sql, array $params = []): array
{
    return q($sql, $params)->fetchAll();
}

function row(string $sql, array $params = []): ?array
{
    $r = q($sql, $params)->fetch();
    return $r === false ? null : $r;
}

function val(string $sql, array $params = []): mixed
{
    $v = q($sql, $params)->fetchColumn();
    return $v === false ? null : $v;
}

function insert(string $sql, array $params = []): int
{
    q($sql, $params);
    return (int) db()->lastInsertId();
}

function json_out(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** JSON request body (or form fields for multipart uploads). */
function body(): array
{
    static $body;
    if ($body === null) {
        $type = $_SERVER['CONTENT_TYPE'] ?? '';
        if (str_starts_with($type, 'application/json')) {
            $decoded = json_decode(file_get_contents('php://input') ?: '', true);
            $body = is_array($decoded) ? $decoded : [];
        } else {
            $body = $_POST;
        }
    }
    return $body;
}

/** Trimmed string field, or null when empty. */
function s(string $key): ?string
{
    $v = body()[$key] ?? null;
    if ($v === null || is_array($v)) return null;
    $t = trim((string) $v);
    return $t === '' ? null : $t;
}

/** Integer field, or null when empty. */
function n(string $key): ?int
{
    $v = s($key);
    if ($v === null) return null;
    $digits = preg_replace('/[^\d-]/', '', $v);
    return is_numeric($digits) ? (int) $digits : null;
}

/** "YYYY-MM-DDTHH:mm" (datetime-local) → "YYYY-MM-DD HH:mm:00", or null. */
function dt(?string $v): ?string
{
    if ($v === null || !preg_match('/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/', $v, $m)) return null;
    return "{$m[1]} {$m[2]}:00";
}

/** SQL expression that returns a DATETIME column as "YYYY-MM-DDTHH:mm". */
function iso(string $col, string $alias): string
{
    return "DATE_FORMAT($col, '%Y-%m-%dT%H:%i') AS $alias";
}

function now_local(): string
{
    return date('Y-m-d H:i:s');
}
