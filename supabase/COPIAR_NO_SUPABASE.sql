-- ============================================================
-- SINCRONIZACAO EM NUVEM - FAMILIA EM FOCO (family_sync)
-- Cole no SQL Editor do Supabase e clique em RUN.
-- ATENCAO: o app esta com a nuvem PAUSADA (backup manual). Este script
-- existe pra quando o sync voltar COM conta verificada: cada familia
-- so le/escreve a propria linha (e-mail do JWT = family_email).
-- Nunca usar USING (true): isso libera a tabela inteira pra qualquer
-- pessoa com a chave anonima publica.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.family_sync (
    family_email TEXT PRIMARY KEY,
    data JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.family_sync ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura sync" ON public.family_sync;
CREATE POLICY "Permitir leitura sync" ON public.family_sync
    FOR SELECT TO authenticated
    USING ((auth.jwt() ->> 'email') = family_email);

DROP POLICY IF EXISTS "Permitir salvar sync" ON public.family_sync;
DROP POLICY IF EXISTS "Permitir inserir sync" ON public.family_sync;
CREATE POLICY "Permitir inserir sync" ON public.family_sync
    FOR INSERT TO authenticated
    WITH CHECK ((auth.jwt() ->> 'email') = family_email);

DROP POLICY IF EXISTS "Permitir atualizar sync" ON public.family_sync;
CREATE POLICY "Permitir atualizar sync" ON public.family_sync
    FOR UPDATE TO authenticated
    USING ((auth.jwt() ->> 'email') = family_email)
    WITH CHECK ((auth.jwt() ->> 'email') = family_email);

DROP POLICY IF EXISTS "Permitir apagar sync" ON public.family_sync;
CREATE POLICY "Permitir apagar sync" ON public.family_sync
    FOR DELETE TO authenticated
    USING ((auth.jwt() ->> 'email') = family_email);
