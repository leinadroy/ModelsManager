<?php
declare(strict_types=1);

// Public portfolio, no login needed.
//   portfolio/            → all published models
//   portfolio/?m=<slug>   → one model's portfolio
// Only published, active models are shown, and never their phone, email or birth date.

require __DIR__ . '/../api/lib/core.php';

function e(mixed $v): string
{
    return htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

$config = [];
$error = null;
$model = null;
$photos = [];
$models = [];
$slug = (string) ($_GET['m'] ?? '');

try {
    $config = config();
    date_default_timezone_set($config['timezone'] ?? 'Asia/Jakarta');
    if ($slug !== '') {
        $model = preg_match('/^[a-z0-9-]{1,120}$/', $slug) ? row(
            "SELECT id, name, category, height_cm, bust_cm, waist_cm, hips_cm, shoe_size, hair_color, eye_color, instagram, bio, slug
             FROM models WHERE slug = ? AND is_public = 1 AND status = 'active'",
            [$slug],
        ) : null;
        if ($model) {
            $photos = rows("SELECT id FROM model_photos WHERE model_id = ? AND approval = 'approved' ORDER BY is_cover DESC, id", [$model['id']]);
        } else {
            http_response_code(404);
        }
    } else {
        $models = rows(
            "SELECT m.name, m.slug, m.category, m.height_cm,
                    (SELECT p.id FROM model_photos p WHERE p.model_id = m.id AND p.approval = 'approved' ORDER BY p.is_cover DESC, p.id LIMIT 1) AS cover_id
             FROM models m WHERE m.is_public = 1 AND m.status = 'active' ORDER BY m.name",
        );
    }
} catch (Throwable $e) {
    error_log('[model-agency portfolio] ' . $e);
    http_response_code(500);
    $error = 'Halaman sedang tidak tersedia. Coba lagi nanti.';
}

$agency = $config['agency_name'] ?? 'Model Agency';
$agencyEmail = $config['agency_email'] ?? '';
$agencyWa = preg_replace('/\D/', '', (string) ($config['agency_whatsapp'] ?? ''));

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
$baseUrl = ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname($_SERVER['SCRIPT_NAME']), '/\\') . '/';

$title = $model ? "{$model['name']} — $agency" : ($slug !== '' ? "Tidak ditemukan — $agency" : "Talent — $agency");
$description = $model
    ? trim(implode(' · ', array_filter([$model['category'], $model['height_cm'] ? "{$model['height_cm']} cm" : null])) . '. ' . mb_substr((string) $model['bio'], 0, 150))
    : "Portofolio talent $agency.";
$ogImage = $model && $photos ? $baseUrl . 'photo.php?id=' . $photos[0]['id'] : null;

$stats = $model ? array_filter([
    'Tinggi' => $model['height_cm'] ? "{$model['height_cm']} cm" : null,
    'Dada' => $model['bust_cm'] ? "{$model['bust_cm']} cm" : null,
    'Pinggang' => $model['waist_cm'] ? "{$model['waist_cm']} cm" : null,
    'Pinggul' => $model['hips_cm'] ? "{$model['hips_cm']} cm" : null,
    'Sepatu' => $model['shoe_size'],
    'Rambut' => $model['hair_color'],
    'Mata' => $model['eye_color'],
]) : [];

