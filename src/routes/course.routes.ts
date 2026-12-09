import { Router } from "express";

import {
  createCourse,
  getAllCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
} from "../controllers/course.controller.js";

import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";

const router = Router();

router.get("/", getAllCourses);
router.get("/:id", getCourseById);

router.post("/", authenticate, authorize("ADMIN"), createCourse);
router.patch("/:id", authenticate, authorize("ADMIN"), updateCourse);
router.delete("/:id", authenticate, authorize("ADMIN"), deleteCourse);

export default router;