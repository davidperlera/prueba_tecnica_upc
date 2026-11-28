import { Body, Controller, Get, Param, Patch, Post, Put } from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.types';
import { CurrentUser, Roles } from '../auth/decorators';
import { Role } from '../generated/prisma/client';
import { ProductBodyDto } from './dto/product.dto';
import { parseId } from './parse-id';
import { ProductResponse } from './product.mapper';
import { ProductsService } from './products.service';

// Lectura: admin y manager (token en Authorization: Bearer).
// Escritura: solo admin (token en el body, campo `token`).
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(): Promise<ProductResponse[]> {
    return this.productsService.findAll();
  }

  // Contrato: borrado por GET (se usa desde un enlace de la tabla). Solo admin.
  // Token: Authorization: Bearer o body.token (ver JwtAuthGuard). Riesgo documentado en el README.
  @Get(':id/delete')
  @Roles(Role.admin)
  remove(
    @Param('id') id: string,
  ): Promise<{ message: string; product: ProductResponse }> {
    return this.productsService.remove(parseId(id));
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<ProductResponse> {
    return this.productsService.findOne(parseId(id));
  }

  @Post()
  @Roles(Role.admin)
  create(
    @Body() dto: ProductBodyDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductResponse> {
    return this.productsService.create(dto, user);
  }

  @Put(':id')
  @Roles(Role.admin)
  replace(
    @Param('id') id: string,
    @Body() dto: ProductBodyDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductResponse> {
    return this.productsService.update(parseId(id), dto, user, 'replace');
  }

  @Patch(':id')
  @Roles(Role.admin)
  patch(
    @Param('id') id: string,
    @Body() dto: ProductBodyDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<ProductResponse> {
    return this.productsService.update(parseId(id), dto, user, 'merge');
  }
}
