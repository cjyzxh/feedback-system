// =============================================
// @Public() 白名单装饰器
// 作用：全局守卫默认拒绝所有未登录请求，只有标了 @Public() 的接口才放行
// 用于登录页必须匿名访问的接口（登录、验证码、系统主题/字号等）
// =============================================
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
