export type RegistrationRequestStatus = 'pending'

export interface RegistrationRequest {
  id: string
  firstName: string
  lastName: string
  email: string
  requestedAt: string
  status: RegistrationRequestStatus
}

export const mockRegistrationRequests = [
  {
    id: 'request-laura-dubois',
    firstName: 'Laura',
    lastName: 'Dubois',
    email: 'laura.dubois@example.com',
    requestedAt: '2024-05-20T15:42:00',
    status: 'pending',
  },
  {
    id: 'request-mathieu-simon',
    firstName: 'Mathieu',
    lastName: 'Simon',
    email: 'mathieu.simon@example.com',
    requestedAt: '2024-05-20T14:21:00',
    status: 'pending',
  },
  {
    id: 'request-chloe-petit',
    firstName: 'Chloé',
    lastName: 'Petit',
    email: 'chloe.petit@example.com',
    requestedAt: '2024-05-20T11:08:00',
    status: 'pending',
  },
  {
    id: 'request-antoine-bernard',
    firstName: 'Antoine',
    lastName: 'Bernard',
    email: 'antoine.bernard@example.com',
    requestedAt: '2024-05-19T19:37:00',
    status: 'pending',
  },
  {
    id: 'request-manon-girard',
    firstName: 'Manon',
    lastName: 'Girard',
    email: 'manon.girard@example.com',
    requestedAt: '2024-05-19T16:12:00',
    status: 'pending',
  },
  {
    id: 'request-tom-schneider',
    firstName: 'Tom',
    lastName: 'Schneider',
    email: 'tom.schneider@example.com',
    requestedAt: '2024-05-19T08:55:00',
    status: 'pending',
  },
  {
    id: 'request-julie-weber',
    firstName: 'Julie',
    lastName: 'Weber',
    email: 'julie.weber@example.com',
    requestedAt: '2024-05-18T22:41:00',
    status: 'pending',
  },
  {
    id: 'request-romain-lefebvre',
    firstName: 'Romain',
    lastName: 'Lefebvre',
    email: 'romain.lefebvre@example.com',
    requestedAt: '2024-05-18T18:03:00',
    status: 'pending',
  },
  {
    id: 'request-sophie-martin',
    firstName: 'Sophie',
    lastName: 'Martin',
    email: 'sophie.martin@example.com',
    requestedAt: '2024-05-18T15:26:00',
    status: 'pending',
  },
  {
    id: 'request-nicolas-leroy',
    firstName: 'Nicolas',
    lastName: 'Leroy',
    email: 'nicolas.leroy@example.com',
    requestedAt: '2024-05-18T09:14:00',
    status: 'pending',
  },
  {
    id: 'request-emma-moreau',
    firstName: 'Emma',
    lastName: 'Moreau',
    email: 'emma.moreau@example.com',
    requestedAt: '2024-05-17T20:48:00',
    status: 'pending',
  },
  {
    id: 'request-lucas-fontaine',
    firstName: 'Lucas',
    lastName: 'Fontaine',
    email: 'lucas.fontaine@example.com',
    requestedAt: '2024-05-17T17:31:00',
    status: 'pending',
  },
  {
    id: 'request-camille-robert',
    firstName: 'Camille',
    lastName: 'Robert',
    email: 'camille.robert@example.com',
    requestedAt: '2024-05-17T13:05:00',
    status: 'pending',
  },
  {
    id: 'request-hugo-lambert',
    firstName: 'Hugo',
    lastName: 'Lambert',
    email: 'hugo.lambert@example.com',
    requestedAt: '2024-05-17T09:42:00',
    status: 'pending',
  },
  {
    id: 'request-lea-rousseau',
    firstName: 'Léa',
    lastName: 'Rousseau',
    email: 'lea.rousseau@example.com',
    requestedAt: '2024-05-16T21:17:00',
    status: 'pending',
  },
  {
    id: 'request-louis-mercier',
    firstName: 'Louis',
    lastName: 'Mercier',
    email: 'louis.mercier@example.com',
    requestedAt: '2024-05-16T16:39:00',
    status: 'pending',
  },
  {
    id: 'request-ines-chevalier',
    firstName: 'Inès',
    lastName: 'Chevalier',
    email: 'ines.chevalier@example.com',
    requestedAt: '2024-05-16T12:11:00',
    status: 'pending',
  },
  {
    id: 'request-gabriel-fournier',
    firstName: 'Gabriel',
    lastName: 'Fournier',
    email: 'gabriel.fournier@example.com',
    requestedAt: '2024-05-16T08:28:00',
    status: 'pending',
  },
] satisfies readonly RegistrationRequest[]
