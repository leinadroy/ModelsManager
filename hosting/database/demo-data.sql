-- Optional demo data. Import after schema.sql on an empty database.
-- The admin account is not here: the app asks you to create it on first visit.

SET NAMES utf8mb4;

INSERT INTO models (name, gender, birth_date, category, height_cm, bust_cm, waist_cm, hips_cm, shoe_size, hair_color, eye_color, instagram) VALUES
('Alya Putri',    'female', '2001-04-12', 'Fashion',    175, 82, 61, 89, '39', 'Hitam',  'Coklat', '@alya.demo'),
('Raka Pratama',  'male',   '1998-09-03', 'Commercial', 185, 96, 76, 94, '43', 'Hitam',  'Hitam',  '@raka.demo'),
('Nadia Kusuma',  'female', '2003-01-27', 'Runway',     178, 80, 60, 88, '40', 'Coklat', 'Coklat', '@nadia.demo'),
('Dimas Saputra', 'male',   '2000-06-18', 'Fitness',    180, 100, 78, 95, '42', 'Hitam', 'Coklat', '@dimas.demo');

INSERT INTO clients (name, company, email, phone) VALUES
('Sarah Wijaya', 'Lumina Cosmetics', 'sarah@lumina.example', '0812-0000-0001'),
('Budi Hartono', 'Urban Threads', 'budi@urbanthreads.example', '0812-0000-0002');

-- Dates are relative to the day you import, so the dashboard has something to show.
INSERT INTO bookings (model_id, client_id, title, location, start_at, end_at, rate, status) VALUES
(1, 1, 'Photoshoot kampanye lipstik', 'Studio Kemang', CURDATE() + INTERVAL 2 DAY + INTERVAL 9 HOUR,  CURDATE() + INTERVAL 2 DAY + INTERVAL 17 HOUR, 7500000, 'confirmed'),
(3, 2, 'Lookbook koleksi baru',       'Senopati',      CURDATE() + INTERVAL 4 DAY + INTERVAL 10 HOUR, CURDATE() + INTERVAL 4 DAY + INTERVAL 15 HOUR, 5000000, 'option'),
(2, 2, 'Video iklan',                 'Bandung',       CURDATE() + INTERVAL 6 DAY + INTERVAL 8 HOUR,  CURDATE() + INTERVAL 7 DAY + INTERVAL 18 HOUR, 12000000, 'confirmed'),
(4, 1, 'Fitting',                     'Kantor klien',  CURDATE() - INTERVAL 3 DAY + INTERVAL 13 HOUR, CURDATE() - INTERVAL 3 DAY + INTERVAL 15 HOUR, 1000000, 'completed');
