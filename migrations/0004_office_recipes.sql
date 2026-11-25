ALTER TABLE office.evolution_players
  DROP CONSTRAINT evolution_players_featured_check,
  ADD CONSTRAINT evolution_players_featured_check CHECK (featured IN (
    'root', 'commute', 'booth', 'lookout', 'deskpool', 'switchboard', 'mutecrew',
    'treadmill', 'clockwatch', 'lunchbreak', 'ratrace'
  ));

ALTER TABLE office.evolution_choices
  DROP CONSTRAINT evolution_choices_choice_check,
  ADD CONSTRAINT evolution_choices_choice_check CHECK (choice IN (
    'commute', 'booth', 'lookout', 'deskpool', 'switchboard', 'mutecrew',
    'treadmill', 'clockwatch', 'lunchbreak', 'ratrace'
  ));

ALTER TABLE office.evolution_discoveries
  DROP CONSTRAINT evolution_discoveries_choice_check,
  ADD CONSTRAINT evolution_discoveries_choice_check CHECK (choice IN (
    'commute', 'booth', 'lookout', 'deskpool', 'switchboard', 'mutecrew',
    'treadmill', 'clockwatch', 'lunchbreak', 'ratrace'
  ));
