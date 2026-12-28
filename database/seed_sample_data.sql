-- =====================================================================
-- Civic Plus - Optional Sample Seed Data for LOCAL TESTING ONLY
-- DO NOT run in production. Does NOT seed any admin password.
-- Note: Image files referenced below are placeholders for DB testing;
--       real uploaded images are created via the application forms.
-- =====================================================================

USE civic_plus_db;

INSERT IGNORE INTO animal_reports (
  report_id, citizen_name, mobile_number, email, animal_category, animal_type,
  description, image_path, address, latitude, longitude, status, created_at, updated_at
) VALUES
  (
    'CP-ANM-DEMO0001', 'Aarav Sharma', '9876543210', 'aarav.example@civicplus.local',
    'INJURED_ANIMAL', 'Street Dog',
    'Injured brown dog limping near the park gate, appears to have a paw injury and needs veterinary attention.',
    'demo-injured-dog.jpg', 'Gate 2, Central Community Park, Sector 14',
    28.6139390, 77.2090210, 'IN_PROGRESS',
    DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)
  ),
  (
    'CP-ANM-DEMO0002', 'Meera Nair', '9812345678', NULL,
    'STRAY_ANIMAL', 'Cattle',
    'Unattended cow obstructing evening traffic near the main junction crosswalk.',
    'demo-stray-cattle.jpg', 'MG Road Junction, Near Bus Stop 4',
    28.6200000, 77.2150000, 'PENDING',
    DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)
  );

INSERT IGNORE INTO location_reports (
  report_id, citizen_name, mobile_number, email, issue_category, issue_title,
  description, image_path, address, locality, latitude, longitude, status, created_at, updated_at
) VALUES
  (
    'CP-LOC-DEMO0001', 'Rohan Verma', '9898989898', 'rohan.example@civicplus.local',
    'POTHOLES', 'Deep pothole near school entrance',
    'Large water-filled pothole covering the left lane right outside the primary school gate, creating hazard for buses and two-wheelers.',
    'demo-pothole.jpg', '12 Green Avenue, Opposite Model School', 'Green Avenue',
    28.6095000, 77.2015000, 'RESOLVED',
    DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 12 HOUR)
  ),
  (
    'CP-LOC-DEMO0002', 'Priya Iyer', '9765432109', NULL,
    'BROKEN_STREETLIGHTS', 'Three streetlights out along walkway',
    'Three consecutive LED poles are completely dark after 7 PM, making pedestrian access unsafe.',
    'demo-streetlight.jpg', 'Lakeview Walking Track, East Block', 'Lakeview',
    28.6251000, 77.2248000, 'PENDING',
    DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY)
  );

INSERT INTO report_status_history (report_id, report_type, previous_status, new_status, changed_by, remarks, created_at)
SELECT 'CP-ANM-DEMO0001', 'ANIMAL', NULL, 'PENDING', NULL, 'Report submitted by citizen.', DATE_SUB(NOW(), INTERVAL 3 DAY)
WHERE NOT EXISTS (SELECT 1 FROM report_status_history WHERE report_id = 'CP-ANM-DEMO0001' AND new_status = 'PENDING');

INSERT INTO report_status_history (report_id, report_type, previous_status, new_status, changed_by, remarks, created_at)
SELECT 'CP-ANM-DEMO0001', 'ANIMAL', 'PENDING', 'IN_PROGRESS', NULL, 'Local animal rescue unit notified and dispatched.', DATE_SUB(NOW(), INTERVAL 1 DAY)
WHERE NOT EXISTS (SELECT 1 FROM report_status_history WHERE report_id = 'CP-ANM-DEMO0001' AND new_status = 'IN_PROGRESS');

INSERT INTO report_status_history (report_id, report_type, previous_status, new_status, changed_by, remarks, created_at)
SELECT 'CP-ANM-DEMO0002', 'ANIMAL', NULL, 'PENDING', NULL, 'Report submitted by citizen.', DATE_SUB(NOW(), INTERVAL 1 DAY)
WHERE NOT EXISTS (SELECT 1 FROM report_status_history WHERE report_id = 'CP-ANM-DEMO0002' AND new_status = 'PENDING');

INSERT INTO report_status_history (report_id, report_type, previous_status, new_status, changed_by, remarks, created_at)
SELECT 'CP-LOC-DEMO0001', 'LOCATION', NULL, 'PENDING', NULL, 'Report submitted by citizen.', DATE_SUB(NOW(), INTERVAL 5 DAY)
WHERE NOT EXISTS (SELECT 1 FROM report_status_history WHERE report_id = 'CP-LOC-DEMO0001' AND new_status = 'PENDING');

INSERT INTO report_status_history (report_id, report_type, previous_status, new_status, changed_by, remarks, created_at)
SELECT 'CP-LOC-DEMO0001', 'LOCATION', 'PENDING', 'IN_PROGRESS', NULL, 'Road maintenance crew assigned.', DATE_SUB(NOW(), INTERVAL 3 DAY)
WHERE NOT EXISTS (SELECT 1 FROM report_status_history WHERE report_id = 'CP-LOC-DEMO0001' AND new_status = 'IN_PROGRESS');

INSERT INTO report_status_history (report_id, report_type, previous_status, new_status, changed_by, remarks, created_at)
SELECT 'CP-LOC-DEMO0001', 'LOCATION', 'IN_PROGRESS', 'RESOLVED', NULL, 'Pothole patched and leveled.', DATE_SUB(NOW(), INTERVAL 12 HOUR)
WHERE NOT EXISTS (SELECT 1 FROM report_status_history WHERE report_id = 'CP-LOC-DEMO0001' AND new_status = 'RESOLVED');

INSERT INTO report_status_history (report_id, report_type, previous_status, new_status, changed_by, remarks, created_at)
SELECT 'CP-LOC-DEMO0002', 'LOCATION', NULL, 'PENDING', NULL, 'Report submitted by citizen.', DATE_SUB(NOW(), INTERVAL 2 DAY)
WHERE NOT EXISTS (SELECT 1 FROM report_status_history WHERE report_id = 'CP-LOC-DEMO0002' AND new_status = 'PENDING');

INSERT INTO contact_messages (name, email, subject, message, created_at)
SELECT 'Neha Gupta', 'neha.example@civicplus.local', 'Appreciation for quick pothole repair',
       'Thank you to the municipal team for fixing the pothole outside Model School quickly after our report.',
       DATE_SUB(NOW(), INTERVAL 6 HOUR)
WHERE NOT EXISTS (SELECT 1 FROM contact_messages WHERE subject = 'Appreciation for quick pothole repair');
