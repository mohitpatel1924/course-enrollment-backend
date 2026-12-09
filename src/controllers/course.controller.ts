import type { Request, Response } from "express";

import * as courseService from "../services/course.service.js";

import {
  createCourseSchema,
  updateCourseSchema,
  courseIdSchema,
  courseQuerySchema,
} from "../validators/course.validator.js";

export async function createCourse(req: Request, res: Response) {
  const data = createCourseSchema.parse(req.body);
  const course = await courseService.createCourse(data);

  res.status(201).json({
    success: true,
    message: "Course created successfully",
    data: course,
  });
}

export async function getAllCourses(req: Request, res: Response) {
  const query = courseQuerySchema.parse(req.query);
  const result = await courseService.getAllCourses(query);

  res.status(200).json({
    success: true,
    data: result.courses,
    pagination: result.pagination,
  });
}

export async function getCourseById(req: Request, res: Response) {
  const { id } = courseIdSchema.parse(req.params);
  const course = await courseService.getCourseById(id);

  res.status(200).json({
    success: true,
    data: course,
  });
}

export async function updateCourse(req: Request, res: Response) {
  const { id } = courseIdSchema.parse(req.params);
  const data = updateCourseSchema.parse(req.body);

  const course = await courseService.updateCourse(id, data);

  res.status(200).json({
    success: true,
    message: "Course updated successfully",
    data: course,
  });
}

export async function deleteCourse(req: Request, res: Response) {
  const { id } = courseIdSchema.parse(req.params);
  const result = await courseService.deleteCourse(id);

  res.status(200).json({
    success: true,
    message: result.message,
  });
}