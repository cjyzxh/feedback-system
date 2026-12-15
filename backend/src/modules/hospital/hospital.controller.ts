import { Controller, Get, Query } from '@nestjs/common';
import { HospitalService } from './hospital.service';

// xt_ConfigServer 是 HIS 既有表（无自增 ID 列），本系统只读：
// 仅提供省份/城市静态字典与按医院名查询售后到期日；医院增删改由 HIS 侧维护
@Controller('hospital')
export class HospitalController {
  constructor(private readonly hospitalService: HospitalService) {}

  // 获取省份列表
  @Get('provinces')
  getProvinces() {
    return { code: 200, data: this.hospitalService.getProvinces(), message: 'Success' };
  }

  // 获取城市列表
  @Get('cities')
  getCities(@Query('province') province: string) {
    return { code: 200, data: this.hospitalService.getCities(province), message: 'Success' };
  }

  // 根据医院名称查询售后到期日
  @Get('syq')
  getSyq(@Query('name') name: string) {
    return this.hospitalService.getSyqByName(name);
  }
}
