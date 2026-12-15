import { Controller, Get, Post, Body, Query, Logger, UseGuards } from '@nestjs/common';
import { DatabaseConfigService } from './config.service';
import { AdminGuard } from '../auth/guards/admin.guard';
import { Public } from '../../common/decorators/public.decorator';
import * as path from 'path';
import * as fs from 'fs';

// 本控制器全部接口默认要求登录（全局 JWT 守卫）；
// 数据库/短信/重启等危险配置接口额外要求管理员（AdminGuard）；
// 仅登录页需要的系统主题/字号/运行状态读取接口匿名开放（@Public）
@Controller('config')
export class ConfigController {
  private logger = new Logger(ConfigController.name);

  constructor(private configService: DatabaseConfigService) {}

  // 获取数据库配置（管理员，含密码回显）
  @UseGuards(AdminGuard)
  @Get('database')
  getDatabaseConfig(@Query('type') type?: string) {
    this.logger.log('获取数据库配置, type:', type);
    return this.configService.getDatabaseConfig(type);
  }

  // 获取应用运行状态（正常模式/安全模式）
  // 匿名：登录页需要据此判断内置超管是否可用（伪造 token 过不了守卫，必须免鉴权读取）
  @Public()
  @Get('status')
  getAppStatus() {
    const state = (globalThis as any).appState || { isSafeMode: false };
    return {
      isSafeMode: state.isSafeMode,
      startupTime: state.startupTime,
      dbConnectionError: state.dbConnectionError,
      message: state.isSafeMode 
        ? '当前为安全模式，数据库连接失败，仅配置管理功能可用' 
        : '数据库连接正常，所有功能可用',
    };
  }

  // 测试数据库连接（管理员）
  @UseGuards(AdminGuard)
  @Post('database/test')
  async testDatabaseConnection(@Body() config: any) {
    this.logger.log('测试数据库连接:', JSON.stringify(config));
    return await this.configService.testConnection(config);
  }

  // 保存数据库配置（管理员）
  @UseGuards(AdminGuard)
  @Post('database/save')
  saveDatabaseConfig(@Body() config: any) {
    this.logger.log('保存数据库配置:', JSON.stringify(config));
    const success = this.configService.saveDatabaseConfig(config);
    return { success, message: success ? '配置保存成功' : '配置保存失败' };
  }

