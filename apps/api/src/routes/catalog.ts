import { Router } from "express";
import { z } from "zod";
import type { CatalogService } from "@subly/shared";
import { asyncHandler } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";

export const catalogRouter = Router();

const querySchema = z.object({
  q: z.string().trim().max(50).optional(),
  country: z.string().length(2).toUpperCase().optional(),
});

catalogRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const { q, country } = querySchema.parse(req.query);
    const rows = await prisma.catalogService.findMany({
      where: {
        ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
        ...(country ? { countries: { has: country } } : {}),
      },
      orderBy: { name: "asc" },
      take: q ? 20 : 100,
    });
    const services: CatalogService[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      category: r.category as CatalogService["category"],
      logoUrl: r.logoUrl,
      cancelUrl: r.cancelUrl,
    }));
    res.json({ services });
  }),
);
