<?php
// Copy this file to config.php and fill in your hosting's MySQL details.
// config.php is never sent to the browser (see .htaccess) and is not committed.

return [
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'model_agency',
    'db_user' => 'root',
    'db_pass' => '',

    // Shown on the public portfolio pages (portfolio/) as the contact for bookings.
    // Model phone numbers and emails are never shown publicly.
    'agency_name' => 'Model Agency',
    'agency_email' => 'booking@example.com',
    'agency_whatsapp' => '', // e.g. '6281234567890' (country code, digits only), or leave empty

    // Used for "today", the dashboard and the calendar.
    'timezone' => 'Asia/Jakarta',

    // Where uploaded model photos are stored. Must be writable by PHP.
    // Safer outside public_html when your hosting allows it, e.g. __DIR__ . '/../../storage/uploads'.
    'upload_dir' => __DIR__ . '/storage/uploads',

    // Show PHP error details in API responses. Keep false on a live site.
    'debug' => false,
];
