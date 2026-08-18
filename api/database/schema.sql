-- ===========================================================================
-- CONSIGNES DE MAINTENABILITÉ :  
-- utiliser toujours l'anglais pour le nom des tables, colonnes, fonctions,...
-- respecter impérativement l'organisation des sections tables, fonctions, index,...
-- mettre des commentaires que quand c'est strictement nécessaires et ne pas mettre de commentaires qui ne sont pas des invariants
-- le schéma doit toujours être identique à la base de données
-- utiliser le préfixe "medusa_collection" pour le nom des tables
-- ===========================================================================

-- ===========================================================================
-- EXTENSIONS
-- ===========================================================================

CREATE EXTENSION IF EXISTS "uuid-ossp";

-- ===========================================================================
-- TABLES
-- ===========================================================================

CREATE TABLE medusa_collection_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE medusa_collection_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_role UUID REFERENCES medusa_collection_roles(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    first_name VARCHAR(255),
    password TEXT NOT NULL, -- stocke le mot de passe hashé en chaîne de caractère
    is_active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ
);