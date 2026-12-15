// =============================================
// 管理员守卫（危险接口的"第二道门"）
// 作用：在全局登录守卫之后，再校验当前用户的角色是否为管理员（role.isAdmin = 1）
// 用于数据库配置、用户/角色管理等危险接口；通过后在 req.user.isAdmin 上打标记，
// 供"本人编辑"类接口（如个人设置）判断是否允许修改权限字段
// 内置超级用户 admin 直接放行（与前端约定一致）
// 安全模式下数据库不可用（DataSource 缺失），放行以保留"改数据库配置→重启"的恢复通道
// =============================================
import { Injectable, CanActivate, ExecutionContext, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Role } from '../../role/role.entity';

@Injectable()
export class AdminGuard implements CanActivate {
  // @Optional()：安全模式应用没有注册 DataSource，此时守卫不拦截（恢复通道）
  constructor(@Optional() private dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.dataSource) return true;

    const request = context.switchToHttp().getRequest();
    if (!request.user) return false;
    const isAdmin = await isUserAdmin(request.user, this.dataSource);
    request.user.isAdmin = isAdmin;
    return isAdmin;
  }
}

// 查角色表判断是否管理员（admin 账号或角色 isAdmin=1）
export async function isUserAdmin(user: { username: string; role: string }, dataSource: DataSource): Promise<boolean> {
  if (user.username === 'admin') return true;
  const role = await dataSource.getRepository(Role).findOne({ where: { name: user.role } });
  return role?.isAdmin === 1;
}
