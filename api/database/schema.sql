-- ===========================================================================
-- CONSIGNES DE MAINTENABILITÉ :  
-- utiliser toujours l'anglais pour le nom des tables, colonnes, fonctions,...
-- respecter impérativement l'organisation des sections tables, fonctions, index,...
-- mettre des commentaires que quand c'est strictement nécessaires et ne pas mettre de commentaires qui ne sont pas des invariants
-- le schéma doit toujours être identique à la base de données
-- utiliser le préfixe "medusa_collection" pour le nom des tables
-- Toute la logique métier doit résider exclusivement dans la couche applicative. La base de données (fonctions, contraintes) ne doit être utilisée que pour valider la cohérence et l'intégrité des données à l'écriture.
-- ===========================================================================

-- ===========================================================================
-- TABLES
-- ===========================================================================

CREATE TABLE medusa_collection_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    CONSTRAINT medusa_collection_roles_name_check CHECK (name IN ('admin', 'client'))
);

CREATE TABLE medusa_collection_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_role UUID NOT NULL REFERENCES medusa_collection_roles(id) ON DELETE RESTRICT,
    last_name VARCHAR(255) NOT NULL,
    first_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- préciser 'active' si admin
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    validated_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    deletion_requested_at TIMESTAMPTZ,
    deletion_scheduled_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ,
    auth_version INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT medusa_collection_users_email_normalized_check CHECK (email = LOWER(BTRIM(email))),
    CONSTRAINT medusa_collection_users_status_check CHECK (
      status IN(
        'pending',
        'active',
        'rejected',
        'suspended',
        'deletion_pending',
        'deletion_processing',
        'deleted'
      )
    ),
    CONSTRAINT medusa_collection_users_auth_version_check CHECK (auth_version >= 1),
    CONSTRAINT medusa_collection_users_deletion_dates_check CHECK (
      (
        status IN ('deletion_pending', 'deletion_processing')
        AND deletion_requested_at IS NOT NULL
        AND deletion_scheduled_at IS NOT NULL
        AND deleted_at IS NULL
      )
      OR (
        status = 'deleted'
        AND deletion_requested_at IS NOT NULL
        AND deletion_scheduled_at IS NOT NULL
        AND deleted_at IS NOT NULL
      )
      OR (
        status NOT IN ('deletion_pending', 'deletion_processing', 'deleted')
        AND deletion_requested_at IS NULL
        AND deletion_scheduled_at IS NULL
        AND deleted_at IS NULL
      )
    )
);

CREATE TABLE medusa_collection_auth_sessions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES medusa_collection_users(id) ON DELETE CASCADE,
    current_token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT medusa_collection_auth_sessions_token_hash_check CHECK (current_token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT medusa_collection_auth_sessions_expiration_check CHECK (expires_at > created_at)
);

CREATE TABLE medusa_collection_password_reset_tokens (
    user_id UUID PRIMARY KEY REFERENCES medusa_collection_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT medusa_collection_password_reset_tokens_hash_check CHECK (token_hash ~ '^[0-9a-f]{64}$'),
    CONSTRAINT medusa_collection_password_reset_tokens_expiration_check CHECK (expires_at > created_at)
);

ALTER TABLE medusa_collection_password_reset_tokens ENABLE ROW LEVEL SECURITY;

CREATE TABLE medusa_collection_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ
);

CREATE TABLE medusa_collection_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES medusa_collection_categories(id) ON DELETE RESTRICT, 
    name VARCHAR(255) NOT NULL,
    image_url TEXT,
    description TEXT,
    price INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ,
    CONSTRAINT unique_product_category_price UNIQUE (category_id, name, price)
);

CREATE TABLE medusa_collection_client_product_instance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES medusa_collection_users(id) ON DELETE SET NULL,
    product_id UUID NOT NULL REFERENCES medusa_collection_products(id) ON DELETE RESTRICT,
    source_record_id UUID NOT NULL,
    source_line_index INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    custom_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ,
    archived_at TIMESTAMPTZ,
    CONSTRAINT medusa_collection_client_product_instance_status_check CHECK (status IN ('pending', 'in_progress', 'active', 'cancelled')),
    CONSTRAINT medusa_collection_client_product_instance_archive_check
    CHECK (
      archived_at IS NULL
      OR (
        status = 'active'
        AND archived_at >= created_at
      )
    ),
    CONSTRAINT medusa_collection_client_product_instance_source_index_check CHECK (source_line_index >= 0),
    CONSTRAINT medusa_collection_client_product_instance_source_unique UNIQUE (source_record_id, source_line_index),
    CONSTRAINT medusa_collection_client_product_instance_custom_name_check
    CHECK (
      custom_name IS NULL
      OR (
        custom_name = BTRIM(custom_name)
        AND custom_name <> ''
      )
    )
);

CREATE TABLE medusa_collection_client_product_instance_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instance_id UUID NOT NULL REFERENCES medusa_collection_client_product_instance(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    CONSTRAINT medusa_collection_client_product_instance_images_storage_path_unique UNIQUE (storage_path)
);

-- ===========================================================================
-- INDEXES
-- ===========================================================================

CREATE INDEX medusa_collection_password_reset_tokens_expiration_idx
ON medusa_collection_password_reset_tokens(expires_at);

