import type { Role } from '../../../common/auth/role.enum';

export class CurrentUserProfileDto {
  id!: string;
  firstName!: string;
  lastName!: string;
  email!: string;
  role!: Role;
}
