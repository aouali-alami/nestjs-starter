export class PaginationMetaDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;

  static from(page: number, limit: number, total: number): PaginationMetaDto {
    return Object.assign(new PaginationMetaDto(), {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  }
}
