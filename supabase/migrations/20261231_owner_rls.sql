-- Migration de isolamento por conta (owner_id) para Família em Foco
-- NÃO aplicar automaticamente sem revisar e fazer backup no Supabase Dashboard.
-- Corrige o risco de acesso cruzado (auth.role() = 'authenticated' sem filtro de dono)
-- e adiciona políticas ausentes em habit_logs, family_members e rewards.

DO $$
DECLARE
  tbl TEXT;
  pol RECORD;
  target_tables TEXT[] := ARRAY[
    'family_members',
    'goals',
    'habits',
    'habit_logs',
    'kids_tasks',
    'rewards',
    'reward_redemptions',
    'child_milestones',
    'milestone_notes',
    'calendar_events',
    'shopping_items',
    'growth_history',
    'study_subjects',
    'study_topics',
    'family_debts',
    'family_investments'
  ];
BEGIN
  FOREACH tbl IN ARRAY target_tables LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = tbl
    ) THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid()',
        tbl
      );
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
      EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (owner_id)', tbl || '_owner_id_idx', tbl);

      FOR pol IN
        SELECT policyname FROM pg_policies
        WHERE schemaname = 'public' AND tablename = tbl
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
      END LOOP;

      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (owner_id = auth.uid())',
        tbl || '_owner_select', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid())',
        tbl || '_owner_insert', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid())',
        tbl || '_owner_update', tbl
      );
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (owner_id = auth.uid())',
        tbl || '_owner_delete', tbl
      );
    END IF;
  END LOOP;
END $$;

-- Nota: após fazer backfill do owner_id nos registros legados existentes,
-- tornar owner_id NOT NULL em cada tabela.
-- Em family_sync, migrar de family_email para user_id UUID = auth.uid() antes de religar sync em nuvem.
