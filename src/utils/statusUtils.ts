import { ProjectStatus } from '../types';

/**
 * 获取项目状态的显示文案
 * @param status 项目状态枚举值
 * @returns 状态显示文案
 */
export const getStatusText = (status: ProjectStatus): string => {
  const statusTexts = {
    [ProjectStatus.LV2]: 'Lv2: 匹配方案',
    [ProjectStatus.LV3]: 'Lv3: 方案交流',
    [ProjectStatus.LV4]: 'Lv4: 高层会面',
    [ProjectStatus.LV5]: 'Lv5: 关系提升',
    [ProjectStatus.LV6]: 'Lv6: 完成考察',
    [ProjectStatus.LV7]: 'Lv7: 党委会过会',
    [ProjectStatus.LV8]: 'Lv8: 招标方案',
    [ProjectStatus.LV9]: 'Lv9: 投标',
  };
  
  return statusTexts[status] || status;
};

/**
 * 获取项目状态的颜色
 * @param status 项目状态枚举值
 * @returns 状态颜色
 */
export const getStatusColor = (status: ProjectStatus): string => {
  const statusColors = {
    [ProjectStatus.LV2]: 'blue',
    [ProjectStatus.LV3]: 'cyan',
    [ProjectStatus.LV4]: 'geekblue',
    [ProjectStatus.LV5]: 'purple',
    [ProjectStatus.LV6]: 'magenta',
    [ProjectStatus.LV7]: 'orange',
    [ProjectStatus.LV8]: 'gold',
    [ProjectStatus.LV9]: 'green',
  };
  
  return statusColors[status] || 'default';
};