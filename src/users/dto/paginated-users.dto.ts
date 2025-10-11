import { PaginationMetaDto } from '../../common/dto';
import { UserEntity } from '../entities/user.entity';

export class PaginatedUsersDto {
  data: UserEntity[];
  meta: PaginationMetaDto;
}
