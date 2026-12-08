import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../../shared/errors/domain.error';
import { PrismaService } from '../../shared/prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const products = await this.prisma.product.findMany({
      orderBy: { name: 'asc' },
    });
    return products.map((p) => this.toDto(p));
  }

  async findById(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundError(`Product ${id} not found`, 'PRODUCT_NOT_FOUND');
    }
    return this.toDto(product);
  }

  toDto(product: {
    id: string;
    name: string;
    shortDescription: string;
    inStock: number;
    allowSellingWhenOutOfStock: boolean;
    category: 'furniture' | 'electronics' | null;
    gbpMinor: number | null;
    eurMinor: number | null;
  }) {
    return {
      id: product.id,
      name: product.name,
      shortDescription: product.shortDescription,
      inStock: product.inStock,
      allowSellingWhenOutOfStock: product.allowSellingWhenOutOfStock,
      category: product.category,
      priceList: {
        gbpMinor: product.gbpMinor ?? undefined,
        eurMinor: product.eurMinor ?? undefined,
      },
    };
  }
}
