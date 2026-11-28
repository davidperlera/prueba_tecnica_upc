import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CategoryDto {
  code: string;
}

export interface SubCategoryDto {
  code: string;
  categoryCode: string;
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CategoryDto[]> {
    const rows = await this.prisma.category.findMany({
      select: { code: true },
      orderBy: { code: 'asc' },
    });
    return rows;
  }

  async findSubCategories(categoryCode: string): Promise<SubCategoryDto[]> {
    const code = categoryCode.trim().toUpperCase();
    const category = await this.prisma.category.findUnique({
      where: { code },
      select: {
        subCategories: {
          select: { code: true, categoryCode: true },
          orderBy: { code: 'asc' },
        },
      },
    });
    if (!category) {
      throw new NotFoundException(`La categoría "${code}" no existe`);
    }
    return category.subCategories;
  }
}
