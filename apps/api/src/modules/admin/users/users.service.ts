import { type Prisma, prisma } from "@repo/db";
import type {
  AdminUserSearchQuery,
  AdminUserSearchResponseDto,
} from "@repo/shared";

/**
 * Paginated account lookup for admin tools that attach an action to a specific
 * registered user (e.g. issuing an account-bound gift card). Matches on email
 * only — the unique account handle — and relies on the soft-delete extension to
 * exclude deactivated accounts automatically.
 */
export async function searchAdminUsers(
  query: AdminUserSearchQuery,
): Promise<AdminUserSearchResponseDto> {
  const where: Prisma.UserWhereInput = {
    emailVerified: true,
    ...(query.search
      ? { email: { contains: query.search, mode: "insensitive" } }
      : {}),
  };

  const [total, rows] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { email: "asc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.ceil(total / query.pageSize),
    users: rows.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt.toISOString(),
    })),
  };
}
