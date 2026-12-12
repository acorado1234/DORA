-- =====================================================================
-- FOTO DE PERFIL, SOLO ADULTOS (s50-2, 12 dic 2026).
--
-- Las fotos de perfil ya existen desde el 5 dic (perfil_fotos + bucket
-- privado "perfiles", hasta 6, se ven con sesión y si las dos personas
-- son 18+; al borrar la cuenta, datos/cuenta.ts quita los archivos).
-- Lo que faltaba para el collage de caras de "Para vos": que la BASE, no
-- solo la app, impida que una cuenta que no es 18+ suba una foto
-- (docs/SEGURIDAD.md: sin rostros de menores). Hoy todo perfil confirmó
-- 18+; el día que existan cuentas de estudiante, es_adulto() decide.
--
-- De paso, un arreglo que encontró la prueba: al quitar una foto, la app
-- borra la fila y después el archivo, pero sin fila el archivo ya no se
-- "veía" y Storage no lo borraba (quedaba huérfano). Ahora la dueña
-- siempre ve los archivos de su carpeta.
--
-- Solo reemplaza tres políticas de Storage y perfil_fotos. No toca datos.
-- =====================================================================

drop policy if exists perfil_fotos_subir on public.perfil_fotos;
create policy perfil_fotos_subir on public.perfil_fotos for insert to authenticated
  with check (perfil_id = (select auth.uid()) and public.es_adulto((select auth.uid())));

drop policy if exists perfiles_archivo_subir on storage.objects;
create policy perfiles_archivo_subir on storage.objects for insert to authenticated with check (
  bucket_id = 'perfiles'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.es_adulto((select auth.uid()))
);

drop policy if exists perfiles_archivo_ver on storage.objects;
create policy perfiles_archivo_ver on storage.objects for select to authenticated using (
  bucket_id = 'perfiles'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or exists (select 1 from public.perfil_fotos f where f.ruta = name)
  )
);
