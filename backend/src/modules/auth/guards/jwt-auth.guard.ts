// =============================================
// JWT 守卫（全局"门卫"，默认拦截所有接口）
// 在 AppModule 中以 APP_GUARD 注册后，全站接口都必须携带有效 token；
// 只有标了 @Public() 的接口（登录、验证码等）才放行。
// token 校验通过后，JwtStrategy 还会比对 sessionId，实现登录互斥（顶号）。
// =============================================
import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;
    return super.canActivate(context);
  }
}
