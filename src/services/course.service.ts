import { randomUUID } from "node:crypto";
import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/api-error.js";
import { generateSlug } from "../utils/slug.js";

import type {
  CreateCourseInput,
  UpdateCourseInput,
  CourseQueryInput,
} from "../validators/course.validator.js";

async function createUniqueSlug(title: string) {
  const baseSlug = generateSlug(title) || "course";
  let slug = baseSlug;

  while (await prisma.course.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${randomUUID().slice(0, 8)}`;
  }

  return slug;
}

export async function createCourse(data: CreateCourseInput) {
  const slug = await createUniqueSlug(data.title);

  try {
    return await prisma.course.create({
      data: {
        title: data.title,
        slug,
        description: data.description,
        price: new Prisma.Decimal(data.price),
        duration: data.duration,
        isActive: data.isActive,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "Course slug already exists. Please retry");
    }

    throw error;
  }
}

export async function getAllCourses(query: CourseQueryInput) {
  const {
    page,
    limit,
    search,
    minPrice,
    maxPrice,
    sortBy,
    sortOrder,
  } = query;

  const where: Prisma.CourseWhereInput = {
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

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};

    if (minPrice !== undefined) {
      where.price.gte = new Prisma.Decimal(minPrice);
    }

    if (maxPrice !== undefined) {
      where.price.lte = new Prisma.Decimal(maxPrice);
    }
  }

  const [courses, total] = await prisma.$transaction([
    prisma.course.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [
        { [sortBy]: sortOrder },
        { id: "asc" },
      ],
    }),

    prisma.course.count({ where }),
  ]);

  return {
    courses,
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

export async function getCourseById(id: string) {
  const course = await prisma.course.findFirst({
    where: {
      id,
      isActive: true,
    },
  });

  if (!course) {
    throw new ApiError(404, "Course not found");
  }

  return course;
}

export async function updateCourse(
  id: string,
  data: UpdateCourseInput
) {
  const course = await prisma.course.findUnique({
    where: { id },
  });

  if (!course) {
    throw new ApiError(404, "Course not found");
  }

  const updates: Prisma.CourseUpdateInput = { ...data };

  if (data.price !== undefined) {
    updates.price = new Prisma.Decimal(data.price);
  }

  return prisma.course.update({
    where: { id },
    data: updates,
  });
}

export async function deleteCourse(id: string) {
  const result = await prisma.course.updateMany({
    where: {
      id,
      isActive: true,
    },
    data: {
      isActive: false,
    },
  });

  if (result.count === 0) {
    throw new ApiError(404, "Active course not found");
  }

  return {
    message: "Course deleted successfully",
  };
}