import { Controller, Get, Param } from '@nestjs/common';
import {
  CategoriesService,
  CategoryDto,
  SubCategoryDto,
} from './categories.service';

// Solo lectura; requiere token (guard global). admin y manager.
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll(): Promise<CategoryDto[]> {
    return this.categoriesService.findAll();
  }

  @Get(':categoryCode/subcategories')
  findSubCategories(
    @Param('categoryCode') categoryCode: string,
  ): Promise<SubCategoryDto[]> {
    return this.categoriesService.findSubCategories(categoryCode);
  }
}
