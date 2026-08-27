type UserRetrievedByStatus = {
    id: string;
    lastName: string;
    firstName: string;
    email: string;
    status: string;
    createdAt: string;
    validatedAt: string;
}

export class PaginatedUsersRetrievedByStatusDto {
    clients!: UserRetrievedByStatus[];
    total!: number;
    page!: number;
    page_size!: number;
}