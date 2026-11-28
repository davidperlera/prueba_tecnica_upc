import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { JwtPayload } from '../auth/auth.types';
import { parseIsoUtcSeconds } from '../common/dates';
import { PrismaService } from '../prisma/prisma.service';
import { ProductBodyDto } from './dto/product.dto';
import { ProductResponse, toProductResponse } from './product.mapper';

/** Hora actual truncada a segundos (el contrato no usa milisegundos). */
function nowSeconds(): Date {
  const d = new Date();
  d.setUTCMilliseconds(0);
  return d;
}

function toDate(value: string | undefined): Date | undefined {
  return value === undefined
    ? undefined
    : (parseIsoUtcSeconds(value) ?? undefined);
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ProductResponse[]> {
    const products = await this.prisma.product.findMany({
      orderBy: { id: 'asc' },
    });
    return products.map(toProductResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException(`El producto con id ${id} no existe`);
    }
    return toProductResponse(product);
  }

  async create(
    dto: ProductBodyDto,
    user: JwtPayload,
  ): Promise<ProductResponse> {
    await this.assertSubCategoryInCategory(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    const upcCode = BigInt(dto.upcCode);
    await this.assertUpcAvailable(upcCode, dto.upcCode);

    const now = nowSeconds();
    const product = await this.prisma.product.create({
      data: {
        upcCode,
        upcDescription: dto.upcDescription ?? null,
        categoryCode: dto.categoryCode,
        subCategoryCode: dto.subCategoryCode,
        // HU-02 #7: el Front envía la auditoría; si viene vacía, la API la completa.
        dateAdded: toDate(dto.dateAdded) ?? now,
        addedBy: dto.addedBy ?? user.username,
        updatedDate: toDate(dto.updatedDate) ?? now,
        modifiedBy: dto.modifiedBy ?? user.username,
      },
    });
    return toProductResponse(product);
  }

  /**
   * PUT (replace) y PATCH (merge). En ambos son obligatorios upcCode, categoryCode y
   * subCategoryCode (CLAUDE.md: obligatorios en crear y editar).
   * - upcDescription ausente: PUT la deja en null; PATCH conserva la actual.
   * - dateAdded / addedBy ausentes: se conservan (son datos de creación).
   * - updatedDate / modifiedBy ausentes: hora actual y usuario del JWT.
   */
  async update(
    id: number,
    dto: ProductBodyDto,
    user: JwtPayload,
    mode: 'replace' | 'merge',
  ): Promise<ProductResponse> {
    const current = await this.prisma.product.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException(`El producto con id ${id} no existe`);
    }
    await this.assertSubCategoryInCategory(
      dto.categoryCode,
      dto.subCategoryCode,
    );
    const upcCode = BigInt(dto.upcCode);
    await this.assertUpcAvailable(upcCode, dto.upcCode, id);

    const description =
      dto.upcDescription !== undefined
        ? dto.upcDescription
        : mode === 'replace'
          ? null
          : current.upcDescription;

    const product = await this.prisma.product.update({
      where: { id },
      data: {
        upcCode,
        upcDescription: description,
        categoryCode: dto.categoryCode,
        subCategoryCode: dto.subCategoryCode,
        dateAdded: toDate(dto.dateAdded) ?? current.dateAdded,
        addedBy: dto.addedBy ?? current.addedBy,
        updatedDate: toDate(dto.updatedDate) ?? nowSeconds(),
        modifiedBy: dto.modifiedBy ?? user.username,
      },
    });
    return toProductResponse(product);
  }

  /** Borrado (contrato: GET /products/:id/delete). Devuelve el producto eliminado. */
  async remove(
    id: number,
  ): Promise<{ message: string; product: ProductResponse }> {
    const current = await this.prisma.product.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException(`El producto con id ${id} no existe`);
    }
    const deleted = await this.prisma.product.delete({ where: { id } });
    return {
      message: `Producto ${id} eliminado`,
      product: toProductResponse(deleted),
    };
  }

  /** La subcategoría debe existir dentro de la categoría indicada; si no, 400. */
  private async assertSubCategoryInCategory(
    categoryCode: string,
    subCategoryCode: string,
  ): Promise<void> {
    const category = await this.prisma.category.findUnique({
      where: { code: categoryCode },
      select: { code: true },
    });
    if (!category) {
      throw new BadRequestException(`La categoría "${categoryCode}" no existe`);
    }
    const sub = await this.prisma.subCategory.findUnique({
      where: { categoryCode_code: { categoryCode, code: subCategoryCode } },
      select: { id: true },
    });
    if (!sub) {
      throw new BadRequestException(
        `La subcategoría "${subCategoryCode}" no pertenece a la categoría "${categoryCode}"`,
      );
    }
  }

  /** UPC único en el catálogo (409). excludeId: el propio producto al editar. */
  private async assertUpcAvailable(
    upcCode: bigint,
    raw: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.prisma.product.findUnique({
      where: { upcCode },
      select: { id: true },
    });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException(
        `Ya existe un producto con el UPC ${raw} (id ${existing.id})`,
      );
    }
  }
}
