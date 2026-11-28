import { Controller, Get, Param } from '@nestjs/common';
import { parseId } from './parse-id';
import { ProductResponse } from './product.mapper';
import { ProductsService } from './products.service';

// Lectura: admin y manager (cualquier usuario autenticado). Token en Authorization: Bearer.
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(): Promise<ProductResponse[]> {
    return this.productsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<ProductResponse> {
    return this.productsService.findOne(parseId(id));
  }
}
