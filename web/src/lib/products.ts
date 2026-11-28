// Endpoints de productos y categorías (todas las llamadas pasan por el cliente único api.ts).
import { api } from "./api";
import type { Category, Product, ProductInput, SubCategory } from "./types";

export const productsApi = {
  list: () => api.get<Product[]>("/products"),
  get: (id: number | string) => api.get<Product>(`/products/${id}`),
  create: (input: ProductInput) =>
    api.post<Product>("/products", { ...input }),
  update: (id: number | string, input: ProductInput) =>
    api.put<Product>(`/products/${id}`, { ...input }),
  remove: (id: number | string) =>
    api.delete<{ message: string; product: Product }>(`/products/${id}`),
};

export const categoriesApi = {
  list: () => api.get<Category[]>("/categories"),
  subCategories: (categoryCode: string) =>
    api.get<SubCategory[]>(
      `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
    ),
};
