ALTER TABLE office.evolution_players
  DROP CONSTRAINT evolution_players_featured_check,
  ADD CONSTRAINT evolution_players_featured_check CHECK (featured IN (
    'root', 'commute', 'booth', 'lookout', 'deskpool', 'switchboard', 'mutecrew',
    'treadmill', 'clockwatch', 'lunchbreak', 'ratrace',
    'glassdesk', 'mailcart', 'nightdesk', 'windowwatch', 'ccscout',
    'dawnwatch', 'glassbooth', 'shellarchive', 'nightbooth', 'suctiondesk',
    'ccreply', 'nightshift', 'wallwheel', 'mailwheel', 'clockwheel',
    'stickynote', 'nightglass', 'scheduledmail'
  ));

ALTER TABLE office.evolution_choices
  DROP CONSTRAINT evolution_choices_choice_check,
  ADD CONSTRAINT evolution_choices_choice_check CHECK (choice IN (
    'commute', 'booth', 'lookout', 'deskpool', 'switchboard', 'mutecrew',
    'treadmill', 'clockwatch', 'lunchbreak', 'ratrace',
    'glassdesk', 'mailcart', 'nightdesk', 'windowwatch', 'ccscout',
    'dawnwatch', 'glassbooth', 'shellarchive', 'nightbooth', 'suctiondesk',
    'ccreply', 'nightshift', 'wallwheel', 'mailwheel', 'clockwheel',
    'stickynote', 'nightglass', 'scheduledmail'
  ));

ALTER TABLE office.evolution_discoveries
  DROP CONSTRAINT evolution_discoveries_choice_check,
  ADD CONSTRAINT evolution_discoveries_choice_check CHECK (choice IN (
    'commute', 'booth', 'lookout', 'deskpool', 'switchboard', 'mutecrew',
    'treadmill', 'clockwatch', 'lunchbreak', 'ratrace',
    'glassdesk', 'mailcart', 'nightdesk', 'windowwatch', 'ccscout',
    'dawnwatch', 'glassbooth', 'shellarchive', 'nightbooth', 'suctiondesk',
    'ccreply', 'nightshift', 'wallwheel', 'mailwheel', 'clockwheel',
    'stickynote', 'nightglass', 'scheduledmail'
  ));

ALTER TABLE office.profiles
  DROP CONSTRAINT profiles_animal_check,
  ADD CONSTRAINT profiles_animal_check CHECK (animal IN ('snail','meerkat','turtle','octopus','hamster','gecko','squirrel','owl')),
  DROP CONSTRAINT profiles_answers_check,
  ADD CONSTRAINT profiles_answers_check CHECK (
    cardinality(answers)=5 AND array_ndims(answers)=1 AND array_lower(answers,1)=1
    AND answers <@ ARRAY[0,1,2,3,4]::smallint[]
  );