  // 重启后端服务（管理员）
  @UseGuards(AdminGuard)
  @Post('restart')
  restartService() {
    this.logger.log('重启后端服务...');
    
    try {
      const { spawn } = require('child_process');
      const backendPath = process.cwd();
      // 使用时间戳作为日志文件名，避免文件占用问题
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const newLogPath = path.join(backendPath, `backend-restart-${timestamp}.log`);
      
      this.logger.log('后端路径:', backendPath);
      this.logger.log('新日志路径:', newLogPath);
      
      // 创建一个启动脚本，负责日志重定向
      const starterScript = `
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const backendPath = ${JSON.stringify(backendPath)};
const logPath = ${JSON.stringify(newLogPath)};

// 等待当前进程退出
setTimeout(() => {
  const outFd = fs.openSync(logPath, 'a');
  const errFd = fs.openSync(logPath, 'a');
  
  const child = spawn('node', ['dist/src/main.js'], {
    cwd: backendPath,
    detached: true,
    stdio: ['ignore', outFd, errFd],
    windowsHide: true,
    env: { ...process.env, PORT: '3001' },
  });
  
  child.unref();
  console.log('后端已启动, PID:', child.pid);
  process.exit(0);
}, 2000);
`;
      
      const starterPath = path.join(backendPath, 'restart-starter.js');
      fs.writeFileSync(starterPath, starterScript, 'utf8');
      
      // 启动启动脚本（独立进程）
      const child = spawn('node', [starterPath], {
        cwd: backendPath,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      
      child.unref();
      
      this.logger.log('启动脚本已启动, PID:', child.pid);
      
      // 延迟后退出当前进程
      setTimeout(() => {
        this.logger.log('当前进程退出');
        process.exit(0);
      }, 1000);
      
      return { success: true, message: '服务正在重启，请稍候...' };
    } catch (error: any) {
      this.logger.error('重启服务失败:', error);
      return { success: false, message: error.message || '重启服务失败' };
    }
  }

  // 检查数据库结构（管理员）
  @UseGuards(AdminGuard)
  @Post('database/check')
  async checkDatabaseStructure(@Body() config: any) {
    this.logger.log('检查数据库结构:', JSON.stringify(config));
    return await this.configService.checkDatabaseStructure(config);
  }

  // 获取图片上传路径
  @Get('upload-path')
  getUploadPath() {
    const uploadPath = this.configService.getUploadPath();
    return { uploadPath };
  }

  // 保存图片上传路径（管理员）
  @UseGuards(AdminGuard)
  @Post('upload-path')
  saveUploadPath(@Body() body: any) {
    const uploadPath = body.uploadPath || './uploads';
    this.logger.log('保存图片上传路径:', uploadPath);
    const success = this.configService.saveUploadPath(uploadPath);
    return { success, message: success ? '图片上传路径保存成功' : '保存失败' };
  }

  // 获取文件上传路径（问题处理页附件，与图片分开）
  @Get('file-upload-path')
  getFileUploadPath() {
    const fileUploadPath = this.configService.getFileUploadPath();
    return { fileUploadPath };
  }

  // 保存文件上传路径（管理员）
  @UseGuards(AdminGuard)
  @Post('file-upload-path')
  saveFileUploadPath(@Body() body: any) {
    const fileUploadPath = body.fileUploadPath || './file-uploads';
    this.logger.log('保存文件上传路径:', fileUploadPath);
    const success = this.configService.saveFileUploadPath(fileUploadPath);
    return { success, message: success ? '文件上传路径保存成功' : '保存失败' };
  }

  // 获取短信服务配置（管理员，密码返回掩码）
  @UseGuards(AdminGuard)
  @Get('sms')
  getSmsConfig() {
    this.logger.log('获取短信服务配置');
    const config = this.configService.getSmsConfig();
    // 密码不返回明文，返回掩码
    return {
      ...config,
      password: config.password ? '******' : '',
    };
  }

  // 保存短信服务配置（管理员）
  @UseGuards(AdminGuard)
  @Post('sms')
  saveSmsConfig(@Body() body: any) {
    this.logger.log('保存短信服务配置:', JSON.stringify({ ...body, password: body.password ? '******' : '' }));
    // 如果密码是掩码（未修改），从现有配置中读取真实密码
    let password = body.password;
    if (password === '******' || !password) {
      const existing = this.configService.getSmsConfig();
      password = existing.password || '';
    }
    const success = this.configService.saveSmsConfig({
      userId: body.userId,
      companyId: body.companyId,
      password: password,
      apiUrl: body.apiUrl,
    });
    return { success, message: success ? '短信配置保存成功' : '保存失败' };
  }

  // 获取系统默认界面样式（登录页匿名读取，个人未设置时的兜底）
  @Public()
  @Get('system-theme')
  getSystemTheme() {
    this.logger.log('获取系统默认样式');
    const theme = this.configService.getSystemTheme();
    return { theme };
  }

  // 保存系统默认界面样式（管理员）
  @UseGuards(AdminGuard)
  @Post('system-theme')
  saveSystemTheme(@Body() body: any) {
    const theme = body.theme || 'light';
    this.logger.log('保存系统默认样式:', theme);
    const success = this.configService.saveSystemTheme(theme);
    return { success, message: success ? '系统默认样式保存成功' : '保存失败' };
  }

  // 获取系统全局字体字号（启动时匿名读取）
  @Public()
  @Get('font-size')
  getFontSize() {
    this.logger.log('获取系统字体字号');
    const fontSize = this.configService.getFontSize();
    return { fontSize };
  }

  // 保存系统全局字体字号（管理员）
  @UseGuards(AdminGuard)
  @Post('font-size')
  saveFontSize(@Body() body: any) {
    const fontSize = body.fontSize || 'standard';
    this.logger.log('保存系统字体字号:', fontSize);
    const success = this.configService.saveFontSize(fontSize);
    return { success, message: success ? '系统字体字号保存成功' : '保存失败' };
  }

  // 获取系统默认缩放模式（auto=等比缩放 / none=原始缩放）
  // 匿名：登录后布局页裸 fetch 读取（样式类兜底配置，与主题/字号同类）
  @Public()
  @Get('scale-mode')
  getScaleMode() {
    this.logger.log('获取系统缩放模式');
    const scaleMode = this.configService.getScaleMode();
    return { scaleMode };
  }

  // 保存系统默认缩放模式（管理员）
  @UseGuards(AdminGuard)
  @Post('scale-mode')
  saveScaleMode(@Body() body: any) {
    const scaleMode = body.scaleMode || 'auto';
    this.logger.log('保存系统缩放模式:', scaleMode);
    const success = this.configService.saveScaleMode(scaleMode);
    return { success, message: success ? '系统缩放模式保存成功' : '保存失败' };
  }
}
