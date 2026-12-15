import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Hospital } from './hospital.entity';

@Injectable()
export class HospitalService {
  constructor(
    @InjectRepository(Hospital)
    private hospitalRepository: Repository<Hospital>,
  ) {}

  // 省份列表
  getProvinces(): string[] {
    return [
      '北京市', '天津市', '上海市', '重庆市',
      '河北省', '山西省', '辽宁省', '吉林省', '黑龙江省',
      '江苏省', '浙江省', '安徽省', '福建省', '江西省', '山东省',
      '河南省', '湖北省', '湖南省', '广东省', '海南省',
      '四川省', '贵州省', '云南省', '陕西省', '甘肃省', '青海省', '台湾省',
      '内蒙古自治区', '广西壮族自治区', '西藏自治区', '宁夏回族自治区', '新疆维吾尔自治区',
      '香港特别行政区', '澳门特别行政区'
    ];
  }

  // 城市列表（按省份）
  getCities(province: string): string[] {
    const cities: Record<string, string[]> = {
      '浙江省': ['杭州市', '宁波市', '温州市', '嘉兴市', '湖州市', '绍兴市', '金华市', '衢州市', '舟山市', '台州市', '丽水市'],
      '江苏省': ['南京市', '苏州市', '无锡市', '常州市', '南通市', '连云港市', '淮安市', '盐城市', '扬州市', '镇江市', '泰州市', '宿迁市'],
      '广东省': ['广州市', '深圳市', '珠海市', '东莞市', '佛山市', '中山市', '江门市', '湛江市', '茂名市', '肇庆市', '惠州市', '梅州市', '汕尾市', '河源市', '阳江市', '清远市', '韶关市', '揭阳市', '潮州市', '云浮市'],
      '北京市': ['北京市'],
      '上海市': ['上海市'],
      '湖北省': ['武汉市', '黄石市', '十堰市', '宜昌市', '襄阳市', '鄂州市', '荆门市', '孝感市', '荆州市', '黄冈市', '咸宁市', '随州市', '恩施市'],
      '湖南省': ['长沙市', '株洲市', '湘潭市', '衡阳市', '邵阳市', '岳阳市', '常德市', '张家界市', '益阳市', '郴州市', '永州市', '怀化市', '娄底市', '湘西市'],
      '四川省': ['成都市', '自贡市', '攀枝花市', '泸州市', '德阳市', '绵阳市', '广元市', '遂宁市', '内江市', '乐山市', '南充市', '眉山市', '宜宾市', '广安市', '达州市', '雅安市', '巴中市', '资阳市', '阿坝市', '甘孜市', '凉山市']
    };
    return cities[province] || ['其他'];
  }

  // 根据医院名称查询售后到期日
  async getSyqByName(name: string): Promise<{ syq: string | null }> {
    try {
      // 用 QueryBuilder 参数绑定，不拼接 SQL（防注入）
      const result = await this.hospitalRepository.createQueryBuilder('h')
        .select('h.syq', 'SYQ')
        .where("h.name = :name AND h.zuofeibz = :no AND h.qy <> :inner", { name, no: '否', inner: '内部' })
        .limit(1)
        .getRawMany();

      if (result && result.length > 0 && result[0].SYQ) {
        const syqValue = result[0].SYQ;
        // 尝试格式化为 yyyy-MM-dd
        const d = new Date(syqValue);
        if (!isNaN(d.getTime())) {
          return { syq: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
        }
        return { syq: String(syqValue) };
      }
      return { syq: null };
    } catch (error) {
      console.error('查询售后到期日失败:', error);
      return { syq: null };
    }
  }
}
