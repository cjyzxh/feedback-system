// =============================================
// "本人或管理员"守卫
// 作用：用于 PUT /user/:id 这类接口——普通用户只能操作自己的记录，
//       操作他人记录要求管理员。通过后在 req.user.isAdmin 打标，
//       控制器据此剥离权限字段（防止普通用户改自己的角色提权）
// 安全模式（无 DataSource）放行，与 AdminGuard 保持一致的恢复通道策略
// =============================================
import { Injectable, CanActivate, ExecutionContext, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { isUserAdmin } from './admin.guard';

@Injectable()
export class SelfOrAdminGuard implements CanActivate {
  constructor(@Optional() private dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.dataSource) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user; // 由全局 JwtAuthGuard 填入
    if (!user) return false;

    user.isAdmin = await isUserAdmin(user, this.dataSource);
    const targetId = Number(context.switchToHttp().getRequest().params?.id);
    return user.isAdmin || user.id === targetId;
  }
}