$waText = $model ? rawurlencode("Halo $agency, saya tertarik booking {$model['name']} ({$baseUrl}?m={$model['slug']}).") : '';
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= e($title) ?></title>
  <meta name="description" content="<?= e($description) ?>">
  <meta property="og:title" content="<?= e($title) ?>">
  <meta property="og:description" content="<?= e($description) ?>">
  <meta property="og:type" content="<?= $model ? 'profile' : 'website' ?>">
  <?php if ($ogImage): ?><meta property="og:image" content="<?= e($ogImage) ?>"><?php endif ?>
  <?php if ($slug !== '' && !$model): ?><meta name="robots" content="noindex"><?php endif ?>
  <style>
    :root { --ink: #1c1917; --muted: #78716c; --line: #e7e5e4; --bg: #fafaf9; }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--ink); font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    a { color: inherit; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 20px 24px; border-bottom: 1px solid var(--line); background: #fff; }
    header .brand { font-size: 0.8rem; font-weight: 600; letter-spacing: 0.25em; text-transform: uppercase; text-decoration: none; }
    header nav a { font-size: 0.875rem; color: var(--muted); text-decoration: none; }
    main { max-width: 1120px; margin: 0 auto; padding: 32px 24px 64px; }
    h1 { font-size: clamp(2rem, 5vw, 3.25rem); font-weight: 600; letter-spacing: -0.02em; margin: 0; }
    .kicker { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: var(--muted); margin: 0 0 8px; }
    .grid { display: grid; gap: 20px; grid-template-columns: repeat(2, 1fr); margin-top: 32px; }
    @media (min-width: 720px) { .grid { grid-template-columns: repeat(3, 1fr); } }
    @media (min-width: 1024px) { .grid { grid-template-columns: repeat(4, 1fr); } }
    .card { text-decoration: none; display: block; }
    .card .ph { aspect-ratio: 3 / 4; background: var(--line); overflow: hidden; border-radius: 4px; }
    .card img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.4s; }
    .card:hover img { transform: scale(1.03); }
    .card .nm { margin-top: 10px; font-weight: 600; }
    .card .meta { font-size: 0.8rem; color: var(--muted); margin-top: 2px; }
    .profile { display: grid; gap: 40px; }
    @media (min-width: 900px) { .profile { grid-template-columns: 5fr 7fr; align-items: start; } .profile aside { position: sticky; top: 24px; } }
    .hero { aspect-ratio: 3 / 4; border-radius: 4px; overflow: hidden; background: var(--line); }
    .hero img { width: 100%; height: 100%; object-fit: cover; display: block; }
    dl.stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 16px 24px; margin: 28px 0; padding: 20px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    dl.stats dt { font-size: 0.7rem; letter-spacing: 0.15em; text-transform: uppercase; color: var(--muted); }
    dl.stats dd { margin: 4px 0 0; font-weight: 600; font-variant-numeric: tabular-nums; }
    .bio { line-height: 1.7; white-space: pre-line; color: #44403c; }
    .ig { display: inline-block; margin-top: 16px; font-size: 0.9rem; color: var(--muted); }
    .cta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
    .btn { display: inline-flex; align-items: center; padding: 12px 20px; border-radius: 999px; font-size: 0.9rem; font-weight: 500; text-decoration: none; background: var(--ink); color: #fff; }
    .btn.sec { background: #fff; color: var(--ink); border: 1px solid #d6d3d1; }
    .gallery { display: grid; gap: 12px; grid-template-columns: repeat(2, 1fr); }
    .gallery img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 4px; display: block; background: var(--line); }
    .empty { margin-top: 48px; color: var(--muted); }
    footer { text-align: center; font-size: 0.8rem; color: var(--muted); padding: 32px 24px; border-top: 1px solid var(--line); }
  </style>
</head>
<body>
  <header>
    <a class="brand" href="./"><?= e($agency) ?></a>
    <nav><a href="./">Semua talent</a></nav>
  </header>
  <main>
<?php if ($error): ?>
    <p class="empty"><?= e($error) ?></p>
<?php elseif ($model): ?>
    <div class="profile">
      <aside>
        <p class="kicker"><?= e($model['category'] ?: 'Talent') ?></p>
        <h1><?= e($model['name']) ?></h1>
        <?php if ($stats): ?>
        <dl class="stats">
          <?php foreach ($stats as $label => $value): ?>
          <div><dt><?= e($label) ?></dt><dd><?= e($value) ?></dd></div>
          <?php endforeach ?>
        </dl>
        <?php endif ?>
        <?php if ($model['bio']): ?><p class="bio"><?= e($model['bio']) ?></p><?php endif ?>
        <?php if ($model['instagram']): ?>
        <a class="ig" href="https://instagram.com/<?= e(ltrim($model['instagram'], '@')) ?>" target="_blank" rel="noopener nofollow"><?= e($model['instagram']) ?></a>
        <?php endif ?>
        <div class="cta">
          <?php if ($agencyWa): ?><a class="btn" href="https://wa.me/<?= e($agencyWa) ?>?text=<?= e($waText) ?>" target="_blank" rel="noopener">Booking via WhatsApp</a><?php endif ?>
          <?php if ($agencyEmail): ?><a class="btn <?= $agencyWa ? 'sec' : '' ?>" href="mailto:<?= e($agencyEmail) ?>?subject=<?= e(rawurlencode('Booking ' . $model['name'])) ?>">Email agensi</a><?php endif ?>
        </div>
      </aside>
      <section class="gallery">
        <?php foreach ($photos as $i => $p): ?>
        <img src="photo.php?id=<?= (int) $p['id'] ?>" alt="<?= e($model['name']) ?> — foto <?= $i + 1 ?>" <?= $i > 1 ? 'loading="lazy"' : '' ?>>
        <?php endforeach ?>
      </section>
    </div>
<?php elseif ($slug !== ''): ?>
    <h1>Portofolio tidak ditemukan</h1>
    <p class="empty">Portofolio ini tidak ada atau sedang tidak dipublikasikan. <a href="./">Lihat semua talent</a>.</p>
<?php else: ?>
    <p class="kicker"><?= e($agency) ?></p>
    <h1>Talent</h1>
    <?php if (!$models): ?>
    <p class="empty">Belum ada portofolio yang dipublikasikan.</p>
    <?php else: ?>
    <div class="grid">
      <?php foreach ($models as $m): ?>
      <a class="card" href="?m=<?= e($m['slug']) ?>">
        <div class="ph"><?php if ($m['cover_id']): ?><img src="photo.php?id=<?= (int) $m['cover_id'] ?>" alt="<?= e($m['name']) ?>" loading="lazy"><?php endif ?></div>
        <div class="nm"><?= e($m['name']) ?></div>
        <div class="meta"><?= e(implode(' · ', array_filter([$m['category'], $m['height_cm'] ? "{$m['height_cm']} cm" : null]))) ?></div>
      </a>
      <?php endforeach ?>
    </div>
    <?php endif ?>
<?php endif ?>
  </main>
  <footer>&copy; <?= date('Y') ?> <?= e($agency) ?></footer>
</body>
</html>
