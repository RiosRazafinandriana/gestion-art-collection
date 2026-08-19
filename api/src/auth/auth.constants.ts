// Symbol() sert à protéger 'isPublic' et 'roles' de l'écrasement au cas une autre propritété utilise les mêmes noms
// On utilise IS_PUBLIC_KEY et ROLES_KEY pour identifier les bons 'isPublic' et 'roles'
export const IS_PUBLIC_KEY = Symbol('isPublic');
export const ROLES_KEY = Symbol('roles');
