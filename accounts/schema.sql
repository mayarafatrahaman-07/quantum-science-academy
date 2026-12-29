-- The accounts database (Cloudflare D1, which is SQLite). An admin is never written here: see OWNER_EMAILS in worker.mjs.
CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,
  google_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  class TEXT,
  adult INTEGER CHECK (adult IN (0, 1)),
  parent_phone TEXT,
  consent TEXT CHECK (consent IN ('form', 'visit', 'call')),
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher')),
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'approved', 'blocked')),
  version INTEGER NOT NULL DEFAULT 1,
  joined INTEGER NOT NULL,
  CHECK (role <> 'teacher' OR adult = 1),
  CHECK (status <> 'approved' OR adult = 1 OR consent IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS people_status ON people (status, joined);
CREATE TABLE IF NOT EXISTS sessions (
  hash TEXT PRIMARY KEY,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  started INTEGER NOT NULL,
  ends INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_person ON sessions (person);
-- A batch opens on its first day and closes after its last day (days in India, written like 2027-03-31).
CREATE TABLE IF NOT EXISTS batches (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  exam TEXT NOT NULL CHECK (exam IN ('WB Board', 'NEET', 'JEE', 'Foundation')),
  subjects TEXT NOT NULL,
  first TEXT NOT NULL,
  last TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  CHECK (last >= first)
);
-- One student in one batch. Without a last day of their own, the student has the batch's last day.
CREATE TABLE IF NOT EXISTS students (
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  last TEXT,
  PRIMARY KEY (batch, person)
);
CREATE INDEX IF NOT EXISTS students_person ON students (person);
CREATE TABLE IF NOT EXISTS teachers (
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  PRIMARY KEY (batch, person)
);
CREATE INDEX IF NOT EXISTS teachers_person ON teachers (person);
-- A PDF or a picture, at most 1.45 MB, kept as base64 text: D1 hands out bytes as a slow list of numbers. The text is a third longer, and D1 takes 2 MB for one row. "used" is 0 until a note or a doubt holds it.
CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  person TEXT REFERENCES people (id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  used INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL,
  data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS files_person ON files (person, at);
CREATE INDEX IF NOT EXISTS files_loose ON files (used, at);
-- A note, and the batches that may open it. A note without a batch opens for nobody but an admin.
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  text TEXT NOT NULL,
  file TEXT REFERENCES files (id),
  chapter TEXT NOT NULL DEFAULT '',
  video TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS notes_file ON notes (file);
CREATE TRIGGER IF NOT EXISTS note_file_gone AFTER DELETE ON notes WHEN OLD.file IS NOT NULL BEGIN DELETE FROM files WHERE id = OLD.file; END;
CREATE TRIGGER IF NOT EXISTS note_file_new AFTER UPDATE OF file ON notes WHEN OLD.file IS NOT NULL AND OLD.file IS NOT NEW.file BEGIN DELETE FROM files WHERE id = OLD.file; END;
CREATE TABLE IF NOT EXISTS note_batches (
  note TEXT NOT NULL REFERENCES notes (id) ON DELETE CASCADE,
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  PRIMARY KEY (note, batch)
);
CREATE INDEX IF NOT EXISTS note_batches_batch ON note_batches (batch);
-- A test of one batch. "questions" is JSON: q (question), o (four answers), a (the right one, 0 to 3), w (why). The right answers never leave the server before the last day is over.
CREATE TABLE IF NOT EXISTS tests (
  id TEXT PRIMARY KEY,
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  minutes INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 240),
  right_marks INTEGER NOT NULL,
  wrong_marks INTEGER NOT NULL,
  first TEXT NOT NULL,
  last TEXT NOT NULL,
  questions TEXT NOT NULL,
  chapter TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT 'test' CHECK (kind IN ('test', 'practice')),
  source TEXT NOT NULL DEFAULT '',
  rights TEXT NOT NULL DEFAULT '',
  CHECK (last >= first)
);
CREATE INDEX IF NOT EXISTS tests_batch ON tests (batch);
-- "rights" holds only the right answers, one digit for each question ("0312"). The database writes it itself, so it always fits the questions.
-- Lists count and mark with it and need not read all the questions. It is as secret as the questions' answers.
CREATE TRIGGER IF NOT EXISTS test_rights_new AFTER INSERT ON tests BEGIN UPDATE tests SET rights = (SELECT COALESCE(group_concat(a, ''), '') FROM (SELECT json_extract(value, '$.a') AS a FROM json_each(NEW.questions) ORDER BY key)) WHERE id = NEW.id; END;
CREATE TRIGGER IF NOT EXISTS test_rights_change AFTER UPDATE OF questions ON tests BEGIN UPDATE tests SET rights = (SELECT COALESCE(group_concat(a, ''), '') FROM (SELECT json_extract(value, '$.a') AS a FROM json_each(NEW.questions) ORDER BY key)) WHERE id = NEW.id; END;
-- One try for each student. The clock runs here, not on the phone.
CREATE TABLE IF NOT EXISTS tries (
  test TEXT NOT NULL REFERENCES tests (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  started INTEGER NOT NULL,
  ends INTEGER NOT NULL,
  finished INTEGER,
  answers TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (test, person)
);
CREATE INDEX IF NOT EXISTS tries_person ON tries (person);
-- Wrong questions that a student has understood by now, so they leave the mistake book.
CREATE TABLE IF NOT EXISTS learned (
  test TEXT NOT NULL REFERENCES tests (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  question INTEGER NOT NULL,
  PRIMARY KEY (test, person, question)
);
CREATE INDEX IF NOT EXISTS learned_person ON learned (person);
-- The timetable: the same every week. "day" is 0 for Sunday, times are written like 17:30 (India).
CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  day INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
  start TEXT NOT NULL,
  ends TEXT NOT NULL,
  subject TEXT NOT NULL,
  teacher TEXT REFERENCES people (id) ON DELETE SET NULL,
  place TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '',
  CHECK (ends > start)
);
CREATE INDEX IF NOT EXISTS classes_batch ON classes (batch, day, start);
CREATE INDEX IF NOT EXISTS classes_teacher ON classes (teacher);
CREATE TABLE IF NOT EXISTS notices (
  id TEXT PRIMARY KEY,
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  person TEXT REFERENCES people (id) ON DELETE SET NULL,
  text TEXT NOT NULL,
  at INTEGER NOT NULL,
  choices TEXT NOT NULL DEFAULT '[]'
);
-- A notice with choices is a poll. One vote for one student; teachers see numbers, not names.
CREATE TABLE IF NOT EXISTS votes (
  notice TEXT NOT NULL REFERENCES notices (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  choice INTEGER NOT NULL,
  PRIMARY KEY (notice, person)
);
CREATE INDEX IF NOT EXISTS votes_person ON votes (person);
CREATE INDEX IF NOT EXISTS notices_batch ON notices (batch, at);
CREATE INDEX IF NOT EXISTS notices_person ON notices (person);
-- One line for one student on one day.
CREATE TABLE IF NOT EXISTS attendance (
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  here INTEGER NOT NULL CHECK (here IN (0, 1)),
  PRIMARY KEY (batch, person, day)
);
CREATE INDEX IF NOT EXISTS attendance_person ON attendance (person);
-- Flashcards of a chapter. "box" goes up when the student knew the card, and the card rests longer: 1, 3, 7, 14, 30 days.
CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  chapter TEXT NOT NULL,
  front TEXT NOT NULL,
  back TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cards_batch ON cards (batch);
CREATE TABLE IF NOT EXISTS card_days (
  card TEXT NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  box INTEGER NOT NULL,
  next TEXT NOT NULL,
  PRIMARY KEY (card, person)
);
CREATE INDEX IF NOT EXISTS card_days_person ON card_days (person);
-- What a student has finished or saved. For a note "question" is -1.
CREATE TABLE IF NOT EXISTS marks (
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('done', 'saved')),
  thing TEXT NOT NULL,
  question INTEGER NOT NULL DEFAULT -1,
  PRIMARY KEY (person, kind, thing, question)
);
-- The student's own plan. Nobody else can read it.
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  text TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS tasks_person ON tasks (person, day);
-- A doubt belongs to one student in one batch. Only that student, the teachers of the batch and the admins can read it.
CREATE TABLE IF NOT EXISTS doubts (
  id TEXT PRIMARY KEY,
  batch TEXT NOT NULL REFERENCES batches (id) ON DELETE CASCADE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  waits INTEGER NOT NULL DEFAULT 1,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS doubts_batch ON doubts (batch, waits, at);
CREATE INDEX IF NOT EXISTS doubts_person ON doubts (person);
CREATE TABLE IF NOT EXISTS lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doubt TEXT NOT NULL REFERENCES doubts (id) ON DELETE CASCADE,
  person TEXT REFERENCES people (id) ON DELETE SET NULL,
  staff INTEGER NOT NULL,
  text TEXT NOT NULL,
  file TEXT REFERENCES files (id),
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS lines_doubt ON lines (doubt);
CREATE INDEX IF NOT EXISTS lines_file ON lines (file);
CREATE INDEX IF NOT EXISTS lines_person ON lines (person, at);
CREATE TRIGGER IF NOT EXISTS line_file_gone AFTER DELETE ON lines WHEN OLD.file IS NOT NULL BEGIN DELETE FROM files WHERE id = OLD.file; END;
-- Who did what. Lines can be added, never changed or removed. It holds no names, so removing a person really removes them.
CREATE TABLE IF NOT EXISTS log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  actor TEXT NOT NULL,
  target TEXT NOT NULL,
  what TEXT NOT NULL,
  batch TEXT
);
CREATE TRIGGER IF NOT EXISTS log_no_change BEFORE UPDATE ON log BEGIN SELECT RAISE(ABORT, 'The log cannot be changed'); END;
CREATE TRIGGER IF NOT EXISTS log_no_delete BEFORE DELETE ON log BEGIN SELECT RAISE(ABORT, 'The log cannot be changed'); END;
