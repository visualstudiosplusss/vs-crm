-- Templates to begin with. The first is how every project went until now.
INSERT INTO "templates" ("id", "name", "setup") VALUES
  (gen_random_uuid(), 'Video production', '{"steps": ["proposal", "approval", "shooting", "editing"], "names": {}, "columns": ["To do", "Rough cut", "Client review", "Final cut", "Final approval", "Published"], "deliver": ["Commercial", "Video", "Reel", "Photos"]}'),
  (gen_random_uuid(), 'Web development', '{"steps": ["proposal", "approval", "editing"], "names": {"editing": "Building", "published": "Launched"}, "columns": ["To do", "In progress", "Testing", "Client review", "Live"], "deliver": ["Page", "Feature", "Fix"]}'),
  (gen_random_uuid(), 'Design', '{"steps": ["proposal", "approval", "editing"], "names": {"editing": "Designing", "published": "Delivered"}, "columns": ["To do", "Draft", "Client review", "Delivered"], "deliver": ["Logo", "Poster", "Social post"]}'),
  (gen_random_uuid(), 'Blank', '{"steps": ["editing"], "names": {"editing": "Working", "published": "Done"}, "columns": ["To do", "In progress", "Done"], "deliver": []}')
ON CONFLICT DO NOTHING;
