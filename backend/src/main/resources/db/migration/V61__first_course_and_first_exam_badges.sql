-- Two system badges for a member's firsts: the first course finished, the first exam sat.
INSERT INTO badges (code, name, description, icon, system) VALUES
    ('FIRST_COURSE', 'Premier cours', 'A terminé son premier cours LesCracks.', 'book-open', TRUE),
    ('FIRST_EXAM', 'Premier examen', 'A passé son premier examen LesCracks.', 'rocket', TRUE);
