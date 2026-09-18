import type { AuthRole } from './auth/auth.types'

export type Portal = 'client' | 'representative'

export const portalRole: Record<Portal, AuthRole> = {
  client: 'client',
  representative: 'admin',
}

export const portalCopy = {
  client: {
    label: 'Espace Client',
    welcome: 'Bienvenue dans l’univers de Médusa.',
    prompt: 'Connectez-vous à votre espace client',
    emailPlaceholder: 'votre@email.com',
    account: true,
  },
  representative: {
    label: 'Espace Représentant',
    welcome: 'Bienvenue dans votre espace professionnel.',
    prompt: 'Connectez-vous à votre espace représentant',
    emailPlaceholder: 'votre@email-professionnel.com',
    account: false,
  },
}
