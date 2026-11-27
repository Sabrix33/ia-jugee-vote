-- L'IA JUGEE — configuration Supabase pour GitHub Pages
-- AVANT D'EXECUTER : remplacez CHANGE-ME-TO-YOUR-ADMIN-CODE-2026
-- par un code administrateur personnel (12 caractères ou plus).
-- N'inscrivez PAS ce code dans config.js ni dans GitHub.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.votes (
    id bigint generated always as identity primary key,
    option_id text not null check (option_id in ('uber', 'operator', 'engineers', 'shared', 'ai')),
    voter_id uuid not null unique,
    created_at timestamptz not null default now()
);

create table if not exists public.poll_settings (
    id smallint primary key default 1 check (id = 1),
    round_id uuid not null default gen_random_uuid(),
    voting_open boolean not null default true,
    results_visible boolean not null default false,
    admin_pin_hash text not null
);

insert into public.poll_settings (id, admin_pin_hash)
values (
    1,
    encode(extensions.digest('CHANGE-ME-TO-YOUR-ADMIN-CODE-2026', 'sha256'), 'hex')
)
on conflict (id) do update
set admin_pin_hash = excluded.admin_pin_hash;

alter table public.votes enable row level security;
alter table public.poll_settings enable row level security;
revoke all on table public.votes from anon, authenticated;
revoke all on table public.poll_settings from anon, authenticated;
grant usage on schema public to anon, authenticated;

-- Vote public : une seule réponse par identifiant de navigateur et par session.
create or replace function public.submit_vote(p_option text, p_voter_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    is_open boolean;
    inserted_id bigint;
begin
    if p_option is null or p_option not in ('uber', 'operator', 'engineers', 'shared', 'ai') then
        return jsonb_build_object('success', false, 'message', 'invalid_option');
    end if;
    if p_voter_id is null then
        return jsonb_build_object('success', false, 'message', 'invalid_voter');
    end if;

    select voting_open into is_open from public.poll_settings where id = 1;
    if coalesce(is_open, false) = false then
        return jsonb_build_object('success', false, 'message', 'voting_closed');
    end if;

    insert into public.votes (option_id, voter_id)
    values (p_option, p_voter_id)
    on conflict (voter_id) do nothing
    returning id into inserted_id;

    if inserted_id is null then
        return jsonb_build_object('success', false, 'message', 'already_voted');
    end if;

    return jsonb_build_object('success', true);
end;
$$;

-- Statut public : permet au site de savoir si le vote est ouvert.
create or replace function public.get_public_status()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
    select jsonb_build_object(
        'round_id', round_id,
        'voting_open', voting_open,
        'results_visible', results_visible
    )
    from public.poll_settings where id = 1;
$$;

-- Résultats publics uniquement après autorisation depuis le tableau organisateur.
create or replace function public.get_public_results()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
    is_visible boolean;
    total_votes bigint;
    result_rows jsonb;
begin
    select results_visible into is_visible from public.poll_settings where id = 1;
    if coalesce(is_visible, false) = false then
        return jsonb_build_object('visible', false);
    end if;

    select count(*) into total_votes from public.votes;
    select jsonb_agg(
        jsonb_build_object(
            'option_id', option_id,
            'count', vote_count,
            'percent', case when total_votes = 0 then 0 else round(vote_count * 100.0 / total_votes)::integer end
        ) order by option_order
    ) into result_rows
    from (
        select o.option_id, o.option_order, count(v.id)::bigint as vote_count
        from (values
            ('uber', 1), ('operator', 2), ('engineers', 3), ('shared', 4), ('ai', 5)
        ) as o(option_id, option_order)
        left join public.votes v on v.option_id = o.option_id
        group by o.option_id, o.option_order
    ) q;

    return jsonb_build_object('visible', true, 'total', total_votes, 'results', coalesce(result_rows, '[]'::jsonb));
end;
$$;

-- Résumé organisateur : le code est vérifié dans Postgres et n'est jamais stocké en clair.
create or replace function public.get_admin_summary(p_pin text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
    s public.poll_settings%rowtype;
    total_votes bigint;
    result_rows jsonb;
begin
    select * into s from public.poll_settings where id = 1;
    if s.id is null or s.admin_pin_hash <> encode(extensions.digest(coalesce(p_pin, ''), 'sha256'), 'hex') then
        return jsonb_build_object('success', false, 'message', 'Code administrateur incorrect.');
    end if;

    select count(*) into total_votes from public.votes;
    select jsonb_agg(
        jsonb_build_object(
            'option_id', option_id,
            'count', vote_count,
            'percent', case when total_votes = 0 then 0 else round(vote_count * 100.0 / total_votes)::integer end
        ) order by option_order
    ) into result_rows
    from (
        select o.option_id, o.option_order, count(v.id)::bigint as vote_count
        from (values
            ('uber', 1), ('operator', 2), ('engineers', 3), ('shared', 4), ('ai', 5)
        ) as o(option_id, option_order)
        left join public.votes v on v.option_id = o.option_id
        group by o.option_id, o.option_order
    ) q;

    return jsonb_build_object(
        'success', true,
        'round_id', s.round_id,
        'voting_open', s.voting_open,
        'results_visible', s.results_visible,
        'total', total_votes,
        'results', coalesce(result_rows, '[]'::jsonb)
    );
end;
$$;

-- Actions organisateur : toggle vote, révéler/masquer, ou recommencer.
create or replace function public.admin_action(p_pin text, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    current_hash text;
begin
    select admin_pin_hash into current_hash from public.poll_settings where id = 1;
    if current_hash is null or current_hash <> encode(extensions.digest(coalesce(p_pin, ''), 'sha256'), 'hex') then
        return jsonb_build_object('success', false, 'message', 'Code administrateur incorrect.');
    end if;

    if p_action = 'toggle_voting' then
        update public.poll_settings set voting_open = not voting_open where id = 1;
    elsif p_action = 'toggle_results' then
        update public.poll_settings set results_visible = not results_visible where id = 1;
    elsif p_action = 'reset' then
        delete from public.votes;
        update public.poll_settings
        set round_id = gen_random_uuid(), voting_open = true, results_visible = false
        where id = 1;
    else
        return jsonb_build_object('success', false, 'message', 'Action inconnue.');
    end if;

    return jsonb_build_object('success', true);
end;
$$;

-- Supprimer l'ancienne fonction de résultats ouverte créée par le premier essai SQL, si elle existe.
drop function if exists public.get_vote_results();

revoke all on function public.submit_vote(text, uuid) from public, anon, authenticated;
revoke all on function public.get_public_status() from public, anon, authenticated;
revoke all on function public.get_public_results() from public, anon, authenticated;
revoke all on function public.get_admin_summary(text) from public, anon, authenticated;
revoke all on function public.admin_action(text, text) from public, anon, authenticated;

grant execute on function public.submit_vote(text, uuid) to anon, authenticated;
grant execute on function public.get_public_status() to anon, authenticated;
grant execute on function public.get_public_results() to anon, authenticated;
grant execute on function public.get_admin_summary(text) to anon, authenticated;
grant execute on function public.admin_action(text, text) to anon, authenticated;

-- Vérification rapide : doit afficher un statut JSON avec voting_open=true.
select public.get_public_status();
