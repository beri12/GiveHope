import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PageQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(60)
  pageSize?: number = 12;

  @IsOptional() @IsString() @MaxLength(100)
  q?: string;
}

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

export const skipTake = (q: { page?: number; pageSize?: number }) => {
  const page = q.page ?? 1;
  const pageSize = q.pageSize ?? 12;
  return { skip: (page - 1) * pageSize, take: pageSize, page, pageSize };
};

export const paged = <T>(items: T[], total: number, q: { page?: number; pageSize?: number }): Paged<T> => ({
  items, total, page: q.page ?? 1, pageSize: q.pageSize ?? 12,
});
