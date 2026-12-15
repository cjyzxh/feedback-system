import { Controller, Get, Post, Put, Delete, Body, Param, Query, ParseIntPipe, Request, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto, UpdateUserDto, QueryUserDto } from './dto/user.dto';
import { AdminGuard } from '../auth/guards/admin.guard';
import { SelfOrAdminGuard } from '../auth/guards/self-or-admin.guard';

// 用户管理接口（用户管理页为管理员功能；个人设置页仅用到 PUT 自己的记录）
// 因此除 PUT 外全部要求管理员
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  // 响应统一剥离密码哈希
  private safe(user: any) {
    if (!user) return user;
    const { password, ...rest } = user;
    return rest;
  }

  // 获取用户列表（分页，管理员）
  @UseGuards(AdminGuard)
  @Get()
  async getList(@Query() query: QueryUserDto) {
    const { list, total } = await this.userService.findAll(query);
    return {
      code: 200,
      message: 'success',
      data: {
        list,
        total,
        page: query.page || 1,
        pageSize: query.pageSize || 10,
      },
    };
  }

  // 获取用户详情（管理员）
  @UseGuards(AdminGuard)
  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    const user = await this.userService.findById(id);
    return {
      code: 200,
      message: 'success',
      data: this.safe(user),
    };
  }

  // 创建用户（管理员）
  @UseGuards(AdminGuard)
  @Post()
  async create(@Body() createUserDto: CreateUserDto) {
    const user = await this.userService.create(createUserDto);
    return {
      code: 200,
      message: '创建成功',
      data: this.safe(user),
    };
  }

  // 更新用户：本人可改自己的资料；改他人需管理员
  // 非管理员一律剥离权限相关字段（防止改自己的角色提权）
  @UseGuards(SelfOrAdminGuard)
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
    @Request() req,
  ) {
    if (!req.user?.isAdmin) {
      delete updateUserDto.role;
      delete updateUserDto.roleId;
      delete updateUserDto.isShishi;
      delete (updateUserDto as any).status;
    }
    const user = await this.userService.update(id, updateUserDto);
    return {
      code: 200,
      message: '更新成功',
      data: this.safe(user),
    };
  }

  // 删除用户（管理员）
  @UseGuards(AdminGuard)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.userService.remove(id);
    return {
      code: 200,
      message: '删除成功',
      data: null,
    };
  }

  // 批量删除（管理员）
  @UseGuards(AdminGuard)
  @Post('batch-delete')
  async batchRemove(@Body() body: { ids: number[] }) {
    await this.userService.batchRemove(body.ids);
    return {
      code: 200,
      message: '批量删除成功',
      data: null,
    };
  }
}
