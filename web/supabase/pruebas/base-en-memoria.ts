/**
 * BASE EN MEMORIA: arma un Postgres en memoria (PGlite) con lo mínimo de Supabase
 * (roles, auth.users, auth.uid(), storage) y le corre todas las migraciones en orden.
 * La usan las pruebas de supabase/pruebas/ para probar la base real sin tocar la de verdad.
 */
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const MIGRACIONES = join(__dirname, '..', 'migrations');

export const SIMULACION_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  create schema storage;
  create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text not null, owner uuid default auth.uid(), unique (bucket_id, name));
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as
    $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema storage to anon, authenticated;
  grant select, insert, delete on storage.objects to authenticated;
`;

/** Un Postgres en memoria con todas las migraciones corridas, como la base real. */
export async function baseConTodasLasMigraciones(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SIMULACION_SUPABASE);
  for (const archivo of readdirSync(MIGRACIONES).sort()) {
    await db.exec(readFileSync(join(MIGRACIONES, archivo), 'utf8'));
  }
  return db;
}
