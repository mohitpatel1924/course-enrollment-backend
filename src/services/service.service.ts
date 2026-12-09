import { randomUUID } from "node:crypto";
import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/api-error.js";
import { generateSlug } from "../utils/slug.js";

import type {
  CreateServiceInput,
  UpdateServiceInput,
  ServiceQueryInput,
} from "../validators/service.validator.js";

async function createUniqueSlug(title: string) {
  const base = generateSlug(title) || "service";
  let slug = base;

  while (await prisma.service.findUnique({ where: { slug } })) {
    slug = `${base}-${randomUUID().slice(0, 8)}`;
  }

  return slug;
}

export async function createService(data: CreateServiceInput) {
  const slug = await createUniqueSlug(data.title);

  try {
    return await prisma.service.create({
      data: {
        title: data.title,
        slug,
        description: data.description,
        price: data.price == null
          ? null
          : new Prisma.Decimal(data.price),
        isActive: data.isActive ?? true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "Service slug already exists. Please retry");
    }

    throw error;
  }
}

export async function getAllServices(query: ServiceQueryInput) {
  const { page, limit, search } = query;

  const where: Prisma.ServiceWhereInput = {
    isActive: true,
  };

  if (search) {
    where.OR = [
      {
        title: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: search,
          mode: "insensitive",
        },
      },
    ];
  }

  const [services, total] = await prisma.$transaction([
    prisma.service.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [
        { createdAt: "desc" },
        { id: "asc" },
      ],
    }),

    prisma.service.count({ where }),
  ]);

  return {
    services,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

export async function getServiceById(id: string) {
  const service = await prisma.service.findFirst({
    where: {
      id,
      isActive: true,
    },
  });

  if (!service) {
    throw new ApiError(404, "Service not found");
  }

  return service;
}

export async function updateService(
  id: string,
  data: UpdateServiceInput
) {
  const updates: Prisma.ServiceUpdateInput = { ...data };

  if (data.price !== undefined) {
    updates.price = data.price === null
      ? null
      : new Prisma.Decimal(data.price);
  }

  try {
    return await prisma.service.update({
      where: { id },
      data: updates,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new ApiError(404, "Service not found");
    }

    throw error;
  }
}

export async function deleteService(id: string) {
  const result = await prisma.service.updateMany({
    where: {
      id,
      isActive: true,
    },
    data: {
      isActive: false,
    },
  });

  if (result.count === 0) {
    throw new ApiError(404, "Active service not found");
  }

  return {
    message: "Service deleted successfully",
  };
}