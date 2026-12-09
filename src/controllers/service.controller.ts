import type { Request, Response } from "express";
import * as service from "../services/service.service.js";

import {
  createServiceSchema,
  updateServiceSchema,
  serviceIdSchema,
  serviceQuerySchema,
} from "../validators/service.validator.js";

export async function createService(req: Request, res: Response) {
  const data = createServiceSchema.parse(req.body);
  const result = await service.createService(data);

  res.status(201).json({
    success: true,
    message: "Service created successfully",
    data: result,
  });
}

export async function getAllServices(req: Request, res: Response) {
  const query = serviceQuerySchema.parse(req.query);
  const result = await service.getAllServices(query);

  res.status(200).json({
    success: true,
    data: result.services,
    pagination: result.pagination,
  });
}

export async function getServiceById(req: Request, res: Response) {
  const { id } = serviceIdSchema.parse(req.params);
  const result = await service.getServiceById(id);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function updateService(req: Request, res: Response) {
  const { id } = serviceIdSchema.parse(req.params);
  const data = updateServiceSchema.parse(req.body);

  const result = await service.updateService(id, data);

  res.status(200).json({
    success: true,
    message: "Service updated successfully",
    data: result,
  });
}

export async function deleteService(req: Request, res: Response) {
  const { id } = serviceIdSchema.parse(req.params);
  const result = await service.deleteService(id);

  res.status(200).json({
    success: true,
    message: result.message,
  });
}