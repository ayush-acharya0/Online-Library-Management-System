import { prisma } from "../../lib/prisma.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { ApiError } from "../../utils/api-error.js";
import { toUserDto } from "../../utils/dto.js";

export async function registerStudent({ name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw ApiError.conflict(
      "EMAIL_ALREADY_REGISTERED",
      "An account with this email address already exists.",
    );
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: "STUDENT",
      },
    });
    return toUserDto(user);
  } catch (error) {
    // Handles a concurrent registration for the same email.
    if (error?.code === "P2002") {
      throw ApiError.conflict(
        "EMAIL_ALREADY_REGISTERED",
        "An account with this email address already exists.",
      );
    }
    throw error;
  }
}

export async function authenticateUser({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw ApiError.unauthorized("Invalid email or password.");
  }

  const passwordMatches = await verifyPassword(password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.unauthorized("Invalid email or password.");
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}
