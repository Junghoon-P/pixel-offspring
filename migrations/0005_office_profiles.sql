CREATE TABLE office.profiles (
  owner_id TEXT PRIMARY KEY REFERENCES public.sessions(id) ON DELETE CASCADE,
  animal TEXT NOT NULL CHECK (animal IN ('snail','meerkat','turtle','octopus','hamster')),
  answers SMALLINT[] NOT NULL CHECK (
    cardinality(answers)=5 AND array_ndims(answers)=1 AND array_lower(answers,1)=1
    AND answers <@ ARRAY[0,1,2]::smallint[]
  )
);
