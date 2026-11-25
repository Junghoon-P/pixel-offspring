-- For the office series, run this query inside a transaction with SET LOCAL search_path TO office, public.
-- Set the optional recruitment timestamps before comparing randomized senders.
WITH bounds AS (
  SELECT EXTRACT(EPOCH FROM CURRENT_TIMESTAMP) * 1000 AS now_ms, 604800000::double precision AS week_ms,
    NULL::timestamptz AS recruit_from, NULL::timestamptz AS recruit_until
), activated AS (
  SELECT a.sender_id, p.owner_id AS guest_id, p.created_at AS activated_at
  FROM evolution_players p JOIN evolution_arrivals a ON a.guest_id=p.owner_id
  WHERE p.entry='invite' AND a.opened_at<=p.created_at
), per_host AS (
  SELECT p.owner_id,p.channel,p.arm,p.returned_at,
    opened.first_opens,opened.first_sender_replies,
    COUNT(a.guest_id) AS new_friends,
    COUNT(a.guest_id) FILTER (WHERE a.activated_at<=b.now_ms-b.week_ms) AS mature_friends,
    COUNT(a.guest_id) FILTER (WHERE a.activated_at<=b.now_ms-b.week_ms AND EXISTS (
      SELECT 1 FROM activated second WHERE second.sender_id=a.guest_id
      AND second.activated_at BETWEEN a.activated_at AND a.activated_at+b.week_ms)) AS second_generation
  FROM evolution_players p CROSS JOIN bounds b
  CROSS JOIN LATERAL (
    SELECT COUNT(*) AS first_opens, COUNT(*) FILTER (WHERE EXISTS (
      SELECT 1 FROM evolution_choices c WHERE c.sender_id=v.sender_id AND c.guest_id=v.guest_id
        AND c.created_at BETWEEN v.opened_at AND p.first_seen_at+b.week_ms
    )) AS first_sender_replies
    FROM evolution_arrivals v WHERE v.sender_id=p.owner_id
      AND v.opened_at BETWEEN p.first_seen_at AND p.first_seen_at+b.week_ms
  ) opened
  LEFT JOIN activated a ON a.sender_id=p.owner_id
    AND a.activated_at BETWEEN p.first_seen_at AND p.first_seen_at+b.week_ms
  WHERE p.entry='home' AND p.first_seen_at<=b.now_ms-b.week_ms
    AND (b.recruit_from IS NULL OR to_timestamp(p.first_seen_at/1000)>=b.recruit_from)
    AND (b.recruit_until IS NULL OR to_timestamp(p.first_seen_at/1000)<b.recruit_until)
  GROUP BY p.owner_id,p.channel,p.arm,p.returned_at,p.first_seen_at,b.week_ms,opened.first_opens,opened.first_sender_replies
), by_arm AS (
  SELECT channel,arm,COUNT(*)::int AS starters,SUM(first_opens)::int AS first_opens,
    SUM(first_sender_replies)::int AS first_sender_replies,
    ROUND(SUM(first_sender_replies)::numeric/NULLIF(SUM(first_opens),0),3) AS first_sender_reply_rate,
    SUM(new_friends)::int AS new_friends,AVG(new_friends) AS mean_friends,VAR_SAMP(new_friends) AS variance,
    SUM(mature_friends)::int AS mature_friends,SUM(second_generation)::int AS second_generation,
    ROUND(SUM(second_generation)::numeric/NULLIF(SUM(mature_friends),0),3) AS forwarding_rate,
    ROUND(COUNT(returned_at)::numeric/COUNT(*),3) AS return_rate
  FROM per_host GROUP BY channel,arm
), contrast AS (
  SELECT b.channel,100*(b.mean_friends-a.mean_friends) AS lift,
    196*sqrt(b.variance/b.starters+a.variance/a.starters) AS margin
  FROM by_arm b JOIN by_arm a ON a.channel=b.channel AND a.arm='solo'
  WHERE b.arm='together' AND b.channel IN ('kakao','instagram')
)
SELECT a.channel,a.arm,a.starters,a.first_opens,a.new_friends,ROUND(a.mean_friends,3) AS friends_per_starter,
  a.mature_friends,a.second_generation,a.forwarding_rate,a.return_rate,
  ROUND(c.lift,2) AS lift_per_100,ROUND(c.lift-c.margin,2) AS lift95_low,ROUND(c.lift+c.margin,2) AS lift95_high,
  a.first_sender_replies,a.first_sender_reply_rate
FROM by_arm a LEFT JOIN contrast c ON c.channel=a.channel AND a.arm='together'
ORDER BY a.channel,a.arm;
