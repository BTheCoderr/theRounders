-- Rounders: allow locked picks from the Power Index v4 challenger (situational factors).
-- Additive only: existing rows and the other allowed models are unchanged.
alter table public.rounders_predictions drop constraint if exists rounders_predictions_model_id_check;
alter table public.rounders_predictions add constraint rounders_predictions_model_id_check
  check (model_id = any (array['rounders-v1','power-v2','rpi-v2.1','rounders-v3','ensemble','power-v3','blend-v1','gametime-v1','power-v4']));
