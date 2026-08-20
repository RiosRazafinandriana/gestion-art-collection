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
    CONSTRAINT medusa_collection_users_email_normalized_check CHECK (email = LOWER(BTRIM(email))),
    CONSTRAINT medusa_collection_users_status_check CHECK (status IN('pending', 'active', 'rejected', 'suspended'))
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

CREATE TABLE medusa_collection_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ
);

CREATE TABLE medusa_collection_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES medusa_collection_categories(id) ON DELETE RESTRICT, 
    name VARCHAR(255) NOT NULL,
    image_url TEXT,
    price INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ
);

CREATE TABLE medusa_collection_client_product_instance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES medusa_collection_users(id) ON DELETE SET NULL,
    product_id UUID NOT NULL REFERENCES medusa_collection_products(id) ON DELETE RESTRICT,
    status VARCHAR(20) NOT NULL DEFAULT 'owned',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ,
    CONSTRAINT medusa_collection_client_product_instance_status_check CHECK (status IN ('owned', 'unowned'))
);

-- ===========================================================================
-- INITIAL DATA
-- ===========================================================================

INSERT INTO medusa_collection_roles (name)
VALUES ('admin'), ('client')
ON CONFLICT (name) DO NOTHING;