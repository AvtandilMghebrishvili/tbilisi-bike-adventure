-- Authors put their finished link on the map themselves; checked=1 once the organiser has approved it.
ALTER TABLE claims ADD COLUMN checked INTEGER NOT NULL DEFAULT 0;
ALTER TABLE claims ADD COLUMN tries INTEGER NOT NULL DEFAULT 0; -- wrong emails since tried
ALTER TABLE claims ADD COLUMN tried INTEGER NOT NULL DEFAULT 0;
UPDATE claims SET checked=1 WHERE status='live';
