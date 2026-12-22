-- Private edit link for realtor welcome pages. Reuses bth_card_tokens (id = 'realtor-<agent id>').
-- Issue a link with: select bth_card_issue('<admin pin>', 'realtor-naomi');
create or replace function public.realtor_save(p_id text, p_token text, p_updates jsonb)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v jsonb; safe jsonb := '{}'::jsonb; k text;
begin
  if p_id !~ '^[a-z0-9-]{1,40}$' then return false; end if;
  if not exists (select 1 from bth_card_tokens where id = 'realtor-' || p_id and token = p_token and p_token is not null and p_token <> '') then return false; end if;
  foreach k in array array['phone','email','about','photo','logo','home','systems','extra','picks','handover'] loop
    if p_updates ? k then safe := safe || jsonb_build_object(k, p_updates -> k); end if;
  end loop;
  if length(safe::text) > 600000 then return false; end if;
  select data into v from bth_content where key = 'realtors' for update;
  if v is null or (v -> 'agents' -> p_id) is null then return false; end if;
  -- edit access ends 7 days after handover (handover is stored in milliseconds)
  if coalesce((v -> 'agents' -> p_id ->> 'handover')::numeric, 0) > 0
     and extract(epoch from now()) * 1000 > (v -> 'agents' -> p_id ->> 'handover')::numeric + 7 * 86400000 then return false; end if;
  if safe ? 'logo' then safe := (safe - 'logo') || jsonb_build_object('_logo', safe -> 'logo'); end if;
  v := jsonb_set(v, array['agents', p_id], (v -> 'agents' -> p_id) || safe);
  update bth_content set data = v, updated_at = now() where key = 'realtors';
  return true;
end $$;
grant execute on function public.realtor_save(text, text, jsonb) to anon;
