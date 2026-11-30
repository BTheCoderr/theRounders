-- Game-Time Pick challenger (locked 10-75 minutes before start) and ESPN injury reports for every sport.
alter table public.rounders_predictions drop constraint if exists rounders_predictions_model_id_check;
alter table public.rounders_predictions add constraint rounders_predictions_model_id_check
  check (model_id = any (array['rounders-v1','power-v2','rpi-v2.1','rounders-v3','ensemble','power-v3','blend-v1','gametime-v1']));
alter table public.rounders_injury_reports drop constraint if exists rounders_injury_reports_sport_check;
alter table public.rounders_injury_reports add constraint rounders_injury_reports_sport_check
  check (sport in ('NBA','NFL','NCAAM','NCAAF','NHL','MLB'));