CREATE INDEX medusa_collection_users_deletion_schedule_idx
ON medusa_collection_users(status, deletion_scheduled_at)
WHERE status IN ('deletion_pending', 'deletion_processing');

CREATE INDEX medusa_collection_client_product_instance_images_instance_id_idx
ON medusa_collection_client_product_instance_images(instance_id);

CREATE INDEX medusa_collection_client_product_instance_client_created_idx
ON medusa_collection_client_product_instance(client_id, created_at DESC, id DESC);

CREATE INDEX medusa_collection_client_product_instance_client_status_archived_idx
ON medusa_collection_client_product_instance(client_id, status, archived_at);

-- ===========================================================================
-- INITIAL DATA
-- ===========================================================================

INSERT INTO medusa_collection_roles (name)
VALUES ('admin'), ('client')
ON CONFLICT (name) DO NOTHING;

-- ===========================================================================
-- STORAGE
-- ===========================================================================

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'medusa-collection-client-product-instance-images',
    'medusa-collection-client-product-instance-images',
    FALSE,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::TEXT[]
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'medusa-collection-product-images',
    'medusa-collection-product-images',
    TRUE,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp']::TEXT[]
)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================
-- Pour définir les paramètres d'environnement :
/*
  do $$
  declare
    v_url_secret_id uuid;
    v_webhook_secret_id uuid;
  begin
    -- 1. GESTION DE L'URL DU BACKEND
    select id into v_url_secret_id
    from vault.secrets
    where name = 'backend_api_url';

    if v_url_secret_id is not null then
      perform vault.update_secret(
        v_url_secret_id,
        'https://api.votre-domaine.com/instances-product/webhook'
      );
    else
      perform vault.create_secret(
        'https://api.votre-domaine.com/instances-product/webhook',
        'backend_api_url'
      );
    end if;

    -- 2. GESTION DU SECRET WEBHOOK (X-Webhook-Secret)
    select id into v_webhook_secret_id
    from vault.secrets
    where name = 'backend_webhook_secret';

    if v_webhook_secret_id is not null then
      perform vault.update_secret(
        v_webhook_secret_id,
        'VOTRE_SECRET_GENEREE_DE_32_OCTETS'
      );
    else
      perform vault.create_secret(
        'VOTRE_SECRET_GENEREE_DE_32_OCTETS',
        'backend_webhook_secret'
      );
    end if;

  end $$;
*/

-- la fonction trigger qui post vers le webhook du backend lors de l'insertion d'une commande et la création d'une instance qui en découle
-- A executer dans la bd source
create or replace function public.medusa_send_commande_webhook()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  enriched_lignes jsonb;
  enriched_record jsonb;
  payload jsonb;
  v_api_url text;
  v_webhook_secret text;
begin

  /*
    * Récupération de l'URL du backend depuis Supabase Vault
   */
  select decrypted_secret into v_api_url
  from vault.decrypted_secrets
  where name = 'backend_api_url';

  if v_api_url is null or v_api_url = '' then
    raise exception 'Secret "backend_api_url" introuvable dans Supabase Vault';
  end if;

  select decrypted_secret into v_webhook_secret
  from vault.decrypted_secrets
  where name = 'backend_webhook_secret';

  if v_webhook_secret is null or v_webhook_secret = '' then
    raise exception 'Secret "backend_webhook_secret" introuvable dans Supabase Vault';
  end if;

  /*
   * On construit une COPIE enrichie de lignes.
   *
   * NEW.lignes n'est jamais modifié.
   * Aucune donnée n'est écrite dans medusa_commandes.
   */
  select coalesce(
    jsonb_agg(
      case
        when p.id is not null then
          l.value || jsonb_build_object(
            'famille',
            p.famille::text
          )
        else
          l.value
      end
      order by l.ordinality
    ),
    '[]'::jsonb
  )
  into enriched_lignes
  from jsonb_array_elements(NEW.lignes)
       with ordinality as l(value, ordinality)
  left join public.medusa_pieces p
    on p.id = case
      when (l.value->>'pieceId') ~
        '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$'
      then (l.value->>'pieceId')::uuid
      else null
    end;


  /*
   * Création d'une COPIE JSON du record.
   *
   * On remplace "lignes" uniquement dans cette copie.
   */
  enriched_record :=
    to_jsonb(NEW)
    || jsonb_build_object(
      'lignes',
      enriched_lignes
    );


  /*
   * On reproduit la structure exacte
   * d'un Database Webhook Supabase.
   */
  payload := jsonb_build_object(
    'type', 'INSERT',
    'table', TG_TABLE_NAME,
    'record', enriched_record,
    'schema', TG_TABLE_SCHEMA,
    'old_record', null
  );


  /*
   * Envoi HTTP asynchrone
   * TO DO : trouver un moyen de passer l'url en env, ou demander à Ryan d'inclure la valeur de famille dans le jsonb des lignes
   */
  perform net.http_post(
    url := v_api_url,
    body := payload,
    headers := jsonb_build_object(
      'Content-Type',
      'application/json',
      'X-Webhook-Secret',
      v_webhook_secret
    ),
    timeout_milliseconds := 5000
  );


  return NEW;

end;
$$;

create trigger medusa_commandes_custom_webhook
after insert on public.medusa_commandes
for each row
execute function public.medusa_send_commande_webhook();
